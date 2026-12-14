function recordOptions(items, label = "name") {
  return items.map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item[label])}</option>`).join("");
}

function attachmentButton(url) {
  return /^\/file-uploads\/[0-9a-f-]{36}\/download$/.test(url ?? "")
    ? `<button type="button" class="ghost-button" data-download="${escapeHtml(url)}">Download attachment</button>` : "";
}

async function uploadAttachment(form, purpose) {
  const input = form.elements.namedItem("attachment");
  const file = input?.files?.[0];
  if (!file) return undefined;
  if (input.uploadedFile === file) return input.uploadedUrl;
  if (file.size > 1_048_576) throw new Error("Choose an attachment up to 1 MB.");
  const encoded = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(reader.result.split(",")[1]));
    reader.addEventListener("error", () => reject(new Error("Could not read the attachment.")));
    reader.readAsDataURL(file);
  });
  const upload = await request("/file-uploads", {
    method: "POST", body: { originalName: file.name, mimeType: file.type, purpose, base64Data: encoded }
  });
  input.uploadedFile = file;
  input.uploadedUrl = upload.url;
  return upload.url;
}

async function downloadAttachment(path) {
  if (state.session.demo) throw new Error("Sign in to download attachments.");
  const response = await fetch(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${state.session.token}` } });
  if (!response.ok) throw new Error("Attachment is unavailable.");
  const name = /filename="([^"]+)"/.exec(response.headers.get("content-disposition") ?? "")?.[1] ?? "crewlio-attachment";
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function workflowForm(name, title, fields, button) {
  return `<form class="card form-grid" data-form="${name}">
    <h2>${title}</h2>${fields}
    <button class="primary-button" type="submit">${button}</button>
  </form>`;
}

function recordSelect(label, name, items, display = "name") {
  return `<label>${label}<select name="${name}" required><option value="">Select ${label.toLowerCase()}</option>${recordOptions(items, display)}</select></label>`;
}

function projectControls(role, projects) {
  const assignees = state.cache.projectAssignees ?? [];
  if (role === "ADMIN") {
    const requests = projects.filter((project) => !project.developerId && ["NEW", "REQUIREMENT_COLLECTED"].includes(project.status));
    return requests.length && assignees.length ? workflowForm("assign-project", "Assign project",
      recordSelect("Project", "projectId", requests, "title") + recordSelect("Developer", "developerId", assignees), "Assign developer") : "";
  }
  const open = projects.filter((project) => ["ASSIGNED_TO_DEVELOPER", "TASKS_CREATED", "IN_PROGRESS", "UNDER_REVIEW", "CLIENT_REVISION"].includes(project.status));
  if (!open.length) return "";
  const ready = open.filter((project) => project.tasks?.length &&
    project.tasks.every((task) => ["APPROVED", "ADDED_TO_PORTFOLIO", "REWARD_GIVEN"].includes(task.status)));
  return `<div class="grid two-col">
    ${assignees.length ? workflowForm("assign-task", "Assign task",
      recordSelect("Project", "projectId", open, "title") + recordSelect("Student", "assignedStudentId", assignees) +
      '<label>Title<input name="title" placeholder="e.g. Build the contact page" minlength="2" required></label><label>Description<textarea name="description" minlength="5" required></textarea></label><label>Skill<input name="skillType" placeholder="e.g. Web design" minlength="2" required></label><label>Deadline<input name="deadline" type="date"></label><label>Points<input name="pointsReward" type="number" min="0" value="0" required></label><label>Cash reward (INR)<input name="cashRewardAmount" type="number" min="0" step="0.01" value="0" required></label>',
      "Assign task") : ""}
    ${ready.length ? workflowForm("deliver-project", "Send delivery",
      recordSelect("Project", "projectId", ready, "title") + '<label>Delivery link<input name="url" type="url" placeholder="https://example.com/delivery" required></label>', "Send to client") : ""}
  </div>`;
}

function clientAcceptance(projects, role) {
  const ready = projects.filter((project) => project.status === "DELIVERED" && project.deliveryUrl && !project.acceptedAt && (role !== "ADMIN" || !project.clientId));
  if (!ready.length) return "";
  return workflowForm("accept-project", "Accept delivery", recordSelect("Project", "projectId", ready, "title"), "Accept delivery");
}

function renderLearning() {
  loadData("studentSkills", "/students/skills", { selectedSkills: [], allSkills: [] });
  loadData("studentRoadmap", "/students/roadmap", { roadmap: [] });
  const { selectedSkills = [], allSkills = [] } = state.cache.studentSkills;
  const selected = new Set(selectedSkills.map((item) => item.skillId ?? item.skill?.id));
  return `<div class="workspace-split">
    ${workspaceList("Learning roadmap", state.cache.studentRoadmap.roadmap ?? [], "Choose skills to start your roadmap.", (row) => rowContent(row.title, row.skill, statusBadge(row.status)))}
    ${allSkills.length ? workflowForm("student-skills", "Choose skills",
      allSkills.map((skill) => `<label class="check-field"><input type="checkbox" name="skillIds" value="${escapeHtml(skill.id)}" ${selected.has(skill.id) ? "checked" : ""}> ${escapeHtml(skill.name)}</label>`).join(""), "Save skills") : ""}
  </div>`;
}

function renderSkillsCatalogue() {
  loadData("skillsCatalogue", "/skills", []);
  return `<div class="workspace-split">
    ${workspaceList("Published skills", state.cache.skillsCatalogue, "No skills in the catalogue yet.", (item) => rowContent(item.name, item.category))}
    ${workflowForm("catalogue-skill", "Add or update a skill",
      '<label>Name<input name="name" placeholder="e.g. Web design" required minlength="2"></label><label>Category<input name="category" placeholder="e.g. Design" required minlength="2"></label><label>Description<textarea name="description"></textarea></label>', "Save skill")}
  </div>`;
}

function renderDraftAssistant(role) {
  const options = role === "STUDENT"
    ? [["task-helper", "Task guidance"], ["portfolio-description", "Portfolio description"], ["report-summary", "Report summary"]]
    : [["project-breakdown", "Project breakdown"], ["report-summary", "Report summary"]];
  return workflowForm("ai-draft", "Create a draft",
    `<label>Draft type<select name="feature">${options.map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}</select></label>
    <label>Notes<textarea name="prompt" minlength="3" maxlength="4000" placeholder="Describe the task or paste notes without contact details or credentials." required></textarea></label>
    <label>Draft<textarea name="output" rows="8"></textarea></label><p class="muted" data-draft-status role="status" hidden></p>`, "Generate draft");
}

function renderStudentEarnings() {
  loadData("studentEarnings", "/students/earnings", {});
  const earnings = state.cache.studentEarnings;
  return `<section class="grid stats">${stat("Approved cash", moneyOrEmpty(earnings.totalCashRewards))}${stat("Released cash", moneyOrEmpty(earnings.releasedCashRewards))}${stat("Pending release", moneyOrEmpty(earnings.pendingCashRewards))}</section>
  ${workspaceList("Approved tasks", earnings.approvedTasks ?? [], "No approved tasks yet.", (task) => rowContent(task.title, money(task.cashRewardAmount), statusBadge(task.status)))}`;
}

function developerAttendance(classes, students) {
  if (!classes.length || !students.length) return "";
  return workflowForm("attendance", "Class roster & attendance",
    recordSelect("Class", "classId", classes, "title") + recordSelect("Student", "studentId", students) +
    '<label class="check-field"><input type="checkbox" name="attended"> Attended</label>', "Save attendance");
}

function renderNotifications() {
  loadData("notifications", "/notifications", []);
  return workspaceList("Notifications", state.cache.notifications, "No notifications yet.", (item) =>
    rowContent(item.title, item.message, item.isRead ? "" : '<span class="pill blue">New</span>') +
      (item.isRead ? "" : `<button class="ghost-button" data-mutation="/notifications/${encodeURIComponent(item.id)}/read" data-method="PUT">Mark read</button>`));
}

function renderSupport(role) {
  const admin = role === "ADMIN";
  loadData("support", admin ? "/admin/complaints" : "/complaints", []);
  return `<div class="workspace-split">
    ${workspaceList("Requests", state.cache.support, "No support requests yet.", (item) =>
      rowContent(item.subject, item.description, statusBadge(item.status)) +
      (item.adminRemarks ? `<p class="muted">${escapeHtml(item.adminRemarks)}</p>` : ""))}
    ${admin ? (state.cache.support.length ? workflowForm("review-support", "Update request",
      recordSelect("Request", "complaintId", state.cache.support, "subject") +
      '<label>Status<select name="status"><option value="IN_REVIEW">In review</option><option value="RESOLVED">Resolved</option><option value="OPEN">Open</option></select></label><label>Response<textarea name="adminRemarks" maxlength="2000"></textarea></label>', "Save update") : "")
      : workflowForm("support", "New support request", '<label>Subject<input name="subject" required minlength="2"></label><label>Description<textarea name="description" required minlength="5"></textarea></label>', "Send request")}
  </div>`;
}

function adminReportList(kind, reports) {
  return workspaceList(`${kind === "student" ? "Student" : "Developer"} reports`, reports, "No reports yet.", (report) =>
    rowContent(report[kind]?.user?.fullName ?? kind, dateText(report.weekEndDate), statusBadge(report.status)) +
    `<details><summary>View report</summary><p>${escapeHtml(report.learned ?? report.topicsTaught)}</p><p>${escapeHtml(report.completedTask ?? report.clientProjectProgress)}</p><p>${escapeHtml(report.nextWeekGoal ?? report.nextWeekTeachingPlan)}</p></details>` +
    (report.status !== "REVIEWED" ? `<button class="ghost-button" data-mutation="/admin/reports/${kind}/${encodeURIComponent(report.id)}" data-method="PATCH">Mark reviewed</button>` : ""));
}

const profileFields = {
  STUDENT: { path: "/students", read: "/me", fields: { collegeName: "College", branch: "Branch", locationState: "State" } },
  DEVELOPER: { path: "/developers", read: "/me", fields: { brandName: "Brand name", whatsappContact: "Business contact", availableTeachingTime: "Teaching hours" } },
  CLIENT: { path: "/clients", read: "/profile", fields: { businessName: "Business name", ownerName: "Owner name", contactPhone: "Contact phone", location: "Location" } },
  PARTNER: { path: "/partners", read: "/profile", fields: { businessName: "Business name", ownerName: "Owner name", location: "Location", category: "Category", offerDetails: "Offer details" } }
};

function renderRoleProfile(role) {
  const spec = profileFields[role];
  loadData("profile", spec.path + spec.read, {});
  const profile = state.cache.profile;
  return workflowForm("role-profile", "Account details", Object.entries(spec.fields).map(([field, label]) =>
    `<label>${label}<input name="${field}" value="${escapeHtml(profile[field])}"></label>`).join(""), "Save profile");
}

function updateRoleProfile(data) {
  const spec = profileFields[state.session.user.role];
  const mandatory = ["brandName", "businessName", "collegeName", "branch", "locationState", "category"];
  const values = Object.fromEntries(Object.keys(spec.fields).map((field) => {
    const value = String(data[field] ?? "").trim();
    if (mandatory.includes(field) && value.length < 2) throw new Error(`${spec.fields[field]} needs at least two characters.`);
    return [field, value];
  }));
  return request(spec.path + "/profile", { method: "PUT", body: values });
}
