import bcrypt from "bcryptjs";
import { z } from "zod";
import * as userRepository from "@/repository/user.repository";
import { AppError } from "@/lib/errors";
import type { User } from "@prisma/client";

export const registerSchema = z.object({
  name: z.string().min(1, "Nome obrigatório"),
  email: z.string().email("E-mail inválido"),
  password: z.string().min(8, "A senha deve ter no mínimo 8 caracteres"),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export type RegisterResult = Pick<User, "id" | "name" | "email" | "role">;

export async function register(data: RegisterInput): Promise<RegisterResult> {
  const existing = await userRepository.findUserByEmail(data.email);
  if (existing) {
    throw new AppError("Este e-mail já está cadastrado", "EMAIL_CONFLICT", 409);
  }

  const passwordHash = await bcrypt.hash(data.password, 12);
  const user = await userRepository.createUser({
    name: data.name,
    email: data.email,
    passwordHash,
  });

  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
