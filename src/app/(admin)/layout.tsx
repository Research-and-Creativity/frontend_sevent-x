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

// Urutan menurut alur kerja admin: dashboard -> kompetisi -> timeline -> tim & juri -> pengaturan -> hasil -> ekspor
const mainLinks = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/admin/competitions", label: "Kompetisi", icon: Medal },
  { href: "/admin/timeline", label: "Timeline", icon: CalendarClock },
  { href: "/admin/teams", label: "Registered Team", icon: FileText },
  { href: "/admin/judges", label: "Dewan Juri", icon: Users },
  { href: "/admin/submissions", label: "Already Submitted", icon: SquarePen },
  { href: "/admin/demographics", label: "Demografi Peserta", icon: BarChart3 },
  { href: "/admin/results", label: "Results", icon: Trophy },
  { href: "/admin/settings", label: "Pengaturan", icon: Settings },
  { href: "/admin/export", label: "Export Sertifikat", icon: FileSpreadsheet },
  { href: "/admin/certificate", label: "Sertifikat", icon: Award },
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
          // Hanya Registered Team (antrean kerja) yang diberi badge. Verified
          // Team adalah arsip read-only — tidak ada yang menunggu review di sana.
          const badge = l.href === "/admin/teams" ? reviewCounts.pendingReview : 0;
          return (
            <Link
              key={l.href}
              href={l.href}
              onClick={onNavigate}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${pathname?.startsWith(l.href) ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.25)]" : "text-white/60 hover:text-white hover:bg-white/5"}`}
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
      </nav>

      <p className="mt-8 mb-2 text-[10px] tracking-widest text-white/40">
        PENILAIAN
      </p>
      <nav className="space-y-1 flex-1 overflow-y-auto">
        <Link
          href="/admin/judges"
          onClick={onNavigate}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${pathname?.startsWith("/admin/judges") ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.25)]" : "text-white/60 hover:text-white hover:bg-white/5"}`}
        >
          <Users className="w-5 h-5" />
          <span className="flex-1">Dewan Juri</span>
        </Link>
        <Link
          href="/admin/submissions"
          onClick={onNavigate}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${pathname?.startsWith("/admin/submissions") ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.25)]" : "text-white/60 hover:text-white hover:bg-white/5"}`}
        >
          <SquarePen className="w-5 h-5" />
          <span className="flex-1">Already Submitted</span>
        </Link>
        <Link
          href="/admin/results"
          onClick={onNavigate}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${pathname?.startsWith("/admin/results") ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.25)]" : "text-white/60 hover:text-white hover:bg-white/5"}`}
        >
          <Trophy className="w-5 h-5" />
          <span className="flex-1">Results</span>
        </Link>
        <Link
          href="/admin/export"
          onClick={onNavigate}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${pathname?.startsWith("/admin/export") ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.25)]" : "text-white/60 hover:text-white hover:bg-white/5"}`}
        >
          <FileSpreadsheet className="w-5 h-5" />
          <span className="flex-1">Export Sertifikat</span>
        </Link>
      </nav>

      <p className="mt-8 mb-2 text-[10px] tracking-widest text-white/40">
        WEB INFORMATION
      </p>
      <nav className="space-y-1 flex-1 overflow-y-auto">
        {webLinks.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${pathname?.startsWith(l.href) ? "bg-white text-black" : "text-white/60 hover:text-white hover:bg-white/5"}`}
          >
            <l.icon className="w-5 h-5" />
            {l.label}
          </Link>
        ))}
      </nav>

      <button
        onClick={onLogout}
        className="mt-auto flex items-center gap-3 px-4 py-3 text-sm text-white/60 hover:text-white transition-colors"
      >
        <LogOut className="w-5 h-5" />
        Log out
      </button>
    </>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const handleLogout = useLogout();
  const storeUser = useAuthStore((state) => state.user);
  const { data: userMe, isLoading: isUserLoading } = useUserMe();
  const [isNavOpen, setIsNavOpen] = useState(false);
  const currentUser = userMe || storeUser;

  const { pendingReview, isLoading } = useAdminReviewCounts();

  // Toast hanya saat antrean benar-benar BERTAMBAH. Transisi load awal (data
  // masih kosong lalu terisi) harus dijadikan baseline, bukan dihitung sebagai
  // "ada yang baru" — tanpa itu setiap pembukaan area admin memunculkan toast
  // padahal tidak ada yang masuk.
  const prevReviewRef = useRef<number | null>(null);
  useEffect(() => {
    if (isLoading) return; // data belum masuk, belum ada yang bisa dibandingkan
    if (prevReviewRef.current === null) {
      prevReviewRef.current = pendingReview; // baseline dari data pertama
      return;
    }
    const added = pendingReview - prevReviewRef.current;
    if (added > 0) {
      toast.info(`${added} berkas tim baru/revisi siap diverifikasi`, {
        description: "Ada peserta yang baru mendaftar atau mengunggah dokumen revisi.",
        action: {
          label: "Buka",
          onClick: () => router.push("/admin/teams"),
        },
      });
    }
    prevReviewRef.current = pendingReview;
  }, [isLoading, pendingReview, router]);

  useEffect(() => {
    if (!isUserLoading && currentUser) {
      if (currentUser.role?.toUpperCase() !== "ADMIN") {
        toast.error("Access denied.");
        router.push("/login");
      }
    }
  }, [currentUser, isUserLoading, router]);

  return (
    <div className="min-h-screen bg-black text-white flex">
      {/* Navigasi mobile: hamburger melayang + drawer slide-over dengan backdrop.          Sidebar desktop (md ke atas) tetap sticky dan tidak berubah. */}
      <button
        onClick={() => setIsNavOpen(true)}
        aria-label={isNavOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
        className="fixed top-4 left-4 z-40 rounded-full border border-white/10 bg-black/70 p-2 text-white/80 backdrop-blur transition-colors hover:text-white md:hidden"
      >
        {isNavOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>

      <div
        className={`fixed inset-0 z-50 md:hidden transition-all duration-300 ease-out ${isNavOpen ? "visible" : "invisible"}`}
        role="dialog"
        aria-modal="true"
        aria-label="Menu navigasi"
      >
        <div
          className={`absolute inset-0 cursor-pointer bg-black/70 backdrop-blur-sm transition-all duration-300 ease-out ${isNavOpen ? "opacity-100" : "opacity-0"}`}
          onClick={() => setIsNavOpen(false)}
        />
        <div
          className={`absolute left-0 top-0 flex h-full w-64 flex-col overflow-hidden border-r border-white/10 bg-black p-6 shadow-[0_0_50px_rgba(125,140,255,0.4)] transition-all duration-300 ease-out ${isNavOpen ? "translate-x-0" : "-translate-x-full"}`}
        >
          <Image src="/assets/image/pattern-landing2.svg" alt="" width={1440} height={1712} className="absolute inset-0 w-full h-full object-cover opacity-[0.12] pointer-events-none" />
          <button
            onClick={() => setIsNavOpen(false)}
            aria-label="Tutup menu navigasi"
            className="absolute right-4 top-4 z-20 text-white/60 hover:text-white"
          >
            <X className="h-6 w-6" />
          </button>
          <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto">
            <SidebarContent
              pathname={pathname}
              onNavigate={() => setIsNavOpen(false)}
              onLogout={handleLogout}
              reviewCounts={{ pendingReview }}
            />
          </div>
        </div>
      </div>

      {/* Sidebar ditempel setinggi viewport supaya tidak ikut ter-scroll saat
          halaman konten panjang. min-h-0 wajib: tanpa itu flex item tidak mau
          menyusut sehingga nav yang panjang malah terpotong. */}
      <aside className="hidden md:flex md:sticky top-0 h-screen w-80 shrink-0 border-r border-white/10 p-6 flex flex-col bg-black shadow-[0_0_50px_rgba(125,140,255,0.4)] overflow-hidden">
        <Image src="/assets/image/pattern-landing2.svg" alt="" width={1440} height={1712} className="absolute inset-0 w-full h-full object-cover opacity-[0.12] pointer-events-none" />
        <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto">
          <SidebarContent
            pathname={pathname}
            onLogout={handleLogout}
            reviewCounts={{ pendingReview }}
          />
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 min-w-0 relative p-4 pt-16 sm:p-8 md:pt-8 overflow-x-clip">
        <Image src="/assets/image/pattern-landing2.svg" alt="" width={1440} height={1712} className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none" />
        <div className="relative z-10">{children}</div>
      </main>
    </div>
  );
}