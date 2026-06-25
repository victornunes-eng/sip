import { z } from "zod";
import * as userRepo from "@/repository/user.repository";
import { AppError } from "@/lib/errors";
import type { Role, User } from "@prisma/client";

export const updateRoleSchema = z.object({
  role: z.enum(["STUDENT", "TEACHER", "ADMIN"]),
});

export const updateStatusSchema = z.object({
  active: z.boolean(),
});

export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;

function requireAdmin(role: Role): void {
  if (role !== "ADMIN") {
    throw new AppError("Sem permissão", "FORBIDDEN", 403);
  }
}

export async function listUsers(
  requestingRole: Role,
): Promise<Pick<User, "id" | "name" | "email" | "role" | "xp" | "streak" | "active">[]> {
  requireAdmin(requestingRole);
  return userRepo.listUsers();
}

export async function updateUserRole(
  requestingRole: Role,
  targetId: string,
  data: UpdateRoleInput,
): Promise<User> {
  requireAdmin(requestingRole);
  const user = await userRepo.findUserById(targetId);
  if (!user) throw new AppError("Usuário não encontrado", "NOT_FOUND", 404);
  return userRepo.updateUserRole(targetId, data.role);
}

export async function updateUserStatus(
  requestingRole: Role,
  targetId: string,
  data: UpdateStatusInput,
): Promise<User> {
  requireAdmin(requestingRole);
  const user = await userRepo.findUserById(targetId);
  if (!user) throw new AppError("Usuário não encontrado", "NOT_FOUND", 404);
  return userRepo.updateUserActive(targetId, data.active);
}
