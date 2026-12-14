import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/app-error";

type HitBucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, HitBucket>();

export function rateLimit(options: { windowMs: number; max: number; keyPrefix?: string }) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const key = `${options.keyPrefix ?? "global"}:${ip}`;
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      buckets.set(key, {
        count: 1,
        resetAt: now + options.windowMs
      });
      return next();
    }

    existing.count += 1;

    if (existing.count > options.max) {
      return next(new AppError("Too many requests. Please try again later.", 429));
    }

    return next();
  };
}
