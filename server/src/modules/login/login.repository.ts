import { prisma } from "../../lib/prisma.ts";

interface UserReturn {
  email: string;
  id: number;
  name: string;
  totalPoints: number;
  passwordHash: string | null;
}

export async function findUserByEmail(
  email: string,
): Promise<UserReturn | null> {
  const result = await prisma.user.findUnique({
    where: { email },
    select: {
      email: true,
      name: true,
      totalPoints: true,
      passwordHash: true,
      id: true,
    },
  });

  return result;
}

export async function createUser(
  email: string,
  name: string,
  passwordHash: string,
): Promise<Omit<UserReturn, "passwordHash">> {
  const result = await prisma.user.create({
    data: { email, name, passwordHash },
    select: { email: true, name: true, totalPoints: true, id: true },
  });

  return result;
}
