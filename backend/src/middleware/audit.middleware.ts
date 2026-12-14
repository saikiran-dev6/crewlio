import type { Request } from "express";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

export async function writeAuditLog(
  req: Request,
  input: {
    action: string;
    entity: string;
    entityId?: string;
    metadata?: Prisma.InputJsonValue;
  }
) {
  await prisma.adminAuditLog.create({
    data: {
      actorId: req.auth?.userId,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId,
      metadata: input.metadata,
      ipAddress: req.ip
    }
  });
}
