import { notFound, redirect } from "next/navigation";
import { LessonPlayer } from "@/features/lesson/lesson-player";
import { getSessionUserId, isStaffRole } from "@/lib/auth/session";
import { getRepository } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export default async function LessonPage({
  params,
  searchParams,
}: {
  params: Promise<{ lessonId: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const { lessonId } = await params;
  const { preview } = await searchParams;

  const repo = getRepository();
  const ctx = await repo.getUserContext(userId);
  if (!ctx) redirect("/login");

  const isPreview = preview === "true" && isStaffRole(ctx.profile.role);
  const detail = await repo.getLessonDetail(userId, lessonId, isPreview);
  if (!detail) notFound();

  return <LessonPlayer detail={detail} isPreview={isPreview} />;
}
