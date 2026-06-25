import { prisma } from "@/lib/prisma";
import type { Role, User } from "@prisma/client";

export type CreateUserData = {
  name: string;
  email: string;
  passwordHash: string;
};

export async function createUser(data: CreateUserData): Promise<User> {
  return prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      role: "STUDENT",
    },
  });
}

export async function findUserByEmail(email: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { email } });
}

export async function findUserById(id: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { id } });
}

export async function findUserStats(
  userId: string,
): Promise<{ xp: number; streak: number; name: string } | null> {
  return prisma.user.findUnique({
    where: { id: userId },
    select: { xp: true, streak: true, name: true },
  });
}

export async function listUsers(): Promise<
  Pick<User, "id" | "name" | "email" | "role" | "xp" | "streak" | "active">[]
> {
  return prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, xp: true, streak: true, active: true },
  });
}

export async function updateUserRole(id: string, role: Role): Promise<User> {
  return prisma.user.update({ where: { id }, data: { role } });
}

export async function updateUserActive(id: string, active: boolean): Promise<User> {
  return prisma.user.update({ where: { id }, data: { active } });
}
