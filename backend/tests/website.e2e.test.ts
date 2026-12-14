import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

const base = process.env.CREWLIO_E2E_URL;
type Session = { token: string; refreshToken: string; user: { id: string; role: string; status: string } };

test("database-backed website journeys", { skip: !base, timeout: 180_000 }, async (t) => {
  const suffix = randomUUID().slice(0, 8);
  const password = "Crewlio@123";
  async function call<T = any>(path: string, status = 200, options: { token?: string; body?: unknown; method?: string } = {}): Promise<T> {
    const response = await fetch(new URL(path, base), {
      method: options.method ?? (options.body ? "POST" : "GET"),
      headers: {
        "Content-Type": "application/json",
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {})
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: AbortSignal.timeout(10_000)
    });
    const raw = await response.text();
    assert.equal(response.status, status, `${options.method ?? "request"} ${path}: ${raw.slice(0, 300)}`);
    if (!response.headers.get("content-type")?.includes("application/json")) return raw as T;
    assert.doesNotMatch(raw, /"(passwordHash|tokenHash)"\s*:/);
    return JSON.parse(raw).data as T;
  }
  const login = (role: string, email: string, status = 200, pass = password) =>
    call<Session>(role === "ADMIN" ? "/auth/admin/login" : "/auth/login", status, { body: { email, password: pass, ...(role === "ADMIN" ? {} : { role }) } });
  const signup = (role: string, email: string, profile: unknown, status = 201) =>
    call<Session>("/auth/register", status, {
      body: { role, email, password, phone: `7${parseInt(suffix, 16).toString().slice(-8).padStart(8, "0")}${role.length % 10}`, fullName: "Crewlio QA", [role.toLowerCase()]: profile }
    });
  const admin = await login("ADMIN", "admin@crewlio.in");
  const client = await login("CLIENT", "client1@crewlio.in");
  const otherClient = await login("CLIENT", "client2@crewlio.in");
  const developer = await login("DEVELOPER", "developer1@crewlio.in");
  const student = await login("STUDENT", "student1@crewlio.in");
  const otherStudent = await login("STUDENT", "student2@crewlio.in");
  const partner = await login("PARTNER", "partner1@crewlio.in");
  const otherPartner = await login("PARTNER", "partner2@crewlio.in");
  const auth = (session: Session) => ({ token: session.token });
  const post = <T = any>(path: string, session: Session, body: unknown = {}, status = 201, method = "POST") =>
    call<T>(path, status, { ...auth(session), body, method });

  await t.test("role registration, approval, and session boundaries", async () => {
    const email = `developer-${suffix}@example.test`;
    const newcomer = await signup("DEVELOPER", email, { brandName: "QA Studio" });
    assert.equal(newcomer.user.status, "PENDING");
    assert.equal(newcomer.token, undefined);
    await login("DEVELOPER", email, 403);
    await post(`/admin/users/${newcomer.user.id}/status`, admin, { status: "APPROVED" }, 200, "PUT");
    const approved = await login("DEVELOPER", email);
    await login("CLIENT", email, 403);
    await signup("ADMIN", `admin-${suffix}@example.test`, {}, 422);
    await post("/auth/admin/register", student, {}, 403);
    await call("/auth/logout", 200, { body: { refreshToken: approved.refreshToken } });
    await call("/auth/refresh", 401, { body: { refreshToken: approved.refreshToken } });
    await call("/auth/me", 401, auth(approved));
  });

  await t.test("client request through delivery, revision, acceptance, and single release", async () => {
    const studentProfile = await call("/students/me", 200, auth(student));
    const developerProfile = await call("/developers/me", 200, auth(developer));
    const proof = Buffer.from("%PDF-1.4\n%%EOF\n").toString("base64");
    const reference = await post("/file-uploads", client, {
      originalName: "reference.pdf", mimeType: "application/pdf", base64Data: proof, purpose: "PROJECT_REFERENCE"
    });
    const project = await post("/clients/projects", client, {
      title: `QA delivery ${suffix}`, clientContact: "9000000000", serviceType: "Web design",
      budget: 1000, requirements: "Build a tested project page.", referenceLinks: [reference.url]
    });
    await call(reference.url, 401);
    await call(reference.url, 404, auth(otherClient));
    await call(reference.url, 404, auth(developer));
    await call(`/projects/${project.id}`, 404, auth(otherClient));
    await post(`/projects/${project.id}/assign`, client, { developerId: developerProfile.id }, 403);
    await post(`/projects/${project.id}/assign`, admin, { developerId: developerProfile.id }, 200);
    assert.match(await call<string>(reference.url, 200, auth(developer)), /^%PDF-/);
    const task = await post(`/developers/projects/${project.id}/tasks`, developer, {
      title: "Build project page", description: "Complete the page and attach proof.", skillType: "Web design",
      assignedStudentId: studentProfile.id, pointsReward: 20, cashRewardAmount: 50
    });
    await call(`/tasks/${task.id}`, 404, auth(otherStudent));
    const attachment = await post("/file-uploads", student, {
      originalName: "proof.pdf", mimeType: "application/pdf", base64Data: proof, purpose: "TASK_SUBMISSION"
    });
    const work = { submissionLink: "https://example.test/proof", fileUrl: attachment.url };
    await post(`/students/tasks/${task.id}/submit`, otherStudent, work, 404);
    await post(`/students/tasks/${task.id}/submit`, student, {}, 422);
    await post(`/students/tasks/${task.id}/submit`, student, { fileUrl: attachment.url });
    await post(`/students/tasks/${task.id}/submit`, student, work, 409);
    assert.match(await call<string>(attachment.url, 200, auth(developer)), /^%PDF-/);
    await post(`/developers/tasks/${task.id}/review`, developer, { status: "NEEDS_CORRECTION", feedback: "Correct the labels." });
    await post(`/students/tasks/${task.id}/submit`, student, work);
    const walletBefore = await call("/students/points", 200, auth(student));
    const approval = { status: "APPROVED", feedback: "Ready for delivery.", addToPortfolio: true };
    await post(`/developers/tasks/${task.id}/review`, developer, approval);
    await post(`/developers/tasks/${task.id}/review`, developer, approval, 409);
    const walletAfter = await call("/students/points", 200, auth(student));
    assert.equal(walletAfter.currentBalance, walletBefore.currentBalance + 20);
    const portfolio = await call("/students/portfolio", 200, auth(student));
    assert.ok(portfolio.items.some((item: any) => item.taskId === task.id && item.verifiedBadge));
    const payment = await post("/admin/payments", admin, { projectId: project.id, totalAmount: 1000 });
    await post(`/admin/payments/${payment.id}/release`, admin, {}, 409);
    const delivery = { url: "https://example.test/delivery" };
    await post(`/projects/${project.id}/deliver`, developer, delivery, 200);
    await post(`/clients/projects/${project.id}/feedback`, client, { message: "Please update the address.", requestRevision: true }, 200);
    await post(`/projects/${project.id}/accept`, client, {}, 409);
    await post(`/projects/${project.id}/deliver`, developer, delivery, 200);
    await post(`/projects/${project.id}/accept`, otherClient, {}, 403);
    await post(`/projects/${project.id}/accept`, client, {}, 200);
    const before = await call("/students/earnings", 200, auth(student));
    await Promise.all([0, 1].map(() => post(`/admin/payments/${payment.id}/release`, admin, {}, 200)));
    const after = await call("/students/earnings", 200, auth(student));
    assert.equal(after.releasedCashRewards - before.releasedCashRewards, 50);
    const projects = await call("/clients/projects", 200, auth(client));
    assert.deepEqual(projects.find((item: any) => item.id === project.id).events.map((event: any) => event.type),
      ["ACCEPTED", "DELIVERED", "REVISION_REQUESTED", "DELIVERED", "ASSIGNED"]);
    const history = await call("/clients/payments", 200, auth(client));
    assert.ok(history.some((item: any) => item.id === payment.id));
  });

  await t.test("coupon issuance and verification are transactional across both portals", async () => {
    const offer = await post("/partners/offers", partner, {
      title: `QA offer ${suffix}`, category: "Cafe", discountType: "AMOUNT", discountValue: 50,
      requiredPoints: 5, minBillAmount: 100, usageLimit: 1, expiryDate: new Date(Date.now() + 86_400_000)
    });
    await post(`/admin/coupons/${offer.id}/status`, admin, { status: "ACTIVE" }, 200, "PUT");
    const before = await call("/students/points", 200, auth(student));
    const codes = await Promise.all([0, 1].map(() => post(`/coupons/${offer.id}/redeem`, student)));
    assert.equal(codes[0].code, codes[1].code);
    await post(`/coupons/${offer.id}/redeem`, otherStudent, {}, 409);
    await post("/partners/verify-coupon", otherPartner, { code: codes[0].code, billAmount: 120 }, 403);
    await post("/partners/verify-coupon", partner, { code: codes[0].code, billAmount: 99 }, 422);
    const verification = await Promise.all([0, 1].map(() => post("/partners/verify-coupon", partner, { code: codes[0].code, billAmount: 120 })));
    assert.equal(verification[0].id, verification[1].id);
    const after = await call("/students/points", 200, auth(student));
    assert.equal(after.currentBalance, before.currentBalance - 5);
    const savedCodes = await call("/students/coupons", 200, auth(student));
    assert.ok(savedCodes.some((item: any) => item.id === codes[0].id && item.status === "REDEEMED"));
  });

  await t.test("skills, class attendance, weekly reports, and support persist", async () => {
    const profile = await call("/students/me", 200, auth(student));
    const skills = await call("/students/skills", 200, auth(student));
    await post("/students/skills", student, { skillIds: [skills.allSkills[0].id] }, 200);
    const roadmap = await call("/students/roadmap", 200, auth(student));
    assert.ok(roadmap.roadmap.length);
    const date = new Date(Date.now() + 86_400_000).toISOString();
    const room = await post("/developers/night-classes", developer, {
      title: `QA class ${suffix}`, topic: "Design", date, startTime: "21:00", endTime: "22:00", meetingLink: "https://example.test/meet"
    });
    await post(`/developers/night-classes/${room.id}/attendance`, developer, { studentId: profile.id, attended: true }, 200, "PUT");
    assert.ok((await call("/students/night-classes", 200, auth(student))).some((item: any) => item.id === room.id && item.attendances[0].attended));
    const report = await post("/students/reports/weekly", student, {
      weekStartDate: new Date().toISOString(), weekEndDate: date, learned: "Learned the project flow.",
      assignedTask: "Build a page.", completedTask: "Built the page.", nextWeekGoal: "Improve the design."
    });
    await post(`/admin/reports/student/${report.id}`, admin, {}, 200, "PATCH");
    assert.ok((await call("/students/reports", 200, auth(student))).some((item: any) => item.id === report.id && item.status === "REVIEWED"));
    const ticket = await post("/complaints", partner, { subject: "QA question", description: "Please test support follow-up." });
    await post(`/admin/complaints/${ticket.id}`, admin, { status: "RESOLVED", adminRemarks: "Answered" }, 200, "PATCH");
    assert.ok((await call("/complaints", 200, auth(partner))).some((item: any) => item.id === ticket.id && item.status === "RESOLVED"));
    const draft = await post("/ai/task-helper", student, { prompt: "Plan a test page." }, 200);
    assert.ok(draft.output && draft.editable);
  });
});
