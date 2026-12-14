import { Router } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { asyncHandler } from "../lib/async-handler";
import { AppError } from "../lib/app-error";
import { sendSuccess } from "../lib/api-response";
import { getClientProfileOrThrow, getDeveloperProfileOrThrow } from "../lib/profile";
import { prisma } from "../lib/prisma";
import { authenticate, requireRole } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { approvedTaskStatuses, editableProjectStatuses, lockProject, recordProjectEvent } from "./project-workflow";

const router = Router();
router.use(authenticate);

router.get("/assignees", requireRole(UserRole.ADMIN, UserRole.DEVELOPER), asyncHandler(async (req, res) => {
  if (req.auth!.role === UserRole.ADMIN) {
    const developers = await prisma.developerProfile.findMany({
      where: { user: { status: "APPROVED" } },
      select: { id: true, brandName: true, user: { select: { fullName: true } } },
      orderBy: { brandName: "asc" }
    });
    return sendSuccess(res, developers.map((item) => ({ id: item.id, name: item.brandName || item.user.fullName })));
  }
  const students = await prisma.studentProfile.findMany({
    where: { user: { status: "APPROVED" } },
    select: { id: true, user: { select: { fullName: true } } },
    orderBy: { user: { fullName: "asc" } }
  });
  return sendSuccess(res, students.map((item) => ({ id: item.id, name: item.user.fullName })));
}));

router.post("/:id/assign", requireRole(UserRole.ADMIN), validateBody(z.object({ developerId: z.string().min(1) })),
  asyncHandler(async (req, res) => {
    const project = await prisma.$transaction(async (tx) => {
      const current = await lockProject(tx, req.params.id);
      if (current.developerId === req.body.developerId) return current;
      if (current.developerId || !["NEW", "REQUIREMENT_COLLECTED"].includes(current.status)) {
        throw new AppError("Only unassigned requests can be assigned", 409);
      }
      const developer = await tx.developerProfile.findFirst({
        where: { id: req.body.developerId, user: { status: "APPROVED" } },
        select: { id: true, userId: true }
      });
      if (!developer) throw new AppError("Select an approved developer", 422);
      await recordProjectEvent(tx, current.id, req.auth!.userId, "ASSIGNED");
      await tx.notification.create({
        data: { userId: developer.userId, title: "Project assigned", message: current.title, type: "PROJECT_ASSIGNED" }
      });
      return tx.project.update({
        where: { id: current.id }, data: { developerId: developer.id, status: "ASSIGNED_TO_DEVELOPER" }
      });
    });
    sendSuccess(res, project, "Project assigned");
  })
);

const delivery = z.object({ url: z.string().trim().max(2048).url().refine((url) => /^https?:\/\//i.test(url)) });
router.post("/:id/deliver", requireRole(UserRole.DEVELOPER), validateBody(delivery),
  asyncHandler(async (req, res) => {
    const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
    const project = await prisma.$transaction(async (tx) => {
      const current = await lockProject(tx, req.params.id);
      if (current.developerId !== developer.id) throw new AppError("Project not found", 404);
      if (current.status === "DELIVERED" && current.deliveryUrl === req.body.url) return current;
      if (!editableProjectStatuses.includes(current.status)) throw new AppError("Project cannot be delivered now", 409);
      const tasks = await tx.projectTask.findMany({ where: { projectId: current.id }, select: { status: true } });
      if (!tasks.length || tasks.some((task) => !approvedTaskStatuses.includes(task.status))) {
        throw new AppError("Approve all project tasks before delivery", 409);
      }
      await recordProjectEvent(tx, current.id, req.auth!.userId, "DELIVERED", req.body.url);
      return tx.project.update({
        where: { id: current.id }, data: { deliveryUrl: req.body.url, status: "DELIVERED" }
      });
    });
    sendSuccess(res, project, "Delivery sent for acceptance");
  })
);

router.post("/:id/accept", requireRole(UserRole.CLIENT, UserRole.ADMIN),
  asyncHandler(async (req, res) => {
    const client = req.auth!.role === UserRole.CLIENT ? await getClientProfileOrThrow(req.auth!.userId) : null;
    const project = await prisma.$transaction(async (tx) => {
      const current = await lockProject(tx, req.params.id);
      if (client ? current.clientId !== client.id : Boolean(current.clientId)) {
        throw new AppError("Only the assigned client can accept this delivery", 403);
      }
      if (current.acceptedAt) return current;
      if (current.status !== "DELIVERED" || !current.deliveryUrl) throw new AppError("No delivery to accept", 409);
      await recordProjectEvent(tx, current.id, req.auth!.userId, "ACCEPTED");
      return tx.project.update({ where: { id: current.id }, data: { acceptedAt: new Date(), status: "COMPLETED" } });
    });
    sendSuccess(res, project, "Delivery accepted");
  })
);

export { router as handoffsRouter };
