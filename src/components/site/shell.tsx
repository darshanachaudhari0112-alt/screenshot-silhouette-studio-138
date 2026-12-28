/** Header, footer and page heading for the public site. */
import { Link } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useDemo } from "@/lib/demo/store";
import type { Role } from "@/lib/demo/types";
import { useLang } from "@/lib/i18n";

const NAV = [
  { to: "/projects", label: "Projects" },
  { to: "/needs", label: "Needs" },
  { to: "/opportunities", label: "CSR opportunities" },
  { to: "/how-it-works", label: "How it works" },
  { to: "/about", label: "About" },
] as const;

const FOOTER_HELP = [
  { to: "/stories", label: "Success stories" },
  { to: "/faq", label: "FAQ" },
  { to: "/contact", label: "Contact" },
  { to: "/report-concern", label: "Report a concern" },
  { to: "/privacy", label: "Privacy and terms" },
] as const;

export const DASHBOARD_PATH = {
  beneficiary: "/beneficiary/{-$section}",
  ngo: "/ngo/{-$section}",
  corporate: "/corporate/{-$section}",
  donor: "/donor/{-$section}",
  volunteer: "/volunteer/{-$section}",
  admin: "/admin/{-$section}",
} as const satisfies Record<Role, string>;

export function Logo() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2 font-semibold tracking-tight">
      <img src="/favicon.svg" alt="" width={28} height={28} />
      <span>Jalgaon CSR Connect</span>
    </Link>
  );
}

export function LanguageToggle() {
  const { lang, setLang } = useLang();
  return (
    <Button
      variant="ghost"
      size="sm"
      className="rounded-full"
      aria-label={lang === "en" ? "Switch to Marathi" : "Switch to English"}
      onClick={() => setLang(lang === "en" ? "mr" : "en")}
    >
      {lang === "en" ? "मराठी" : "English"}
    </Button>
  );
}

function AccountButton({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useDemo();
  const { t } = useLang();
  return (
    <Button asChild size="sm" className="rounded-full px-4">
      {user ? (
        <Link to={DASHBOARD_PATH[user.role]} onClick={onNavigate}>
          {t("My dashboard")}
        </Link>
      ) : (
        <Link to="/login" onClick={onNavigate}>
          {t("Sign in")}
        </Link>
      )}
    </Button>
  );
}

export function SiteHeader() {
  const { t } = useLang();
  const { db } = useDemo();
  const [open, setOpen] = useState(false);
  return (
    <header className="no-print sticky top-0 z-40 border-b bg-background/85 backdrop-blur-xl">
      <div className="shell flex h-14 items-center justify-between gap-3">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-6 text-sm lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "font-semibold text-foreground" }}
            >
              {t(item.label)}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <span className="hidden sm:block">
            <LanguageToggle />
          </span>
          <span className="hidden sm:block">
            <AccountButton />
          </span>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("Menu")}>
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent className="overflow-y-auto">
              <SheetTitle>{t("Menu")}</SheetTitle>
              <SheetDescription className="sr-only">Site navigation</SheetDescription>
              <nav aria-label="Mobile" className="mt-4 flex flex-col">
                {[...NAV, ...FOOTER_HELP].map((item) => (
                  <Link key={item.to} to={item.to} onClick={() => setOpen(false)} className="border-b py-3 text-base">
                    {t(item.label)}
                  </Link>
                ))}
              </nav>
              <div className="mt-6 flex items-center gap-3">
                <AccountButton onNavigate={() => setOpen(false)} />
                <LanguageToggle />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
      {db.announcement ? (
        <p className="bg-info-soft px-4 py-2 text-center text-sm text-accent-foreground">{db.announcement}</p>
      ) : null}
    </header>
  );
}

export function SiteFooter() {
  const { t } = useLang();
  return (
    <footer className="no-print border-t bg-surface">
      <div className="shell grid gap-8 py-12 text-sm sm:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-md text-muted-foreground">
            {t(
              "Independent college-project prototype. Not a government portal. No guarantee of CSR eligibility or funding. All organisations, people and figures shown are made-up sample data.",
            )}
          </p>
        </div>
        {(
          [
            ["Explore", NAV],
            ["Help", FOOTER_HELP],
          ] as const
        ).map(([title, links]) => (
          <div key={title}>
            <h2 className="font-semibold">{t(title)}</h2>
            <ul className="mt-3 space-y-2">
              {links.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="text-muted-foreground hover:text-foreground">
                    {t(item.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </footer>
  );
}

export function PublicPage({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}

export function PageIntro({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="bg-surface">
      <div className="shell py-12 sm:py-16">
        <h1 className="headline">{title}</h1>
        {text ? <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{text}</p> : null}
        {children ? <div className="mt-6">{children}</div> : null}
      </div>
    </div>
  );
}

export function pageHead(title: string, description: string) {
  const full = `${title} | Jalgaon CSR Connect`;
  return {
    meta: [
      { title: full },
      { name: "description", content: description },
      { property: "og:title", content: full },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
