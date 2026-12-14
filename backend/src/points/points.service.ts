import { prisma } from "../lib/prisma";
import type { Prisma } from "@prisma/client";

type AwardPointsInput = {
  studentId: string;
  points: number;
  reason: string;
  referenceId?: string;
};

type RedeemPointsInput = {
  studentId: string;
  points: number;
  reason: string;
  referenceId?: string;
};

export async function awardPoints(input: AwardPointsInput, tx?: Prisma.TransactionClient): Promise<Prisma.PointsWalletGetPayload<object> | null> {
  if (!tx) return prisma.$transaction((client) => awardPoints(input, client));
  if (input.points <= 0) {
    return null;
  }

  const wallet = await tx.pointsWallet.upsert({
    where: { studentId: input.studentId },
    update: {
      currentBalance: { increment: input.points },
      totalEarned: { increment: input.points }
    },
    create: {
      studentId: input.studentId,
      currentBalance: input.points,
      totalEarned: input.points
    }
  });

  await tx.pointsTransaction.create({
    data: {
      walletId: wallet.id,
      studentId: input.studentId,
      type: "EARNED",
      points: input.points,
      reason: input.reason,
      referenceId: input.referenceId
    }
  });

  return wallet;
}

export async function redeemPoints(input: RedeemPointsInput, tx: Prisma.TransactionClient) {
  const claim = await tx.pointsWallet.updateMany({
    where: { studentId: input.studentId, currentBalance: { gte: input.points } },
    data: {
      currentBalance: { decrement: input.points },
      totalRedeemed: { increment: input.points }
    }
  });

  if (!claim.count) return null;
  const updatedWallet = await tx.pointsWallet.findUniqueOrThrow({ where: { studentId: input.studentId } });
  await tx.pointsTransaction.create({
    data: {
      walletId: updatedWallet.id,
      studentId: input.studentId,
      type: "REDEEMED",
      points: -input.points,
      reason: input.reason,
      referenceId: input.referenceId
    }
  });

  return updatedWallet;
}
