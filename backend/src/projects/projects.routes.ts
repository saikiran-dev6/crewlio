import { Router } from "express";
import { ProjectSource, ProjectStatus, UserRole } from "@prisma/client";
import { z } from "zod";
import { asyncHandler } from "../lib/async-handler";
import { AppError } from "../lib/app-error";
import { sendCreated, sendSuccess } from "../lib/api-response";
import {
  getClientProfileOrThrow,
  getDeveloperProfileOrThrow,
  getStudentProfileOrThrow
} from "../lib/profile";
import { prisma } from "../lib/prisma";
import { authenticate, requireRole } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";

const router = Router();

const projectSchema = z.object({
  title: z.string().min(2),
  clientName: z.string().min(2),
  clientContact: z.string().min(3),
  businessName: z.string().min(2),
  source: z.nativeEnum(ProjectSource).default(ProjectSource.PLATFORM_SIDE),
  serviceType: z.string().min(2),
  budget: z.number().positive(),
  deadline: z.coerce.date().optional(),
  requirements: z.string().min(5),
  referenceLinks: z.array(z.string()).default([]),
  developerId: z.string().optional(),
  clientId: z.string().optional(),
  assignedStudentIds: z.array(z.string()).default([])
});

const statusSchema = z.object({
  status: z.nativeEnum(ProjectStatus)
});

router.use(authenticate, requireRole(UserRole.ADMIN, UserRole.CLIENT, UserRole.DEVELOPER, UserRole.STUDENT));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    let where = {};

    if (req.auth!.role === UserRole.DEVELOPER) {
      const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
      where = { developerId: developer.id };
    }

    if (req.auth!.role === UserRole.CLIENT) {
      const client = await getClientProfileOrThrow(req.auth!.userId);
      where = { clientId: client.id };
    }

    if (req.auth!.role === UserRole.STUDENT) {
      const student = await getStudentProfileOrThrow(req.auth!.userId);
      where = {
        assignedStudents: {
          some: { id: student.id }
        }
      };
    }

    const projects = await prisma.project.findMany({
      where,
      include: {
        developer: { include: { user: true } },
        client: true,
        assignedStudents: { include: { user: true } },
        tasks: true,
        payments: true
      },
      orderBy: { createdAt: "desc" }
    });

    if (req.auth!.role === UserRole.STUDENT) {
      const student = await getStudentProfileOrThrow(req.auth!.userId);
      return sendSuccess(res, projects.map((project) => ({
        id: project.id, title: project.title, status: project.status, deadline: project.deadline,
        tasks: project.tasks.filter((task) => task.assignedStudentId === student.id)
      })));
    }
    if (req.auth!.role === UserRole.CLIENT) {
      return sendSuccess(res, projects.map(({ developer, assignedStudents, tasks, payments, ...project }) => ({
        ...project, developer: developer ? { brandName: developer.brandName } : null,
        tasks: tasks.map(({ id, title, status }) => ({ id, title, status }))
      })));
    }
    sendSuccess(res, projects);
  })
);

router.post(
  "/",
  requireRole(UserRole.ADMIN, UserRole.DEVELOPER, UserRole.CLIENT),
  validateBody(projectSchema),
  asyncHandler(async (req, res) => {
    let developerId = req.body.developerId;
    let clientId = req.body.clientId;
    let source = req.body.source;

    if (req.auth!.role === UserRole.DEVELOPER) {
      const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
      developerId = developer.id;
      source = req.body.source;
    }

    if (req.auth!.role === UserRole.CLIENT) {
      const client = await getClientProfileOrThrow(req.auth!.userId);
      clientId = client.id;
      source = ProjectSource.PLATFORM_SIDE;
    }

    const project = await prisma.project.create({
      data: {
        title: req.body.title,
        clientName: req.body.clientName,
        clientContact: req.body.clientContact,
        businessName: req.body.businessName,
        source,
        serviceType: req.body.serviceType,
        budget: req.body.budget,
        deadline: req.body.deadline,
        requirements: req.body.requirements,
        referenceLinks: req.body.referenceLinks,
        developerId: req.auth!.role === UserRole.CLIENT ? undefined : developerId,
        clientId: req.auth!.role === UserRole.DEVELOPER ? undefined : clientId,
        status: developerId && req.auth!.role !== UserRole.CLIENT ? ProjectStatus.ASSIGNED_TO_DEVELOPER : ProjectStatus.NEW,
        assignedStudents: {
          connect: req.auth!.role === UserRole.CLIENT ? [] : req.body.assignedStudentIds.map((id: string) => ({ id }))
        }
      },
      include: {
        assignedStudents: { include: { user: true } },
        developer: { include: { user: true } },
        client: true
      }
    });

    sendCreated(res, project, "Project created");
  })
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: {
        developer: { include: { user: true } },
        client: true,
        assignedStudents: { include: { user: true } },
        tasks: {
          include: {
            assignedStudent: { include: { user: true } },
            assignedDeveloper: { include: { user: true } },
            submissions: true,
            reviews: true
          }
        },
        payments: true
      }
    });

    if (!project) {
      throw new AppError("Project not found", 404);
    }

    const role = req.auth!.role;
    const userId = req.auth!.userId;
    if (role !== UserRole.ADMIN &&
        !(role === UserRole.DEVELOPER && project.developer?.userId === userId) &&
        !(role === UserRole.CLIENT && project.client?.userId === userId) &&
        !(role === UserRole.STUDENT && project.assignedStudents.some((student) => student.userId === userId))) {
      throw new AppError("Project not found", 404);
    }
    if (role === UserRole.STUDENT) {
      return sendSuccess(res, {
        id: project.id, title: project.title, status: project.status, deadline: project.deadline,
        tasks: project.tasks.filter((task) => task.assignedStudent.userId === userId).map(({ assignedStudent, assignedDeveloper, ...task }) => task)
      });
    }
    if (role === UserRole.CLIENT) {
      const { developer, assignedStudents, tasks, payments, ...summary } = project;
      return sendSuccess(res, {
        ...summary, developer: developer ? { brandName: developer.brandName } : null,
        tasks: tasks.map(({ id, title, status }) => ({ id, title, status }))
      });
    }
    sendSuccess(res, project);
  })
);

router.put(
  "/:id/status",
  requireRole(UserRole.ADMIN, UserRole.DEVELOPER),
  validateBody(statusSchema),
  asyncHandler(async (req, res) => {
    const project = await prisma.project.findUnique({ where: { id: req.params.id } });

    if (!project) {
      throw new AppError("Project not found", 404);
    }

    if (req.auth!.role === UserRole.DEVELOPER) {
      const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
      if (project.developerId !== developer.id) {
        throw new AppError("Project does not belong to this developer", 403);
      }
    }

    if (!["REQUIREMENT_COLLECTED", "IN_PROGRESS", "UNDER_REVIEW"].includes(req.body.status)
        || project.acceptedAt || ["DELIVERED", "COMPLETED", "PAYMENT_COMPLETED"].includes(project.status)) {
      throw new AppError("Use the project workflow for this status change", 409);
    }

    const updated = await prisma.project.update({
      where: { id: project.id, status: project.status },
      data: { status: req.body.status }
    });

    sendSuccess(res, updated, "Project status updated");
  })
);

export { router as projectsRouter };
