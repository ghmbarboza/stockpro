import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { Sidebar } from "@/components/sidebar";
import { Header } from "@/components/header";
import { ToastProvider } from "@/components/ui/toast";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const userName = session.user.name ?? "Usuário";
  const userEmail = session.user.email ?? "";
  const userRole = (session.user as { role?: string }).role ?? "Operador";

  const userInitials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <ToastProvider>
      <div className="min-h-screen bg-gray-50">
        <Sidebar
          userName={userName}
          userEmail={userEmail}
          userRole={userRole}
        />
        <Header notificationCount={0} userInitials={userInitials} />
        <main className="ml-64 min-h-screen pt-16 p-6">
          {children}
        </main>
      </div>
    </ToastProvider>
  );
}
