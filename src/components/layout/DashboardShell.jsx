import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";

export default function DashboardShell({
  user,
  children,
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">

      <Header user={user} />

      <div className="flex flex-1">

        <Sidebar />

        <main
          id="main-content"
          className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8"
        >
          <div className="mx-auto w-full max-w-7xl">
            {children}
          </div>
        </main>

      </div>

    </div>
  );
}