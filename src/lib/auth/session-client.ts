import type { UserRole } from "@/types/domain";

const STAFF_ROLES: UserRole[] = [
  "super_admin",
  "admin",
  "content_editor",
  "teacher",
];

export function isStaffRole(role: UserRole): boolean {
  return STAFF_ROLES.includes(role);
}
