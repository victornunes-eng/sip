import * as userRepo from "@/repository/user.repository";
import * as subjectRepo from "@/repository/subject.repository";
import * as progressRepo from "@/repository/progress.repository";
import { AppError } from "@/lib/errors";
import type { Subject } from "@prisma/client";

export type DashboardData = {
  user: { xp: number; streak: number; name: string };
  subjects: Subject[];
  completedLessonsCount: number;
};

export async function getDashboardData(userId: string): Promise<DashboardData> {
  const [user, subjects, completedLessonsCount] = await Promise.all([
    userRepo.findUserStats(userId),
    subjectRepo.listSubjects({ status: "PUBLISHED" }, 6),
    progressRepo.countCompletedLessons(userId),
  ]);
  if (!user) throw new AppError("Usuário não encontrado", "NOT_FOUND", 404);
  return { user, subjects, completedLessonsCount };
}
