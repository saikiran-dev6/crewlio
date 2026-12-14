import { Router } from "express";
import { BTechYear, SkillLevel, TaskStatus, UserRole } from "@prisma/client";
import { z } from "zod";
import { asyncHandler } from "../lib/async-handler";
import { AppError } from "../lib/app-error";
import { sendCreated, sendSuccess } from "../lib/api-response";
import { getStudentProfileOrThrow } from "../lib/profile";
import { prisma } from "../lib/prisma";
import { authenticate, requireRole } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { awardPoints } from "../points/points.service";
import { lockProject } from "../projects/project-workflow";
import { requireOwnedAttachment } from "../uploads/uploads.routes";

const router = Router();

router.use(authenticate, requireRole(UserRole.STUDENT));

const profileUpdateSchema = z.object({
  collegeName: z.string().min(2).optional(),
  branch: z.string().min(2).optional(),
  btechYear: z.nativeEnum(BTechYear).optional(),
  locationState: z.string().min(2).optional(),
  skillLevel: z.nativeEnum(SkillLevel).optional(),
  githubLink: z.string().url().nullable().optional(),
  linkedInLink: z.string().url().nullable().optional(),
  portfolioLink: z.string().url().nullable().optional(),
  upiId: z.string().nullable().optional()
});

const taskSubmissionSchema = z.object({
  submissionLink: z.string().url().refine((url) => /^https?:\/\//i.test(url)).optional(),
  fileUrl: z.string().optional(),
  notes: z.string().optional()
}).refine((input) => Boolean(input.submissionLink || input.fileUrl), "Add a submission link or attachment");

const portfolioItemSchema = z.object({
  title: z.string().min(2),
  description: z.string().min(5),
  itemType: z.string().default("PROJECT"),
  projectName: z.string().optional(),
  skillTags: z.array(z.string()).default([]),
  proofLink: z.string().optional()
});

const weeklyReportSchema = z.object({
  weekStartDate: z.coerce.date(),
  weekEndDate: z.coerce.date(),
  learned: z.string().min(5),
  assignedTask: z.string().min(2),
  completedTask: z.string().min(2),
  problems: z.string().default("No major blockers"),
  hoursWorked: z.number().nonnegative().default(0),
  portfolioUpdated: z.boolean().default(false),
  proofLink: z.string().optional(),
  nextWeekGoal: z.string().min(2),
  aiSummary: z.string().optional()
});

const skillSelectionSchema = z.object({
  skillIds: z.array(z.string()).default([]),
  skillNames: z.array(z.string()).default([])
});

router.get(
  "/me",
  asyncHandler(async (req, res) => {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: req.auth!.userId },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            role: true,
            status: true,
            preferredLanguage: true
          }
        },
        skills: {
          include: { skill: true }
        },
        portfolio: true,
        pointsWallet: true
      }
    });

    if (!profile) {
      throw new AppError("Student profile not found", 404);
    }

    sendSuccess(res, profile);
  })
);

router.put(
  "/profile",
  validateBody(profileUpdateSchema),
  asyncHandler(async (req, res) => {
    const student = await getStudentProfileOrThrow(req.auth!.userId);
    const updated = await prisma.studentProfile.update({
      where: { id: student.id },
      data: req.body
    });

    sendSuccess(res, updated, "Student profile updated");
  })
);

router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const student = await getStudentProfileOrThrow(req.auth!.userId);
    const [skills, tasks, wallet, coupons, upcomingClass, latestReport] =
      await Promise.all([
        prisma.studentSkill.findMany({
          where: { studentId: student.id },
          include: { skill: true }
        }),
        prisma.projectTask.findMany({
          where: { assignedStudentId: student.id },
          orderBy: { createdAt: "desc" },
          take: 6,
          include: { project: true }
        }),
        prisma.pointsWallet.findUnique({
          where: { studentId: student.id },
          include: {
            transactions: {
              orderBy: { createdAt: "desc" },
              take: 5
            }
          }
        }),
        prisma.coupon.findMany({
          where: {
            status: "ACTIVE",
            expiryDate: { gte: new Date() }
          },
          orderBy: { requiredPoints: "asc" },
          take: 5,
          include: { partner: true }
        }),
        prisma.nightClass.findFirst({
          where: {
            date: { gte: new Date() },
            status: "SCHEDULED"
          },
          orderBy: { date: "asc" },
          include: { developer: { include: { user: true } } }
        }),
        prisma.studentWeeklyReport.findFirst({
          where: { studentId: student.id },
          orderBy: { createdAt: "desc" }
        })
      ]);

    const pendingStatuses: TaskStatus[] = [
      TaskStatus.ASSIGNED,
      TaskStatus.IN_PROGRESS,
      TaskStatus.NEEDS_CORRECTION
    ];
    const pendingTasks = tasks.filter((task) => pendingStatuses.includes(task.status));

    sendSuccess(res, {
      welcomeMessage: "Welcome back to Crewlio. Learn, ship, earn, and grow.",
      selectedSkills: skills.map((item) => item.skill.name),
      learningProgress: student.learningProgress,
      assignedTasksCount: tasks.length,
      pendingTasks: pendingTasks.length,
      pendingSundayReport: latestReport?.status !== "SUBMITTED" && latestReport?.status !== "REVIEWED",
      pointsBalance: wallet?.currentBalance ?? 0,
      availableCoupons: coupons.length,
      portfolioCompletionPercentage: student.portfolioCompletion,
      upcomingNightClass: upcomingClass,
      recentTasks: tasks,
      wallet,
      coupons
    });
  })
);

router.get(
  "/skills",
  asyncHandler(async (req, res) => {
    const student = await getStudentProfileOrThrow(req.auth!.userId);
    const [selectedSkills, allSkills] = await Promise.all([
      prisma.studentSkill.findMany({
        where: { studentId: student.id },
        include: { skill: true }
      }),
      prisma.skill.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }] })
    ]);

    sendSuccess(res, {
      selectedSkills,
      allSkills
    });
  })
);

router.post(
  "/skills",
  validateBody(skillSelectionSchema),
  asyncHandler(async (req, res) => {
    const student = await getStudentProfileOrThrow(req.auth!.userId);

    const skillIds = [...req.body.skillIds];

    for (const skillName of req.body.skillNames) {
      const skill = await prisma.skill.upsert({
        where: { name: skillName },
        update: {},
        create: {
          name: skillName,
          category: "Student interest",
          description: `${skillName} learning track`
        }
      });
      skillIds.push(skill.id);
    }

    await prisma.$transaction(async (tx) => {
      await tx.studentSkill.deleteMany({ where: { studentId: student.id } });
      if (skillIds.length > 0) {
        await tx.studentSkill.createMany({
          data: [...new Set(skillIds)].map((skillId) => ({
            studentId: student.id,
            skillId
          })),
          skipDuplicates: true
        });
      }
    });

    const selectedSkills = await prisma.studentSkill.findMany({
      where: { studentId: student.id },
      include: { skill: true }
    });

    sendSuccess(res, selectedSkills, "Student skills updated");
  })
);

router.get(
  "/roadmap",
  asyncHandler(async (req, res) => {
    const student = await getStudentProfileOrThrow(req.auth!.userId);
    const selectedSkills = await prisma.studentSkill.findMany({
      where: { studentId: student.id },
      include: { skill: true }
    });

    const roadmap = selectedSkills.flatMap((item) => [
      {
        skill: item.skill.name,
        title: `${item.skill.name} fundamentals`,
        status: student.learningProgress >= 25 ? "COMPLETED" : "IN_PROGRESS"
      },
      {
        skill: item.skill.name,
        title: "Practical demo and mini task",
        status: student.learningProgress >= 50 ? "COMPLETED" : "LOCKED"
      },
      {
        skill: item.skill.name,
        title: "Real client task with mentor review",
        status: student.learningProgress >= 75 ? "IN_PROGRESS" : "LOCKED"
      },
      {
        skill: item.skill.name,
        title: "Portfolio proof and verified badge",
        status: student.portfolioCompletion >= 70 ? "COMPLETED" : "LOCKED"
      }
    ]);

    sendSuccess(res, {
      learningProgress: student.learningProgress,
      roadmap
    });
  })
);

router.get(
  "/night-classes",
  asyncHandler(async (req, res) => {
    const student = await getStudentProfileOrThrow(req.auth!.userId);
    const classes = await prisma.nightClass.findMany({
      where: {
        attendances: {
          some: { studentId: student.id }
        }
      },
      include: {
        developer: { include: { user: true } },
        attendances: {
          where: { studentId: student.id }
        }
      },
      orderBy: { date: "asc" }
    });

    sendSuccess(res, classes);
  })
);

router.get(
  "/tasks",
  asyncHandler(async (req, res) => {
    const student = await getStudentProfileOrThrow(req.auth!.userId);
    const tasks = await prisma.projectTask.findMany({
      where: { assignedStudentId: student.id },
      include: {
        project: true,
        submissions: { orderBy: { createdAt: "desc" } },
        reviews: { orderBy: { createdAt: "desc" } }
      },
      orderBy: { createdAt: "desc" }
    });

    sendSuccess(res, tasks);
  })
);

router.post(
  "/tasks/:id/submit",
  validateBody(taskSubmissionSchema),
  asyncHandler(async (req, res) => {
    const student = await getStudentProfileOrThrow(req.auth!.userId);
    const task = await prisma.projectTask.findUnique({
      where: { id: req.params.id },
      include: { assignedDeveloper: { include: { user: true } } }
    });

    if (!task || task.assignedStudentId !== student.id) {
      throw new AppError("Task not found for this student", 404);
    }

    if (req.body.fileUrl) await requireOwnedAttachment(req.body.fileUrl, req.auth!.userId, "TASK_SUBMISSION");
    const submission = await prisma.$transaction(async (tx) => {
      await lockProject(tx, task.projectId);
      const claimed = await tx.projectTask.updateMany({
        where: { id: task.id, status: { in: ["ASSIGNED", "IN_PROGRESS", "NEEDS_CORRECTION"] } },
        data: { status: "SUBMITTED" }
      });
      if (!claimed.count) throw new AppError("This task cannot be submitted in its current state", 409);
      const created = await tx.taskSubmission.create({
        data: {
          taskId: task.id,
          studentId: student.id,
          submissionLink: req.body.submissionLink ?? "",
          fileUrl: req.body.fileUrl,
          notes: req.body.notes
        }
      });

      await tx.projectTask.update({
        where: { id: task.id },
        data: {
          status: "SUBMITTED",
          submissionLink: req.body.submissionLink ?? null,
          submissionNotes: req.body.notes
        }
      });

      await tx.notification.create({
        data: {
          userId: task.assignedDeveloper.userId,
          title: "New task submission",
          message: `${student.userId} submitted work for ${task.title}.`,
          type: "TASK_SUBMITTED"
        }
      });

      return created;
    });

    sendCreated(res, submission, "Task submitted for developer review");
  })
);

router.get(
  "/portfolio",
  asyncHandler(async (req, res) => {
    const student = await getStudentProfileOrThrow(req.auth!.userId);
    const portfolio = await prisma.portfolio.upsert({
      where: { studentId: student.id },
      update: {},
      create: {
        studentId: student.id,
        collegeDetails: student.collegeName,
        btechYear: student.btechYear,
        branch: student.branch,
        githubLink: student.githubLink,
        linkedInLink: student.linkedInLink,
        completionPercentage: student.portfolioCompletion
      },
      include: {
        items: { orderBy: { createdAt: "desc" } },
        certificates: true
      }
    });

    sendSuccess(res, portfolio);
  })
);

router.post(
  "/portfolio/items",
  validateBody(portfolioItemSchema),
  asyncHandler(async (req, res) => {
    const student = await getStudentProfileOrThrow(req.auth!.userId);
    const portfolio = await prisma.portfolio.upsert({
      where: { studentId: student.id },
      update: {},
      create: { studentId: student.id }
    });

    const item = await prisma.portfolioItem.create({
      data: {
        portfolioId: portfolio.id,
        title: req.body.title,
        description: req.body.description,
        itemType: req.body.itemType,
        projectName: req.body.projectName,
        skillTags: req.body.skillTags,
        proofLink: req.body.proofLink
      }
    });

    await awardPoints({
      studentId: student.id,
      points: 20,
      reason: "Portfolio update",
      referenceId: item.id
    });

    sendCreated(res, item, "Portfolio item added");
  })
);

router.post(
  "/reports/weekly",
  validateBody(weeklyReportSchema),
  asyncHandler(async (req, res) => {
    const student = await getStudentProfileOrThrow(req.auth!.userId);
    const report = await prisma.studentWeeklyReport.create({
      data: {
        studentId: student.id,
        ...req.body
      }
    });

    await awardPoints({
      studentId: student.id,
      points: 15,
      reason: "Sunday report submitted",
      referenceId: report.id
    });

    sendCreated(res, report, "Sunday report submitted");
  })
);

router.get(
  "/points",
  asyncHandler(async (req, res) => {
    const student = await getStudentProfileOrThrow(req.auth!.userId);
    const wallet = await prisma.pointsWallet.findUnique({
      where: { studentId: student.id },
      include: {
        transactions: {
          orderBy: { createdAt: "desc" }
        }
      }
    });

    sendSuccess(res, wallet);
  })
);

router.get(
  "/earnings",
  asyncHandler(async (req, res) => {
    const student = await getStudentProfileOrThrow(req.auth!.userId);
    const approvedTasks = await prisma.projectTask.findMany({
      where: {
        assignedStudentId: student.id,
        status: { in: ["APPROVED", "ADDED_TO_PORTFOLIO", "REWARD_GIVEN"] }
      },
      include: { project: true },
      orderBy: { approvalDate: "desc" }
    });

    const totalCashRewards = approvedTasks.reduce(
      (sum, task) => sum + Number(task.cashRewardAmount),
      0
    );
    const totalPointsRewards = approvedTasks.reduce((sum, task) => sum + task.pointsReward, 0);

    const released = await prisma.paymentRelease.aggregate({
      where: { studentId: student.id, releaseType: "STUDENT_TASK_REWARD" },
      _sum: { amount: true }
    });
    const releasedCashRewards = Number(released._sum.amount ?? 0);
    sendSuccess(res, {
      totalCashRewards,
      releasedCashRewards,
      pendingCashRewards: Math.max(0, totalCashRewards - releasedCashRewards),
      totalPointsRewards,
      approvedTasks
    });
  })
);

router.get("/reports", asyncHandler(async (req, res) => {
  const student = await getStudentProfileOrThrow(req.auth!.userId);
  sendSuccess(res, await prisma.studentWeeklyReport.findMany({
    where: { studentId: student.id }, orderBy: { weekEndDate: "desc" }
  }));
}));

router.get(
  "/certificates",
  asyncHandler(async (req, res) => {
    const student = await getStudentProfileOrThrow(req.auth!.userId);
    const certificates = await prisma.certificate.findMany({
      where: { studentId: student.id },
      orderBy: { issuedAt: "desc" }
    });

    sendSuccess(res, certificates);
  })
);

router.get(
  "/coupons",
  asyncHandler(async (req, res) => {
    const student = await getStudentProfileOrThrow(req.auth!.userId);
    const coupons = await prisma.studentCoupon.findMany({
      where: { studentId: student.id },
      include: {
        coupon: {
          include: { partner: true }
        },
        redemption: true
      },
      orderBy: { createdAt: "desc" }
    });

    sendSuccess(res, coupons);
  })
);

export { router as studentsRouter };
