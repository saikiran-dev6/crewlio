import { randomUUID } from "node:crypto";
import { z } from "zod";
import { AppError } from "../lib/app-error";
import { prisma } from "../lib/prisma";
import { redeemPoints } from "../points/points.service";

export const couponVerification = z.object({
  code: z.string().trim().min(4).max(64).toUpperCase(),
  billAmount: z.number().nonnegative().optional(),
  notes: z.string().trim().max(1000).optional()
});

export async function issueCoupon(couponId: string, studentId: string) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Coupon" WHERE "id" = ${couponId} FOR UPDATE`;
    const now = new Date();
    const coupon = await tx.coupon.findFirst({
      where: { id: couponId, status: "ACTIVE", expiryDate: { gt: now }, partner: { user: { status: "APPROVED" } } }
    });
    if (!coupon) throw new AppError("Coupon is not available", 404);
    const existing = await tx.studentCoupon.findFirst({
      where: { studentId, couponId, status: "GENERATED", expiresAt: { gt: now } }
    });
    if (existing) return existing;
    const reserved = await tx.studentCoupon.count({
      where: { couponId, status: "GENERATED", expiresAt: { gt: now } }
    });
    if (coupon.redeemedCount + reserved >= coupon.usageLimit) {
      throw new AppError("Coupon usage limit reached", 409);
    }
    const wallet = await redeemPoints({
      studentId, points: coupon.requiredPoints, reason: `Redeemed coupon: ${coupon.title}`, referenceId: couponId
    }, tx);
    if (!wallet) throw new AppError("Not enough points to redeem this coupon", 400);
    return tx.studentCoupon.create({
      data: { studentId, couponId, code: `CRW-${randomUUID().toUpperCase()}`, status: "GENERATED", expiresAt: coupon.expiryDate }
    });
  });
}

export async function verifyCoupon(input: z.infer<typeof couponVerification>, userId: string, partnerId?: string) {
  return prisma.$transaction(async (tx) => {
    const initial = await tx.studentCoupon.findUnique({ where: { code: input.code } });
    if (!initial) throw new AppError("Coupon code is invalid", 404);
    await tx.$queryRaw`SELECT "id" FROM "Coupon" WHERE "id" = ${initial.couponId} FOR UPDATE`;
    const item = await tx.studentCoupon.findUniqueOrThrow({ where: { id: initial.id }, include: { coupon: true, redemption: true } });
    const coupon = item.coupon;
    if (partnerId && coupon.partnerId !== partnerId) throw new AppError("This coupon belongs to another partner", 403);
    if (item.redemption) return item.redemption;
    const now = new Date();
    if (item.status !== "GENERATED" || (item.expiresAt && item.expiresAt <= now) ||
        coupon.status !== "ACTIVE" || coupon.expiryDate <= now || coupon.redeemedCount >= coupon.usageLimit) {
      throw new AppError("Coupon is no longer available", 409);
    }
    if (Number(coupon.minBillAmount) > (input.billAmount ?? 0)) {
      throw new AppError("Bill amount is below the minimum for this coupon", 422);
    }
    const redemption = await tx.couponRedemption.create({
      data: {
        studentCouponId: item.id, couponId: coupon.id, studentId: item.studentId, partnerId: coupon.partnerId,
        code: item.code, verifiedBy: userId, billAmount: input.billAmount, pointsSpent: coupon.requiredPoints, notes: input.notes
      }
    });
    await tx.studentCoupon.update({ where: { id: item.id }, data: { status: "REDEEMED", redeemedAt: now } });
    await tx.coupon.update({ where: { id: coupon.id }, data: { redeemedCount: { increment: 1 } } });
    return redemption;
  });
}
