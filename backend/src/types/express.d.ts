import type { UserRole, UserStatus } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        role: UserRole;
        status: UserStatus;
      };
    }
  }
}

export {};
