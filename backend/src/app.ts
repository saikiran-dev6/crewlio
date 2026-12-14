import cors from "cors";
import express from "express";
import morgan from "morgan";
import path from "path";
import { corsOrigins, env } from "./config/env";
import { adminRouter } from "./admin/admin.routes";
import { aiRouter } from "./ai/ai.routes";
import { authRouter } from "./auth/auth.routes";
import { clientsRouter } from "./clients/clients.routes";
import { complaintsRouter } from "./complaints/complaints.routes";
import { couponsRouter } from "./coupons/coupons.routes";
import { developersRouter } from "./developers/developers.routes";
import { nightClassesRouter } from "./night-classes/night-classes.routes";
import { notificationsRouter } from "./notifications/notifications.routes";
import { partnersRouter } from "./partners/partners.routes";
import { projectsRouter } from "./projects/projects.routes";
import { handoffsRouter } from "./projects/handoffs.routes";
import { skillsRouter } from "./skills/skills.routes";
import { studentsRouter } from "./students/students.routes";
import { tasksRouter } from "./tasks/tasks.routes";
import { uploadsRouter } from "./uploads/uploads.routes";
import { errorMiddleware, notFound } from "./middleware/error.middleware";
import { rateLimit } from "./middleware/rate-limit.middleware";
import { prisma } from "./lib/prisma";
import { asyncHandler } from "./lib/async-handler";

export const app = express();
app.disable("x-powered-by");
app.set("trust proxy", env.TRUST_PROXY_HOPS || false);
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  next();
});

// Nested Prisma relations can include the full user record.
app.set("json replacer", (key: string, value: unknown) =>
  key === "passwordHash" || key === "tokenHash" ? undefined : value
);

app.use(
  cors({
    origin: corsOrigins,
    credentials: true,
    exposedHeaders: ["Content-Disposition"]
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(morgan("dev"));
if (env.WEB_ROOT) {
  const root = path.resolve(env.WEB_ROOT);
  app.use("/src", express.static(path.join(root, "src")));
  app.get(/^\/(?:index\.html|(?:student|developer|client|partner|admin)\/(?:login|register|dashboard|forgot|reset)\/?)?$/, (_req, res) => {
    res.setHeader("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'");
    res.sendFile(path.join(root, "index.html"));
  });
}
app.use(rateLimit({ windowMs: 60_000, max: env.NODE_ENV === "test" ? 1000 : 180, keyPrefix: "api" }));

app.get("/health", (_req, res) => {
  res.json({
    success: true,
    message: "Crewlio API is healthy",
    data: {
      name: "Crewlio",
      tagline: "Learn. Work. Earn. Enjoy."
    }
  });
});

app.get("/ready", asyncHandler(async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ success: true });
}));

app.use("/auth", authRouter);
app.use("/students", studentsRouter);
app.use("/developers", developersRouter);
app.use("/clients", clientsRouter);
app.use("/skills", skillsRouter);
app.use("/night-classes", nightClassesRouter);
app.use("/projects", handoffsRouter, projectsRouter);
app.use("/tasks", tasksRouter);
app.use("/coupons", couponsRouter);
app.use("/partners", partnersRouter);
app.use("/admin", adminRouter);
app.use("/ai", aiRouter);
app.use("/notifications", notificationsRouter);
app.use("/complaints", complaintsRouter);
app.use("/file-uploads", uploadsRouter);

app.use(notFound);
app.use(errorMiddleware);
