import assert from "node:assert/strict";
import { test } from "node:test";
import { can, parsePermissions, permissionsFor, rolePermissions, samePermissions } from "./permissions";

test("a bare role uses its preset", () => {
  assert.equal(can("support", "orders:manage"), true);
  assert.equal(can("support", "catalog:write"), false);
});

test("custom access replaces the role preset", () => {
  const staff = { role: "support" as const, permissions: parsePermissions(["catalog:write"]) };
  assert.equal(can(staff, "catalog:write"), true);
  assert.equal(can(staff, "orders:manage"), false);
});

test("null custom access falls back to the role preset", () => {
  assert.deepEqual(permissionsFor({ role: "editor", permissions: null }), rolePermissions("editor"));
});

test("an empty custom list grants nothing", () => {
  assert.deepEqual(permissionsFor({ role: "manager", permissions: [] }), []);
});

test("owners always have everything, even with a custom list", () => {
  assert.equal(can({ role: "owner", permissions: [] }, "staff:manage"), true);
});

test("parsePermissions drops unknown values and keeps canonical order", () => {
  assert.deepEqual(parsePermissions(["reports:view", "hack:all", 42, "orders:manage", "orders:manage"]), ["orders:manage", "reports:view"]);
});

test("samePermissions ignores order", () => {
  assert.equal(samePermissions(["orders:manage", "reports:view"], ["reports:view", "orders:manage"]), true);
  assert.equal(samePermissions(["orders:manage"], ["orders:manage", "reports:view"]), false);
});
