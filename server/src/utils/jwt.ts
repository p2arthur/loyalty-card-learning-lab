import { SignJWT } from "jose";
import { config } from "../config.ts";

const secret = new TextEncoder().encode(config.JWT_SECRET);

export async function signAccessToken(userId: number): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(secret);
}
