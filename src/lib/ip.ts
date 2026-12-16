import { createHash } from "node:crypto";

/** Returns a SHA-256 hex digest of an IP address so raw IPs are never stored. */
export function hashIp(ip: string): string {
  return createHash("sha256").update(ip).digest("hex");
}
