import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../lib/async-handler";
import { sendSuccess } from "../lib/api-response";
import { authenticate } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { runAiFeature } from "./ai.service";

const router = Router();

const promptSchema = z.object({
  prompt: z.string().trim().min(3).max(4000)
});

router.use(authenticate);

router.post(
  "/portfolio-description",
  validateBody(promptSchema),
  asyncHandler(async (req, res) => {
    const result = await runAiFeature("portfolio-description", req.body.prompt, req.auth!.userId);
    sendSuccess(res, result);
  })
);

router.post(
  "/report-summary",
  validateBody(promptSchema),
  asyncHandler(async (req, res) => {
    const result = await runAiFeature("report-summary", req.body.prompt, req.auth!.userId);
    sendSuccess(res, result);
  })
);

router.post(
  "/task-helper",
  validateBody(promptSchema),
  asyncHandler(async (req, res) => {
    const result = await runAiFeature("task-helper", req.body.prompt, req.auth!.userId);
    sendSuccess(res, result);
  })
);

router.post(
  "/project-breakdown",
  validateBody(promptSchema),
  asyncHandler(async (req, res) => {
    const result = await runAiFeature("project-breakdown", req.body.prompt, req.auth!.userId);
    sendSuccess(res, result);
  })
);

export { router as aiRouter };
