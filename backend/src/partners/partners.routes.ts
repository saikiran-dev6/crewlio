import { Router } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { asyncHandler } from "../lib/async-handler";
import { AppError } from "../lib/app-error";
import { sendCreated, sendSuccess } from "../lib/api-response";
import { getPartnerProfileOrThrow } from "../lib/profile";
import { prisma } from "../lib/prisma";
import { authenticate, requireRole } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { couponVerification, verifyCoupon } from "../coupons/redemption.service";

const router = Router();

router.use(authenticate, requireRole(UserRole.PARTNER));

const offerSchema = z.object({
  title: z.string().min(2),
  category: z.string().min(2),
  discountType: z.enum(["AMOUNT", "PERCENTAGE"]),
  discountValue: z.number().positive(),
  minBillAmount: z.number().nonnegative().default(0),
  requiredPoints: z.number().int().nonnegative(),
  expiryDate: z.coerce.date(),
  usageLimit: z.number().int().positive().default(100)
}).refine((offer) => offer.expiryDate > new Date() &&
    (offer.discountType === "AMOUNT" || offer.discountValue <= 100), {
    message: "Use a future expiry date and a percentage no greater than 100"
});

const profileUpdateSchema = z.object({
  businessName: z.string().min(2).optional(),
  ownerName: z.string().min(2).optional(),
  location: z.string().min(2).optional(),
  category: z.string().min(2).optional(),
  offerDetails: z.string().nullable().optional(),
  gstPlaceholder: z.string().nullable().optional()
});

router.get(
  "/profile",
  asyncHandler(async (req, res) => {
    const partner = await prisma.partnerProfile.findUnique({
      where: { userId: req.auth!.userId },
      include: { user: true }
    });

    sendSuccess(res, partner);
  })
);

router.put(
  "/profile",
  validateBody(profileUpdateSchema),
  asyncHandler(async (req, res) => {
    const partner = await getPartnerProfileOrThrow(req.auth!.userId);
    const updated = await prisma.partnerProfile.update({
      where: { id: partner.id },
      data: req.body
    });

    sendSuccess(res, updated, "Partner profile updated");
  })
);

router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const partner = await getPartnerProfileOrThrow(req.auth!.userId);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [offers, redeemedToday, totalRedemptions] = await Promise.all([
      prisma.coupon.count({ where: { partnerId: partner.id, status: "ACTIVE" } }),
      prisma.couponRedemption.count({
        where: {
          partnerId: partner.id,
          redeemedAt: { gte: todayStart }
        }
      }),
      prisma.couponRedemption.count({ where: { partnerId: partner.id } })
    ]);

    sendSuccess(res, {
      businessName: partner.businessName,
      status: partner.status,
      activeOffers: offers,
      couponsRedeemedToday: redeemedToday,
      totalStudentVisits: totalRedemptions,
      monthlyPromotionReach: totalRedemptions * 8
    });
  })
);

router.post(
  "/offers",
  validateBody(offerSchema),
  asyncHandler(async (req, res) => {
    const partner = await getPartnerProfileOrThrow(req.auth!.userId);
    const coupon = await prisma.coupon.create({
      data: {
        partnerId: partner.id,
        title: req.body.title,
        category: req.body.category,
        discountType: req.body.discountType,
        discountValue: req.body.discountValue,
        minBillAmount: req.body.minBillAmount,
        requiredPoints: req.body.requiredPoints,
        expiryDate: req.body.expiryDate,
        usageLimit: req.body.usageLimit,
        status: "PENDING"
      }
    });

    sendCreated(res, coupon, "Offer submitted for admin approval");
  })
);

router.get(
  "/offers",
  asyncHandler(async (req, res) => {
    const partner = await getPartnerProfileOrThrow(req.auth!.userId);
    const coupons = await prisma.coupon.findMany({
      where: { partnerId: partner.id },
      include: { redemptions: true },
      orderBy: { createdAt: "desc" }
    });

    sendSuccess(res, coupons);
  })
);

router.put("/offers/:id", validateBody(offerSchema), asyncHandler(async (req, res) => {
  const partner = await getPartnerProfileOrThrow(req.auth!.userId);
  const updated = await prisma.coupon.updateMany({
    where: { id: req.params.id, partnerId: partner.id, status: { in: ["PENDING", "REJECTED"] } },
    data: { ...req.body, status: "PENDING" }
  });
  if (!updated.count) throw new AppError("Only your pending or rejected offers can be edited", 409);
  sendSuccess(res, await prisma.coupon.findUniqueOrThrow({ where: { id: req.params.id } }), "Offer submitted for approval");
}));

router.post(
  "/verify-coupon",
  validateBody(couponVerification),
  asyncHandler(async (req, res) => {
    const partner = await getPartnerProfileOrThrow(req.auth!.userId);
    sendCreated(res, await verifyCoupon(req.body, req.auth!.userId, partner.id), "Coupon verified");
  })
);

router.get(
  "/redemptions",
  asyncHandler(async (req, res) => {
    const partner = await getPartnerProfileOrThrow(req.auth!.userId);
    const redemptions = await prisma.couponRedemption.findMany({
      where: { partnerId: partner.id },
      include: {
        coupon: true,
        student: { select: { user: { select: { fullName: true } } } }
      },
      orderBy: { redeemedAt: "desc" }
    });

    sendSuccess(res, redemptions);
  })
);

export { router as partnersRouter };
