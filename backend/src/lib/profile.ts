import { UserRole } from "@prisma/client";
import { AppError } from "./app-error";
import { prisma } from "./prisma";

export async function getStudentProfileOrThrow(userId: string) {
  const profile = await prisma.studentProfile.findUnique({
    where: { userId }
  });

  if (!profile) {
    throw new AppError("Student profile not found", 404);
  }

  return profile;
}

export async function getDeveloperProfileOrThrow(userId: string) {
  const profile = await prisma.developerProfile.findUnique({
    where: { userId }
  });

  if (!profile) {
    throw new AppError("Developer profile not found", 404);
  }

  return profile;
}

export async function getPartnerProfileOrThrow(userId: string) {
  const profile = await prisma.partnerProfile.findUnique({
    where: { userId }
  });

  if (!profile) {
    throw new AppError("Partner profile not found", 404);
  }

  return profile;
}

export async function getClientProfileOrThrow(userId: string) {
  const profile = await prisma.clientProfile.findUnique({
    where: { userId }
  });

  if (!profile) {
    throw new AppError("Client profile not found", 404);
  }

  return profile;
}

export function assertRoleProfile(userRole: UserRole, expectedRole: UserRole) {
  if (userRole !== expectedRole) {
    throw new AppError("Role profile mismatch", 403);
  }
}
