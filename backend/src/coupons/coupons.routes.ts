import { Router } from "express";
import { CouponStatus, UserRole } from "@prisma/client";
import { z } from "zod";
import { asyncHandler } from "../lib/async-handler";
import { AppError } from "../lib/app-error";
import { sendCreated, sendSuccess } from "../lib/api-response";
import { getPartnerProfileOrThrow, getStudentProfileOrThrow } from "../lib/profile";
import { prisma } from "../lib/prisma";
import { authenticate, requireRole } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { couponVerification, issueCoupon, verifyCoupon } from "./redemption.service";

const router = Router();

const couponSchema = z.object({
  title: z.string().min(2),
  partnerId: z.string().optional(),
  category: z.string().min(2),
  discountType: z.enum(["AMOUNT", "PERCENTAGE"]),
  discountValue: z.number().positive(),
  minBillAmount: z.number().nonnegative().default(0),
  requiredPoints: z.number().int().nonnegative(),
  expiryDate: z.coerce.date(),
  usageLimit: z.number().int().positive().default(100),
  redemptionCode: z.string().optional(),
  qrCodePlaceholder: z.string().optional()
});

router.get(
  "/",
  authenticate,
  asyncHandler(async (_req, res) => {
    const coupons = await prisma.coupon.findMany({
      where: {
        status: CouponStatus.ACTIVE,
        expiryDate: { gte: new Date() },
        partner: { user: { status: "APPROVED" } }
      },
      include: { partner: { select: { businessName: true, location: true, category: true } } },
      orderBy: { requiredPoints: "asc" }
    });

    sendSuccess(res, coupons);
  })
);

router.post(
  "/",
  authenticate,
  requireRole(UserRole.PARTNER, UserRole.ADMIN),
  validateBody(couponSchema),
  asyncHandler(async (req, res) => {
    const partnerId =
      req.auth!.role === UserRole.PARTNER
        ? (await getPartnerProfileOrThrow(req.auth!.userId)).id
        : req.body.partnerId;

    if (!partnerId) {
      throw new AppError("partnerId is required when admin creates a coupon", 422);
    }

    const coupon = await prisma.coupon.create({
      data: {
        title: req.body.title,
        partnerId,
        category: req.body.category,
        discountType: req.body.discountType,
        discountValue: req.body.discountValue,
        minBillAmount: req.body.minBillAmount,
        requiredPoints: req.body.requiredPoints,
        expiryDate: req.body.expiryDate,
        usageLimit: req.body.usageLimit,
        redemptionCode: req.body.redemptionCode,
        qrCodePlaceholder: req.body.qrCodePlaceholder,
        status: req.auth!.role === UserRole.ADMIN ? CouponStatus.ACTIVE : CouponStatus.PENDING
      },
      include: { partner: true }
    });

    sendCreated(res, coupon, "Coupon offer created");
  })
);

router.post(
  "/:id/redeem",
  authenticate,
  requireRole(UserRole.STUDENT),
  asyncHandler(async (req, res) => {
    const student = await getStudentProfileOrThrow(req.auth!.userId);
    sendCreated(res, await issueCoupon(req.params.id, student.id), "Coupon code generated");
  })
);

router.post(
  "/verify",
  authenticate,
  requireRole(UserRole.PARTNER, UserRole.ADMIN),
  validateBody(couponVerification),
  asyncHandler(async (req, res) => {
    const partner = req.auth!.role === UserRole.PARTNER ? await getPartnerProfileOrThrow(req.auth!.userId) : null;
    sendCreated(res, await verifyCoupon(req.body, req.auth!.userId, partner?.id), "Coupon verified and redeemed");
  })
);

export { router as couponsRouter };
