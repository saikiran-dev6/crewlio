import { Prisma, ProjectStatus, TaskStatus } from "@prisma/client";
import { AppError } from "../lib/app-error";

export const approvedTaskStatuses: TaskStatus[] = ["APPROVED", "ADDED_TO_PORTFOLIO", "REWARD_GIVEN"];
export const editableProjectStatuses: ProjectStatus[] = [
  "ASSIGNED_TO_DEVELOPER", "TASKS_CREATED", "IN_PROGRESS", "UNDER_REVIEW", "CLIENT_REVISION"
];

export async function lockProject(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT "id" FROM "Project" WHERE "id" = ${id} FOR UPDATE`;
  const project = await tx.project.findUnique({ where: { id } });
  if (!project) throw new AppError("Project not found", 404);
  return project;
}

export async function recordProjectEvent(
  tx: Prisma.TransactionClient, projectId: string, actorId: string, type: string, message?: string
) {
  await tx.projectEvent.create({ data: { projectId, actorId, type, message } });
}
