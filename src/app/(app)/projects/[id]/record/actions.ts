"use server";

import { getCurrentUser } from "@/lib/auth/current-user";
import { prisma } from "@/lib/db/prisma";

export async function updateProjectScript(projectId: string, script: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project || project.userId !== user.id) throw new Error("Not found");

  const trimmed = script.trim();
  await prisma.project.update({
    where: { id: projectId },
    data: { script: trimmed.length > 0 ? trimmed : null },
  });
}
