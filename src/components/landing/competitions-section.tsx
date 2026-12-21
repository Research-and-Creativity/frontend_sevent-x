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
import { getTeamMemberLimits } from "@/lib/team-member-limits";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

type CompetitionCard = {
  key: string;
  title: string;
  image: string;
  description: string;
  rulebookUrl?: string;
  proposalTemplateUrl?: string;
  meetUrl?: string;
  finalZoomUrl?: string;
};

const LOGO_BY_SLUG: Record<string, string> = {
  "software-development": "/assets/image/logo_softdev.webp",
  "ui-ux": "/assets/image/logo_uiux.webp",
};

function getCompetitionLogo(slug: string) {
  return LOGO_BY_SLUG[slug] ?? "/assets/image/logo_biru.webp";
}

function getTeamLimits(series: string) {
  return getTeamMemberLimits(series);
}

function toCard(competition: any): CompetitionCard {
  const series = competition.series ?? competition.slug?.replace(/-\d{4}$/, "") ?? "software-development";
  return {
    key: competition.slug,
    title: competition.name.toUpperCase(),
    image: getCompetitionLogo(competition.slug),
    description: competition.description,
    rulebookUrl: competition.rulebookUrl,
    proposalTemplateUrl: competition.proposalTemplateUrl,
    meetUrl: competition.meetUrl,
    finalZoomUrl: competition.finalZoomUrl,
  };
}

// Daftar fallback rulebook lama (akan digunakan kalau API belum update)
const FALLBACK_RULEBOOK_LINKS: Record<string, { label: string; url: string }> = {
  "software-development": {
    label: "Softdev Rulebook (Fallback)",
    url: "https://drive.google.com/drive/folders/1BbCrFSz9n7cMKORzgoKFoXP-wuEAeP2n?usp=drive_link",
  },
  "ui-ux": {
    label: "UI/UX Rulebook (Fallback)",
    url: "https://drive.google.com/drive/folders/1xr8xSS393c1DegO7hpV10VEEa_CS3bnS?usp=drive_link",
  },
};

// Fallback cards statis kalau API masih kosong
const FALLBACK_CARDS: CompetitionCard[] = [
  {
    key: "software-development",
    title: "SOFTWARE DEVELOPMENT",
    image: "/assets/image/logo_softdev.webp",
    description: "Lombak website atau mobile aktifkan tim 3-5 orang",
    rulebookUrl:
      "https://drive.google.com/drive/folders/1BbCrFSz9n7cMKORzgoKFoXP-wuEAeP2n?usp=drive_link",
    proposalTemplateUrl:
      "https://drive.google.com/drive/folders/1xr8xSS393c1DegO7hpV10VEEa_CS3bnS?usp=drive_link",
  },
  {
    key: "ui-ux",
    title: "UI/UX DESIGN",
    image: "/assets/image/logo_uiux.webp",
    description: "Desain antarmuka user experience fokus pada penggunaan",
    rulebookUrl:
      "https://drive.google.com/drive/folders/1xr8xSS393c1DegO7hpV10VEEa_CS3bnS?usp=drive_link",
    proposalTemplateUrl:
      "https://drive.google.com/drive/folders/1BbCrFSz9n7cMKORzgoKFoXP-wuEAeP2n?usp=drive_link",
  },
];

export function CompetitionsSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { data: competitions, isLoading } = useCompetitions();

  const activeCompetitions = (competitions ?? []).filter((c) => c.isActive);
  const cards = activeCompetitions.length > 0 ? activeCompetitions.map(toCard) : [];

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
    { scope: containerRef, dependencies: [isLoading] },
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
            {(competitions ?? []).length > 0 ? (
              (competitions ?? []).map((c) => c.name).join(" dan ") +
              " features challenges open to teams."
            ) : (
              "SEVENT X features two competition categories open to teams:"
            )}
          </p>
        </div>

        {isLoading ? (
          <div className="comp-grid grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="h-40 rounded-lg border border-white/10 bg-white/[0.03] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="comp-grid grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
            {(cards.length > 0 ? cards : FALLBACK_CARDS).map((c) => {
              const rulebook = c.rulebookUrl
                ? { label: "Guidebook", url: c.rulebookUrl }
                : (FALLBACK_RULEBOOK_LINKS[c.key] ?? null);
              const finalZoom = c.finalZoomUrl
                ? { label: "Zoom Final", url: c.finalZoomUrl }
                : null;
              const meet = c.meetUrl
                ? { label: "Technical Meeting", url: c.meetUrl }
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
                      className="w-32 md:w-52 shrink-0 rounded-sm md:self-stretch md:min-h-[140px] object-cover" />
                    <div className="flex flex-col justify-center md:flex-1">
                      <h3 className="font-display text-xl font-bold tracking-widest text-white mb-3 drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
                        {c.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-white/50 leading-relaxed mb-4">
                        {c.description}
                      </p>

                      {meet && (
                        <div className="flex flex-col gap-2 mb-3">
                          <a
                            href={meet.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 hover:border-white/40 transition-all text-center"
                          >
                            Technical Meeting
                          </a>
                          {meet.url.includes("zoom") && (
                            <small className="text-xs text-white/40">
                              {meet.url.includes("final") ? "Zoom Final" : "Google Meet"}
                            </small>
                          )}
                        </div>
                      )}

                      {finalZoom && (
                        <div className="flex flex-col gap-2 mb-3">
                          <a
                            href={finalZoom.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 hover:border-white/40 transition-all text-center"
                          >
                            Zoom Final
                          </a>
                          <small className="text-xs text-white/40">
                            Final round technical meeting
                          </small>
                        </div>
                      )}

                      {rulebook && (
                        <div className="flex flex-col gap-2 mb-3">
                          <a
                            href={rulebook.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 hover:border-white/40 transition-all text-center"
                          >
                            {rulebook.label}
                          </a>
                          {rulebook.url.includes("proposal") && (
                            <small className="text-xs text-white/40">
                              {rulebook.url.includes("ui-ux")
                                ? "Template & Guidebook UI/UX"
                                : "Template & Guidebook Software Dev"}
                            </small>
                          )}
                        </div>
                      )}

                      {c.proposalTemplateUrl && (
                        <div className="flex flex-col gap-2 mb-3">
                          <a
                            href={c.proposalTemplateUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 hover:border-white/40 transition-all text-center"
                          >
                            Template
                          </a>
                          <small className="text-xs text-white/40">
                            Unduh template proposal
                          </small>
                        </div>
                      )}

                      <div className="flex flex-col gap-2.5 w-full mt-1">
                        <Link href="/register" className="flex-1">
                          <button className="cursor-pointer w-full bg-white text-[#7C83BC] text-xs font-semibold px-6 py-2.5 rounded-full shadow-[0_0_20px_rgba(180,190,255,0.6)] hover:bg-white/90 transition-all text-center">
                            Register Now!
                          </button>
                        </Link>
                        {c.proposalTemplateUrl && (
                          <a
                            href={c.proposalTemplateUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center flex-1 rounded-full border border-white/25 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 hover:border-white/40 transition-all text-center"
                          >
                            Template
                          </a>
                        )}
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