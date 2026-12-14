import { UserRole } from "@crewlio/shared-types";

export const roleEmails: Record<UserRole, string> = {
  [UserRole.STUDENT]: "student1@crewlio.in",
  [UserRole.DEVELOPER]: "developer1@crewlio.in",
  [UserRole.CLIENT]: "client1@crewlio.in",
  [UserRole.PARTNER]: "partner1@crewlio.in",
  [UserRole.ADMIN]: "admin@crewlio.in"
};

export const roleLabels: Record<UserRole, string> = {
  [UserRole.STUDENT]: "Student",
  [UserRole.DEVELOPER]: "Developer",
  [UserRole.CLIENT]: "Client",
  [UserRole.PARTNER]: "Partner",
  [UserRole.ADMIN]: "Admin"
};

export const onboarding = [
  {
    title: "Learn from real freelancers",
    body: "Night sessions led by developers already working with clients."
  },
  {
    title: "Work on real projects",
    body: "Practice tasks and client tasks are reviewed before delivery."
  },
  {
    title: "Earn money and rewards",
    body: "Approved real work can unlock cash, points, and partner coupons."
  },
  {
    title: "Build from first year",
    body: "Turn every verified task into portfolio proof before graduation."
  }
];

export const studentTasks = [
  {
    id: "task-1",
    title: "Restaurant home page hero",
    project: "Spice Street Website",
    status: "NEEDS_CORRECTION",
    reward: "100 pts + INR 500",
    due: "Tonight, 10:30 PM",
    feedback: "Improve mobile spacing and add one clear call button."
  },
  {
    id: "task-2",
    title: "Cafe menu poster draft",
    project: "Campus Brew Posters",
    status: "SUBMITTED",
    reward: "40 pts",
    due: "Under review",
    feedback: "Waiting for mentor review."
  },
  {
    id: "task-3",
    title: "SEO keywords for gym",
    project: "IronPulse Local SEO",
    status: "APPROVED",
    reward: "100 pts + portfolio badge",
    due: "Completed",
    feedback: "Approved and ready for portfolio."
  }
];

export const coupons = [
  {
    title: "10 percent off biryani combo",
    partner: "Biryani Bowl",
    points: 80,
    category: "Restaurant",
    expires: "30 days"
  },
  {
    title: "Free cold coffee upgrade",
    partner: "Campus Brew",
    points: 120,
    category: "Cafe",
    expires: "18 days"
  },
  {
    title: "Box cricket weekday discount",
    partner: "Boundary Box Cricket",
    points: 160,
    category: "Box Cricket",
    expires: "45 days"
  }
];

export const projects = [
  {
    title: "Spice Street Website Project",
    source: "DEVELOPER_SIDE",
    status: "IN_PROGRESS",
    budget: "INR 10,000",
    service: "Website Development"
  },
  {
    title: "Campus Brew Poster Pack",
    source: "PLATFORM_SIDE",
    status: "TASKS_CREATED",
    budget: "INR 12,000",
    service: "Poster Design"
  },
  {
    title: "IronPulse Local SEO",
    source: "DEVELOPER_SIDE",
    status: "UNDER_REVIEW",
    budget: "INR 10,000",
    service: "SEO"
  }
];

export const adminUsers = [
  { name: "Aarav Reddy", role: "STUDENT", status: "APPROVED" },
  { name: "Ravi PixelForge", role: "DEVELOPER", status: "APPROVED" },
  { name: "Campus Brew", role: "PARTNER", status: "PENDING" },
  { name: "BrightPath Coaching", role: "CLIENT", status: "APPROVED" }
];

export const dashboardCopy = {
  [UserRole.STUDENT]: {
    title: "Student Dashboard",
    subtitle: "Tonight: practical demo, task correction, and portfolio progress.",
    metrics: [
      ["Learning", "64%", "blue"],
      ["Tasks", "3 active", "purple"],
      ["Points", "520", "green"],
      ["Portfolio", "68%", "gold"]
    ],
    actions: ["Submit work", "Sunday report", "Build portfolio", "Redeem coupon"]
  },
  [UserRole.DEVELOPER]: {
    title: "Developer Dashboard",
    subtitle: "Manage night classes, client work, reviews, reports, and earnings.",
    metrics: [
      ["Students", "18", "blue"],
      ["Projects", "6 active", "purple"],
      ["Reviews", "9 pending", "gold"],
      ["Earnings", "INR 42k", "green"]
    ],
    actions: ["Create project", "Assign task", "Review submissions", "Mentor report"]
  },
  [UserRole.CLIENT]: {
    title: "Client Dashboard",
    subtitle: "Track requirements, revisions, project status, and payments.",
    metrics: [
      ["Projects", "3", "blue"],
      ["In review", "1", "purple"],
      ["Revisions", "1", "gold"],
      ["Paid", "INR 10k", "green"]
    ],
    actions: ["Request project", "View revisions", "Track payment", "Give feedback"]
  },
  [UserRole.PARTNER]: {
    title: "Partner Dashboard",
    subtitle: "Create offers, verify student coupons, and track visits.",
    metrics: [
      ["Offers", "4 active", "blue"],
      ["Today", "7 redeemed", "green"],
      ["Visits", "83", "purple"],
      ["Reach", "664", "gold"]
    ],
    actions: ["Create offer", "Verify coupon", "History", "Business profile"]
  },
  [UserRole.ADMIN]: {
    title: "Admin Dashboard",
    subtitle: "Approve users, monitor reports, payments, coupons, and disputes.",
    metrics: [
      ["Students", "20", "blue"],
      ["Developers", "5", "purple"],
      ["Projects", "10", "green"],
      ["Commission", "INR 7.5k", "gold"]
    ],
    actions: ["Approve users", "Reports", "Payments", "Coupons"]
  }
} as const;
