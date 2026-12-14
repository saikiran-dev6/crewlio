import { Router, type Request, type Response } from "express";
import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { createHash, randomBytes } from "crypto";
import {
  BTechYear,
  LanguagePreference,
  Prisma,
  SkillLevel,
  UserRole,
  UserStatus
} from "@prisma/client";
import { z } from "zod";
import { env } from "../config/env";
import { asyncHandler } from "../lib/async-handler";
import { AppError } from "../lib/app-error";
import { sendCreated, sendSuccess } from "../lib/api-response";
import { prisma } from "../lib/prisma";
import { authenticate, requireRole } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { rateLimit } from "../middleware/rate-limit.middleware";

const router = Router();

const accountSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string({ required_error: "Phone number is required" }).trim().min(8, "Enter a phone number with at least 8 characters"),
  password: z.string().min(8).refine((value) => Buffer.byteLength(value) <= 72, "Password must be at most 72 bytes")
});

const publicRoles = z.enum([UserRole.STUDENT, UserRole.DEVELOPER, UserRole.CLIENT, UserRole.PARTNER]);

const registerSchema = accountSchema.extend({
  role: publicRoles,
  preferredLanguage: z.nativeEnum(LanguagePreference).default(LanguagePreference.ENGLISH),
  student: z
    .object({
      collegeName: z.string().min(2),
      branch: z.string().min(2),
      btechYear: z.nativeEnum(BTechYear),
      locationState: z.string().min(2),
      skillLevel: z.nativeEnum(SkillLevel).default(SkillLevel.BEGINNER),
      skillsInterested: z.array(z.string()).default([]),
      githubLink: z.string().url().optional(),
      linkedInLink: z.string().url().optional(),
      portfolioLink: z.string().url().optional(),
      upiId: z.string().optional()
    })
    .optional(),
  developer: z
    .object({
      brandName: z.string().min(2),
      instagramLink: z.string().url().optional(),
      youtubeLink: z.string().url().optional(),
      websiteLink: z.string().url().optional(),
      whatsappContact: z.string().optional(),
      services: z.array(z.string()).default([]),
      experienceYears: z.number().int().nonnegative().default(0),
      portfolioLinks: z.array(z.string()).default([]),
      availableTeachingTime: z.string().optional(),
      mentorCapacity: z.number().int().positive().default(10),
      upiId: z.string().optional()
    })
    .optional(),
  client: z
    .object({
      businessName: z.string().min(2),
      ownerName: z.string().optional(),
      contactPhone: z.string().optional(),
      location: z.string().optional(),
      requirementsNote: z.string().optional()
    })
    .optional(),
  partner: z
    .object({
      businessName: z.string().min(2),
      ownerName: z.string().min(2),
      location: z.string().min(2),
      category: z.string().min(2),
      offerDetails: z.string().optional(),
      gstPlaceholder: z.string().optional()
    })
    .optional()
});

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
  role: publicRoles.optional()
});

const adminLoginSchema = loginSchema.omit({ role: true });

const refreshSchema = z.object({
  refreshToken: z.string().min(32)
});

router.use("/login", rateLimit({ windowMs: 60_000, max: env.NODE_ENV === "test" ? 100 : 12, keyPrefix: "login" }));
router.use("/admin/login", rateLimit({ windowMs: 60_000, max: 12, keyPrefix: "admin-login" }));
router.use("/register", rateLimit({ windowMs: 60_000, max: 10, keyPrefix: "register" }));
router.use("/password/forgot", rateLimit({ windowMs: 60_000, max: 5, keyPrefix: "reset-request" }));
router.use("/password/reset", rateLimit({ windowMs: 60_000, max: 10, keyPrefix: "reset-submit" }));

const resetMarker = "reset:";

router.post("/password/forgot", validateBody(z.object({
  email: accountSchema.shape.email, role: z.nativeEnum(UserRole)
})), asyncHandler(async (req, res) => {
  if (!env.RESET_MAIL_WEBHOOK_URL || !env.RESET_MAIL_WEBHOOK_TOKEN || !env.PUBLIC_WEB_URL) {
    throw new AppError("Password recovery is unavailable. Contact Crewlio support.", 503);
  }
  const user = await prisma.user.findFirst({
    where: { email: req.body.email, role: req.body.role, status: "APPROVED" },
    select: { id: true, email: true, role: true }
  });
  if (user) {
    const token = randomBytes(48).toString("hex");
    const tokenHash = resetMarker + hashToken(token);
    await prisma.refreshToken.create({ data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + 1_800_000) } });
    const url = new URL(`/${user.role.toLowerCase()}/reset`, env.PUBLIC_WEB_URL);
    url.hash = new URLSearchParams({ token }).toString();
    try {
      const response = await fetch(env.RESET_MAIL_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.RESET_MAIL_WEBHOOK_TOKEN}` },
        body: JSON.stringify({ to: user.email, template: "crewlio-password-reset", resetUrl: url.href }),
        signal: AbortSignal.timeout(5_000)
      });
      if (!response.ok) throw new Error("Mail webhook failed");
    } catch {
      await prisma.refreshToken.deleteMany({ where: { tokenHash } });
      console.error("Crewlio password reset email could not be queued.");
    }
  }
  sendSuccess(res, { received: true }, "If that account exists, a reset link will be sent.");
}));

router.post("/password/reset", validateBody(z.object({
  token: z.string().regex(/^[a-f0-9]{96}$/), password: accountSchema.shape.password, role: z.nativeEnum(UserRole)
})), asyncHandler(async (req, res) => {
  const tokenHash = resetMarker + hashToken(req.body.token);
  const user = await prisma.refreshToken.findFirst({
    where: { tokenHash, revokedAt: null, expiresAt: { gt: new Date() }, user: { role: req.body.role, status: "APPROVED" } },
    select: { userId: true }
  });
  if (!user) throw new AppError("This reset link is invalid or expired", 422);
  const passwordHash = await bcrypt.hash(req.body.password, 12);
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${user.userId} FOR UPDATE`;
    const claimed = await tx.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null, expiresAt: { gt: new Date() } }, data: { revokedAt: new Date() }
    });
    if (!claimed.count) throw new AppError("This reset link is invalid or expired", 422);
    await tx.user.update({ where: { id: user.userId }, data: { passwordHash } });
    await tx.refreshToken.updateMany({ where: { userId: user.userId, revokedAt: null }, data: { revokedAt: new Date() } });
  });
  sendSuccess(res, { changed: true }, "Password changed");
}));

function initialStatusForRole(role: UserRole) {
  if (role === UserRole.DEVELOPER || role === UserRole.PARTNER) {
    return UserStatus.PENDING;
  }

  return UserStatus.APPROVED;
}

function signToken(userId: string, sessionId: string) {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"]
  };

  return jwt.sign({ userId, sessionId }, env.JWT_SECRET, options);
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function createRefreshToken(userId: string, db: Prisma.TransactionClient = prisma) {
  const refreshToken = randomBytes(48).toString("hex");
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  const session = await db.refreshToken.create({
    data: {
      userId,
      tokenHash: hashToken(refreshToken),
      expiresAt
    }
  });

  return {
    refreshToken,
    expiresAt,
    sessionId: session.id
  };
}

function publicUser(user: {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  preferredLanguage: LanguagePreference;
}) {
  const { id, fullName, email, phone, role, status, preferredLanguage } = user;
  return { id, fullName, email, phone, role, status, preferredLanguage };
}

router.post(
  "/register",
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof registerSchema>;
    const existing = await prisma.user.findUnique({ where: { email: body.email } });

    if (existing) {
      throw new AppError("Email is already registered", 409);
    }

    const passwordHash = await bcrypt.hash(body.password, 12);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          fullName: body.fullName,
          email: body.email,
          phone: body.phone,
          passwordHash,
          role: body.role,
          status: initialStatusForRole(body.role),
          preferredLanguage: body.preferredLanguage
        }
      });

      if (body.role === UserRole.STUDENT) {
        if (!body.student) {
          throw new AppError("Student profile details are required", 422);
        }

        const student = await tx.studentProfile.create({
          data: {
            userId: createdUser.id,
            collegeName: body.student.collegeName,
            branch: body.student.branch,
            btechYear: body.student.btechYear,
            locationState: body.student.locationState,
            skillLevel: body.student.skillLevel,
            githubLink: body.student.githubLink,
            linkedInLink: body.student.linkedInLink,
            portfolioLink: body.student.portfolioLink,
            upiId: body.student.upiId
          }
        });

        await tx.portfolio.create({
          data: {
            studentId: student.id,
            aboutMe: `${body.fullName} is building a real-project portfolio with Crewlio.`,
            collegeDetails: body.student.collegeName,
            btechYear: body.student.btechYear,
            branch: body.student.branch,
            githubLink: body.student.githubLink,
            linkedInLink: body.student.linkedInLink,
            completionPercentage: 20
          }
        });

        await tx.pointsWallet.create({
          data: {
            studentId: student.id
          }
        });

        for (const skillName of body.student.skillsInterested) {
          const skill = await tx.skill.upsert({
            where: { name: skillName },
            update: {},
            create: {
              name: skillName,
              category: "Student interest",
              description: `${skillName} learning path`
            }
          });

          await tx.studentSkill.create({
            data: {
              studentId: student.id,
              skillId: skill.id
            }
          });
        }
      }

      if (body.role === UserRole.DEVELOPER) {
        if (!body.developer) {
          throw new AppError("Developer profile details are required", 422);
        }

        await tx.developerProfile.create({
          data: {
            userId: createdUser.id,
            brandName: body.developer.brandName,
            instagramLink: body.developer.instagramLink,
            youtubeLink: body.developer.youtubeLink,
            websiteLink: body.developer.websiteLink,
            whatsappContact: body.developer.whatsappContact,
            services: body.developer.services,
            experienceYears: body.developer.experienceYears,
            portfolioLinks: body.developer.portfolioLinks,
            availableTeachingTime: body.developer.availableTeachingTime,
            mentorCapacity: body.developer.mentorCapacity,
            upiId: body.developer.upiId,
            verificationStatus: UserStatus.PENDING
          }
        });
      }

      if (body.role === UserRole.CLIENT) {
        if (!body.client) {
          throw new AppError("Client profile details are required", 422);
        }

        await tx.clientProfile.create({
          data: {
            userId: createdUser.id,
            businessName: body.client.businessName,
            ownerName: body.client.ownerName,
            contactPhone: body.client.contactPhone,
            location: body.client.location,
            requirementsNote: body.client.requirementsNote
          }
        });
      }

      if (body.role === UserRole.PARTNER) {
        if (!body.partner) {
          throw new AppError("Partner profile details are required", 422);
        }

        await tx.partnerProfile.create({
          data: {
            userId: createdUser.id,
            businessName: body.partner.businessName,
            ownerName: body.partner.ownerName,
            location: body.partner.location,
            category: body.partner.category,
            offerDetails: body.partner.offerDetails,
            gstPlaceholder: body.partner.gstPlaceholder,
            status: UserStatus.PENDING
          }
        });
      }

      return createdUser;
    });

    if (user.status === UserStatus.PENDING) {
      sendCreated(res, { user: publicUser(user) }, "Registration submitted for admin approval");
      return;
    }

    const refresh = await createRefreshToken(user.id);

    sendCreated(
      res,
      {
        token: signToken(user.id, refresh.sessionId),
        refreshToken: refresh.refreshToken,
        refreshTokenExpiresAt: refresh.expiresAt,
        user: publicUser(user)
      },
      "Registration successful"
    );
  })
);

async function signIn(req: Request, res: Response, expectedRole?: UserRole) {
  const { email, password } = req.body as z.infer<typeof loginSchema>;
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError("Invalid email or password", 401);
  }

  if (expectedRole ? user.role !== expectedRole : user.role === UserRole.ADMIN) {
    throw new AppError("This account belongs to a different portal. Choose its role and sign in there.", 403);
  }

  if (user.status === UserStatus.PENDING) {
    throw new AppError("Your account is awaiting admin approval", 403);
  }

  if (user.status !== UserStatus.APPROVED) {
    throw new AppError("Your account is not allowed to access Crewlio", 403);
  }

  const refresh = await createRefreshToken(user.id);
  sendSuccess(res, {
    token: signToken(user.id, refresh.sessionId),
    refreshToken: refresh.refreshToken,
    refreshTokenExpiresAt: refresh.expiresAt,
    user: publicUser(user)
  });
}

router.post(
  "/login",
  validateBody(loginSchema),
  asyncHandler((req, res) => signIn(req, res, req.body.role))
);

router.post(
  "/admin/login",
  validateBody(adminLoginSchema),
  asyncHandler((req, res) => signIn(req, res, UserRole.ADMIN))
);

router.post(
  "/admin/register",
  authenticate,
  requireRole(UserRole.ADMIN),
  validateBody(accountSchema),
  asyncHandler(async (req, res) => {
    const { password, ...account } = req.body as z.infer<typeof accountSchema>;
    const passwordHash = await bcrypt.hash(password, 12);
    try {
      const user = await prisma.$transaction(async (tx) => {
        const admin = await tx.user.create({
          data: { ...account, passwordHash, role: UserRole.ADMIN, status: UserStatus.APPROVED }
        });
        await tx.adminAuditLog.create({
          data: {
            actorId: req.auth!.userId,
            action: "ADMIN_ACCOUNT_CREATED",
            entity: "User",
            entityId: admin.id,
            ipAddress: req.ip
          }
        });
        return admin;
      });
      sendCreated(res, publicUser(user), "Admin account created");
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new AppError("Email is already registered", 409);
      }
      throw error;
    }
  })
);

router.post(
  "/refresh",
  validateBody(refreshSchema),
  asyncHandler(async (req, res) => {
    const tokenHash = hashToken(req.body.refreshToken);
    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true }
    });

    if (!stored || stored.revokedAt || stored.expiresAt <= new Date()) {
      throw new AppError("Invalid refresh token", 401);
    }

    if (stored.user.status !== UserStatus.APPROVED) {
      throw new AppError("Your account is not allowed to access Crewlio", 403);
    }

    const refresh = await prisma.$transaction(async (tx) => {
      const revoked = await tx.refreshToken.updateMany({
        where: { id: stored.id, revokedAt: null, expiresAt: { gt: new Date() } },
        data: { revokedAt: new Date() }
      });
      if (!revoked.count) throw new AppError("Invalid refresh token", 401);
      return createRefreshToken(stored.userId, tx);
    });

    sendSuccess(res, {
      token: signToken(stored.userId, refresh.sessionId),
      refreshToken: refresh.refreshToken,
      refreshTokenExpiresAt: refresh.expiresAt,
      user: publicUser(stored.user)
    });
  })
);

router.post(
  "/logout",
  validateBody(refreshSchema),
  asyncHandler(async (req, res) => {
    await prisma.refreshToken.updateMany({
      where: { tokenHash: hashToken(req.body.refreshToken), revokedAt: null },
      data: { revokedAt: new Date() }
    });

    sendSuccess(res, { loggedOut: true }, "Logged out");
  })
);

router.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.auth!.userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        preferredLanguage: true,
        studentProfile: true,
        developerProfile: true,
        clientProfile: true,
        partnerProfile: true
      }
    });

    if (!user) {
      throw new AppError("User not found", 404);
    }

    sendSuccess(res, user);
  })
);

export { router as authRouter };
