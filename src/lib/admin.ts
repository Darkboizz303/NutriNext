/** App creators — their own device shows an unlimited streak and daily score. */
export const ADMIN_NAMES = ["Athang", "Arham"];

export function isAdminName(name?: string | null) {
  const n = (name ?? "").trim().toLowerCase();
  if (!n) return false;
  return ADMIN_NAMES.some((a) => n.includes(a.toLowerCase()));
}

/** Value shown instead of a number for admin devices. */
export const ADMIN_INFINITY = "♾️";
