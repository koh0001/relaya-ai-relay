import path from "node:path";

export function resolveSafePath(workspaceRoot: string, filePath: string): string {
  const absoluteRoot = path.resolve(workspaceRoot);
  const resolved = path.resolve(absoluteRoot, filePath);

  if (!resolved.startsWith(absoluteRoot + path.sep) && resolved !== absoluteRoot) {
    throw new Error(`Path traversal detected: ${filePath}`);
  }

  return resolved;
}

export function isDenied(filePath: string, denylist: string[]): boolean {
  const normalized = filePath.replace(/\\/g, "/");

  for (const pattern of denylist) {
    if (matchPattern(normalized, pattern)) {
      return true;
    }
  }

  return false;
}

function matchPattern(filePath: string, pattern: string): boolean {
  // Handle different pattern types

  // Pattern: **/secrets/** - matches any file inside a secrets directory
  if (pattern.startsWith("**/") && pattern.endsWith("/**")) {
    const dirName = pattern.slice(3, -3); // Extract "secrets"
    const regex = new RegExp(`(^|/)${escapeRegex(dirName)}/`);
    return regex.test(filePath);
  }

  // Pattern: **/*.key - matches any .key file anywhere
  if (pattern.startsWith("**/")) {
    const subPattern = pattern.slice(3); // Remove "**/""
    const regex = new RegExp(`(^|/)${globToRegex(subPattern)}$`);
    return regex.test(filePath);
  }

  // Pattern: .env.* - matches .env.local, .env.production, etc.
  if (pattern.includes("*") && !pattern.includes("/")) {
    const regex = new RegExp(`(^|/)${globToRegex(pattern)}$`);
    return regex.test(filePath);
  }

  // Exact match patterns like ".env"
  const regex = new RegExp(`(^|/)${escapeRegex(pattern)}$`);
  return regex.test(filePath);
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function globToRegex(glob: string): string {
  return glob
    .replace(/\./g, "\\.")
    .replace(/\*/g, "[^/]*");
}
