const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000";

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  token?: string | null;
};

export type SessionUser = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  status: string;
};

export type Session = {
  token: string;
  refreshToken?: string;
  user: SessionUser;
};

let memorySession: Session | null = null;

function getLocalStorage() {
  try {
    if (typeof globalThis !== "undefined" && "localStorage" in globalThis) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }

  return null;
}

export async function saveSession(session: Session) {
  memorySession = session;
  getLocalStorage()?.setItem("crewlio.session", JSON.stringify(session));
}

export async function getSession() {
  if (memorySession) {
    return memorySession;
  }

  const stored = getLocalStorage()?.getItem("crewlio.session");
  if (!stored) {
    return null;
  }

  memorySession = JSON.parse(stored) as Session;
  return memorySession;
}

export async function clearSession() {
  memorySession = null;
  getLocalStorage()?.removeItem("crewlio.session");
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const session = await getSession();
  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(session?.token || options.token
        ? { Authorization: `Bearer ${options.token ?? session?.token}` }
        : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.message ?? "Crewlio request failed");
  }

  return payload?.data as T;
}

type LoginInput = {
  email: string;
  password: string;
  role?: string;
};

export async function login(input: LoginInput) {
  const { role, ...credentials } = input;
  const admin = role === "ADMIN";
  const data = await apiRequest<Session>(admin ? "/auth/admin/login" : "/auth/login", {
    method: "POST",
    body: admin ? credentials : input
  });
  await saveSession(data);
  return data;
}

export async function logout() {
  const session = await getSession();
  if (session?.refreshToken) {
    await apiRequest("/auth/logout", {
      method: "POST",
      body: { refreshToken: session.refreshToken }
    }).catch(() => undefined);
  }
  await clearSession();
}

export async function getHealth() {
  return apiRequest("/health");
}

export const studentApi = {
  dashboard: () => apiRequest("/students/dashboard"),
  tasks: () => apiRequest("/students/tasks"),
  submitTask: (id: string, body: { submissionLink: string; notes?: string; fileUrl?: string }) =>
    apiRequest(`/students/tasks/${id}/submit`, { method: "POST", body }),
  weeklyReport: (body: Record<string, unknown>) =>
    apiRequest("/students/reports/weekly", { method: "POST", body }),
  portfolioItem: (body: Record<string, unknown>) =>
    apiRequest("/students/portfolio/items", { method: "POST", body }),
  redeemCoupon: (id: string) => apiRequest(`/coupons/${id}/redeem`, { method: "POST" }),
  coupons: () => apiRequest("/coupons"),
  points: () => apiRequest("/students/points")
};

export const developerApi = {
  createProject: (body: Record<string, unknown>) =>
    apiRequest("/developers/projects", { method: "POST", body }),
  reviewTask: (id: string, body: Record<string, unknown>) =>
    apiRequest(`/developers/tasks/${id}/review`, { method: "POST", body }),
  weeklyReport: (body: Record<string, unknown>) =>
    apiRequest("/developers/reports/weekly", { method: "POST", body }),
  createNightClass: (body: Record<string, unknown>) =>
    apiRequest("/developers/night-classes", { method: "POST", body })
};

export const partnerApi = {
  createOffer: (body: Record<string, unknown>) =>
    apiRequest("/partners/offers", { method: "POST", body }),
  verifyCoupon: (body: Record<string, unknown>) =>
    apiRequest("/partners/verify-coupon", { method: "POST", body })
};

export const adminApi = {
  approveUser: (id: string, status: string) =>
    apiRequest(`/admin/users/${id}/status`, { method: "PUT", body: { status } }),
  createPayment: (body: Record<string, unknown>) =>
    apiRequest("/admin/payments", { method: "POST", body }),
  releasePayment: (id: string) => apiRequest(`/admin/payments/${id}/release`, { method: "POST" }),
  updateCouponStatus: (id: string, status: string) =>
    apiRequest(`/admin/coupons/${id}/status`, { method: "PUT", body: { status } })
};

export const aiApi = {
  portfolioDescription: (prompt: string) =>
    apiRequest<{ output: string; usedMock: boolean }>("/ai/portfolio-description", {
      method: "POST",
      body: { prompt }
    }),
  reportSummary: (prompt: string) =>
    apiRequest<{ output: string; usedMock: boolean }>("/ai/report-summary", {
      method: "POST",
      body: { prompt }
    }),
  taskHelper: (prompt: string) =>
    apiRequest<{ output: string; usedMock: boolean }>("/ai/task-helper", {
      method: "POST",
      body: { prompt }
    })
};
