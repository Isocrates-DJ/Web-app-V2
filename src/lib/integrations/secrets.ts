// AES-256-GCM credential encryption.
// One env var holds the master key; every record uses a fresh 12-byte IV.
//
// `INTEGRATION_ENC_KEY` must be a 32-byte secret encoded as base64 or hex.
// Generate one with: openssl rand -base64 32

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGO = "aes-256-gcm";
const IV_BYTES = 12;
const KEY_BYTES = 32;

function loadKey(): Buffer {
  const raw = process.env.INTEGRATION_ENC_KEY;
  if (!raw) {
    throw new Error(
      "INTEGRATION_ENC_KEY is not set. Generate one with `openssl rand -base64 32`.",
    );
  }
  // Accept base64, base64url, or hex. We pick the first that yields 32 bytes.
  for (const encoding of ["base64", "base64url", "hex"] as const) {
    try {
      const buf = Buffer.from(raw, encoding);
      if (buf.length === KEY_BYTES) return buf;
    } catch {
      /* fall through */
    }
  }
  throw new Error(
    `INTEGRATION_ENC_KEY must decode to ${KEY_BYTES} bytes (base64, base64url, or hex).`,
  );
}

export interface EncryptedPayload {
  v: 1;
  iv: string; // base64
  tag: string; // base64
  ct: string; // base64
}

// Encrypt arbitrary JSON-serializable credentials. The output is a short
// JSON string that goes into Integration.credentialsEncrypted.
export function encryptCredentials(plain: Record<string, unknown>): string {
  const key = loadKey();
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGO, key, iv);
  const json = Buffer.from(JSON.stringify(plain), "utf8");
  const ct = Buffer.concat([cipher.update(json), cipher.final()]);
  const tag = cipher.getAuthTag();
  const payload: EncryptedPayload = {
    v: 1,
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    ct: ct.toString("base64"),
  };
  return JSON.stringify(payload);
}

export function decryptCredentials(blob: string | null): Record<string, unknown> | null {
  if (!blob) return null;
  const key = loadKey();
  let parsed: EncryptedPayload;
  try {
    parsed = JSON.parse(blob) as EncryptedPayload;
  } catch {
    throw new Error("Encrypted credentials payload is not valid JSON.");
  }
  if (parsed.v !== 1) {
    throw new Error(`Unknown encrypted payload version: ${parsed.v}`);
  }
  const iv = Buffer.from(parsed.iv, "base64");
  const tag = Buffer.from(parsed.tag, "base64");
  const ct = Buffer.from(parsed.ct, "base64");
  const decipher = createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(tag);
  const plain = Buffer.concat([decipher.update(ct), decipher.final()]);
  return JSON.parse(plain.toString("utf8")) as Record<string, unknown>;
}
