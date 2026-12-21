"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useAuthStore } from "@/store/auth-store";
import { useUserMe } from "@/hooks/use-peserta";
import { useAdminReviewCounts } from "@/hooks/use-admin";
import { useLogout } from "@/hooks/use-logout";
import { toast } from "sonner";
import {
  LayoutGrid,
  FileText,
  CheckCircle2,
  Image as ImageIcon,
  Megaphone,
  LogOut,
  Menu,
  X,
  ListChecks,
  Trophy,
  SquarePen,
  FileSpreadsheet,
  BarChart3,
  Medal,
  Users,
  Award,
  Settings,
  CalendarClock,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

// Urutan menurut alur kerja admin: dashboard -> kompetisi -> timeline -> tim & juri -> pengaturan -> hasil -> ekspor
// Menu utama dibungkus DropdownMenu untuk grouping/submenu yang bisa discroll
const mainLinks = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutGrid },
  {
    href: "/admin/competitions",
    label: "Kompetisi",
    icon: Medal,
    submenu: [
      { label: "Daftar Lomba", href: "/admin/competitions", active: true },
      { label: "Kelola Soal", href: "/admin/questions" },
      { label: "Setting Leaderboard", href: "/admin/leaderboard/settings" },
    ],
  },
  {
    href: "/admin/timeline",
    label: "Timeline",
    icon: CalendarClock,
    submenu: [
      { label: "Fase Edisi", href: "/admin/editions" },
      { label: "Fase per Lomba", href: "/admin/timeline" },
      { label: "Pengumuman", href: "/admin/results" },
    ],
  },
  {
    href: "/admin/teams",
    label: "Registered Team",
    icon: FileText,
    badge: (state: any) => state.pendingReview,
    submenu: [
      { label: "Verifikasi Tim", href: "/admin/teams" },
      { label: "History", href: "/admin/export" },
    ],
  },
  {
    href: "/admin/judges",
    label: "Dewan Juri",
    icon: Users,
    submenu: [
      { label: "Daftar Juri", href: "/admin/judges" },
      { label: "Penugasan", href: "/admin/jury-assignment" },
    ],
  },
  {
    href: "/admin/submissions",
    label: "Already Submitted",
    icon: SquarePen,
    submenu: [
      { label: "Lihat Karya", href: "/admin/submissions" },
      { label: "Validasi", href: "/admin/validation" },
    ],
  },
  {
    href: "/admin/demographics",
    label: "Demografi Peserta",
    icon: BarChart3,
    submenu: [
      { label: "Data Peserta", href: "/admin/demographics" },
      { label: "Ekspor Laporan", href: "/admin/export" },
    ],
  },
  {
    href: "/admin/results",
    label: "Results",
    icon: Trophy,
    submenu: [
      { label: "Pemenang", href: "/admin/results" },
      { label: "Sertifikat", href: "/admin/certificate" },
    ],
  },
  {
    href: "/admin/settings",
    label: "Pengaturan",
    icon: Settings,
    submenu: [
      { label: "Umum", href: "/admin/settings" },
      { label: "Email", href: "/admin/email-settings" },
    ],
  },
  {
    href: "/admin/export",
    label: "Export Sertifikat",
    icon: FileSpreadsheet,
    submenu: [
      { label: "Unduh CSV", href: "/admin/export" },
      { label: "Setting Format", href: "/admin/format" },
    ],
  },
  {
    href: "/admin/certificate",
    label: "Sertifikat",
    icon: Award,
    submenu: [
      { label: "Template", href: "/admin/certificate-templates" },
      { label: "Kelola", href: "/admin/certificate-management" },
    ],
  },
];

const webLinks = [
  { href: "/admin/gallery", label: "Gallery", icon: ImageIcon },
  { href: "/admin/announcement", label: "Announcement", icon: Megaphone },
  { href: "/admin/criteria", label: "Kriteria", icon: ListChecks },
];

// Navigasi sidebar yang dipakai dua kali: sidebar desktop (sticky) dan drawer
// mobile. Tautan aktif memakai pathname, sama seperti perilaku sidebar.
function SidebarContent({
  pathname,
  onNavigate,
  onLogout,
  reviewCounts = { pendingReview: 0 },
}: {
  pathname?: string;
  onNavigate?: () => void;
  onLogout: () => void;
  reviewCounts?: { pendingReview: number };
}) {
  return (
    <>
      <Link href="/admin/dashboard" onClick={onNavigate} className="flex items-center gap-3 mb-10">
        <Image src="/assets/image/logo-putih.png" alt="SEVENT X" width={1000} height={1262} className="w-8 h-auto" />
        <span className="font-display text-xl font-extrabold">SEVENT X</span>
      </Link>

      <nav className="space-y-1 flex-1 overflow-y-auto">
        {mainLinks.map((l) => {
          const badge = l.badge
            ? typeof l.badge === "function"
              ? l.badge(reviewCounts)
              : reviewCounts[l.badge]
            : 0;

          if (l.submenu && l.submenu.length > 0) {
            return (
              <DropdownMenu key={l.href} asChild className="w-full">
                <DropdownMenuTrigger
                  className="flex items-center gap-3 mb-10"px-4 py-3 rounded-xl text-sm font-medium transition-colors ${pathname?.startsWith(l.href) ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.25)]" : "text-white/60 hover:text-white hover:bg-white/5"}`}
                >
                  <l.icon className="w-5 h-5" />
                  <span className="flex-1">{l.label}</span>
                  {badge > 0 && (
                    <span className="ml-auto inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                      {badge > 99 ? "99+" : badge}
                    </span>
                  )}
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {l.submenu.map((s, i) => (
                    <DropdownMenuItem
                      key={s.href}
                      className="px-2 py-1.5 text-sm hover:bg-white/5 transition-colors"
                      onClick={() => onNavigate?.(s.href)}
                    >
                      <span className="line-clamp-1">{s.label}</span>
                    </DropdownMenuItem>
                  ))}
                  {l.submenu.length > 0 && (
                    <DropdownMenuSeparator key="sep" className="my-1" />
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            );
          }

          return (
            <Link
              key={l.href}
              href={l.href}
              onClick={onNavigate}
              className="flex items-center gap-3 mb-10"px-4 py-3 rounded-xl text-sm font-medium transition-colors ${pathname?.startsWith(l.href) ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.25)]" : "text-white/60 hover:text-white hover:bg-white/5"}`}
            >
              <l.icon className="w-5 h-5" />
              <span className="flex-1">{l.label}</span>
              {badge > 0 && (
                <span className="ml-auto inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                  {badge > 99 ? "99+" : badge}
                </span>
              )}
            </Link>
          );
        })}
        <DropdownMenuSeparator className="my-1" />
      </nav>

      <p className="mt-8 mb-2 text-[10px] tracking-widest text-white/40">
        PENILAIAN
      </p>
      <nav className="space-y-1 flex-1 overflow-y-auto">
        <Link
          href="/admin/judges"
          onClick={onNavigate}
          className="flex items-center gap-3 mb-10"px-4 py-3 rounded-xl text-sm font-medium transition-colors ${pathname?.startsWith("/admin/judges") ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.25)]" : "text-white/60 hover:text-white hover:bg-white/5"}`}
        >
          <Users className="w-5 h-5" />
          <span className="flex-1">Dewan Juri</span>
        </Link>
        <Link
          href="/admin/submissions"
          onClick={onNavigate}
          className="flex items-center gap-3 mb-10"
