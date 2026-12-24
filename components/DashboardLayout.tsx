import Sidebar from "./Sidebar";
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar />
      <main className="lg:pl-60 pt-14 lg:pt-0">
        <div className="p-4 sm:p-6 max-w-6xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
