import { describe, it, expect } from "vitest";
import path from "node:path";
import { resolveSafePath, isDenied } from "../src/sandbox/path-utils.js";

describe("resolveSafePath", () => {
  // Use platform-appropriate paths for testing
  const workspaceRoot = path.resolve("/workspace/project");

  it("resolves relative path within workspace", () => {
    const result = resolveSafePath(workspaceRoot, "src/index.ts");
    expect(result).toBe(path.join(workspaceRoot, "src", "index.ts"));
  });

  it("rejects path traversal attempts", () => {
    expect(() => resolveSafePath(workspaceRoot, "../../../etc/passwd")).toThrow("Path traversal");
  });

  it("rejects absolute paths outside workspace", () => {
    expect(() => resolveSafePath(workspaceRoot, "/etc/passwd")).toThrow("Path traversal");
  });

  it("handles double dots in middle of path", () => {
    expect(() => resolveSafePath(workspaceRoot, "src/../../../etc/passwd")).toThrow("Path traversal");
  });

  it("allows absolute paths within workspace", () => {
    const absolutePath = path.join(workspaceRoot, "src", "file.ts");
    const result = resolveSafePath(workspaceRoot, absolutePath);
    expect(result).toBe(absolutePath);
  });
});

describe("isDenied", () => {
  const denylist = [".env", ".env.*", "**/*.key", "**/secrets/**"];

  it("denies .env file", () => {
    expect(isDenied(".env", denylist)).toBe(true);
  });

  it("denies .env.local file", () => {
    expect(isDenied(".env.local", denylist)).toBe(true);
  });

  it("denies key files", () => {
    expect(isDenied("certs/server.key", denylist)).toBe(true);
  });

  it("denies files in secrets directory", () => {
    expect(isDenied("config/secrets/db.json", denylist)).toBe(true);
  });

  it("allows normal source files", () => {
    expect(isDenied("src/index.ts", denylist)).toBe(false);
  });

  it("allows package.json", () => {
    expect(isDenied("package.json", denylist)).toBe(false);
  });
});
