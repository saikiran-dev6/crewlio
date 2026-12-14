import { Router } from "express";
import { ProjectSource, ProjectStatus, TaskStatus, UserRole, UserStatus } from "@prisma/client";
import { z } from "zod";
import { asyncHandler } from "../lib/async-handler";
import { AppError } from "../lib/app-error";
import { sendCreated, sendSuccess } from "../lib/api-response";
import { getDeveloperProfileOrThrow } from "../lib/profile";
import { prisma } from "../lib/prisma";
import { authenticate, requireRole } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { awardPoints } from "../points/points.service";
import { editableProjectStatuses, lockProject } from "../projects/project-workflow";

const router = Router();

router.use(authenticate, requireRole(UserRole.DEVELOPER));

const profileUpdateSchema = z.object({
  brandName: z.string().min(2).optional(),
  instagramLink: z.string().url().nullable().optional(),
  youtubeLink: z.string().url().nullable().optional(),
  websiteLink: z.string().url().nullable().optional(),
  whatsappContact: z.string().nullable().optional(),
  services: z.array(z.string()).optional(),
  experienceYears: z.number().int().nonnegative().optional(),
  portfolioLinks: z.array(z.string()).optional(),
  availableTeachingTime: z.string().nullable().optional(),
  mentorCapacity: z.number().int().positive().optional(),
  upiId: z.string().nullable().optional()
});

const nightClassSchema = z.object({
  title: z.string().min(2),
  topic: z.string().min(2),
  date: z.coerce.date(),
  startTime: z.string().min(3),
  endTime: z.string().min(3),
  meetingLink: z.string().min(3),
  description: z.string().optional(),
  recordingLink: z.string().optional(),
  studentIds: z.array(z.string()).default([])
});

const projectSchema = z.object({
  title: z.string().min(2),
  clientName: z.string().min(2),
  clientContact: z.string().min(3),
  businessName: z.string().min(2),
  source: z.nativeEnum(ProjectSource),
  serviceType: z.string().min(2),
  budget: z.number().positive(),
  deadline: z.coerce.date().optional(),
  requirements: z.string().min(5),
  referenceLinks: z.array(z.string()).default([]),
  clientId: z.string().optional(),
  assignedStudentIds: z.array(z.string()).default([])
});

const taskSchema = z.object({
  title: z.string().min(2),
  description: z.string().min(5),
  assignedStudentId: z.string().min(1),
  skillType: z.string().min(2),
  deadline: z.coerce.date().optional(),
  pointsReward: z.number().int().nonnegative().default(0),
  cashRewardAmount: z.number().nonnegative().default(0)
});

const reviewSchema = z.object({
  status: z.enum([TaskStatus.APPROVED, TaskStatus.REJECTED, TaskStatus.NEEDS_CORRECTION]),
  feedback: z.string().min(2),
  pointsAwarded: z.number().int().nonnegative().default(0),
  cashAwarded: z.number().nonnegative().default(0),
  portfolioEligible: z.boolean().default(false),
  addToPortfolio: z.boolean().default(false)
});

const weeklyReportSchema = z.object({
  weekStartDate: z.coerce.date(),
  weekEndDate: z.coerce.date(),
  topicsTaught: z.string().min(5),
  studentsAttended: z.number().int().nonnegative().default(0),
  tasksAssigned: z.number().int().nonnegative().default(0),
  tasksCompleted: z.number().int().nonnegative().default(0),
  bestPerformingStudents: z.array(z.string()).default([]),
  studentsNeedingImprovement: z.array(z.string()).default([]),
  clientProjectProgress: z.string().min(2),
  nextWeekTeachingPlan: z.string().min(2),
  aiSummary: z.string().optional()
});

router.get(
  "/me",
  asyncHandler(async (req, res) => {
    const profile = await prisma.developerProfile.findUnique({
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
        }
      }
    });

    if (!profile) {
      throw new AppError("Developer profile not found", 404);
    }

    sendSuccess(res, profile);
  })
);

router.put(
  "/profile",
  validateBody(profileUpdateSchema),
  asyncHandler(async (req, res) => {
    const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
    const updated = await prisma.developerProfile.update({
      where: { id: developer.id },
      data: req.body
    });

    sendSuccess(res, updated, "Developer profile updated");
  })
);

router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
    const [activeStudents, activeProjects, pendingReviews, tonightClass, reports, earnings, topStudents] =
      await Promise.all([
        prisma.projectTask.groupBy({
          by: ["assignedStudentId"],
          where: { assignedDeveloperId: developer.id }
        }),
        prisma.project.count({
          where: {
            developerId: developer.id,
            status: { in: [ProjectStatus.TASKS_CREATED, ProjectStatus.IN_PROGRESS, ProjectStatus.UNDER_REVIEW] }
          }
        }),
        prisma.projectTask.count({
          where: {
            assignedDeveloperId: developer.id,
            status: TaskStatus.SUBMITTED
          }
        }),
        prisma.nightClass.findFirst({
          where: {
            developerId: developer.id,
            date: { gte: new Date() },
            status: "SCHEDULED"
          },
          orderBy: { date: "asc" }
        }),
        prisma.developerWeeklyReport.findMany({
          where: { developerId: developer.id },
          orderBy: { createdAt: "desc" },
          take: 4
        }),
        prisma.payment.aggregate({
          where: { developerId: developer.id },
          _sum: {
            developerShare: true,
            platformCommission: true
          }
        }),
        prisma.projectTask.findMany({
          where: {
            assignedDeveloperId: developer.id,
            status: { in: [TaskStatus.APPROVED, TaskStatus.ADDED_TO_PORTFOLIO, TaskStatus.REWARD_GIVEN] }
          },
          include: { assignedStudent: { include: { user: true } } },
          take: 5,
          orderBy: { updatedAt: "desc" }
        })
      ]);

    sendSuccess(res, {
      activeStudents: activeStudents.length,
      activeProjects,
      pendingTaskReviews: pendingReviews,
      tonightClass,
      pendingSundayReports: reports.filter((report) => report.status === "PENDING").length,
      bestPerformingStudents: topStudents.map((task) => task.assignedStudent.user.fullName),
      earningsSummary: {
        developerShare: earnings._sum.developerShare ?? 0,
        platformCommission: earnings._sum.platformCommission ?? 0
      },
      verificationStatus: developer.verificationStatus
    });
  })
);

router.get(
  "/night-classes",
  asyncHandler(async (req, res) => {
    const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
    const classes = await prisma.nightClass.findMany({
      where: { developerId: developer.id },
      include: {
        attendances: {
          include: {
            student: { include: { user: true } }
          }
        }
      },
      orderBy: { date: "asc" }
    });

    sendSuccess(res, classes);
  })
);

router.get(
  "/projects",
  asyncHandler(async (req, res) => {
    const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
    const projects = await prisma.project.findMany({
      where: { developerId: developer.id },
      include: {
        client: true,
        assignedStudents: { include: { user: true } },
        tasks: true,
        payments: true,
        events: { orderBy: { createdAt: "desc" }, select: { type: true, message: true, createdAt: true } }
      },
      orderBy: { createdAt: "desc" }
    });

    sendSuccess(res, projects);
  })
);

router.put("/night-classes/:id/attendance",
  validateBody(z.object({ studentId: z.string().min(1), attended: z.boolean() })),
  asyncHandler(async (req, res) => {
    const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
    const nightClass = await prisma.nightClass.findFirst({
      where: { id: req.params.id, developerId: developer.id }, select: { id: true }
    });
    if (!nightClass) throw new AppError("Class not found", 404);
    const student = await prisma.studentProfile.findFirst({
      where: { id: req.body.studentId, user: { status: "APPROVED" } }, select: { id: true }
    });
    if (!student) throw new AppError("Student not found", 404);
    const state = { attended: req.body.attended, joinedAt: req.body.attended ? new Date() : null };
    sendSuccess(res, await prisma.attendance.upsert({
      where: { nightClassId_studentId: { nightClassId: nightClass.id, studentId: student.id } },
      create: { nightClassId: nightClass.id, studentId: student.id, ...state },
      update: state
    }));
  })
);

router.get(
  "/tasks",
  asyncHandler(async (req, res) => {
    const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
    const tasks = await prisma.projectTask.findMany({
      where: { assignedDeveloperId: developer.id },
      include: {
        project: true,
        assignedStudent: { include: { user: true } },
        submissions: { orderBy: { createdAt: "desc" } },
        reviews: { orderBy: { createdAt: "desc" } }
      },
      orderBy: { updatedAt: "desc" }
    });

    sendSuccess(res, tasks);
  })
);

router.get(
  "/students/progress",
  asyncHandler(async (req, res) => {
    const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
    const tasks = await prisma.projectTask.findMany({
      where: { assignedDeveloperId: developer.id },
      include: {
        assignedStudent: {
          include: {
            user: true,
            pointsWallet: true,
            portfolio: true
          }
        },
        project: true
      },
      orderBy: { updatedAt: "desc" }
    });

    const progressByStudent = new Map<string, {
      studentId: string;
      name: string;
      tasksAssigned: number;
      tasksApproved: number;
      pointsBalance: number;
      portfolioCompletion: number;
      latestProject: string;
    }>();

    for (const task of tasks) {
      const existing = progressByStudent.get(task.assignedStudentId);
      const value = existing ?? {
        studentId: task.assignedStudentId,
        name: task.assignedStudent.user.fullName,
        tasksAssigned: 0,
        tasksApproved: 0,
        pointsBalance: task.assignedStudent.pointsWallet?.currentBalance ?? 0,
        portfolioCompletion: task.assignedStudent.portfolio?.completionPercentage ?? 0,
        latestProject: task.project.title
      };

      value.tasksAssigned += 1;
      if (["APPROVED", "ADDED_TO_PORTFOLIO", "REWARD_GIVEN"].includes(task.status)) {
        value.tasksApproved += 1;
      }
      value.latestProject = task.project.title;
      progressByStudent.set(task.assignedStudentId, value);
    }

    sendSuccess(res, Array.from(progressByStudent.values()));
  })
);

router.post(
  "/night-classes",
  validateBody(nightClassSchema),
  asyncHandler(async (req, res) => {
    const developer = await getDeveloperProfileOrThrow(req.auth!.userId);

    const nightClass = await prisma.nightClass.create({
      data: {
        developerId: developer.id,
        title: req.body.title,
        topic: req.body.topic,
        date: req.body.date,
        startTime: req.body.startTime,
        endTime: req.body.endTime,
        meetingLink: req.body.meetingLink,
        description: req.body.description,
        recordingLink: req.body.recordingLink,
        attendances: {
          create: req.body.studentIds.map((studentId: string) => ({
            studentId,
            attended: false
          }))
        }
      },
      include: { attendances: true }
    });

    sendCreated(res, nightClass, "Night class scheduled");
  })
);

router.post(
  "/projects",
  validateBody(projectSchema),
  asyncHandler(async (req, res) => {
    const developer = await getDeveloperProfileOrThrow(req.auth!.userId);

    if (developer.verificationStatus !== UserStatus.APPROVED) {
      throw new AppError("Developer must be approved before creating client projects", 403);
    }

    const project = await prisma.project.create({
      data: {
        title: req.body.title,
        clientName: req.body.clientName,
        clientContact: req.body.clientContact,
        businessName: req.body.businessName,
        source: req.body.source,
        serviceType: req.body.serviceType,
        budget: req.body.budget,
        deadline: req.body.deadline,
        requirements: req.body.requirements,
        referenceLinks: req.body.referenceLinks,
        developerId: developer.id,
        clientId: undefined,
        status: ProjectStatus.ASSIGNED_TO_DEVELOPER,
        assignedStudents: {
          connect: req.body.assignedStudentIds.map((id: string) => ({ id }))
        }
      },
      include: {
        assignedStudents: { include: { user: true } },
        developer: { include: { user: true } }
      }
    });

    sendCreated(res, project, "Client project created");
  })
);

router.post(
  "/projects/:id/tasks",
  validateBody(taskSchema),
  asyncHandler(async (req, res) => {
    const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
    const project = await prisma.project.findUnique({
      where: { id: req.params.id }
    });

    if (!project || project.developerId !== developer.id) {
      throw new AppError("Project not found for this developer", 404);
    }

    const student = await prisma.studentProfile.findUnique({
      where: { id: req.body.assignedStudentId },
      include: { user: true }
    });

    if (!student || student.user.status !== UserStatus.APPROVED) {
      throw new AppError("Assigned student not found", 404);
    }

    const task = await prisma.$transaction(async (tx) => {
      const current = await lockProject(tx, project.id);
      if (!editableProjectStatuses.includes(current.status)) throw new AppError("Project is closed to new tasks", 409);
      if (!req.body.pointsReward && !req.body.cashRewardAmount) throw new AppError("A task must offer points or cash", 422);
      const created = await tx.projectTask.create({
        data: {
          projectId: project.id,
          assignedDeveloperId: developer.id,
          assignedStudentId: student.id,
          title: req.body.title,
          description: req.body.description,
          skillType: req.body.skillType,
          deadline: req.body.deadline,
          pointsReward: req.body.pointsReward,
          cashRewardAmount: req.body.cashRewardAmount
        }
      });

      await tx.project.update({
        where: { id: project.id },
        data: {
          status: ProjectStatus.TASKS_CREATED,
          assignedStudents: {
            connect: { id: student.id }
          }
        }
      });

      await tx.notification.create({
        data: {
          userId: student.userId,
          title: "New Crewlio task assigned",
          message: `${req.body.title} is ready for you. Submit your work after mentor guidance.`,
          type: "TASK_ASSIGNED"
        }
      });

      return created;
    });

    sendCreated(res, task, "Task created and assigned");
  })
);

router.post(
  "/tasks/:id/review",
  validateBody(reviewSchema),
  asyncHandler(async (req, res) => {
    const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
    const task = await prisma.projectTask.findUnique({
      where: { id: req.params.id },
      include: {
        assignedStudent: {
          include: { user: true, portfolio: true }
        },
        project: true
      }
    });

    if (!task || task.assignedDeveloperId !== developer.id) {
      throw new AppError("Task not found for this developer", 404);
    }

    const finalStatus =
      req.body.status === TaskStatus.APPROVED && req.body.addToPortfolio
        ? TaskStatus.ADDED_TO_PORTFOLIO
        : req.body.status;

    const result = await prisma.$transaction(async (tx) => {
      await lockProject(tx, task.projectId);
      const claimed = await tx.projectTask.updateMany({
        where: { id: task.id, status: TaskStatus.SUBMITTED },
        data: { status: finalStatus }
      });
      if (!claimed.count) throw new AppError("Only submitted tasks can be reviewed", 409);
      const review = await tx.taskReview.create({
        data: {
          taskId: task.id,
          developerId: developer.id,
          status: req.body.status,
          feedback: req.body.feedback,
          pointsAwarded: req.body.pointsAwarded || task.pointsReward,
          cashAwarded: req.body.cashAwarded || task.cashRewardAmount,
          portfolioEligible: req.body.portfolioEligible || req.body.addToPortfolio
        }
      });

      const updatedTask = await tx.projectTask.update({
        where: { id: task.id },
        data: {
          status: finalStatus,
          reviewFeedback: req.body.feedback,
          pointsReward: req.body.pointsAwarded || task.pointsReward,
          cashRewardAmount: req.body.cashAwarded || task.cashRewardAmount,
          isPortfolioEligible: req.body.portfolioEligible || req.body.addToPortfolio,
          approvalDate: req.body.status === TaskStatus.APPROVED ? new Date() : null
        }
      });

      let portfolioItem = null;

      if (req.body.status === TaskStatus.APPROVED && req.body.addToPortfolio) {
        const portfolio = await tx.portfolio.upsert({
          where: { studentId: task.assignedStudentId },
          update: {
            completionPercentage: Math.min((task.assignedStudent.portfolio?.completionPercentage ?? 35) + 5, 100)
          },
          create: {
            studentId: task.assignedStudentId,
            collegeDetails: task.assignedStudent.collegeName,
            btechYear: task.assignedStudent.btechYear,
            branch: task.assignedStudent.branch,
            completionPercentage: 40
          }
        });

        portfolioItem = await tx.portfolioItem.upsert({
          where: { taskId: task.id },
          update: {
            description: req.body.feedback,
            verifiedBadge: true
          },
          create: {
            portfolioId: portfolio.id,
            taskId: task.id,
            title: task.title,
            description: req.body.feedback,
            itemType: "REAL_CLIENT_TASK",
            projectName: task.project.title,
            skillTags: [task.skillType],
            verifiedBadge: true,
            proofLink: task.submissionLink
          }
        });
      }

      await tx.notification.create({
        data: {
          userId: task.assignedStudent.userId,
          title: "Task reviewed",
          message: `Your mentor reviewed ${task.title}: ${req.body.status}.`,
          type: req.body.status === TaskStatus.APPROVED ? "TASK_APPROVED" : "TASK_REVIEWED"
        }
      });

      if (req.body.status === TaskStatus.APPROVED) {
        await awardPoints({
          studentId: task.assignedStudentId,
          points: req.body.pointsAwarded || task.pointsReward,
          reason: "Approved real project task",
          referenceId: task.id
        }, tx);
      }
      return { review, updatedTask, portfolioItem };
    });

    sendCreated(res, result, "Task review saved");
  })
);

router.get(
  "/reports",
  asyncHandler(async (req, res) => {
    const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
    const reports = await prisma.developerWeeklyReport.findMany({
      where: { developerId: developer.id },
      orderBy: { createdAt: "desc" }
    });

    sendSuccess(res, reports);
  })
);

router.post(
  "/reports/weekly",
  validateBody(weeklyReportSchema),
  asyncHandler(async (req, res) => {
    const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
    const report = await prisma.developerWeeklyReport.create({
      data: {
        developerId: developer.id,
        ...req.body
      }
    });

    sendCreated(res, report, "Developer Sunday report submitted");
  })
);

router.get(
  "/earnings",
  asyncHandler(async (req, res) => {
    const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
    const payments = await prisma.payment.findMany({
      where: { developerId: developer.id },
      include: { project: true },
      orderBy: { paymentDate: "desc" }
    });

    const total = payments.reduce((sum, payment) => sum + Number(payment.developerShare), 0);
    const released = payments
      .filter((payment) => payment.releaseStatus === "RELEASED")
      .reduce((sum, payment) => sum + Number(payment.developerShare), 0);

    sendSuccess(res, {
      totalDeveloperShare: total,
      releasedDeveloperShare: released,
      pendingDeveloperShare: total - released,
      payments
    });
  })
);

export { router as developersRouter };
