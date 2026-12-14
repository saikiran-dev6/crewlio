const workspaceRoles = {
  STUDENT: {
    title: "Student",
    groups: [
      ["Workspace", [["overview", "Overview", "grid"], ["tasks", "Tasks", "list"], ["classes", "Night classes", "calendar"]]],
      ["Progress", [["learning", "Skills & roadmap", "list"], ["report", "Sunday report", "file"], ["portfolio", "Portfolio", "folder"], ["coupons", "Points & coupons", "wallet"], ["earnings", "Earnings", "wallet"], ["assistant", "Draft assistant", "file"]]]
    ]
  },
  DEVELOPER: {
    title: "Developer",
    groups: [
      ["Workspace", [["overview", "Overview", "grid"], ["projects", "Projects", "folder"], ["reviews", "Task reviews", "list"]]],
      ["Mentoring", [["classes", "Night classes", "calendar"], ["progress", "Student progress", "users"], ["report", "Weekly reports", "file"], ["earnings", "Earnings", "wallet"], ["assistant", "Draft assistant", "file"]]]
    ]
  },
  CLIENT: {
    title: "Client",
    groups: [["Workspace", [["overview", "Overview", "grid"], ["projects", "Projects", "folder"], ["request", "New request", "plus"], ["payments", "Payment history", "wallet"]]]]
  },
  PARTNER: {
    title: "Partner",
    groups: [["Workspace", [["overview", "Overview", "grid"], ["offers", "Offers", "tag"], ["verify", "Verify coupon", "check"], ["redemptions", "Redemption history", "list"]]]]
  },
  ADMIN: {
    title: "Admin",
    groups: [
      ["Operations", [["overview", "Overview", "grid"], ["users", "User approvals", "users"], ["projects", "Projects", "folder"], ["reports", "Reports", "file"], ["skills", "Skills catalogue", "list"]]],
      ["Finance & rewards", [["payments", "Payments", "wallet"], ["coupons", "Coupon approvals", "tag"]]]
    ]
  }
};

for (const [role, workspace] of Object.entries(workspaceRoles)) {
  workspace.groups.push(["Account", [
    ...(role === "ADMIN" ? [] : [["profile", "Profile", "users"]]),
    ["alerts", "Notifications", "file"], ["support", role === "ADMIN" ? "Support requests" : "Support", "file"]
  ]]);
}

const workspaceIcons = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  wallet: '<path d="M20 8V6H6a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8"/><path d="M17 15h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  tag: '<path d="M20 13 13 20a2 2 0 0 1-3 0l-7-7V3h10l7 7a2 2 0 0 1 0 3Z"/><path d="M7.5 7.5h.01"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4m-3-12a4 4 0 0 1 0 8"/><circle cx="9" cy="7" r="4"/>',
  refresh: '<path d="M20 7a9 9 0 1 0 1 8M20 3v5h-5"/>',
  logout: '<path d="M10 17l5-5-5-5m5 5H3m9-9h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/>'
};

function workspaceIcon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${workspaceIcons[name]}</svg>`;
}

function workspaceViewPath(role, view) {
  const path = accountPath(role, "dashboard");
  return view === "overview" ? path : `${path}?view=${encodeURIComponent(view)}`;
}

function workspaceView(role, view) {
  return workspaceRoles[role].groups.flatMap(([, links]) => links).find(([id]) => id === view)
    ?? workspaceRoles[role].groups[0][1][0];
}

function workspaceSidebar(role, view) {
  const workspace = workspaceRoles[role];
  return `<aside class="workspace-sidebar">
    <a class="brand workspace-brand" href="${workspaceViewPath(role, "overview")}" data-view="overview">
      <span class="brand-mark" aria-hidden="true">C</span>
      <span>Crewlio<small>${workspace.title} portal</small></span>
    </a>
    <nav aria-label="${workspace.title} navigation">
      ${workspace.groups.map(([group, links]) => `
        <div class="workspace-nav-group">
          <p>${group}</p>
          ${links.map(([id, label, icon]) => `
            <a href="${workspaceViewPath(role, id)}" data-view="${id}" ${id === view ? 'aria-current="page"' : ""}>
              ${workspaceIcon(icon)}<span>${label}</span>
            </a>`).join("")}
        </div>`).join("")}
    </nav>
  </aside>`;
}

function workspaceShortcuts(role, views) {
  return `<div class="workspace-shortcuts">${views.map((id) => {
    const [, label, icon] = workspaceView(role, id);
    return `<a href="${workspaceViewPath(role, id)}" data-view="${id}">${workspaceIcon(icon)}${label}</a>`;
  }).join("")}</div>`;
}

function statusText(value) {
  return String(value ?? "").toLowerCase().replaceAll("_", " ").replace(/^\w/, (first) => first.toUpperCase());
}

function statusBadge(value) {
  const tone = ["APPROVED", "ACTIVE", "PAID", "RELEASED", "REDEEMED", "COMPLETED", "DELIVERED"].includes(value)
    ? "green"
    : ["PENDING", "NEW", "ASSIGNED", "NEEDS_CORRECTION", "CLIENT_REVISION"].includes(value)
      ? "amber"
      : ["REJECTED", "SUSPENDED", "CANCELLED", "EXPIRED"].includes(value) ? "red" : "blue";
  return value ? `<span class="pill ${tone}">${escapeHtml(statusText(value))}</span>` : "";
}

function workspaceList(title, items, emptyText, renderItem) {
  return `<section class="workspace-panel">
    <h2>${title}</h2>
    ${items.length ? `<ul class="workspace-list">${items.map((item) => `<li>${renderItem(item)}</li>`).join("")}</ul>`
      : `<p class="empty">${emptyText}</p>`}
  </section>`;
}

function rowContent(title, detail, status = "") {
  return `<div class="workspace-row">
    <div><strong>${escapeHtml(title)}</strong>${detail ? `<p>${escapeHtml(detail)}</p>` : ""}</div>${status}
  </div>`;
}
