import { BadRequestError, UnauthorizedError } from "@badge/http-errors";
import { hashPassword, verifyPassword } from "../../utils/password.ts";
import { createUser, findUserByEmail } from "./login.repository.ts";
import { signAccessToken } from "../../utils/jwt.ts";

export async function loginUser(email: string, password: string) {
  const user = await findUserByEmail(email);

  if (!user || !user.passwordHash) {
    throw new UnauthorizedError("Wrong email or password");
  }

  const verifiedPassword = await verifyPassword(password, user.passwordHash);

  if (!verifiedPassword) {
    throw new UnauthorizedError("Wrong email or password");
  }

  const token = await signAccessToken(user.id);

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      totalPoints: user.totalPoints,
    },
    token,
  };
}

export async function registerUser(
  email: string,
  name: string,
  password: string,
) {
  const user = await findUserByEmail(email);

  if (user) {
    throw new BadRequestError("Email already in use");
  }
  const passwordHash = await hashPassword(password);

  const result = await createUser(email, name, passwordHash);

  return result;
}
