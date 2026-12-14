import { Router } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { asyncHandler } from "../lib/async-handler";
import { sendCreated, sendSuccess } from "../lib/api-response";
import { prisma } from "../lib/prisma";
import { authenticate, requireRole } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";

const router = Router();

const skillSchema = z.object({
  name: z.string().min(2),
  category: z.string().min(2),
  description: z.string().optional()
});

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const skills = await prisma.skill.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }]
    });

    sendSuccess(res, skills);
  })
);

router.post(
  "/",
  authenticate,
  requireRole(UserRole.ADMIN),
  validateBody(skillSchema),
  asyncHandler(async (req, res) => {
    const skill = await prisma.skill.upsert({
      where: { name: req.body.name },
      update: {
        category: req.body.category,
        description: req.body.description
      },
      create: req.body
    });

    sendCreated(res, skill, "Skill saved");
  })
);

export { router as skillsRouter };
