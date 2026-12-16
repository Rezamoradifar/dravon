"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { WalletEntry } from "@/components/shared/native-wallet";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Menu, X, House } from "lucide-react";

import { ThemeToggle } from "./theme-toggle";
import { LanguageToggle } from "./language-toggle";
import { Sidebar } from "./sidebar";
import { NotificationBell } from "@/components/shared/notification-bell";
import { useTranslation } from "@/contexts/language-context";

function Wordmark() {
  return (
    <Link href="/" className="scn-wordmark" dir="ltr" aria-label="Smart Contract Platform">
      <svg width="40" height="40" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="4.3" aria-hidden="true">
        {[0, 120, 240].map(angle => <path key={angle} transform={`rotate(${angle} 24 24)`} d="M12.5 26.4 12.5 16 A11.5 11.5 0 0 1 35.5 16 L35.5 21.3 L25.9 26.8" strokeLinecap="round" />)}
      </svg>
      <span>Smart Contract<small>PLATFORM</small></span>
    </Link>
  );
}

export function Navbar() {
  const drawer = React.useRef<HTMLDialogElement>(null);
  const [open, setOpen] = React.useState(false);
  const pathname = usePathname();
  const { t, locale } = useTranslation();
  const closeMenu = () => {
    const el = drawer.current;
    if (!el?.hasAttribute("open")) return;
    if (typeof el.close === "function") el.close();
    else {
      el.removeAttribute("open");
      setOpen(false);
    }
  };
  const openMenu = () => {
    const el = drawer.current;
    if (!el || el.hasAttribute("open")) return;
    if (typeof el.showModal === "function") el.showModal();
    else el.setAttribute("open", "");
    setOpen(true);
  };

  React.useEffect(() => { closeMenu(); }, [pathname]);
  React.useEffect(() => {
    const onResize = () => { if (window.innerWidth >= 981) closeMenu(); };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <header className="scn-app-navbar">
      <div className="scn-app-header-inner">
        <div className="scn-brand-group">
          <button type="button" className="scn-menu-open" aria-label={t("nav.toggleNavigation")}
            aria-expanded={open} aria-controls="scn-app-mobile-navigation"
            onClick={openMenu}><Menu size={21}/></button>
          <Wordmark />
        </div>
        <Link href="/" className="scn-home"><House size={16}/>{t("nav.backToLanding")}</Link>
        <div className="scn-head-controls">
          <LanguageToggle />
          <ThemeToggle />
          <NotificationBell />
          <div className="scn-app-nav-wallet">
            <WalletEntry><ConnectButton
              showBalance={false}
              chainStatus={{ smallScreen: "none", largeScreen: "icon" }}
              accountStatus={{ smallScreen: "avatar", largeScreen: "full" }}
            /></WalletEntry>
          </div>
        </div>
      </div>
      <dialog ref={drawer} id="scn-app-mobile-navigation" className="scn-nav-drawer"
        aria-label={t("nav.toggleNavigation")} onClose={() => setOpen(false)}
        onClick={event => { if (event.target === event.currentTarget) closeMenu(); }}>
        <div className="scn-drawer-content">
          <div className="scn-drawer-head">
            <Wordmark />
            <button type="button" onClick={closeMenu} aria-label={locale === "fa" ? "بستن منو" : "Close menu"}><X size={21}/></button>
          </div>
          <Sidebar onNavigate={closeMenu} />
        </div>
      </dialog>
    </header>
  );
}
