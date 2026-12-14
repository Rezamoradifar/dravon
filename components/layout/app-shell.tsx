"use client";

import { usePathname } from "next/navigation";

import { Navbar } from "@/components/layout/navbar";
import { Sidebar } from "@/components/layout/sidebar";
import { PageTransition } from "@/components/layout/page-transition";
import { useLanguage } from "@/contexts/language-context";

export function AppShell({ maintenanceMode, children }: { maintenanceMode: boolean; children: React.ReactNode }) {
  const pathname = usePathname();
  const { dir } = useLanguage();
  if (maintenanceMode || pathname === "/") return <>{children}</>;

  return (
    <div className="scn-app scn-black" dir={dir} data-section={pathname.split("/")[1]}>
      <Navbar />
      <div className="scn-frame">
        <aside className="scn-app-sidebar">
          <div className="scn-sidebar-scroll"><Sidebar /></div>
        </aside>
        <main id="app-main-content" className="scn-app-content">
          <div className="scn-app-container"><PageTransition>{children}</PageTransition></div>
        </main>
      </div>
    </div>
  );
}
