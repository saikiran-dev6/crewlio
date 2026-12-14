import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../lib/async-handler";
import { sendCreated, sendSuccess } from "../lib/api-response";
import { prisma } from "../lib/prisma";
import { authenticate } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";

const router = Router();

const complaintSchema = z.object({
  subject: z.string().min(2),
  description: z.string().min(5)
});

router.use(authenticate);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const complaints = await prisma.complaint.findMany({
      where: { userId: req.auth!.userId },
      orderBy: { createdAt: "desc" }
    });

    sendSuccess(res, complaints);
  })
);

router.post(
  "/",
  validateBody(complaintSchema),
  asyncHandler(async (req, res) => {
    const complaint = await prisma.complaint.create({
      data: {
        userId: req.auth!.userId,
        subject: req.body.subject,
        description: req.body.description
      }
    });

    sendCreated(res, complaint, "Complaint submitted for admin review");
  })
);

export { router as complaintsRouter };
