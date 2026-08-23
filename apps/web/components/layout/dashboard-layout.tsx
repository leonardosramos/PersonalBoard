"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { fetchApi } from "@/lib/api";
import { RefreshCw } from "lucide-react";

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const router = useRouter();

  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    const hasSynced = sessionStorage.getItem("hasSyncedSession");
    if (!hasSynced) {
      setIsSyncing(true);
      fetchApi("/open-finance/sync-all", { method: 'POST' })
        .catch(console.error)
        .finally(() => {
          sessionStorage.setItem("hasSyncedSession", "true");
          setIsSyncing(false);
          setMounted(true);
        });
    } else {
      setMounted(true);
    }
  }, [router]);

  if (!mounted) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background space-y-4">
        <RefreshCw className="w-10 h-10 text-primary animate-spin" />
        <p className="text-muted-foreground font-medium animate-pulse">
          {isSyncing ? "Sincronizando seus dados com o banco..." : "Carregando..."}
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden relative w-full">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="mx-auto max-w-6xl w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
