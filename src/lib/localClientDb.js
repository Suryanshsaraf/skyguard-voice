import { getDemoUser } from "@/lib/localDb";

const DEMO_ROLE_KEY = "skyguard_demo_role";

export function getStoredDemoRole() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(DEMO_ROLE_KEY);
}

export function setStoredDemoRole(role) {
  if (typeof window === "undefined") return;
  if (role) {
    window.localStorage.setItem(DEMO_ROLE_KEY, role);
    document.cookie = `${DEMO_ROLE_KEY}=${role}; path=/; SameSite=Lax`;
  } else {
    window.localStorage.removeItem(DEMO_ROLE_KEY);
    document.cookie = `${DEMO_ROLE_KEY}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  }
}

async function callLocalDb(entity, method, args) {
  const role = getStoredDemoRole();
  const res = await fetch("/api/local-db", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(role ? { "x-demo-role": role } : {}),
    },
    body: JSON.stringify({ entity, method, args }),
  });
  const payload = await res.json();
  if (!res.ok || !payload.ok) {
    throw Object.assign(new Error(payload.error || "Local DB request failed"), { status: res.status });
  }
  return payload.result;
}

export const localClientDb = {
  auth: {
    hasToken: () => Boolean(getStoredDemoRole()),
    isAuthenticated: async () => Boolean(getStoredDemoRole()),
    me: async () => {
      const role = getStoredDemoRole();
      if (!role) throw Object.assign(new Error("Unauthorized"), { status: 401 });
      return getDemoUser(role);
    },
    logout: (redirectUrl) => {
      setStoredDemoRole(null);
      if (typeof window !== "undefined") {
        window.location.href = redirectUrl || "/login";
      }
    },
    redirectToLogin: (returnTo) => {
      if (typeof window !== "undefined") {
        const q = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : "";
        window.location.href = `/login${q}`;
      }
    },
    setToken: () => {},
  },
  entities: new Proxy(
    {},
    {
      get(_, entity) {
        return {
          list: (...args) => callLocalDb(String(entity), "list", args),
          filter: (...args) => callLocalDb(String(entity), "filter", args),
          count: (...args) => callLocalDb(String(entity), "count", args),
          get: (...args) => callLocalDb(String(entity), "get", args),
          create: (...args) => callLocalDb(String(entity), "create", args),
          update: (...args) => callLocalDb(String(entity), "update", args),
          updateMany: (...args) => callLocalDb(String(entity), "updateMany", args),
          delete: (...args) => callLocalDb(String(entity), "delete", args),
        };
      },
    },
  ),
  integrations: { Core: { UploadFile: async () => ({ file_url: "" }) } },
};
