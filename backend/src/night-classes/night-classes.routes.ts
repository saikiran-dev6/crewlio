import { Router } from "express";
import { UserRole } from "@prisma/client";
import { asyncHandler } from "../lib/async-handler";
import { sendSuccess } from "../lib/api-response";
import {
  getDeveloperProfileOrThrow,
  getStudentProfileOrThrow
} from "../lib/profile";
import { prisma } from "../lib/prisma";
import { authenticate, requireRole } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate, requireRole(UserRole.ADMIN, UserRole.STUDENT, UserRole.DEVELOPER));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    let where = {};
    let studentId: string | undefined;

    if (req.auth!.role === UserRole.DEVELOPER) {
      const developer = await getDeveloperProfileOrThrow(req.auth!.userId);
      where = { developerId: developer.id };
    }

    if (req.auth!.role === UserRole.STUDENT) {
      const student = await getStudentProfileOrThrow(req.auth!.userId);
      studentId = student.id;
      where = {
        attendances: {
          ...(studentId ? { where: { studentId } } : {}),
          some: { studentId: student.id }
        }
      };
    }

    const classes = await prisma.nightClass.findMany({
      where,
      include: {
        developer: { include: { user: true } },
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

export { router as nightClassesRouter };
