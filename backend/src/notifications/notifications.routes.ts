import { Router } from "express";
import { asyncHandler } from "../lib/async-handler";
import { AppError } from "../lib/app-error";
import { sendSuccess } from "../lib/api-response";
import { prisma } from "../lib/prisma";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.auth!.userId },
      orderBy: { createdAt: "desc" }
    });

    sendSuccess(res, notifications);
  })
);

router.put(
  "/:id/read",
  asyncHandler(async (req, res) => {
    const notification = await prisma.notification.findUnique({
      where: { id: req.params.id }
    });

    if (!notification || notification.userId !== req.auth!.userId) {
      throw new AppError("Notification not found", 404);
    }

    const updated = await prisma.notification.update({
      where: { id: notification.id },
      data: { isRead: true }
    });

    sendSuccess(res, updated, "Notification marked as read");
  })
);

export { router as notificationsRouter };
