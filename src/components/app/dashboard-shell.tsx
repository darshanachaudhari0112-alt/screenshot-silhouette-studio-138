/** Common frame for all six dashboards: role check, side menu and page title. */
import { Link, useNavigate } from "@tanstack/react-router";
import { Globe, LogOut, RotateCcw } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

import { DASHBOARD_PATH, LanguageToggle, Logo } from "@/components/site/shell";
import { Button } from "@/components/ui/button";
import { ROLE_LABEL } from "@/lib/demo/roles";
import { useDemo } from "@/lib/demo/store";
import type { Role, User } from "@/lib/demo/types";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type Section = {
  id: string;
  label: string;
  render: (user: User) => ReactNode;
};

export function DashboardShell({
  role,
  sections,
  current = "overview",
}: {
  role: Role;
  sections: Section[];
  current?: string | undefined;
}) {
  const { db, user, ready, signIn, signOut, reset } = useDemo();
  const { t } = useLang();
  const navigate = useNavigate();
  const section = sections.find((s) => s.id === current) ?? sections[0];
  const activeLink = useRef<HTMLLIElement>(null);

  // Keep the chosen menu item visible in the phone's sideways menu.
  useEffect(() => {
    activeLink.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [section?.id, ready]);

  if (!ready || !section) {
    return <p className="p-10 text-center text-muted-foreground">Loading…</p>;
  }

  if (!user || user.role !== role || user.status === "Suspended") {
    const demo = db.users.find((u) => u.role === role && u.status === "Active");
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-surface px-4 py-10">
        <Logo />
        <div className="w-full max-w-md rounded-3xl bg-card p-8 text-center">
          <h1 className="text-2xl font-bold">{ROLE_LABEL[role]} area</h1>
          <p className="mt-3 text-muted-foreground">
            {user
              ? `You are signed in as ${ROLE_LABEL[user.role].toLowerCase()}, which cannot open this area.`
              : "Sign in with this role to continue."}
          </p>
          <div className="mt-6 flex flex-col gap-3">
            {demo ? (
              <Button className="rounded-full" onClick={() => signIn(demo.id)}>
                Continue with the demo account
              </Button>
            ) : null}
            <Button asChild variant="outline" className="rounded-full">
              <Link to="/login" search={{ role }}>
                Sign in
              </Link>
            </Button>
            <Button asChild variant="ghost" className="rounded-full">
              <Link to="/register">Create account</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const leave = () => {
    void navigate({ to: "/" }).then(signOut);
  };

  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="no-print sticky top-0 z-30 border-b bg-card lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-2 px-4 py-3 lg:px-5 lg:py-5">
          <Logo />
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("Sign out")} onClick={leave}>
            <LogOut />
          </Button>
        </div>
        <p className="hidden px-5 pb-2 text-xs font-semibold text-muted-foreground lg:block">{ROLE_LABEL[role]}</p>
        <nav aria-label="Dashboard" className="min-h-0 lg:flex-1 lg:overflow-y-auto">
          <ul className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col">
            {sections.map((s) => {
              const active = s.id === section.id;
              return (
                <li key={s.id} ref={active ? activeLink : undefined} className="shrink-0">
                  <Link
                    to={DASHBOARD_PATH[role]}
                    params={{ section: s.id === "overview" ? undefined : s.id }}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "block whitespace-nowrap rounded-full px-4 py-2 text-sm lg:rounded-xl",
                      active ? "bg-navy font-semibold text-navy-foreground" : "hover:bg-secondary",
                    )}
                  >
                    {s.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="hidden space-y-1 border-t p-3 lg:block">
          <p className="truncate px-2 pb-1 text-sm font-semibold">{user.name}</p>
          <Button asChild variant="ghost" size="sm" className="w-full justify-start">
            <Link to="/">
              <Globe /> Public website
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start"
            onClick={() => {
              if (window.confirm("Reset all sample data to how it started? Your entries will be removed.")) reset();
            }}
          >
            <RotateCcw /> Reset sample data
          </Button>
          <Button variant="ghost" size="sm" className="w-full justify-start" onClick={leave}>
            <LogOut /> {t("Sign out")}
          </Button>
          <LanguageToggle />
        </div>
      </aside>
      <main className="min-w-0 p-4 sm:p-6 lg:p-8">
        <p className="no-print mb-4 rounded-xl bg-warning-soft px-4 py-2 text-xs text-warning">
          Prototype with made-up sample data, saved only in this browser. Not a government portal.
        </p>
        <h1 className="mb-6 text-2xl font-bold sm:text-3xl">{section.label}</h1>
        <div key={section.id} className="space-y-6">
          {section.render(user)}
        </div>
      </main>
    </div>
  );
}
