const SESSION_KEY = "crewlio.web.session";
const isLocalDemo = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const API_URL = isLocalDemo && location.port === "5173" ? `${location.protocol}//${location.hostname}:4000` : location.origin;

const demo = {
  developerDashboard: { activeProjects: 2, activeStudents: 4, pendingTaskReviews: 1, earningsSummary: { developerShare: 7000 } },
  clientDashboard: { activeProjects: 1, revisionRequests: 0, payments: [] },
  partnerDashboard: { activeOffers: 2, couponsRedeemedToday: 1, totalStudentVisits: 3, status: "APPROVED" },
  classes: [{ title: "Responsive design lab", topic: "Web development", date: new Date(Date.now() + 86400000).toISOString(), startTime: "21:00", status: "SCHEDULED" }],
  portfolio: { items: [{ title: "Spice Street home page", description: "Responsive home page for a restaurant.", verifiedBadge: true }] },
  wallet: { currentBalance: 420, totalEarned: 540, totalRedeemed: 120 },
  studentCoupons: [{ coupon: { title: "Free cold coffee upgrade" }, code: "CRW-DEMO-00001", status: "GENERATED" }],
  redemptions: [{ coupon: { title: "Free cold coffee upgrade" }, code: "CRW-DEMO-00002", redeemedAt: new Date().toISOString() }],
  reports: { studentReports: [], developerReports: [] },
  earnings: { totalDeveloperShare: 7000, releasedDeveloperShare: 0, pendingDeveloperShare: 7000 },
  studentDashboard: {
    learningProgress: 62,
    portfolioCompletion: 48,
    currentPoints: 420,
    activeTasks: 3,
    pendingReviews: 1,
    certificates: 2
  },
  tasks: [
    {
      id: "demo-task-1",
      title: "Restaurant website home page",
      description: "Build a responsive home page with hero, menu preview, and contact CTA.",
      skillType: "Website Development",
      status: "ASSIGNED",
      pointsReward: 80,
      cashRewardAmount: 500,
      deadline: new Date(Date.now() + 5 * 86400000).toISOString()
    },
    {
      id: "demo-task-2",
      title: "Cafe launch poster",
      description: "Create an Instagram poster for a student cafe launch offer.",
      skillType: "Poster Design",
      status: "SUBMITTED",
      pointsReward: 60,
      cashRewardAmount: 300,
      deadline: new Date(Date.now() + 3 * 86400000).toISOString()
    }
  ],
  coupons: [
    {
      id: "demo-coupon-1",
      title: "Free cold coffee upgrade",
      category: "Cafe",
      requiredPoints: 120,
      discountType: "AMOUNT",
      discountValue: 50,
      partner: { businessName: "Campus Brew" }
    },
    {
      id: "demo-coupon-2",
      title: "Box cricket weekday discount",
      category: "Sports",
      requiredPoints: 180,
      discountType: "PERCENTAGE",
      discountValue: 15,
      partner: { businessName: "Boundary Box Cricket" }
    }
  ],
  adminDashboard: {
    totalStudents: 20,
    activeDevelopers: 5,
    totalClients: 8,
    totalPartners: 8,
    activeProjects: 10,
    pendingTaskReviews: 8,
    sundayReportsSubmitted: 20,
    couponsRedeemed: 5,
    totalPlatformCommission: 7500,
    totalStudentEarnings: 5000,
    totalDeveloperEarnings: 35000
  },
  users: Object.entries(portals).map(([role, portal]) => ({
    id: `demo-user-${role}`,
    fullName: `${portal.label} Demo`,
    email: portal.seed,
    role: role.toUpperCase(),
    status: "APPROVED"
  })),
  projects: [
    {
      id: "demo-project-1",
      title: "Spice Street website project",
      businessName: "Spice Street Restaurant",
      serviceType: "Website Development",
      status: "IN_PROGRESS",
      budget: 10000
    }
  ],
  payments: [
    {
      id: "demo-payment-1",
      totalAmount: 10000,
      developerShare: 7000,
      studentCashShare: 1000,
      platformCommission: 1500,
      paymentStatus: "PAID",
      releaseStatus: "PAID",
      project: { title: "Spice Street website project" }
    }
  ]
};

const state = {
  session: readSession(),
  view: "overview",
  cache: {},
  loading: new Set(),
  notice: "",
  error: ""
};

const app = document.querySelector("#app");

function readSession() {
  try {
    const stored = localStorage.getItem(SESSION_KEY);
    const session = stored ? JSON.parse(stored) : null;
    if (!Object.hasOwn(portals, session?.user?.role?.toLowerCase())) return null;
    if (session?.demo) return isLocalDemo ? session : null;
    return session?.token && session.token !== "demo-token" ? session : null;
  } catch {
    return null;
  }
}

function saveSession(session) {
  state.session = session;
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function clearSession() {
  state.session = null;
  localStorage.removeItem(SESSION_KEY);
}

function openAccountPage(role, page, notice = "") {
  history.replaceState(null, "", accountPath(role, page));
  state.view = "overview";
  state.notice = notice;
  state.error = "";
  resetCache();
  render();
  window.scrollTo(0, 0);
}

function enterDashboard(session) {
  saveSession(session);
  openAccountPage(session.user.role, "dashboard");
}

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(Number(value || 0));
}

function dateText(value) {
  if (!value) return "No date";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(value));
}

function futureDateInput(days = 14) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function roleLabel(role) {
  return String(role || "").toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase());
}

function setNotice(message, type = "success") {
  state.notice = type === "error" ? "" : message;
  state.error = type === "error" ? message : "";
  render();
}

async function request(path, options = {}) {
  const session = options.authenticated === false ? null : state.session;
  if (session?.demo) throw new Error("Sign in to make changes to your account.");
  const response = await fetch(`${API_URL}${path}`, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const payload = await response.json().catch(() => null);
  if (response.status === 401 && session && state.session === session) {
    clearSession();
    openAccountPage(session.user.role, "login", "Your session ended. Please sign in again.");
  }
  if (!response.ok || payload?.success === false) {
    const fieldErrors = Object.values(payload?.errors?.fieldErrors ?? {}).flat();
    throw new Error(fieldErrors[0] ?? payload?.errors?.formErrors?.[0] ?? payload?.message ?? "Request failed");
  }
  return payload?.data;
}

async function loadData(key, path, fallback) {
  const cache = state.cache;
  if (Object.hasOwn(cache, key)) return cache[key];
  const initial = state.session.demo ? fallback : Array.isArray(fallback) ? [] : {};
  cache[key] = initial;
  if (state.session.demo) return initial;
  const loading = state.loading;
  loading.add(key);
  try {
    cache[key] = (await request(path)) ?? initial;
  } catch (error) {
    if (state.cache === cache) {
      state.error = error instanceof TypeError ? "Could not reach Crewlio. Try refreshing." : error.message;
    }
  } finally {
    loading.delete(key);
    if (state.cache === cache && loading.size === 0) render();
  }
}

function resetCache() {
  state.cache = {};
  state.loading = new Set();
}

function render() {
  const route = accountRoute();
  const sessionRole = state.session?.user.role.toLowerCase();
  if (!route) {
    openAccountPage(sessionRole ?? "student", sessionRole ? "dashboard" : "login");
    return;
  }

  if (sessionRole && sessionRole !== route.role) {
    openAccountPage(sessionRole, "dashboard");
    return;
  }
  if (route.page === "dashboard" && !sessionRole) {
    openAccountPage(route.role, "login");
    return;
  }
  if (route.role === "admin" && route.page === "register" && (!sessionRole || state.session.demo)) {
    openAccountPage("admin", sessionRole ? "dashboard" : "login");
    return;
  }
  if (sessionRole && (route.page === "login" || (route.page === "register" && sessionRole !== "admin"))) {
    openAccountPage(sessionRole, "dashboard");
    return;
  }
  if (route.page !== "dashboard") {
    app.innerHTML = renderAccountPage(route, state.notice);
    return;
  }

  const role = state.session.user.role;
  const [view, label] = workspaceView(role, new URLSearchParams(location.search).get("view"));
  state.view = view;
  const title = view === "overview" ? `${roleLabel(role)} Dashboard` : label;
  const content = renderRoleView(role);
  const signOutLabel = state.session.demo ? "Exit preview" : "Sign out";
  document.title = `Crewlio | ${title}`;
  app.innerHTML = `
    <div class="workspace-shell" data-portal="${role.toLowerCase()}">
      ${workspaceSidebar(role, view)}
      <div class="workspace-body">
        <header class="workspace-header">
          <p>${roleLabel(role)} <span aria-hidden="true">/</span> ${label}</p>
          <div class="workspace-account">
            <span>${escapeHtml(state.session.user.fullName)}</span>
            <button type="button" class="workspace-tool" data-action="logout" aria-label="${signOutLabel}" title="${signOutLabel}">${workspaceIcon("logout")}</button>
          </div>
        </header>
        <main class="workspace" id="workspace-main">
          <section class="headline">
            <div class="workspace-title">
              <h1 tabindex="-1">${title}</h1>
              ${state.session.demo ? '<span class="pill amber">Demo preview</span>' : ""}
            </div>
            <div class="button-row">
              ${role === "ADMIN" && view === "users" && !state.session.demo ? '<a class="primary-button" href="/admin/register">Create admin account</a>' : ""}
              <button type="button" class="workspace-tool" data-action="refresh" aria-label="Refresh data" title="Refresh data">${workspaceIcon("refresh")}</button>
            </div>
          </section>
          ${state.notice ? `<div class="notice success" role="status">${escapeHtml(state.notice)}</div>` : ""}
          <div class="notice error" data-workspace-error role="alert" ${state.error ? "" : "hidden"}>${escapeHtml(state.error)}</div>
          ${state.loading.size ? '<p class="workspace-loading" role="status">Loading...</p>' : content}
        </main>
      </div>
    </div>
  `;
}

function renderRoleView(role) {
  if (state.view === "assistant") return renderDraftAssistant(role);
  if (state.view === "profile") return renderRoleProfile(role);
  if (state.view === "alerts") return renderNotifications();
  if (state.view === "support") return renderSupport(role);
  if (role === "STUDENT") return renderStudent();
  if (role === "DEVELOPER") return renderDeveloper();
  if (role === "PARTNER") return renderPartner();
  if (role === "CLIENT") return renderClient();
  if (role === "ADMIN") return renderAdmin();
  return `<div class="card">Unknown role.</div>`;
}

function stat(label, value) {
  return `<article class="workspace-stat"><span class="muted">${label}</span><div class="stat-value">${escapeHtml(value ?? "-")}</div></article>`;
}

function renderStudent() {
  const view = state.view;
  if (view === "overview" || view === "tasks") loadData("studentTasks", "/students/tasks", demo.tasks);
  if (view === "tasks") return studentTasks();
  if (view === "classes") {
    loadData("studentClasses", "/students/night-classes", demo.classes);
    return classesList(state.cache.studentClasses);
  }
  if (view === "learning") return renderLearning();
  if (view === "earnings") return renderStudentEarnings();
  if (view === "report") {
    loadData("studentReports", "/students/reports", []);
    return `<div class="workspace-split">${workspaceList("Report history", state.cache.studentReports, "No reports submitted yet.",
      (report) => rowContent(dateText(report.weekEndDate), report.learned, statusBadge(report.status)))}${studentReport()}</div>`;
  }
  if (view === "portfolio") {
    loadData("portfolio", "/students/portfolio", demo.portfolio);
    const items = state.cache.portfolio.items ?? [];
    return `<div class="workspace-split">
      <div>${workspaceList("Portfolio items", items, "No portfolio items yet.", (item) => rowContent(item.title, item.description, item.verifiedBadge ? '<span class="pill green">Verified</span>' : ""))}
      ${workspaceList("Certificates", state.cache.portfolio.certificates ?? [], "No certificates issued yet.", (item) =>
        rowContent(item.title, item.issuer) + externalLink(item.fileUrl, "Open certificate"))}</div>
      ${studentPortfolio()}
    </div>`;
  }
  if (view === "coupons") return couponsView();

  loadData("studentDashboard", "/students/dashboard", demo.studentDashboard);
  const dashboard = state.cache.studentDashboard;
  return `
    <section class="grid stats">
      ${stat("Learning progress", percentage(dashboard.learningProgress))}
      ${stat("Portfolio completion", percentage(dashboard.portfolioCompletionPercentage ?? dashboard.portfolioCompletion))}
      ${stat("Points balance", dashboard.pointsBalance ?? dashboard.currentPoints)}
      ${stat("Pending tasks", dashboard.pendingTasks ?? dashboard.activeTasks)}
    </section>
    ${workspaceShortcuts("STUDENT", ["tasks", "report", "coupons"])}
    <section class="workspace-panel">${taskList(state.cache.studentTasks.slice(0, 5))}</section>
  `;
}

function percentage(value) {
  return value == null ? null : `${value}%`;
}

function classesList(classes) {
  return workspaceList("Scheduled classes", classes, "No classes scheduled yet.", (item) => {
    const detail = [item.topic, dateText(item.date), item.startTime].filter(Boolean).join(" / ");
    return rowContent(item.title, detail, statusBadge(item.status)) + externalLink(item.meetingLink, "Open meeting") +
      (item.attendances?.length ? `<details><summary>Attendance</summary><ul>${item.attendances.map((entry) =>
        `<li>${escapeHtml(entry.student?.user?.fullName ?? "My attendance")}: ${entry.attended ? "Attended" : "Not marked present"}</li>`).join("")}</ul></details>` : "");
  });
}

function studentTasks() {
  const tasks = state.cache.studentTasks;
  const submittable = tasks.filter((task) => ["ASSIGNED", "IN_PROGRESS", "NEEDS_CORRECTION"].includes(task.status));
  return `
    <section class="workspace-split">
      <div class="workspace-panel">${taskList(tasks, true)}</div>
      ${submittable.length ? `<form class="card form-grid" data-form="submit-task">
        <h2>Submit Task</h2>
        <label>Task<select name="taskId" required>${submittable
          .map((task) => `<option value="${escapeHtml(task.id)}">${escapeHtml(task.title)}</option>`)
          .join("")}</select></label>
        <label>Submission link<input name="submissionLink" type="url" placeholder="https://..." /></label>
        <label>Attachment (optional, up to 1 MB)<input name="attachment" type="file" accept="application/pdf,image/png,image/jpeg" /></label>
        <label>Notes<textarea name="notes" placeholder="What did you complete?"></textarea></label>
        <button class="primary-button" type="submit">Submit work</button>
      </form>` : ""}
    </section>
  `;
}

function studentReport() {
  return `
    <form class="card form-grid" data-form="student-report">
      <h2>Sunday Report</h2>
      <label>Learned<textarea name="learned" required>Learned responsive layout and client communication.</textarea></label>
      <label>Assigned task<input name="assignedTask" value="Website home page section" required /></label>
      <label>Completed task<input name="completedTask" value="Hero and menu sections completed" required /></label>
      <label>Problems<textarea name="problems">Need review on mobile spacing.</textarea></label>
      <label>Hours worked<input name="hoursWorked" type="number" min="0" value="6" required /></label>
      <label>Proof link<input name="proofLink" type="url" value="https://example.com/proof" /></label>
      <label>Next week goal<input name="nextWeekGoal" value="Finish corrections and update portfolio" /></label>
      <button class="primary-button" type="submit">Submit report</button>
    </form>
  `;
}

function studentPortfolio() {
  return `
    <form class="card form-grid" data-form="portfolio-item">
      <h2>Add Portfolio Item</h2>
      <label>Title<input name="title" value="Restaurant Website Home Page" required /></label>
      <label>Description<textarea name="description" required>Built a responsive home page for a local restaurant client.</textarea></label>
      <label>Project name<input name="projectName" value="Spice Street Restaurant" /></label>
      <label>Proof link<input name="proofLink" type="url" value="https://example.com/project" /></label>
      <button class="primary-button" type="submit">Add to portfolio</button>
    </form>
  `;
}

function couponsView() {
  loadData("coupons", "/coupons", demo.coupons);
  loadData("studentCoupons", "/students/coupons", demo.studentCoupons);
  loadData("studentWallet", "/students/points", demo.wallet);
  const wallet = state.cache.studentWallet;
  return `
    <section class="grid stats">
      ${stat("Available points", wallet.currentBalance)}
      ${stat("Points earned", wallet.totalEarned)}
      ${stat("Points spent", wallet.totalRedeemed)}
    </section>
    <div class="workspace-split">
      <section class="workspace-panel">${couponList(state.cache.coupons, true)}</section>
      ${workspaceList("My coupon codes", state.cache.studentCoupons, "Redeemed offers will appear here.", (item) =>
        rowContent(item.coupon?.title ?? "Coupon", item.code, statusBadge(item.status)))}
    </div>`;
}

function taskList(tasks, withSubmit = false) {
  if (!tasks.length) return `<div class="empty">No tasks yet.</div>`;
  return `
    <h2>Student Tasks</h2>
    <div class="list">
      ${tasks
        .map(
          (task) => `
          <article class="list-item">
            <div class="item-top"><strong>${escapeHtml(task.title)}</strong>${statusBadge(task.status)}</div>
            <span class="muted">${escapeHtml(task.description)}</span>
            ${task.reviewFeedback ? `<span class="muted">Feedback: ${escapeHtml(task.reviewFeedback)}</span>` : ""}
            ${externalLink(task.submissionLink, "Open submission")}
            ${attachmentButton(task.submissions?.[0]?.fileUrl)}
            <div class="button-row">
              <span class="pill green">${escapeHtml(task.skillType)}</span>
              <span class="pill">${task.pointsReward || 0} pts</span>
              <span class="pill amber">${money(task.cashRewardAmount)}</span>
              <span class="pill">Due ${dateText(task.deadline)}</span>
              ${withSubmit && ["ASSIGNED", "IN_PROGRESS", "NEEDS_CORRECTION"].includes(task.status) ? `<button class="ghost-button" data-fill-task="${escapeHtml(task.id)}">Use for form</button>` : ""}
            </div>
          </article>`
        )
        .join("")}
    </div>
  `;
}

function externalLink(value, label) {
  try {
    const url = new URL(value);
    if (["https:", "http:"].includes(url.protocol)) {
      return `<a class="auth-link row-link" href="${escapeHtml(url.href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    }
  } catch {}
  return "";
}

function couponList(coupons, canRedeem = false) {
  if (!coupons.length) return `<div class="empty">No coupons available.</div>`;
  return `
    <h2>Partner Coupons</h2>
    <div class="list">
      ${coupons
        .map(
          (coupon) => `
        <article class="list-item">
          <div class="item-top"><strong>${escapeHtml(coupon.title)}</strong><span class="pill green">${coupon.requiredPoints} pts</span></div>
          <span class="muted">${escapeHtml(coupon.partner?.businessName || coupon.category)} - ${escapeHtml(coupon.discountType)} ${escapeHtml(coupon.discountValue)}</span>
          ${canRedeem ? `<button class="ghost-button" data-redeem-coupon="${coupon.id}">Redeem coupon</button>` : ""}
        </article>`
        )
        .join("")}
    </div>
  `;
}

function renderDeveloper() {
  const view = state.view;
  if (view === "projects") {
    loadData("developerProjects", "/developers/projects", demo.projects);
    loadData("projectAssignees", "/projects/assignees", []);
    return `<div class="workspace-split"><section class="workspace-panel">${projectList(state.cache.developerProjects, "My projects")}</section>${developerProjectForm()}</div>${projectControls("DEVELOPER", state.cache.developerProjects)}`;
  }
  if (view === "reviews") {
    loadData("developerTasks", "/developers/tasks", demo.tasks);
    return developerReview();
  }
  if (view === "classes") {
    loadData("developerClasses", "/developers/night-classes", demo.classes);
    loadData("projectAssignees", "/projects/assignees", []);
    return `<div class="workspace-split">${classesList(state.cache.developerClasses)}${developerClassForm()}</div>${developerAttendance(state.cache.developerClasses, state.cache.projectAssignees)}`;
  }
  if (view === "progress") {
    loadData("developerProgress", "/developers/students/progress", []);
    return workspaceList("Students", state.cache.developerProgress, "No assigned students yet.", (item) =>
      rowContent(item.name, `${item.tasksApproved} of ${item.tasksAssigned} tasks approved / ${item.portfolioCompletion}% portfolio`));
  }
  if (view === "report") {
    loadData("developerReports", "/developers/reports", []);
    return `<div class="workspace-split">${workspaceList("Report history", state.cache.developerReports, "No reports submitted yet.", (report) =>
      rowContent(dateText(report.weekEndDate), report.topicsTaught, statusBadge(report.status)))}${developerReport()}</div>`;
  }
  if (view === "earnings") {
    loadData("developerEarnings", "/developers/earnings", demo.earnings);
    const earnings = state.cache.developerEarnings;
    return `<section class="grid stats">${stat("Recorded share", moneyOrEmpty(earnings.totalDeveloperShare))}${stat("Released", moneyOrEmpty(earnings.releasedDeveloperShare))}${stat("Pending release", moneyOrEmpty(earnings.pendingDeveloperShare))}</section>
      ${workspaceList("Payment records", earnings.payments ?? [], "No payment records yet.", (payment) => rowContent(payment.project?.title ?? "Project", money(payment.developerShare), statusBadge(payment.releaseStatus)))}`;
  }

  loadData("developerDashboard", "/developers/dashboard", demo.developerDashboard);
  const dashboard = state.cache.developerDashboard;
  return `
    <section class="grid stats">
      ${stat("Active projects", dashboard.activeProjects)}
      ${stat("Students mentored", dashboard.activeStudents)}
      ${stat("Pending reviews", dashboard.pendingTaskReviews)}
      ${stat("Recorded earnings", moneyOrEmpty(dashboard.earningsSummary?.developerShare))}
    </section>
    ${workspaceShortcuts("DEVELOPER", ["projects", "reviews", "classes"])}
    ${classesList(dashboard.tonightClass ? [dashboard.tonightClass] : state.session.demo ? demo.classes : [])}
  `;
}

function moneyOrEmpty(value) {
  return value == null ? null : money(value);
}

function developerProjectForm() {
  return `
    <form class="card form-grid" data-form="developer-project">
      <h2>Create Project</h2>
      <label>Title<input name="title" value="Local cafe website" required /></label>
      <label>Business name<input name="businessName" value="Campus Cafe" required /></label>
      <label>Client name<input name="clientName" value="Campus Cafe Owner" required /></label>
      <label>Client contact<input name="clientContact" value="+91 9000000000" required /></label>
      <label>Service type<input name="serviceType" value="Website Development" required /></label>
      <label>Budget<input name="budget" type="number" value="10000" required /></label>
      <label>Deadline<input name="deadline" type="date" value="${futureDateInput(21)}" required /></label>
      <label>Requirements<textarea name="requirements" required>Build a responsive website and portfolio-ready student task split.</textarea></label>
      <button class="primary-button" type="submit">Create project</button>
    </form>
  `;
}

function developerReview() {
  const tasks = state.cache.developerTasks.filter((task) => task.status === "SUBMITTED");
  return `
    <section class="workspace-split">
      <div class="workspace-panel">${taskList(tasks)}</div>
      ${tasks.length ? `<form class="card form-grid" data-form="review-task">
        <h2>Review Student Work</h2>
        <label>Task<select name="taskId">${tasks
          .map((task) => `<option value="${task.id}">${escapeHtml(task.title)}</option>`)
          .join("")}</select></label>
        <label>Status<select name="status"><option>APPROVED</option><option>NEEDS_CORRECTION</option><option>REJECTED</option></select></label>
        <label>Feedback<textarea name="feedback">Good work. Fix spacing and submit final version.</textarea></label>
        <label>Points<input name="pointsAwarded" type="number" value="80" /></label>
        <label>Cash<input name="cashAwarded" type="number" value="500" /></label>
        <label class="check-field"><input name="addToPortfolio" type="checkbox"> Add approved work to portfolio</label>
        <button class="primary-button" type="submit">Submit review</button>
      </form>` : ""}
    </section>
  `;
}

function developerClassForm() {
  return `
    <form class="card form-grid" data-form="night-class">
      <h2>Schedule Night Class</h2>
      <label>Title<input name="title" value="Responsive website correction lab" required /></label>
      <label>Topic<input name="topic" value="Website Development" required /></label>
      <label>Date<input name="date" type="date" value="${futureDateInput(3)}" required /></label>
      <label>Start time<input name="startTime" type="time" value="21:00" required /></label>
      <label>End time<input name="endTime" type="time" value="22:30" required /></label>
      <label>Meeting link<input name="meetingLink" type="url" value="https://meet.crewlio.in/demo" required /></label>
      <label>Description<textarea name="description">Live corrections, doubt clearing, and task polish.</textarea></label>
      <button class="primary-button" type="submit">Schedule class</button>
    </form>
  `;
}

function developerReport() {
  return `
    <form class="card form-grid" data-form="developer-report">
      <h2>Developer Weekly Report</h2>
      <label>Topics taught<textarea name="topicsTaught">Responsive layouts and project handoff.</textarea></label>
      <label>Students attended<input name="studentsAttended" type="number" value="10" /></label>
      <label>Tasks assigned<input name="tasksAssigned" type="number" value="5" /></label>
      <label>Tasks completed<input name="tasksCompleted" type="number" value="3" /></label>
      <label>Client progress<textarea name="clientProjectProgress">First draft ready for review.</textarea></label>
      <label>Next week plan<textarea name="nextWeekTeachingPlan">Final corrections and portfolio writeups.</textarea></label>
      <button class="primary-button" type="submit">Submit report</button>
    </form>
  `;
}

function renderPartner() {
  const view = state.view;
  if (view === "offers") {
    loadData("partnerOffers", "/partners/offers", demo.coupons.map((coupon) => ({ ...coupon, status: "ACTIVE" })));
    return `<div class="workspace-split">
      ${workspaceList("My offers", state.cache.partnerOffers, "No offers submitted yet.", (offer) =>
        rowContent(offer.title, `${offer.requiredPoints} pts / Expires ${dateText(offer.expiryDate)}`, statusBadge(offer.status)) +
        (["PENDING", "REJECTED"].includes(offer.status) ? `<details><summary>Edit offer</summary>${partnerOfferForm(offer)}</details>` : ""))}
      ${partnerOfferForm()}
    </div>`;
  }
  if (view === "verify") return verifyCouponForm();
  if (view === "redemptions") {
    loadData("partnerRedemptions", "/partners/redemptions", demo.redemptions);
    return workspaceList("Verified coupons", state.cache.partnerRedemptions, "No coupons verified yet.", (item) =>
      rowContent(item.coupon?.title ?? "Coupon", `${item.code} / ${dateText(item.redeemedAt)}`, statusBadge("REDEEMED")));
  }
  loadData("partnerDashboard", "/partners/dashboard", demo.partnerDashboard);
  const dashboard = state.cache.partnerDashboard;
  return `
    <section class="grid stats">
      ${stat("Active offers", dashboard.activeOffers)}
      ${stat("Redeemed today", dashboard.couponsRedeemedToday)}
      ${stat("Total redemptions", dashboard.totalStudentVisits)}
      ${stat("Account status", statusText(dashboard.status) || null)}
    </section>
    ${workspaceShortcuts("PARTNER", ["offers", "verify", "redemptions"])}
  `;
}

function partnerOfferForm(offer) {
  const editing = Boolean(offer);
  const chosen = (type) => offer?.discountType === type ? "selected" : "";
  return `
    <form class="card form-grid" data-form="partner-offer">
      <h2>${editing ? "Edit Offer" : "Create Offer"}</h2>
      ${editing ? `<input type="hidden" name="offerId" value="${escapeHtml(offer.id)}" />` : ""}
      <label>Title<input name="title" value="${escapeHtml(offer?.title)}" placeholder="e.g. Cafe combo reward" required /></label>
      <label>Category<input name="category" value="${escapeHtml(offer?.category)}" placeholder="e.g. Cafe" required /></label>
      <label>Discount type<select name="discountType"><option value="AMOUNT" ${chosen("AMOUNT")}>Amount (INR)</option><option value="PERCENTAGE" ${chosen("PERCENTAGE")}>Percentage</option></select></label>
      <label>Discount value<input name="discountValue" type="number" min="0.01" step="0.01" value="${escapeHtml(offer?.discountValue)}" placeholder="e.g. 50" required /></label>
      <label>Required points<input name="requiredPoints" type="number" min="0" value="${escapeHtml(offer?.requiredPoints)}" placeholder="e.g. 120" required /></label>
      <label>Minimum bill (INR)<input name="minBillAmount" type="number" min="0" step="0.01" value="${escapeHtml(offer?.minBillAmount ?? 0)}" required /></label>
      <label>Usage limit<input name="usageLimit" type="number" min="1" value="${escapeHtml(offer?.usageLimit ?? 100)}" required /></label>
      <label>Expiry date<input name="expiryDate" type="date" value="${escapeHtml(offer?.expiryDate?.slice(0, 10) ?? futureDateInput(30))}" required /></label>
      <button class="primary-button" type="submit">${editing ? "Resubmit offer" : "Create offer"}</button>
    </form>
  `;
}

function verifyCouponForm() {
  return `
    <form class="card form-grid" data-form="verify-coupon">
      <h2>Verify Coupon</h2>
      <label>Coupon code<input name="code" placeholder="CRW-..." required /></label>
      <label>Bill amount<input name="billAmount" type="number" value="300" /></label>
      <label>Notes<textarea name="notes">Verified at billing counter.</textarea></label>
      <button class="primary-button" type="submit">Verify</button>
    </form>
  `;
}

function renderClient() {
  if (state.view === "request") return clientRequestForm();
  if (state.view === "payments") {
    loadData("clientPayments", "/clients/payments", []);
    return workspaceList("Payment records", state.cache.clientPayments, "No payments recorded yet.", (item) =>
      rowContent(item.project?.title ?? "Project", `${money(item.totalAmount)} / ${dateText(item.paymentDate)}`, statusBadge(item.paymentStatus)));
  }
  loadData("clientProjects", "/clients/projects", demo.projects);
  const projects = state.cache.clientProjects;
  if (state.view === "projects") {
    return `<div class="workspace-split"><section class="workspace-panel">${projectList(projects, "My projects")}</section>
      ${projects.length ? `<form class="card form-grid" data-form="client-feedback">
        <h2>Project feedback</h2>
        <label>Project<select name="projectId" required>${projects.map((project) => `<option value="${escapeHtml(project.id)}">${escapeHtml(project.title)}</option>`).join("")}</select></label>
        <label>Feedback<textarea name="message" placeholder="e.g. Please update the contact section." minlength="5" required></textarea></label>
        <label class="check-field"><input name="requestRevision" type="checkbox" /> Request a revision</label>
        <button class="primary-button" type="submit">Send feedback</button>
      </form>` : ""}</div>${clientAcceptance(projects, "CLIENT")}`;
  }
  loadData("clientDashboard", "/clients/dashboard", demo.clientDashboard);
  const dashboard = state.cache.clientDashboard;
  return `
    <section class="grid stats">
      ${stat("Projects", projects.length)}
      ${stat("Active projects", dashboard.activeProjects)}
      ${stat("Revision requests", dashboard.revisionRequests)}
      ${stat("Delivered or completed", projects.filter((project) => ["COMPLETED", "DELIVERED", "PAYMENT_COMPLETED"].includes(project.status)).length)}
    </section>
    ${workspaceShortcuts("CLIENT", ["request", "projects"])}
    <section class="workspace-panel">${projectList(projects.slice(0, 5), "Recent projects")}</section>
  `;
}

function clientRequestForm() {
  return `
    <form class="card form-grid" data-form="client-request">
      <h2>New Project Request</h2>
      <label>Title<input name="title" value="Campus Cafe website project" required /></label>
      <label>Client contact<input name="clientContact" value="+91 9000000000" required /></label>
      <label>Service type<input name="serviceType" value="Website Development" required /></label>
      <label>Budget<input name="budget" type="number" value="10000" required /></label>
      <label>Deadline<input name="deadline" type="date" value="${futureDateInput(21)}" required /></label>
      <label>Requirements<textarea name="requirements">Need website and social poster support from Crewlio team.</textarea></label>
      <label>Reference file (optional, up to 1 MB)<input name="attachment" type="file" accept="application/pdf,image/png,image/jpeg" /></label>
      <button class="primary-button" type="submit">Send request</button>
    </form>
  `;
}

function renderAdmin() {
  const view = state.view;
  if (view === "skills") return renderSkillsCatalogue();
  if (view === "users") {
    loadData("adminUsers", "/admin/users", demo.users);
    return adminUsers();
  }
  if (view === "projects" || view === "payments") loadData("adminProjects", "/admin/projects", demo.projects);
  if (view === "projects") {
    loadData("projectAssignees", "/projects/assignees", []);
    return `<section class="workspace-panel">${projectList(state.cache.adminProjects)}</section>${projectControls("ADMIN", state.cache.adminProjects)}${clientAcceptance(state.cache.adminProjects, "ADMIN")}`;
  }
  if (view === "payments") {
    loadData("adminPayments", "/admin/payments", demo.payments);
    return adminPayments();
  }
  if (view === "coupons") {
    loadData("adminCoupons", "/admin/coupons", demo.coupons.map((coupon) => ({ ...coupon, status: "ACTIVE" })));
    return adminCoupons();
  }
  if (view === "reports") {
    loadData("adminReports", "/admin/reports", demo.reports);
    const { studentReports = [], developerReports = [] } = state.cache.adminReports;
    return `<div class="grid two-col">
      ${adminReportList("student", studentReports)}
      ${adminReportList("developer", developerReports)}
    </div>`;
  }
  loadData("adminDashboard", "/admin/dashboard", demo.adminDashboard);
  const d = state.cache.adminDashboard;
  return `
    <section class="grid stats">
      ${stat("Students", d.totalStudents)}
      ${stat("Developers", d.activeDevelopers)}
      ${stat("Projects", d.activeProjects)}
      ${stat("Pending reviews", d.pendingTaskReviews)}
    </section>
    ${workspaceShortcuts("ADMIN", ["users", "coupons", "payments", "reports"])}
    <section class="grid stats">
      ${stat("Coupons redeemed", d.couponsRedeemed)}
      ${stat("Student earnings", moneyOrEmpty(d.totalStudentEarnings))}
      ${stat("Developer earnings", moneyOrEmpty(d.totalDeveloperEarnings))}
      ${stat("Commission", moneyOrEmpty(d.totalPlatformCommission))}
    </section>
  `;
}

function adminUsers() {
  const users = [...state.cache.adminUsers].sort((a, b) => Number(b.status === "PENDING") - Number(a.status === "PENDING"));
  return `
    <section class="card table-wrap">
      <h2>Users</h2>
      ${users.length ? `<table>
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          ${users
            .map(
              (user) => `
            <tr>
              <td>${escapeHtml(user.fullName)}</td>
              <td>${escapeHtml(user.email)}</td>
              <td>${escapeHtml(user.role)}</td>
              <td>${statusBadge(user.status)}</td>
              <td class="button-row">
                <button class="ghost-button" data-user-status="${user.id}" data-status="APPROVED">Approve</button>
                <button class="ghost-button" data-user-status="${user.id}" data-status="SUSPENDED">Suspend</button>
              </td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>
      ` : '<p class="empty">No users found.</p>'}
    </section>
  `;
}

function adminPayments() {
  const payments = state.cache.adminPayments;
  const projects = state.cache.adminProjects;
  return `
    <section class="workspace-split">
      <div class="card table-wrap">
        <h2>Payments</h2>
        ${payments.length ? `<table>
          <thead><tr><th>Project</th><th>Total</th><th>Developer</th><th>Students</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            ${payments
              .map(
                (payment) => `
              <tr>
                <td>${escapeHtml(payment.project?.title || payment.projectId || "Project")}</td>
                <td>${money(payment.totalAmount)}</td>
                <td>${money(payment.developerShare)}</td>
                <td>${money(payment.studentCashShare)}</td>
                <td><span class="pill green">${escapeHtml(payment.releaseStatus)}</span></td>
                <td>${payment.releaseStatus !== "RELEASED" && payment.paymentStatus === "PAID" && payment.project?.acceptedAt ? `<button class="ghost-button" data-release-payment="${escapeHtml(payment.id)}">Record release</button>` : ""}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>` : '<p class="empty">No payments recorded yet.</p>'}
      </div>
      ${projects.length ? `<form class="card form-grid" data-form="admin-payment">
        <h2>Record Payment</h2>
        <label>Project<select name="projectId">${projects
          .map((project) => `<option value="${project.id}">${escapeHtml(project.title)}</option>`)
          .join("")}</select></label>
        <label>Total amount<input name="totalAmount" type="number" value="10000" required /></label>
        <button class="primary-button" type="submit">Record payment</button>
      </form>` : ""}
    </section>
  `;
}

function adminCoupons() {
  const coupons = [...state.cache.adminCoupons].sort((a, b) => Number(b.status === "PENDING") - Number(a.status === "PENDING"));
  return `
    <section class="card table-wrap">
      <h2>Coupons</h2>
      ${coupons.length ? `<table>
        <thead><tr><th>Title</th><th>Partner</th><th>Points</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          ${coupons
            .map(
              (coupon) => `
            <tr>
              <td>${escapeHtml(coupon.title)}</td>
              <td>${escapeHtml(coupon.partner?.businessName || coupon.category)}</td>
              <td>${coupon.requiredPoints}</td>
              <td>${statusBadge(coupon.status)}</td>
              <td class="button-row">
                <button class="ghost-button" data-coupon-status="${coupon.id}" data-status="ACTIVE">Activate</button>
                <button class="ghost-button" data-coupon-status="${coupon.id}" data-status="INACTIVE">Disable</button>
              </td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>
      ` : '<p class="empty">No coupon offers found.</p>'}
    </section>
  `;
}

function projectList(projects, title = "Projects") {
  if (!projects.length) return `<h2>${title}</h2><div class="empty">No projects yet.</div>`;
  return `
    <h2>${title}</h2>
    <div class="list">
      ${projects
        .map(
          (project) => `
        <article class="list-item">
          <div class="item-top"><strong>${escapeHtml(project.title)}</strong>${statusBadge(project.status)}</div>
          <span class="muted">${escapeHtml(project.businessName)} - ${escapeHtml(project.serviceType)}</span>
          <span class="pill amber">${money(project.budget)}</span>
          ${externalLink(project.deliveryUrl, "Open delivery")}
          ${(project.referenceLinks ?? []).map((link) => attachmentButton(link) || externalLink(link, "Open reference")).join("")}
          ${project.events?.length ? `<details><summary>Project history</summary><ul>${project.events.map((item) =>
            `<li>${escapeHtml(statusText(item.type))} / ${escapeHtml(dateText(item.createdAt))}${item.message && item.type !== "DELIVERED" ? `: ${escapeHtml(item.message)}` : ""}</li>`).join("")}</ul></details>` : ""}
        </article>`
        )
        .join("")}
    </div>
  `;
}

function formData(form) {
  const data = Object.fromEntries(new FormData(form).entries());
  for (const [key, value] of Object.entries(data)) {
    if (["budget", "hoursWorked", "studentsAttended", "tasksAssigned", "tasksCompleted", "pointsAwarded", "cashAwarded", "discountValue", "requiredPoints", "billAmount", "totalAmount", "pointsReward", "cashRewardAmount", "minBillAmount", "usageLimit"].includes(key)) {
      data[key] = Number(value);
    }
  }
  return data;
}

async function handleForm(event) {
  const form = event.target.closest("form[data-form], form[data-auth-form]");
  if (!form) return;
  event.preventDefault();
  if (form.dataset.authForm) {
    await handleAccountForm(form);
    return;
  }
  const button = form.querySelector('button[type="submit"]');
  if (button.disabled) return;
  button.disabled = true;
  state.notice = "";
  state.error = "";
  app.querySelector("[data-workspace-error]").hidden = true;

  const name = form.dataset.form;
  const data = formData(form);
  const today = new Date();
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - 6);

  const handlers = {
    "ai-draft": () => request(`/ai/${encodeURIComponent(data.feature)}`, { method: "POST", body: { prompt: data.prompt } }),
    "submit-task": async () => {
      const fileUrl = await uploadAttachment(form, "TASK_SUBMISSION");
      return request(`/students/tasks/${encodeURIComponent(data.taskId)}/submit`, {
        method: "POST", body: { submissionLink: data.submissionLink || undefined, notes: data.notes, fileUrl }
      });
    },
    "student-report": () =>
      request("/students/reports/weekly", {
        method: "POST",
        body: { ...data, weekStartDate: weekStart, weekEndDate: today, portfolioUpdated: true }
      }),
    "portfolio-item": () => request("/students/portfolio/items", { method: "POST", body: data }),
    "developer-project": () =>
      request("/developers/projects", {
        method: "POST",
        body: { ...data, source: "DEVELOPER_SIDE" }
      }),
    "review-task": () => request(`/developers/tasks/${data.taskId}/review`, { method: "POST", body: { ...data, addToPortfolio: data.addToPortfolio === "on" } }),
    "night-class": () => request("/developers/night-classes", { method: "POST", body: data }),
    "developer-report": () =>
      request("/developers/reports/weekly", {
        method: "POST",
        body: { ...data, weekStartDate: weekStart, weekEndDate: today }
      }),
    "partner-offer": () =>
      request(data.offerId ? `/partners/offers/${encodeURIComponent(data.offerId)}` : "/partners/offers", {
        method: data.offerId ? "PUT" : "POST",
        body: data
      }),
    "verify-coupon": () => request("/partners/verify-coupon", { method: "POST", body: data }),
    "client-request": async () => {
      const fileUrl = await uploadAttachment(form, "PROJECT_REFERENCE");
      const { attachment, ...fields } = data;
      return request("/clients/projects", { method: "POST", body: { ...fields, referenceLinks: fileUrl ? [fileUrl] : [] } });
    },
    "client-feedback": () => request(`/clients/projects/${encodeURIComponent(data.projectId)}/feedback`, {
      method: "POST",
      body: { message: data.message, requestRevision: data.requestRevision === "on" }
    }),
    "assign-project": () => request(`/projects/${encodeURIComponent(data.projectId)}/assign`, { method: "POST", body: { developerId: data.developerId } }),
    "assign-task": () => request(`/developers/projects/${encodeURIComponent(data.projectId)}/tasks`, {
      method: "POST", body: { ...data, deadline: data.deadline || undefined }
    }),
    "deliver-project": () => request(`/projects/${encodeURIComponent(data.projectId)}/deliver`, { method: "POST", body: { url: data.url } }),
    "accept-project": () => request(`/projects/${encodeURIComponent(data.projectId)}/accept`, { method: "POST" }),
    "student-skills": () => request("/students/skills", { method: "POST", body: { skillIds: new FormData(form).getAll("skillIds") } }),
    attendance: () => request(`/developers/night-classes/${encodeURIComponent(data.classId)}/attendance`, {
      method: "PUT", body: { studentId: data.studentId, attended: data.attended === "on" }
    }),
    support: () => request("/complaints", { method: "POST", body: data }),
    "review-support": () => request(`/admin/complaints/${encodeURIComponent(data.complaintId)}`, { method: "PATCH", body: data }),
    "role-profile": () => updateRoleProfile(data),
    "catalogue-skill": () => request("/skills", { method: "POST", body: data }),
    "admin-payment": () =>
      request("/admin/payments", {
        method: "POST",
        body: { ...data, paymentStatus: "PAID", releaseStatus: "PAID" }
      })
  };

  try {
    const result = await handlers[name]();
    if (!form.isConnected) return;
    if (name === "ai-draft") {
      form.elements.namedItem("output").value = result.output;
      const status = form.querySelector("[data-draft-status]");
      status.textContent = result.usedMock ? "Template draft" : "AI draft";
      status.hidden = false;
      return;
    }
    resetCache();
    setNotice("Saved successfully.");
  } catch (error) {
    if (!form.isConnected) return;
    state.error = error instanceof TypeError ? "Could not reach Crewlio. Try again." : error.message;
    const status = app.querySelector("[data-workspace-error]");
    if (status) {
      status.textContent = state.error;
      status.hidden = false;
    }
  } finally {
    button.disabled = false;
  }
}

async function handleClick(event) {
  const download = event.target.closest("[data-download]");
  if (download) {
    download.disabled = true;
    try {
      await downloadAttachment(download.dataset.download);
    } catch (error) {
      setNotice(error.message, "error");
    } finally {
      download.disabled = false;
    }
    return;
  }

  const passwordToggle = event.target.closest("[data-password-toggle]");
  if (passwordToggle) {
    toggleAccountPassword(passwordToggle);
    return;
  }

  const preview = event.target.closest("[data-demo-login]");
  if (preview && isLocalDemo) {
    const role = preview.dataset.demoLogin;
    enterDashboard({
      demo: true,
      user: { fullName: `${portals[role].label} Demo`, role: role.toUpperCase() }
    });
    return;
  }

  const viewButton = event.target.closest("a[data-view]");
  if (viewButton && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    if (state.view === viewButton.dataset.view) return;
    history.pushState(null, "", viewButton.href);
    state.notice = "";
    state.error = "";
    render();
    app.querySelector("main h1")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    return;
  }

  const taskButton = event.target.closest("[data-fill-task]");
  if (taskButton) {
    const form = app.querySelector('form[data-form="submit-task"]');
    if (form) {
      form.elements.namedItem("taskId").value = taskButton.dataset.fillTask;
      form.elements.namedItem("submissionLink").focus();
    }
    return;
  }

  const mutation = event.target.closest("button[data-mutation]");
  if (mutation) {
    mutation.disabled = true;
    try {
      await request(mutation.dataset.mutation, { method: mutation.dataset.method });
      if (!mutation.isConnected) return;
      resetCache();
      setNotice("Saved successfully.");
    } catch (error) {
      if (mutation.isConnected) setNotice(error.message, "error");
    } finally {
      mutation.disabled = false;
    }
    return;
  }

  const action = event.target.closest("[data-action]");
  if (action?.dataset.action === "logout") {
    const { user, refreshToken } = state.session;
    clearSession();
    openAccountPage(user.role, "login");
    if (refreshToken) {
      await request("/auth/logout", { method: "POST", body: { refreshToken }, authenticated: false }).catch(() => {});
    }
    return;
  }
  if (action?.dataset.action === "refresh") {
    resetCache();
    state.notice = "Refreshing data.";
    render();
    return;
  }

  const coupon = event.target.closest("[data-redeem-coupon]");
  if (coupon) {
    try {
      const result = await request(`/coupons/${encodeURIComponent(coupon.dataset.redeemCoupon)}/redeem`, { method: "POST" });
      resetCache();
      setNotice(`Coupon code: ${result.code}`);
    } catch (error) {
      setNotice(error.message, "error");
    }
    return;
  }

  const userStatus = event.target.closest("[data-user-status]");
  if (userStatus) {
    try {
      await request(`/admin/users/${userStatus.dataset.userStatus}/status`, {
        method: "PUT",
        body: { status: userStatus.dataset.status }
      });
      resetCache();
      setNotice("User status updated.");
    } catch (error) {
      setNotice(error.message, "error");
    }
    return;
  }

  const couponStatus = event.target.closest("[data-coupon-status]");
  if (couponStatus) {
    try {
      await request(`/admin/coupons/${couponStatus.dataset.couponStatus}/status`, {
        method: "PUT",
        body: { status: couponStatus.dataset.status }
      });
      resetCache();
      setNotice("Coupon status updated.");
    } catch (error) {
      setNotice(error.message, "error");
    }
    return;
  }

  const releasePayment = event.target.closest("[data-release-payment]");
  if (releasePayment) {
    try {
      await request(`/admin/payments/${releasePayment.dataset.releasePayment}/release`, { method: "POST" });
      resetCache();
      setNotice("Payment released.");
    } catch (error) {
      setNotice(error.message, "error");
    }
  }
}

document.addEventListener("submit", handleForm);
document.addEventListener("click", handleClick);
document.addEventListener("input", (event) => {
  const input = event.target;
  if ((input.name === "password" || input.name === "confirmPassword") && ["register", "reset"].includes(input.form?.dataset.authForm)) {
    updatePasswordMatch(input.form);
  }
});
window.addEventListener("popstate", () => {
  state.notice = "";
  state.error = "";
  render();
});
function syncSession() {
  const session = readSession();
  if (JSON.stringify(session) === JSON.stringify(state.session)) return;
  state.session = session;
  state.view = "overview";
  state.notice = "";
  state.error = "";
  resetCache();
  render();
}
window.addEventListener("storage", (event) => {
  if (event.key === SESSION_KEY || event.key === null) syncSession();
});
window.addEventListener("pageshow", (event) => {
  if (event.persisted) syncSession();
});

render();
