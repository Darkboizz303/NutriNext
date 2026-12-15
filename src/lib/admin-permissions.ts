export type AdminIdentityInput = {
  email: string | null | undefined;
  role: unknown;
  emailConfirmed: boolean;
  adminEmails: readonly string[];
  mainAdminEmail: string | null;
};

function normalizedEmail(email: string | null | undefined): string | null {
  const value = email?.trim().toLowerCase();
  return value || null;
}

export function isMainAdminIdentity(
  email: string | null | undefined,
  emailConfirmed: boolean,
  mainAdminEmail: string | null,
): boolean {
  const accountEmail = normalizedEmail(email);
  const configuredEmail = normalizedEmail(mainAdminEmail);
  return emailConfirmed && accountEmail !== null && accountEmail === configuredEmail;
}

export function isAdminIdentity(input: AdminIdentityInput): boolean {
  if (input.role === "admin") return true;
  const email = normalizedEmail(input.email);
  if (!input.emailConfirmed || !email) return false;
  return (
    email === normalizedEmail(input.mainAdminEmail) ||
    input.adminEmails.some((adminEmail) => normalizedEmail(adminEmail) === email)
  );
}

export function checkAdminBanPermission(input: {
  callerIsMainAdmin: boolean;
  targetIsAdmin: boolean;
  targetIsSelf: boolean;
}): { allowed: true } | { allowed: false; reason: string } {
  if (input.targetIsSelf) {
    return { allowed: false, reason: "You cannot ban or unban your own admin account." };
  }
  if (input.targetIsAdmin && !input.callerIsMainAdmin) {
    return { allowed: false, reason: "Only the main admin can ban or unban another admin." };
  }
  return { allowed: true };
}