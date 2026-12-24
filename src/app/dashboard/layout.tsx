import { TeacherShell } from "@/components/dashboard/TeacherShell";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <TeacherShell>{children}</TeacherShell>;
}
