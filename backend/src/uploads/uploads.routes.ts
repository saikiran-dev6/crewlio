import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../lib/async-handler";
import { sendCreated, sendSuccess } from "../lib/api-response";
import { prisma } from "../lib/prisma";
import { authenticate } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { AppError } from "../lib/app-error";
import { env } from "../config/env";

const router = Router();
const uploadRoot = path.resolve(env.UPLOAD_DIR);
const acceptedFiles = { "application/pdf": "%PDF-", "image/png": "89504e470d0a1a0a", "image/jpeg": "ffd8ff" };

const uploadSchema = z.object({
  originalName: z.string().trim().min(1).max(180),
  mimeType: z.enum(["application/pdf", "image/png", "image/jpeg"]),
  purpose: z.enum(["TASK_SUBMISSION", "PROJECT_REFERENCE", "GENERAL"]).default("GENERAL"),
  base64Data: z.string().min(4).max(1_400_000).regex(/^[A-Za-z0-9+/]+={0,2}$/)
});

router.use(authenticate);

router.post(
  "/",
  validateBody(uploadSchema),
  asyncHandler(async (req, res) => {
    await mkdir(uploadRoot, { recursive: true });

    const id = randomUUID();
    const storedName = id;
    const localPath = path.join(uploadRoot, id);
    const buffer = Buffer.from(req.body.base64Data, "base64");
    const mimeType = req.body.mimeType as keyof typeof acceptedFiles;
    const signature = mimeType === "application/pdf"
      ? buffer.subarray(0, 5).toString("ascii")
      : buffer.subarray(0, mimeType === "image/png" ? 8 : 3).toString("hex");
    if (buffer.length > 1_048_576 || signature !== acceptedFiles[mimeType]) {
      throw new AppError("Upload a PDF, PNG, or JPEG up to 1 MB", 422);
    }

    await writeFile(localPath, buffer, { flag: "wx" });

    const upload = await prisma.fileUpload.create({
      data: {
        id,
        userId: req.auth!.userId,
        originalName: req.body.originalName,
        storedName,
        mimeType: req.body.mimeType,
        sizeBytes: buffer.byteLength,
        localPath,
        publicUrl: `/file-uploads/${id}/download`,
        purpose: req.body.purpose
      }
    });

    sendCreated(res, { id: upload.id, originalName: upload.originalName, url: upload.publicUrl }, "File uploaded");
  })
);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const uploads = await prisma.fileUpload.findMany({
      where: { userId: req.auth!.userId },
      orderBy: { createdAt: "desc" },
      select: { id: true, originalName: true, mimeType: true, sizeBytes: true, publicUrl: true, purpose: true, createdAt: true }
    });

    sendSuccess(res, uploads);
  })
);

router.get("/:id/download", asyncHandler(async (req, res) => {
  const file = await prisma.fileUpload.findUnique({ where: { id: req.params.id } });
  if (!file || !(await canDownload(req.auth!, file))) throw new AppError("File not found", 404);
  const name = file.originalName.replace(/[\\/\r\n]/g, "_");
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Security-Policy", "sandbox");
  res.download(path.basename(file.storedName), name, { root: uploadRoot });
}));

async function canDownload(
  auth: { userId: string; role: string },
  file: { userId: string | null; publicUrl: string; purpose: string }
) {
  if (file.userId === auth.userId || auth.role === "ADMIN") return true;
  if (auth.role === "DEVELOPER") {
    if (file.purpose === "TASK_SUBMISSION") return Boolean(await prisma.taskSubmission.findFirst({
      where: { fileUrl: file.publicUrl, task: { assignedDeveloper: { userId: auth.userId } } }, select: { id: true }
    }));
    if (file.purpose === "PROJECT_REFERENCE") return Boolean(await prisma.project.findFirst({
      where: { referenceLinks: { has: file.publicUrl }, developer: { userId: auth.userId } }, select: { id: true }
    }));
  }
  return false;
}

export async function requireOwnedAttachment(url: string, ownerId: string, purpose: string) {
  if (!/^\/file-uploads\/[0-9a-f-]{36}\/download$/.test(url)) throw new AppError("Invalid attachment", 422);
  if (!await prisma.fileUpload.findFirst({ where: { publicUrl: url, userId: ownerId, purpose }, select: { id: true } })) {
    throw new AppError("Attachment does not belong to this account", 422);
  }
}

export { router as uploadsRouter };
