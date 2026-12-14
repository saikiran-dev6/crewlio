export enum UserRole {
  STUDENT = "STUDENT",
  DEVELOPER = "DEVELOPER",
  CLIENT = "CLIENT",
  PARTNER = "PARTNER",
  ADMIN = "ADMIN"
}

export enum UserStatus {
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
  SUSPENDED = "SUSPENDED"
}

export enum ProjectSource {
  DEVELOPER_SIDE = "DEVELOPER_SIDE",
  PLATFORM_SIDE = "PLATFORM_SIDE"
}

export enum ProjectStatus {
  NEW = "NEW",
  REQUIREMENT_COLLECTED = "REQUIREMENT_COLLECTED",
  ASSIGNED_TO_DEVELOPER = "ASSIGNED_TO_DEVELOPER",
  TASKS_CREATED = "TASKS_CREATED",
  IN_PROGRESS = "IN_PROGRESS",
  UNDER_REVIEW = "UNDER_REVIEW",
  CLIENT_REVISION = "CLIENT_REVISION",
  COMPLETED = "COMPLETED",
  DELIVERED = "DELIVERED",
  PAYMENT_COMPLETED = "PAYMENT_COMPLETED"
}

export enum PaymentStatus {
  UNPAID = "UNPAID",
  PARTIAL = "PARTIAL",
  PAID = "PAID",
  RELEASED = "RELEASED",
  CANCELLED = "CANCELLED"
}

export enum TaskStatus {
  ASSIGNED = "ASSIGNED",
  IN_PROGRESS = "IN_PROGRESS",
  SUBMITTED = "SUBMITTED",
  NEEDS_CORRECTION = "NEEDS_CORRECTION",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
  ADDED_TO_PORTFOLIO = "ADDED_TO_PORTFOLIO",
  REWARD_GIVEN = "REWARD_GIVEN"
}

export enum ReportStatus {
  PENDING = "PENDING",
  SUBMITTED = "SUBMITTED",
  REVIEWED = "REVIEWED"
}

export enum CouponStatus {
  PENDING = "PENDING",
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  EXPIRED = "EXPIRED",
  REJECTED = "REJECTED"
}

export enum SkillLevel {
  BEGINNER = "BEGINNER",
  INTERMEDIATE = "INTERMEDIATE",
  ADVANCED = "ADVANCED"
}

export enum BTechYear {
  FIRST_YEAR = "FIRST_YEAR",
  SECOND_YEAR = "SECOND_YEAR",
  THIRD_YEAR = "THIRD_YEAR",
  FOURTH_YEAR = "FOURTH_YEAR"
}

export enum LanguagePreference {
  ENGLISH = "ENGLISH",
  TELUGU = "TELUGU"
}

export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

export type DashboardMetric = {
  label: string;
  value: string | number;
  tone?: "blue" | "purple" | "green" | "gold" | "neutral";
};

export type RoleDashboardSummary = {
  role: UserRole;
  title: string;
  subtitle: string;
  metrics: DashboardMetric[];
  actions: string[];
};
