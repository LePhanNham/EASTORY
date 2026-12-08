import { AdminConsole } from "@/features/admin/admin-console";
import { getRepository } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const repo = getRepository();
  const [courses, analytics] = await Promise.all([
    repo.listAdminCourses(),
    repo.getAdminAnalytics(),
  ]);

  return <AdminConsole initialCourses={courses} initialAnalytics={analytics} />;
}
