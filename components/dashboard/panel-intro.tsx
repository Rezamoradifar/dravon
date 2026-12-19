"use client";

import Link from "next/link";
import { useAccount } from "wagmi";
import {
  Activity, BookOpen, GitBranch,
  History, Network, Wallet2, Radio,
  type LucideIcon,
} from "lucide-react";

import { useTranslation } from "@/contexts/language-context";
import { useRoundComparison } from "@/hooks/useRoundComparison";
import { GrowthMark } from "@/components/shared/growth-mark";

type Variant = "overview" | "account";

type Action = {
  href: string;
  icon: LucideIcon;
  en: { title: string; subtitle: string };
  fa: { title: string; subtitle: string };
};

const DASHBOARD_ACTIONS: Action[] = [
  { href: "/user", icon: Wallet2, en: { title: "My Account", subtitle: "Wallet and account data" }, fa: { title: "حساب من", subtitle: "کیف پول و اطلاعات حساب" } },
  { href: "/genealogy", icon: GitBranch, en: { title: "My Network", subtitle: "Genealogy and referrals" }, fa: { title: "شبکه من", subtitle: "شجره‌نامه و معرفی‌ها" } },
  { href: "/history", icon: History, en: { title: "Round History", subtitle: "Review past activity" }, fa: { title: "تاریخچه", subtitle: "بررسی فعالیت‌های قبلی" } },
  { href: "/register", icon: BookOpen, en: { title: "Registration", subtitle: "Review contract packages" }, fa: { title: "ثبت‌نام", subtitle: "بررسی بسته‌های قرارداد" } },
];

const ACCOUNT_ACTIONS: Action[] = [
  { href: "/dashboard", icon: Activity, en: { title: "Overview", subtitle: "Network dashboard" }, fa: { title: "داشبورد", subtitle: "نمای کلی شبکه" } },
  { href: "/genealogy", icon: GitBranch, en: { title: "Genealogy", subtitle: "See your referral tree" }, fa: { title: "شجره‌نامه", subtitle: "نمایش درخت معرفی" } },
  { href: "/history", icon: History, en: { title: "History", subtitle: "Your round history" }, fa: { title: "تاریخچه", subtitle: "تاریخچه راندهای شما" } },
  { href: "/charge", icon: Wallet2, en: { title: "Account Upgrade", subtitle: "Review eligible levels" }, fa: { title: "ارتقای حساب", subtitle: "مشاهده سطوح مجاز" } },
];

export function PanelHero({ variant = "overview" }: { variant?: Variant }) {
  const { locale } = useTranslation();
  const { isConnected } = useAccount();
  const { info, gains } = useRoundComparison();
  const fa = locale === "fa";
  const userCount = info ? info.userCount.toLocaleString(fa ? "fa-IR" : "en-US") : "—";
  const stage = info && info.stage >= 1 && info.stage <= 4 ? String(info.stage) : "—";
  const account = variant === "account";
  const l = (english: string, persian: string) => fa ? persian : english;
  const title = account ? l("My dashboard", "داشبورد من") : l("Network overview", "نمای کلی شبکه");
  const description = account
    ? l("Look up a wallet to see its points, activity and referral network.", "با جست‌وجوی آدرس کیف پول، امتیازها، فعالیت‌ها و شبکهٔ معرفی آن را ببینید.")
    : l("Follow the current round, check pool health and review activity on BNB Smart Chain.", "دورهٔ جاری، وضعیت استخر و رویدادهای شبکهٔ بی‌ان‌بی اسمارت چین را بررسی کنید.");

  return (
    <section className="scn-dashboard-hero" data-view={variant} aria-label={title}>
      <div className="scn-hero-body">
        <div className="scn-hero-eyebrow" dir="ltr">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="m12 0 7.4 7.4-2.7 2.7L12 5.4 7.3 10.1 4.6 7.4ZM0 12l2.8-2.8L5.6 12l-2.8 2.8Zm9 0 3-3 3 3-3 3zm9.4 0 2.8-2.8L24 12l-2.8 2.8Zm-6.4 12-7.4-7.4 2.7-2.7L12 18.6l4.7-4.7 2.7 2.7Z"/>
          </svg>
          BNB Smart Chain
        </div>
        <h1>{title}</h1>
        <p>{description}</p>
        <div className="scn-hero-action-row">
          <Link href={account ? "/history" : "/user"} className="scn-hero-action scn-hero-action-main">
            {account ? <History size={17}/> : <Wallet2 size={17}/>}
            {account ? l("Round history", "تاریخچهٔ دوره‌ها") : l("My dashboard", "داشبورد من")}
          </Link>
          <Link href={account ? "/genealogy" : "/pulse"} className="scn-hero-action">
            {account ? <Network size={17}/> : <Radio size={17}/>}
            {account ? l("My network", "شبکهٔ من") : l("Network Pulse", "نبض شبکه")}
          </Link>
        </div>
      </div>
      <div className="scn-hero-illustration" aria-hidden="true"><i/><i/></div>
      <dl className="scn-hero-mini-metrics">
        <div><dt>{l("Wallet status", "وضعیت کیف پول")}</dt>
          <dd><i data-connected={isConnected}/>{isConnected ? l("Connected", "متصل") : l("Not connected", "قطع")}</dd></div>
        <div><dt>{l("Round users", "کاربران دوره")}</dt><dd className="scn-number" data-up={!!gains.users}><bdi>{userCount}</bdi><GrowthMark gain={gains.users} compact /></dd></div>
        <div><dt>{l("Round stage", "مرحلهٔ دوره")}</dt><dd className="scn-number">{stage}</dd></div>
      </dl>
    </section>
  );
}

export function PanelShortcuts({ variant = "overview" }: { variant?: Variant }) {
  const { locale } = useTranslation();
  const fa = locale === "fa";
  const actions = variant === "account" ? ACCOUNT_ACTIONS : DASHBOARD_ACTIONS;
  return (
    <nav className="scn-quick-grid" aria-label={fa ? "دسترسی سریع" : "Quick navigation"}>
      {actions.map(({ href, icon: Icon, en, fa: faText }) => {
        const item = fa ? faText : en;
        return (
          <Link href={href} key={href} className="scn-quick-card">
            <span className="scn-quick-icon"><Icon size={21} strokeWidth={1.8} /></span>
            <strong className="scn-quick-title">{item.title}</strong>
            <span className="scn-quick-hint">{item.subtitle}</span>
          </Link>
        );
      })}
    </nav>
  );
}
