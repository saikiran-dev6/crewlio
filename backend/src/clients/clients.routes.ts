import { Router } from "express";
import { ProjectSource, ProjectStatus, UserRole } from "@prisma/client";
import { z } from "zod";
import { asyncHandler } from "../lib/async-handler";
import { AppError } from "../lib/app-error";
import { sendCreated, sendSuccess } from "../lib/api-response";
import { getClientProfileOrThrow } from "../lib/profile";
import { prisma } from "../lib/prisma";
import { authenticate, requireRole } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { lockProject, recordProjectEvent } from "../projects/project-workflow";
import { requireOwnedAttachment } from "../uploads/uploads.routes";

const router = Router();

router.use(authenticate, requireRole(UserRole.CLIENT));

const requestProjectSchema = z.object({
  title: z.string().min(2),
  clientContact: z.string().min(3),
  serviceType: z.string().min(2),
  budget: z.number().positive(),
  deadline: z.coerce.date().optional(),
  requirements: z.string().min(5),
  referenceLinks: z.array(z.string()).default([])
});

const profileUpdateSchema = z.object({
  businessName: z.string().min(2).optional(),
  ownerName: z.string().nullable().optional(),
  contactPhone: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  requirementsNote: z.string().nullable().optional()
});

const feedbackSchema = z.object({
  message: z.string().min(5),
  requestRevision: z.boolean().default(false)
});

router.get(
  "/profile",
  asyncHandler(async (req, res) => {
    const profile = await prisma.clientProfile.findUnique({
      where: { userId: req.auth!.userId },
      include: { user: true }
    });

    sendSuccess(res, profile);
  })
);

router.put(
  "/profile",
  validateBody(profileUpdateSchema),
  asyncHandler(async (req, res) => {
    const client = await getClientProfileOrThrow(req.auth!.userId);
    const updated = await prisma.clientProfile.update({
      where: { id: client.id },
      data: req.body
    });

    sendSuccess(res, updated, "Client profile updated");
  })
);

router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const client = await getClientProfileOrThrow(req.auth!.userId);
    const [projects, activeProjects, revisions, payments] = await Promise.all([
      prisma.project.findMany({
        where: { clientId: client.id },
        include: {
          developer: { select: { brandName: true } },
          tasks: { select: { id: true, title: true, status: true } }
        },
        orderBy: { createdAt: "desc" },
        take: 5
      }),
      prisma.project.count({
        where: {
          clientId: client.id,
          status: { in: [ProjectStatus.ASSIGNED_TO_DEVELOPER, ProjectStatus.TASKS_CREATED, ProjectStatus.IN_PROGRESS] }
        }
      }),
      prisma.project.count({
        where: {
          clientId: client.id,
          status: ProjectStatus.CLIENT_REVISION
        }
      }),
      prisma.payment.findMany({
        where: { clientId: client.id },
        orderBy: { paymentDate: "desc" },
        take: 5
      })
    ]);

    sendSuccess(res, {
      businessName: client.businessName,
      activeProjects,
      revisionRequests: revisions,
      recentProjects: projects,
      payments
    });
  })
);

router.get(
  "/projects",
  asyncHandler(async (req, res) => {
    const client = await getClientProfileOrThrow(req.auth!.userId);
    const projects = await prisma.project.findMany({
      where: { clientId: client.id },
      include: {
        developer: { select: { brandName: true } },
        tasks: { select: { id: true, title: true, status: true } },
        events: { orderBy: { createdAt: "desc" }, select: { type: true, message: true, createdAt: true } }
      },
      orderBy: { createdAt: "desc" }
    });

    sendSuccess(res, projects);
  })
);

router.get("/payments", asyncHandler(async (req, res) => {
  const client = await getClientProfileOrThrow(req.auth!.userId);
  sendSuccess(res, await prisma.payment.findMany({
    where: { clientId: client.id }, orderBy: { paymentDate: "desc" },
    select: { id: true, totalAmount: true, paymentStatus: true, paymentDate: true, project: { select: { title: true } } }
  }));
}));

router.post(
  "/projects",
  validateBody(requestProjectSchema),
  asyncHandler(async (req, res) => {
    const client = await getClientProfileOrThrow(req.auth!.userId);
    for (const link of req.body.referenceLinks as string[]) {
      if (link.startsWith("/")) await requireOwnedAttachment(link, req.auth!.userId, "PROJECT_REFERENCE");
      else if (!/^https?:\/\//i.test(link)) throw new AppError("Use an HTTP or HTTPS reference link", 422);
    }
    const project = await prisma.project.create({
      data: {
        title: req.body.title,
        clientName: client.ownerName ?? client.businessName,
        clientContact: req.body.clientContact,
        businessName: client.businessName,
        source: ProjectSource.PLATFORM_SIDE,
        serviceType: req.body.serviceType,
        budget: req.body.budget,
        deadline: req.body.deadline,
        requirements: req.body.requirements,
        referenceLinks: req.body.referenceLinks,
        clientId: client.id,
        status: ProjectStatus.NEW
      }
    });

    sendCreated(res, project, "Project request submitted");
  })
);

router.post(
  "/projects/:id/feedback",
  validateBody(feedbackSchema),
  asyncHandler(async (req, res) => {
    const client = await getClientProfileOrThrow(req.auth!.userId);
    const updated = await prisma.$transaction(async (tx) => {
      const project = await lockProject(tx, req.params.id);
      if (project.clientId !== client.id) throw new AppError("Project not found", 404);
      if (req.body.requestRevision && (project.status !== "DELIVERED" || project.acceptedAt)) {
        throw new AppError("Request revisions on a delivery awaiting acceptance", 409);
      }
      await recordProjectEvent(tx, project.id, req.auth!.userId,
        req.body.requestRevision ? "REVISION_REQUESTED" : "FEEDBACK", req.body.message);
      return req.body.requestRevision
        ? tx.project.update({ where: { id: project.id }, data: { status: "CLIENT_REVISION" } })
        : project;
    });

    sendSuccess(res, updated, "Client feedback saved");
  })
);

export { router as clientsRouter };
