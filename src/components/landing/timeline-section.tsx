"use client";

import { useMemo, useRef } from "react";
import Image from "next/image";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReducedMotion } from "@/lib/accessibility";
import { TIMELINE_EVENTS } from "@/config/site";
import { mergeLandingEvents } from "@/lib/timeline-events";
import { useCompetitions } from "@/hooks/use-peserta";
import type { TimelinePhase } from "@/types/api";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const dayFmt = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  timeZone: "Asia/Jakarta",
});
const monthFmt = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  timeZone: "Asia/Jakarta",
});
const yearFmt = new Intl.DateTimeFormat("en-GB", {
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

// Label dibentuk dari ISO (bukan string tampilan), zona dikunci ke WIB.
function formatRange(startISO: string, endISO: string) {
  const start = new Date(startISO);
  const end = new Date(endISO);
  const sDay = dayFmt.format(start);
  const eDay = dayFmt.format(end);
  const sMonth = monthFmt.format(start).toUpperCase();
  const eMonth = monthFmt.format(end).toUpperCase();
  const year = yearFmt.format(end);
  // Event tunggal (satu hari): tampilkan satu tanggal, tanpa range "05–05".
  if (sDay === eDay && sMonth === eMonth) {
    return `${sDay} ${sMonth} ${year}`;
  }
  return sMonth === eMonth
    ? `${sDay}–${eDay} ${eMonth} ${year}`
    : `${sDay} ${sMonth} – ${eDay} ${eMonth} ${year}`;
}

const PHASE_FALLBACK_LABEL: Record<TimelinePhase, string> = {
  REGISTRATION: "Pendaftaran",
  UPLOAD_KARYA: "Submission Karya",
  PENJURIAN: "Penjurian",
  FINAL: "Final",
};

const COLS_CLASS: Record<number, string> = {
  1: "md:grid-cols-1",
  2: "md:grid-cols-2",
  3: "md:grid-cols-3",
  4: "md:grid-cols-4",
  5: "md:grid-cols-5",
};

export function TimelineSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { data: competitions, isLoading } = useCompetitions();

  const events = useMemo(() => {
    const apiEvents = (competitions ?? [])
      .flatMap((competition) => competition.timelines ?? [])
      .map((timeline) => ({
        phase: timeline.phase,
        start: timeline.startDate,
        end: timeline.endDate,
        title:
          timeline.stageName?.trim() ||
          PHASE_FALLBACK_LABEL[timeline.phase] ||
          timeline.phase,
        description: timeline.description ?? "",
      }));

    const source = apiEvents.length > 0 ? apiEvents : TIMELINE_EVENTS;

    return mergeLandingEvents(source).map((event, index) => ({
      date: formatRange(event.start, event.end),
      title: event.title,
      sector: event.phase,
      description: event.description,
      side: (index % 2 === 0 ? "top" : "bottom") as "top" | "bottom",
    }));
  }, [competitions]);

  useGSAP(
    () => {
      if (prefersReducedMotion() || typeof window === "undefined") return;
      if (isLoading) return;
      gsap.from(".tl-header", {
        opacity: 0,
        y: 30,
        duration: 0.8,
        scrollTrigger: { trigger: ".tl-header", start: "top 85%", once: true },
      });
      gsap.from(".tl-item", {
        opacity: 0,
        y: 40,
        duration: 0.7,
        stagger: 0.12,
        scrollTrigger: { trigger: ".tl-track", start: "top 80%", once: true },
      });
    },
    { scope: containerRef, dependencies: [isLoading, events.length] },
  );

  const gridClass = COLS_CLASS[Math.min(events.length, 5)] ?? "md:grid-cols-1";

  return (
    <section
      id="timeline"
      ref={containerRef}
      className="relative py-12 px-4 md:py-24 md:px-8 overflow-visible"
    >
      <Image
        src="/assets/image/logo_putih.webp"
        alt=""
        width={700}
        height={900}
        className="absolute left-[-10%] top-[10%] w-[65vw] max-w-[2000px] h-auto opacity-[0.08] pointer-events-none"
      />
      <div className="max-w-[110rem] mx-auto">
        <div className="tl-header text-center max-w-3xl mx-auto mb-8 md:mb-16">
          <div className="inline-flex items-center justify-center gap-3 mb-4">
            <h2 className="font-display text-5xl sm:text-6xl font-extrabold tracking-wide text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.7)]">
              TIMELINE
            </h2>
          </div>
          <p className="text-sm text-white/50 leading-relaxed">
            The competition will be conducted online in several stages, starting
            with registration, the uploading of documents and entries, the
            preliminary round, and the final presentation to determine the
            winners.
          </p>
        </div>

        <div className="tl-track relative">
          {/* horizontal line */}
          <div
            className="absolute -left-0 right-0 top-1/2 h-[2px] bg-white/25 hidden md:block"
            style={{ left: "-5vw", width: "110vw" }}
          />

          <div className={`grid grid-cols-1 ${gridClass} gap-10 md:gap-4`}>
            {events.map((e, i) => (
              <div
                key={`${e.date}-${e.title}-${i}`}
                className="tl-item relative flex flex-col items-center md:h-80"
              >
                {/* dot pinned to the horizontal center line */}
                <div className="hidden md:block absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)] z-10" />
                {e.side === "top" ? (
                  <>
                    <div
                      title={e.description || undefined}
                      className="w-full border border-white/25 rounded-xl px-4 py-5 text-center bg-white/[0.03] shadow-[0_0_20px_rgba(255,255,255,0.08)] md:h-32 flex flex-col justify-center items-center"
                    >
                      <p className="font-display text-lg font-bold text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
                        {e.date}
                      </p>
                      <p className="text-sm text-white/70 mt-1">{e.title}</p>
                      <span className="mt-2 inline-block text-xs font-medium text-white/70 px-3 py-0.5 rounded-full border border-white/15 bg-white/[0.04]">
                        Online
                      </span>
                    </div>
                    <div className="hidden md:block w-px h-12 bg-white/25" />
                  </>
                ) : (
                  <>
                    <div className="md:hidden" />
                    <div className="hidden md:flex md:flex-col md:items-center md:justify-end md:h-full md:w-full">
                      <div className="w-px h-12 bg-white/25" />
                      <div
                        title={e.description || undefined}
                        className="w-full border border-white/25 rounded-xl px-4 py-5 text-center bg-white/[0.03] shadow-[0_0_20px_rgba(255,255,255,0.08)] md:h-32 flex flex-col justify-center items-center"
                      >
                        <p className="font-display text-lg font-bold text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
                          {e.date}
                        </p>
                        <p className="text-sm text-white/70 mt-1">{e.title}</p>
                        <span className="mt-2 inline-block text-xs font-medium text-white/70 px-3 py-0.5 rounded-full border border-white/15 bg-white/[0.04]">
                          Online
                        </span>
                      </div>
                    </div>
                    <div
                      title={e.description || undefined}
                      className="md:hidden w-full border border-white/25 rounded-xl px-4 py-5 text-center bg-white/[0.03] shadow-[0_0_20px_rgba(255,255,255,0.08)] flex flex-col justify-center items-center"
                    >
                      <p className="font-display text-lg font-bold text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
                        {e.date}
                      </p>
                      <p className="text-sm text-white/70 mt-1">{e.title}</p>
                      <span className="mt-2 inline-block text-xs font-medium text-white/70 px-3 py-0.5 rounded-full border border-white/15 bg-white/[0.04]">
                        Online
                      </span>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
