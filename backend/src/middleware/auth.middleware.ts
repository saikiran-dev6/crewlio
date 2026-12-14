import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { UserRole } from "@prisma/client";
import { env } from "../config/env";
import { AppError } from "../lib/app-error";
import { prisma } from "../lib/prisma";

type JwtPayload = {
  userId: string;
  sessionId?: string;
};

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    return next(new AppError("Missing bearer token", 401));
  }

  try {
    const token = header.replace("Bearer ", "");
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    if (payload.sessionId || env.NODE_ENV === "production") {
      const session = payload.sessionId && await prisma.refreshToken.findFirst({
        where: { id: payload.sessionId, userId: payload.userId, revokedAt: null, expiresAt: { gt: new Date() } },
        select: { id: true }
      });
      if (!session) return next(new AppError("Session has ended. Sign in again.", 401));
    }
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, role: true, status: true }
    });

    if (!user) {
      return next(new AppError("User not found", 401));
    }

    if (user.status === "PENDING") {
      return next(new AppError("Your account is awaiting admin approval", 403));
    }

    if (user.status !== "APPROVED") {
      return next(new AppError("User is not allowed to access Crewlio", 403));
    }

    req.auth = {
      userId: user.id,
      role: user.role,
      status: user.status
    };

    return next();
  } catch {
    return next(new AppError("Invalid or expired token", 401));
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      return next(new AppError("Authentication required", 401));
    }

    if (!roles.includes(req.auth.role)) {
      return next(new AppError("You do not have permission for this action", 403));
    }

    return next();
  };
}
