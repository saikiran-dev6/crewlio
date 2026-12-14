import { Router } from "express";
import { ComplaintStatus, CouponStatus, PaymentStatus, Prisma, UserRole, UserStatus } from "@prisma/client";
import { z } from "zod";
import { asyncHandler } from "../lib/async-handler";
import { AppError } from "../lib/app-error";
import { sendSuccess } from "../lib/api-response";
import { prisma } from "../lib/prisma";
import { authenticate, requireRole } from "../middleware/auth.middleware";
import { writeAuditLog } from "../middleware/audit.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { splitProjectPayment } from "../payments/payment.service";
import { approvedTaskStatuses, lockProject } from "../projects/project-workflow";

const router = Router();

router.use(authenticate, requireRole(UserRole.ADMIN));

const userStatusSchema = z.object({
  status: z.nativeEnum(UserStatus)
});

const couponStatusSchema = z.object({
  status: z.nativeEnum(CouponStatus)
});

const paymentCreateSchema = z.object({
  projectId: z.string().min(1),
  totalAmount: z.number().positive().max(9999999999.99).refine((value) => new Prisma.Decimal(value).decimalPlaces() <= 2),
  paymentStatus: z.enum(["UNPAID", "PARTIAL", "PAID", "CANCELLED"]).default(PaymentStatus.PAID),
  paymentDate: z.coerce.date().optional()
});

router.get(
  "/dashboard",
  asyncHandler(async (_req, res) => {
    const [
      totalStudents,
      activeDevelopers,
      totalClients,
      totalPartners,
      activeProjects,
      pendingReviews,
      sundayReports,
      redeemedCoupons,
      payments
    ] = await Promise.all([
      prisma.user.count({ where: { role: UserRole.STUDENT } }),
      prisma.user.count({ where: { role: UserRole.DEVELOPER, status: UserStatus.APPROVED } }),
      prisma.user.count({ where: { role: UserRole.CLIENT } }),
      prisma.user.count({ where: { role: UserRole.PARTNER } }),
      prisma.project.count({ where: { status: { in: ["TASKS_CREATED", "IN_PROGRESS", "UNDER_REVIEW"] } } }),
      prisma.projectTask.count({ where: { status: "SUBMITTED" } }),
      prisma.studentWeeklyReport.count({ where: { status: { in: ["SUBMITTED", "REVIEWED"] } } }),
      prisma.couponRedemption.count(),
      prisma.payment.aggregate({
        _sum: {
          platformCommission: true,
          studentCashShare: true,
          developerShare: true
        }
      })
    ]);

    sendSuccess(res, {
      totalStudents,
      activeDevelopers,
      totalClients,
      totalPartners,
      activeProjects,
      pendingTaskReviews: pendingReviews,
      sundayReportsSubmitted: sundayReports,
      couponsRedeemed: redeemedCoupons,
      totalPlatformCommission: payments._sum.platformCommission ?? 0,
      totalStudentEarnings: payments._sum.studentCashShare ?? 0,
      totalDeveloperEarnings: payments._sum.developerShare ?? 0
    });
  })
);

router.get(
  "/analytics",
  asyncHandler(async (_req, res) => {
    const [
      usersByRole,
      projectsByStatus,
      tasksByStatus,
      couponsByStatus,
      payments,
      complaintsByStatus
    ] = await Promise.all([
      prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
      prisma.project.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.projectTask.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.coupon.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.payment.aggregate({
        _sum: {
          totalAmount: true,
          developerShare: true,
          studentCashShare: true,
          rewardPoolAmount: true,
          platformCommission: true
        }
      }),
      prisma.complaint.groupBy({ by: ["status"], _count: { _all: true } })
    ]);

    sendSuccess(res, {
      usersByRole,
      projectsByStatus,
      tasksByStatus,
      couponsByStatus,
      complaintsByStatus,
      payments: payments._sum
    });
  })
);

router.get(
  "/users",
  asyncHandler(async (_req, res) => {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        preferredLanguage: true,
        createdAt: true,
        studentProfile: true,
        developerProfile: true,
        clientProfile: true,
        partnerProfile: true
      },
      orderBy: { createdAt: "desc" }
    });

    sendSuccess(res, users);
  })
);

router.put(
  "/users/:id/status",
  validateBody(userStatusSchema),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });

    if (!user) {
      throw new AppError("User not found", 404);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: { status: req.body.status },
        select: { id: true, fullName: true, email: true, role: true, status: true }
      });

      if (user.role === UserRole.DEVELOPER) {
        await tx.developerProfile.update({
          where: { userId: user.id },
          data: { verificationStatus: req.body.status }
        });
      }

      if (user.role === UserRole.PARTNER) {
        await tx.partnerProfile.update({
          where: { userId: user.id },
          data: { status: req.body.status }
        });
      }

      await tx.notification.create({
        data: {
          userId: user.id,
          title: "Account status updated",
          message: `Your Crewlio account status is now ${req.body.status}.`,
          type: "ACCOUNT_STATUS"
        }
      });

      return updatedUser;
    });

    await writeAuditLog(req, {
      action: "USER_STATUS_UPDATED",
      entity: "User",
      entityId: user.id,
      metadata: { status: req.body.status }
    });

    sendSuccess(res, updated, "User status updated");
  })
);

router.get(
  "/projects",
  asyncHandler(async (_req, res) => {
    const projects = await prisma.project.findMany({
      include: {
        developer: { include: { user: true } },
        client: true,
        assignedStudents: { include: { user: true } },
        tasks: true,
        payments: true
      },
      orderBy: { createdAt: "desc" }
    });

    sendSuccess(res, projects);
  })
);

router.get(
  "/tasks",
  asyncHandler(async (_req, res) => {
    const tasks = await prisma.projectTask.findMany({
      include: {
        project: true,
        assignedStudent: { include: { user: true } },
        assignedDeveloper: { include: { user: true } },
        submissions: true,
        reviews: true
      },
      orderBy: { createdAt: "desc" }
    });

    sendSuccess(res, tasks);
  })
);

router.get(
  "/reports",
  asyncHandler(async (_req, res) => {
    const [studentReports, developerReports] = await Promise.all([
      prisma.studentWeeklyReport.findMany({
        include: { student: { include: { user: true } } },
        orderBy: { weekStartDate: "desc" }
      }),
      prisma.developerWeeklyReport.findMany({
        include: { developer: { include: { user: true } } },
        orderBy: { weekStartDate: "desc" }
      })
    ]);

    sendSuccess(res, {
      studentReports,
      developerReports
    });
  })
);

router.get(
  "/payments",
  asyncHandler(async (_req, res) => {
    const payments = await prisma.payment.findMany({
      include: {
        project: true,
        client: true,
        developer: { include: { user: true } },
        commission: true
      },
      orderBy: { paymentDate: "desc" }
    });

    sendSuccess(res, payments);
  })
);

router.post(
  "/payments",
  validateBody(paymentCreateSchema),
  asyncHandler(async (req, res) => {
    const split = splitProjectPayment(req.body.totalAmount);

    const payment = await prisma.$transaction(async (tx) => {
      const project = await lockProject(tx, req.body.projectId);
      if (project.paymentStatus === "RELEASED") throw new AppError("This project has already been settled", 409);
      if (!project.developerId) throw new AppError("Assign a developer before recording a payment", 409);
      const created = await tx.payment.create({
        data: {
          projectId: project.id,
          clientId: project.clientId,
          developerId: project.developerId,
          totalAmount: split.totalAmount,
          developerShare: split.developerShare,
          studentCashShare: split.studentCashShare,
          rewardPoolAmount: split.rewardPoolAmount,
          platformCommission: split.platformCommission,
          paymentStatus: req.body.paymentStatus,
          releaseStatus: PaymentStatus.UNPAID,
          paymentDate: req.body.paymentDate ?? new Date()
        }
      });

      await tx.commission.create({
        data: {
          paymentId: created.id,
          amount: split.platformCommission,
          rate: 15
        }
      });

      await tx.project.update({
        where: { id: project.id },
        data: { paymentStatus: req.body.paymentStatus }
      });

      return created;
    });

    await writeAuditLog(req, {
      action: "PAYMENT_CREATED",
      entity: "Payment",
      entityId: payment.id,
      metadata: {
        projectId: payment.projectId,
        totalAmount: req.body.totalAmount,
        paymentStatus: req.body.paymentStatus
      }
    });

    sendSuccess(res, payment, "Manual payment recorded", 201);
  })
);

router.get(
  "/coupons",
  asyncHandler(async (_req, res) => {
    const coupons = await prisma.coupon.findMany({
      include: {
        partner: { include: { user: true } },
        redemptions: true
      },
      orderBy: { createdAt: "desc" }
    });

    sendSuccess(res, coupons);
  })
);

router.put(
  "/coupons/:id/status",
  validateBody(couponStatusSchema),
  asyncHandler(async (req, res) => {
    const coupon = await prisma.coupon.findUnique({
      where: { id: req.params.id },
      include: { partner: true }
    });

    if (!coupon) {
      throw new AppError("Coupon not found", 404);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const nextCoupon = await tx.coupon.update({
        where: { id: coupon.id },
        data: { status: req.body.status }
      });

      await tx.notification.create({
        data: {
          userId: coupon.partner.userId,
          title: "Coupon status updated",
          message: `${coupon.title} is now ${req.body.status}.`,
          type: "COUPON_STATUS"
        }
      });

      return nextCoupon;
    });

    await writeAuditLog(req, {
      action: "COUPON_STATUS_UPDATED",
      entity: "Coupon",
      entityId: coupon.id,
      metadata: { status: req.body.status }
    });

    sendSuccess(res, updated, "Coupon status updated");
  })
);

router.get(
  "/complaints",
  asyncHandler(async (_req, res) => {
    const complaints = await prisma.complaint.findMany({
      include: { user: true },
      orderBy: { createdAt: "desc" }
    });

    sendSuccess(res, complaints);
  })
);

router.post(
  "/payments/:id/release",
  asyncHandler(async (req, res) => {
    const payment = await prisma.payment.findUnique({
      where: { id: req.params.id },
      include: { project: true, developer: true }
    });

    if (!payment) {
      throw new AppError("Payment not found", 404);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const project = await lockProject(tx, payment.projectId);
      const current = await tx.payment.findUniqueOrThrow({ where: { id: payment.id } });
      if (current.releaseStatus === PaymentStatus.RELEASED) return current;
      if (current.paymentStatus !== PaymentStatus.PAID || !project.acceptedAt) {
        throw new AppError("Record a paid payment and accept the delivery before release", 409);
      }
      if (project.paymentStatus === PaymentStatus.RELEASED) {
        throw new AppError("This project has already been settled", 409);
      }

      const approvedTasks = await tx.projectTask.findMany({
        where: {
          projectId: payment.projectId,
          status: { in: approvedTaskStatuses.filter((status) => status !== "REWARD_GIVEN") }
        }
      });

      const totalRewards = approvedTasks.reduce((sum, task) => sum.plus(task.cashRewardAmount), new Prisma.Decimal(0));
      if (totalRewards.gt(current.studentCashShare)) {
        throw new AppError("Student rewards exceed the recorded student cash share", 409);
      }
      for (const task of approvedTasks) {
        if (Number(task.cashRewardAmount) > 0) {
          await tx.paymentRelease.create({
            data: {
              paymentId: payment.id,
              taskId: task.id,
              studentId: task.assignedStudentId,
              amount: task.cashRewardAmount,
              releaseType: "STUDENT_TASK_REWARD",
              releasedBy: req.auth!.userId
            }
          });

          await tx.projectTask.update({
            where: { id: task.id },
            data: { status: "REWARD_GIVEN" }
          });
        }
      }

      await tx.project.update({
        where: { id: project.id }, data: { status: "PAYMENT_COMPLETED", paymentStatus: "RELEASED" }
      });
      await tx.adminAuditLog.create({
        data: { actorId: req.auth!.userId, action: "PAYMENT_RELEASED", entity: "Payment", entityId: current.id }
      });
      return tx.payment.update({
        where: { id: current.id }, data: { releaseStatus: PaymentStatus.RELEASED }
      });
    });

    sendSuccess(res, updated, "Payment released");
  })
);

router.patch("/complaints/:id", validateBody(z.object({
  status: z.nativeEnum(ComplaintStatus), adminRemarks: z.string().trim().max(2000).optional()
})), asyncHandler(async (req, res) => {
  const result = await prisma.complaint.update({
    where: { id: req.params.id },
    data: { ...req.body, resolvedAt: req.body.status === "RESOLVED" ? new Date() : null }
  });
  await writeAuditLog(req, { action: "COMPLAINT_UPDATED", entity: "Complaint", entityId: result.id });
  sendSuccess(res, result, "Support request updated");
}));

router.patch("/reports/:kind/:id", asyncHandler(async (req, res) => {
  if (!["student", "developer"].includes(req.params.kind)) throw new AppError("Report not found", 404);
  const where = { id: req.params.id };
  const data = { status: "REVIEWED" as const };
  const report = req.params.kind === "student"
    ? await prisma.studentWeeklyReport.update({ where, data })
    : await prisma.developerWeeklyReport.update({ where, data });
  await writeAuditLog(req, { action: "REPORT_REVIEWED", entity: `${req.params.kind}Report`, entityId: report.id });
  sendSuccess(res, report, "Report marked reviewed");
}));

export { router as adminRouter };
