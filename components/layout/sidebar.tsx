"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { NAV_GROUPS } from "./nav-links";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useTranslation } from "@/contexts/language-context";

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const isAdmin = useIsAdmin();
  const { t, locale } = useTranslation();
  return (
    <nav className="scn-side-nav" aria-label={t("nav.toggleNavigation")}>
      {NAV_GROUPS.map(group => {
        const links = group.links.filter(link => !link.adminOnly || isAdmin);
        if (!links.length) return null;
        return (
          <div key={group.labelKey} className="scn-side-group">
            <span className="scn-side-group-label">{t(group.labelKey)}</span>
            {links.map(({ href, labelKey, icon: Icon, adminOnly }) => {
              const active = pathname === href || (href !== "/" && pathname.startsWith(href + "/") &&
                !links.some(l => l.href !== href && (pathname === l.href || pathname.startsWith(l.href + "/")) && l.href.length > href.length));
              return (
                <Link key={href} href={href} onClick={onNavigate} data-active={active}
                  aria-current={active ? "page" : undefined} className="scn-side-link">
                  <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
                  <span>{t(labelKey)}</span>
                  {adminOnly && <small>{t("nav.owner")}</small>}
                </Link>
              );
            })}
          </div>
        );
      })}
      <Link href="/help" onClick={onNavigate} className="scn-side-tip">
        <ShieldCheck size={19} /><span>{locale === "fa" ? "پیش از امضا، جزئیات تراکنش را بررسی کنید." : "Check the transaction details in your wallet before signing."}</span>
      </Link>
    </nav>
  );
}
