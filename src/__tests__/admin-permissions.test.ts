import { describe, expect, it } from "vitest";
import {
  checkAdminBanPermission,
  isAdminIdentity,
  isMainAdminIdentity,
} from "../lib/admin-permissions.ts";

describe("admin identity", () => {
  it("recognizes the confirmed main-admin email regardless of letter case", () => {
    expect(isMainAdminIdentity("ArhamChhajed69@Example.com", true, "arhamchhajed69@example.com")).toBe(true);
    expect(isMainAdminIdentity("arhamchhajed69@example.com", false, "arhamchhajed69@example.com")).toBe(false);
  });

  it("recognizes confirmed allowlisted admins and server-assigned admin roles", () => {
    expect(isAdminIdentity({
      email: "admin@example.com",
      role: null,
      emailConfirmed: true,
      adminEmails: ["ADMIN@example.com"],
      mainAdminEmail: null,
    })).toBe(true);
    expect(isAdminIdentity({
      email: null,
      role: "admin",
      emailConfirmed: false,
      adminEmails: [],
      mainAdminEmail: null,
    })).toBe(true);
  });
});

describe("admin ban permissions", () => {
  it("lets the main admin ban other admins and ordinary users", () => {
    expect(checkAdminBanPermission({ callerIsMainAdmin: true, targetIsAdmin: true, targetIsSelf: false })).toEqual({ allowed: true });
    expect(checkAdminBanPermission({ callerIsMainAdmin: true, targetIsAdmin: false, targetIsSelf: false })).toEqual({ allowed: true });
  });

  it("lets other admins manage ordinary accounts but not any admin account", () => {
    expect(checkAdminBanPermission({ callerIsMainAdmin: false, targetIsAdmin: false, targetIsSelf: false })).toEqual({ allowed: true });
    expect(checkAdminBanPermission({ callerIsMainAdmin: false, targetIsAdmin: true, targetIsSelf: false })).toEqual({
      allowed: false,
      reason: "Only the main admin can ban or unban another admin.",
    });
  });

  it("never lets an admin ban or unban their own account", () => {
    expect(checkAdminBanPermission({ callerIsMainAdmin: true, targetIsAdmin: true, targetIsSelf: true }).allowed).toBe(false);
    expect(checkAdminBanPermission({ callerIsMainAdmin: false, targetIsAdmin: true, targetIsSelf: true }).allowed).toBe(false);
  });
});