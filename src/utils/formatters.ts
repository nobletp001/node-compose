import type { ZodError } from "zod";

export function formatZodErrors(err: ZodError): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of err.issues) {
    const path = issue.path.join(".") || "_global";
    (out[path] ??= []).push(issue.message);
  }
  return out;
}

// Mongoose duplicate key → { field: ["Already exists"] }
export function formatMongoDuplicate(err: any): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  // err.code === 11000 for duplicate keys
  if (err?.code === 11000) {
    const keys = Object.keys(err.keyPattern ?? err.keyValue ?? {});
    if (keys.length) {
      for (const k of keys) (out[k] ??= []).push("Already exists");
    } else {
      out["_global"] = ["Duplicate key"];
    }
  }
  return out;
}
