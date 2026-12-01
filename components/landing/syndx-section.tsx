"use client";

import Link from "next/link";
import { Coins } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useTranslation } from "@/contexts/language-context";
import { SYNDX_SITE_URL } from "@/lib/syndx";

export function SyndxLandingSection() {
  const { t } = useTranslation();

  return (
    <section id="token" aria-labelledby="token-title" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-12 md:px-8 md:py-16">
      <div className="premium-feature-card grid gap-6 rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="min-w-0">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <Coins className="h-4 w-4" aria-hidden="true" />
            BNB Smart Chain
          </div>
          <h2 id="token-title" className="text-2xl font-bold tracking-tight md:text-3xl">{t("sdx.title")}</h2>
          <p className="mt-2 max-w-xl text-sm leading-7 text-muted-foreground md:text-base">
            {t("landing.sdxSection.description")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <a href={SYNDX_SITE_URL}>{t("sdx.website")}</a>
          </Button>
          <Button asChild variant="outline">
            <Link href="/sdx">{t("landing.sdxSection.panel")}</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
