import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { BadgeCheck, FileSearch, HandCoins, Package, ShieldAlert, Users, Wrench } from "lucide-react";
import { useState } from "react";

import { Rail, SelectField } from "@/components/kit";
import { ProjectCard } from "@/components/site/cards";
import { pageHead, PublicPage } from "@/components/site/shell";
import { Button } from "@/components/ui/button";
import { isPublicProject } from "@/lib/demo/rules";
import { useDemo } from "@/lib/demo/store";
import { CATEGORIES, TALUKAS } from "@/lib/demo/types";
import { useLang } from "@/lib/i18n";
import heroSmall from "@/assets/hero-community-900.webp";
import heroLarge from "@/assets/hero-community-1920.webp";

export const Route = createFileRoute("/")({
  head: () => {
    const head = pageHead(
      "Real needs, trusted partners",
      "Raise community needs, discover verified projects and contribute funds, products, services or time in Jalgaon district. A college-project prototype.",
    );
    return {
      ...head,
      links: [
        {
          rel: "preload",
          as: "image",
          href: heroLarge,
          imageSrcSet: `${heroSmall} 900w, ${heroLarge} 1920w`,
          imageSizes: "(min-width: 1200px) 1160px, 100vw",
          fetchPriority: "high" as const,
        },
      ],
    };
  },
  component: Home,
});

const JOURNEY = ["Need raised", "Verified", "Project", "Matched", "Contribution", "Impact"];

const WAYS = [
  { icon: HandCoins, title: "Funds", text: "Direct transfers to the implementing partner, recorded with evidence." },
  { icon: Package, title: "Products", text: "Computers, furniture, books, pipes, tools and supplies." },
  { icon: Wrench, title: "Services", text: "Engineering, medical, training and professional expertise." },
  { icon: Users, title: "Volunteers", text: "Time to teach, plant, organise and follow up." },
];

const BADGES = [
  { icon: BadgeCheck, title: "Verified need", text: "Specified need details were checked by an authorised reviewer on a stated date.", tone: "text-success" },
  { icon: FileSearch, title: "Organisation documents reviewed", text: "Listed documents were reviewed. Donors must still do their own due diligence.", tone: "text-primary" },
  { icon: ShieldAlert, title: "CSR eligibility evidence pending", text: "Required evidence is incomplete or not yet reviewed.", tone: "text-warning" },
];

function Home() {
  const { db } = useDemo();
  const { t } = useLang();
  const navigate = useNavigate();
  const [category, setCategory] = useState("all");
  const [taluka, setTaluka] = useState("all");

  const recent = db.projects
    .filter(isPublicProject)
    .sort((a, b) => (b.updates.at(-1)?.date ?? "").localeCompare(a.updates.at(-1)?.date ?? ""))
    .slice(0, 3);

  return (
    <PublicPage>
      <section className="shell pt-12 text-center sm:pt-20">
        <p className="text-sm font-semibold text-primary">{t("Prototype for Jalgaon district")}</p>
        <h1 className="display mx-auto mt-3 max-w-4xl text-navy">{t("Real needs. Trusted partners. Visible impact.")}</h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground sm:text-xl">
          {t("One place where Jalgaon's communities, NGOs, companies, donors and volunteers turn local problems into tracked projects.")}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg" className="h-12 rounded-full px-7 text-base">
            <Link to="/beneficiary/{-$section}" params={{ section: "submit" }}>
              {t("I need support")}
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-12 rounded-full px-7 text-base">
            <Link to="/projects">{t("I want to contribute")}</Link>
          </Button>
        </div>
      </section>

      <figure className="shell mt-10 sm:mt-14">
        <img
          src={heroLarge}
          srcSet={`${heroSmall} 900w, ${heroLarge} 1920w`}
          sizes="(min-width: 1200px) 1160px, 100vw"
          width={1920}
          height={1080}
          fetchPriority="high"
          alt="School children learning outdoors while villagers and volunteers plant saplings beside banana fields, a water tank and a school"
          className="aspect-[4/3] w-full rounded-3xl object-cover sm:aspect-video"
        />
        <figcaption className="mt-2 text-right text-xs text-muted-foreground">
          Illustrative image, AI-generated. Not a photograph of a real place or people.
        </figcaption>
      </figure>

      <section className="shell mt-8">
        <form
          aria-label={t("Find a project")}
          className="grid items-end gap-4 rounded-3xl bg-surface p-5 sm:grid-cols-[1fr_1fr_auto] sm:p-6"
          onSubmit={(e) => {
            e.preventDefault();
            void navigate({
              to: "/projects",
              search: { ...(category === "all" ? {} : { category }), ...(taluka === "all" ? {} : { taluka }) },
            });
          }}
        >
          <SelectField
            label={t("Category")}
            value={category}
            onChange={setCategory}
            options={[{ value: "all", label: t("All sectors") }, ...CATEGORIES.map((c) => ({ value: c, label: t(c) }))]}
          />
          <SelectField
            label={t("Taluka")}
            value={taluka}
            onChange={setTaluka}
            options={[{ value: "all", label: t("All talukas") }, ...TALUKAS.map((v) => ({ value: v, label: t(v) }))]}
          />
          <Button type="submit" className="h-11 rounded-full px-8">
            {t("Search")}
          </Button>
        </form>
      </section>

      <section className="shell py-16 sm:py-24">
        <h2 className="headline text-center">{t("From need to impact")}</h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-muted-foreground">
          {t("Every step is recorded, so anyone can see where a project stands.")}
        </p>
        <div className="mt-10">
          <Rail steps={JOURNEY} current={JOURNEY.length - 1} labels={JOURNEY.map(t)} />
        </div>
      </section>

      <section className="bg-surface py-16 sm:py-24">
        <div className="shell">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="headline">{t("Recently updated projects")}</h2>
            <Link to="/projects" className="font-semibold text-primary hover:underline">
              {t("See all projects")} ›
            </Link>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {recent.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        </div>
      </section>

      <section className="shell py-16 sm:py-24">
        <h2 className="headline">{t("Ways to contribute")}</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WAYS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-3xl bg-surface p-6">
              <Icon className="size-8 text-primary" />
              <h3 className="mt-5 text-xl font-semibold">{t(title)}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{t(text)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-navy py-16 text-navy-foreground sm:py-24">
        <div className="shell">
          <h2 className="headline">{t("What our badges mean")}</h2>
          <p className="mt-3 max-w-xl text-navy-muted">
            {t("A badge says exactly what was checked and when. It is never a guarantee.")}
          </p>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {BADGES.map(({ icon: Icon, title, text, tone }) => (
              <div key={title} className="rounded-3xl bg-card p-6 text-card-foreground">
                <Icon className={`size-8 ${tone}`} />
                <h3 className="mt-4 text-lg font-semibold">{t(title)}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{t(text)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="shell py-14">
        <div className="flex flex-col gap-4 rounded-3xl bg-warning-soft p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold">{t("Stay safe")}</h2>
            <p className="mt-1 text-sm">
              {t("This portal never asks for bank PINs, card details or money. Report anything suspicious.")}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Button asChild className="rounded-full">
              <Link to="/report-concern">{t("Report a concern")}</Link>
            </Button>
            <Button asChild variant="outline" className="rounded-full">
              <Link to="/contact">{t("Contact")}</Link>
            </Button>
          </div>
        </div>
      </section>
    </PublicPage>
  );
}
