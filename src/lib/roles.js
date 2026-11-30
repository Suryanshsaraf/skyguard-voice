import { LayoutDashboard, PhoneCall, Radio, ShieldCheck, TriangleAlert, Wrench } from "lucide-react";

export const ROLES = ["admin", "officer", "technician", "caretaker"];

export const ROLE_LABELS = {
  admin: "Network admin",
  officer: "District officer",
  technician: "Field technician",
  caretaker: "Station caretaker",
};

export const ROLE_SHORT = {
  admin: "Admin",
  officer: "Officer",
  technician: "Technician",
  caretaker: "Caretaker",
};

/** Staff type lives outside `role` (which stays admin/user for access rules). */
export function roleOf(user) {
  return ROLES.includes(user?.staff_role) ? user.staff_role : "admin";
}

export const NAV = [
  { to: "/overview", label: "Overview", icon: LayoutDashboard, roles: ROLES },
  { to: "/stations", label: "Stations", icon: Radio, roles: ROLES },
  { to: "/incidents", label: "Incidents", icon: TriangleAlert, roles: ROLES },
  { to: "/tickets", label: "Maintenance", icon: Wrench, roles: ["admin", "officer", "technician"] },
  { to: "/calls", label: "Voice checks", icon: PhoneCall, roles: ["admin", "officer"] },
  { to: "/admin", label: "Admin & QC", icon: ShieldCheck, roles: ["admin", "officer"] },
];

export function navFor(role) {
  return NAV.filter((item) => item.roles.includes(role));
}

export function initialsOf(name, email) {
  const source = (name || email || "SG").trim();
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return (parts[0]?.[0] || "S").concat(parts[1]?.[0] || parts[0]?.[1] || "G").toUpperCase();
}