import { randomBytes, scrypt, timingSafeEqual } from "crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

export async function hashPassword(plain: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");

  const derived = (await scryptAsync(plain, salt, 64)) as Buffer;
  return `${salt}:${derived.toString("hex")}`;
}

export async function verifyPassword(
  plain: string,
  stored: string,
): Promise<boolean> {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const derived = (await scryptAsync(plain, salt, 64)) as Buffer;
  const storedBuf = Buffer.from(keyHex, "hex");
  return (
    derived.length === storedBuf.length && timingSafeEqual(derived, storedBuf)
  );
}
