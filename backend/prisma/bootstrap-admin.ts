import bcrypt from "bcryptjs";
import { z } from "zod";
import "../src/config/env";
import { prisma } from "../src/lib/prisma";

const input = z.object({
  CREWLIO_ADMIN_EMAIL: z.string().trim().email().toLowerCase(),
  CREWLIO_ADMIN_NAME: z.string().trim().min(2),
  CREWLIO_ADMIN_PHONE: z.string().trim().min(8),
  CREWLIO_ADMIN_PASSWORD: z.string().min(14).refine((value) => Buffer.byteLength(value) <= 72)
});

async function main() {
  const result = input.safeParse(process.env);
  if (!result.success) throw new Error("Supply administrator email, name, phone and a password of 14 to 72 bytes.");
  const account = result.data;
  const passwordHash = await bcrypt.hash(account.CREWLIO_ADMIN_PASSWORD, 12);
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(140012)::text`;
    if (await tx.user.count({ where: { role: "ADMIN" } })) throw new Error("An administrator already exists.");
    await tx.user.create({ data: {
      email: account.CREWLIO_ADMIN_EMAIL,
      fullName: account.CREWLIO_ADMIN_NAME,
      phone: account.CREWLIO_ADMIN_PHONE,
      passwordHash,
      role: "ADMIN",
      status: "APPROVED"
    } });
  });
  console.log("Administrator created.");
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
