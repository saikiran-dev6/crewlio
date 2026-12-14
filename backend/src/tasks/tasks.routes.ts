import { Router } from "express";
import { TaskStatus, UserRole } from "@prisma/client";
import { z } from "zod";
import { asyncHandler } from "../lib/async-handler";
import { AppError } from "../lib/app-error";
import { sendCreated, sendSuccess } from "../lib/api-response";
import { getDeveloperProfileOrThrow, getStudentProfileOrThrow } from "../lib/profile";
import { prisma } from "../lib/prisma";
import { authenticate, requireRole } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { awardPoints } from "../points/points.service";
import { lockProject } from "../projects/project-workflow";
import { requireOwnedAttachment } from "../uploads/uploads.routes";

const router = Router();

const statusSchema = z.object({
  status: z.literal(TaskStatus.IN_PROGRESS)
});

const submissionSchema = z.object({
  submissionLink: z.string().url().refine((url) => /^https?:\/\//i.test(url)).optional(),
  fileUrl: z.string().optional(),
  notes: z.string().optional()
}).refine((input) => Boolean(input.submissionLink || input.fileUrl), "Add a submission link or attachment");

const reviewSchema = z.object({
  status: z.enum([TaskStatus.APPROVED, TaskStatus.REJECTED, TaskStatus.NEEDS_CORRECTION]),
  feedback: z.string().min(2),
  pointsAwarded: z.number().int().nonnegative().default(0),
  cashAwarded: z.number().nonnegative().default(0),
  portfolioEligible: z.boolean().default(false),
  addToPortfolio: z.boolean().default(false)
});

router.use(authenticate);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const task = await prisma.projectTask.findUnique({
      where: { id: req.params.id },
      include: {
        project: true,
        assignedStudent: { include: { user: true } },
        assignedDeveloper: { include: { user: true } },
        submissions: { orderBy: { createdAt: "desc" } },
        reviews: { orderBy: { createdAt: "desc" } },
        portfolioItem: true
      }
    });

    if (!task) {
      throw new AppError("Task not found", 404);
    }

    const { role, userId } = req.auth!;
    if (role !== UserRole.ADMIN &&
        !(role === UserRole.STUDENT && task.assignedStudent.userId === userId) &&
        !(role === UserRole.DEVELOPER && task.assignedDeveloper.userId === userId)) {
      throw new AppError("Task not found", 404);
    }
    sendSuccess(res, task);
  })
);

router.put(
  "/:id/status",
  requireRole(UserRole.ADMIN, UserRole.DEVELOPER, UserRole.STUDENT),
  validateBody(statusSchema),
  asyncHandler(async (req, res) => {
    const task = await prisma.projectTask.findUnique({ where: { id: req.params.id } });

    if (!task) {
      throw new AppError("Task not found", 404);
    }

    if (req.auth!.role === UserRole.STUDENT) {
      const student = await getStudentProfileOrThrow(req.auth!.userId);
      if (task.assignedStudentId !== student.id) {
        throw new AppError("Task does not belong to this student", 403);
      }
    }

    if (req.auth!.role === UserRole.DEVELOPER) {
      const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
      if (task.assignedDeveloperId !== developer.id) {
        throw new AppError("Task does not belong to this developer", 403);
      }
    }

    const updated = await prisma.projectTask.update({
      where: { id: task.id, status: "ASSIGNED" },
      data: { status: req.body.status }
    });

    sendSuccess(res, updated, "Task status updated");
  })
);

router.post(
  "/:id/submit",
  requireRole(UserRole.STUDENT),
  validateBody(submissionSchema),
  asyncHandler(async (req, res) => {
    const student = await getStudentProfileOrThrow(req.auth!.userId);
    const task = await prisma.projectTask.findUnique({
      where: { id: req.params.id },
      include: { assignedDeveloper: true }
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
          status: TaskStatus.SUBMITTED,
          submissionLink: req.body.submissionLink ?? null,
          submissionNotes: req.body.notes
        }
      });

      await tx.notification.create({
        data: {
          userId: task.assignedDeveloper.userId,
          title: "Submission ready for review",
          message: `${task.title} has a new submission.`,
          type: "TASK_SUBMITTED"
        }
      });

      return created;
    });

    sendCreated(res, submission, "Submission saved");
  })
);

router.post(
  "/:id/review",
  requireRole(UserRole.DEVELOPER, UserRole.ADMIN),
  validateBody(reviewSchema),
  asyncHandler(async (req, res) => {
    const task = await prisma.projectTask.findUnique({
      where: { id: req.params.id },
      include: {
        assignedStudent: { include: { user: true, portfolio: true } },
        assignedDeveloper: true,
        project: true
      }
    });

    if (!task) {
      throw new AppError("Task not found", 404);
    }

    let developerId = task.assignedDeveloperId;

    if (req.auth!.role === UserRole.DEVELOPER) {
      const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
      if (task.assignedDeveloperId !== developer.id) {
        throw new AppError("Task does not belong to this developer", 403);
      }
      developerId = developer.id;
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
          developerId,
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
          message: `${task.title} review status: ${req.body.status}.`,
          type: req.body.status === TaskStatus.APPROVED ? "TASK_APPROVED" : "TASK_REVIEWED"
        }
      });

      if (req.body.status === TaskStatus.APPROVED) {
        await awardPoints({
          studentId: task.assignedStudentId,
          points: req.body.pointsAwarded || task.pointsReward,
          reason: "Approved task review",
          referenceId: task.id
        }, tx);
      }
      return { review, updatedTask, portfolioItem };
    });

    sendCreated(res, result, "Task review saved");
  })
);

export { router as tasksRouter };
