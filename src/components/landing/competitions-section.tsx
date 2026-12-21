"use client";

import { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PatternLanding1 } from "./pattern-landing1";
import { prefersReducedMotion } from "@/lib/accessibility";
import { useCompetitions } from "@/hooks/use-peserta";
import { useActiveEditionConfig } from "@/hooks/use-edition-config";
import { getTeamMemberLimits } from "@/lib/team-member-limits";
import type { Competition } from "@/types/api";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

type CompetitionCard = {
  key: string;
  series: string;
  title: string;
  image: string;
  description: string;
  rulebookUrl?: string | null;
  proposalTemplateUrl?: string | null;
  meetUrl?: string | null;
};

const LOGO_BY_SLUG: Record<string, string> = {
  "software-development": "/assets/image/logo_softdev.webp",
  "ui-ux": "/assets/image/logo_uiux.webp",
};

function getCompetitionLogo(series: string) {
  return LOGO_BY_SLUG[series] ?? "/assets/image/logo_biru.webp";
}

function getTeamLimits(series: string) {
  return getTeamMemberLimits(series);
}

function toCard(competition: Competition): CompetitionCard {
  const series =
    competition.series ?? competition.slug?.replace(/-\d{4}$/, "") ?? "software-development";
  return {
    key: competition.slug,
    series,
    title: competition.name.toUpperCase(),
    image: getCompetitionLogo(series),
    description: competition.description,
    rulebookUrl: competition.rulebookUrl,
    proposalTemplateUrl: competition.proposalTemplateUrl,
    meetUrl: competition.meetUrl,
  };
}

export function CompetitionsSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { data: competitions, isLoading } = useCompetitions();
  const { data: editionConfig } = useActiveEditionConfig();

  const activeCompetitions = (competitions ?? []).filter((c) => c.isActive);
  const cards = activeCompetitions.map(toCard);
  const finalZoomUrl = editionConfig?.finalZoomUrl ?? null;

  useGSAP(
    () => {
      if (prefersReducedMotion() || typeof window === "undefined") return;
      if (isLoading) return;
      gsap.from(".comp-header", {
        opacity: 0,
        y: 30,
        duration: 0.8,
        scrollTrigger: { trigger: ".comp-header", start: "top 85%", once: true },
      });
      gsap.from(".comp-card", {
        opacity: 0,
        y: 50,
        duration: 0.8,
        stagger: 0.2,
        ease: "power3.out",
        scrollTrigger: { trigger: ".comp-grid", start: "top 80%", once: true },
      });
    },
    { scope: containerRef, dependencies: [isLoading, cards.length] },
  );

  return (
    <section
      id="competitions"
      ref={containerRef}
      className="relative py-12 px-4 md:py-24 md:px-8 overflow-visible"
    >
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 pointer-events-none">
        <div className="pattern-sway">
          <PatternLanding1 />
        </div>
      </div>
      <div className="max-w-5xl mx-auto relative z-10">
        <div className="comp-header text-center max-w-7xl mx-auto mb-8 md:mb-14">
          <h2 className="font-display text-4xl sm:text-5xl font-extrabold tracking-wide text-white mb-4 drop-shadow-[0_0_15px_rgba(255,255,255,0.7)]">
            COMPETITION
          </h2>
          <p className="text-sm text-white/50 leading-relaxed">
            {activeCompetitions.length > 0
              ? activeCompetitions.map((c) => c.name).join(" dan ") +
                " features challenges open to teams."
              : "Competition categories open to teams:"}
          </p>
        </div>

        {isLoading ? (
          <div className="comp-grid grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
            {Array.from({ length: 2 }).map((_, i) => (
              <div
                key={i}
                className="h-40 rounded-lg border border-white/10 bg-white/[0.03] animate-pulse"
              />
            ))}
          </div>
        ) : cards.length === 0 ? (
          <div className="rounded-lg border border-white/15 bg-black/40 p-10 text-center text-sm text-white/50">
            Belum ada kompetisi aktif saat ini.
          </div>
        ) : (
          <div className="comp-grid grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
            {cards.map((c) => {
              const meet = c.meetUrl ? { label: "Technical Meeting", url: c.meetUrl } : null;
              const finalZoom = finalZoomUrl
                ? { label: "Zoom Final", url: finalZoomUrl }
                : null;
              const rulebook = c.rulebookUrl
                ? { label: "Guidebook", url: c.rulebookUrl }
                : null;
              const template = c.proposalTemplateUrl
                ? { label: "Template Proposal", url: c.proposalTemplateUrl }
                : null;

              return (
                <div
                  key={c.key}
                  className="comp-card border border-white/20 rounded-lg p-6 bg-black/50 backdrop-blur-sm shadow-[0_0_20px_rgba(255,255,255,0.08)]"
                >
                  <div className="flex flex-col md:flex-row gap-5 items-center md:items-stretch">
                    <Image
                      src={c.image}
                      alt={c.title}
                      width={176}
                      height={140}
                      className="w-32 md:w-52 shrink-0 rounded-sm md:self-stretch md:min-h-[140px] object-cover"
                    />
                    <div className="flex flex-col justify-center md:flex-1">
                      <h3 className="font-display text-xl font-bold tracking-widest text-white mb-3 drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
                        {c.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-white/50 leading-relaxed mb-4">
                        {c.description}
                      </p>

                      {(meet || finalZoom) && (
                        <div className="mb-3 flex flex-col gap-2">
                          {meet && (
                            <a
                              href={meet.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 hover:border-white/40 transition-all text-center"
                            >
                              Technical Meeting
                            </a>
                          )}
                          {finalZoom && (
                            <a
                              href={finalZoom.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 hover:border-white/40 transition-all text-center"
                            >
                              Zoom Final
                            </a>
                          )}
                        </div>
                      )}

                      {(rulebook || template) && (
                        <div className="mb-3 flex flex-col gap-2">
                          {rulebook && (
                            <a
                              href={rulebook.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 hover:border-white/40 transition-all text-center"
                            >
                              {rulebook.label}
                            </a>
                          )}
                          {template && (
                            <a
                              href={template.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 hover:border-white/40 transition-all text-center"
                            >
                              {template.label}
                            </a>
                          )}
                        </div>
                      )}

                      <div className="flex flex-col gap-2.5 w-full mt-1">
                        <Link href="/register" className="flex-1">
                          <button className="cursor-pointer w-full bg-white text-[#7C83BC] text-xs font-semibold px-6 py-2.5 rounded-full shadow-[0_0_20px_rgba(180,190,255,0.6)] hover:bg-white/90 transition-all text-center">
                            Register Now!
                          </button>
                        </Link>
                        <p className="text-[11px] text-white/35 text-center">
                          Tim {getTeamLimits(c.series).min}–{getTeamLimits(c.series).max} orang
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
