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
  Image as ImageIcon,
  Megaphone,
  LogOut,
  Menu,
  X,
  SquarePen,
  Medal,
  Users,
  Award,
  CalendarClock,
} from "lucide-react";

type SidebarSubItem = {
  href: string;
  label: string;
};

type SidebarLink = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  // Hanya Registered Team (antrean kerja) yang diberi badge. Verified
  // Team adalah arsip read-only — tidak ada yang menunggu review di sana.
  showPendingBadge?: boolean;
  submenu?: SidebarSubItem[];
};

// Urutan menurut alur kerja admin:
// overview -> kompetisi -> timeline -> tim & peserta -> juri -> karya & hasil -> sertifikat
const mainLinks: SidebarLink[] = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutGrid },
  {
    href: "/admin/competitions",
    label: "Kompetisi",
    icon: Medal,
    submenu: [
      { href: "/admin/competitions", label: "Daftar Lomba" },
      { href: "/admin/criteria", label: "Kriteria Penilaian" },
      { href: "/admin/settings", label: "Pengaturan Leaderboard" },
    ],
  },
  { href: "/admin/timeline", label: "Timeline", icon: CalendarClock },
  {
    href: "/admin/teams",
    label: "Peserta & Tim",
    icon: FileText,
    showPendingBadge: true,
    submenu: [
      { href: "/admin/teams", label: "Registered Team" },
      { href: "/admin/documents", label: "Verified Team" },
      { href: "/admin/demographics", label: "Demografi Peserta" },
    ],
  },
  { href: "/admin/judges", label: "Dewan Juri", icon: Users },
  {
    href: "/admin/submissions",
    label: "Already Submitted",
    icon: SquarePen,
    submenu: [
      { href: "/admin/submissions", label: "Daftar Karya" },
      { href: "/admin/results", label: "Results" },
    ],
  },
  {
    href: "/admin/certificate",
    label: "Sertifikat",
    icon: Award,
    submenu: [
      { href: "/admin/certificate", label: "Cari Sertifikat" },
      { href: "/admin/export", label: "Export Sertifikat" },
    ],
  },
];

const webLinks: SidebarLink[] = [
  { href: "/admin/gallery", label: "Gallery", icon: ImageIcon },
  { href: "/admin/announcement", label: "Announcement", icon: Megaphone },
];

function isRouteActive(pathname: string | undefined, href: string) {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function getActiveGroupHref(pathname: string | undefined) {
  if (!pathname) return null;
  const activeGroup = mainLinks.find(
    (link) => link.submenu && link.submenu.some((item) => isRouteActive(pathname, item.href))
  );
  return activeGroup?.href ?? null;
}

// Navigasi sidebar yang dipakai dua kali: sidebar desktop (sticky) dan drawer
// mobile. Tautan aktif memakai pathname, sama seperti perilaku sidebar.
// Grup menu dibuka/tutup secara accordion; submenu tampil di bawah item induk.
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
  const [openGroup, setOpenGroup] = useState<string | null>(() =>
    getActiveGroupHref(pathname)
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Link
        href="/admin/dashboard"
        onClick={onNavigate}
        className="flex shrink-0 items-center gap-3 mb-6"
      >
        <Image
          src="/assets/image/logo-putih.png"
          alt="SEVENT X"
          width={1000}
          height={1262}
          className="w-8 h-auto"
        />
        <span className="font-display text-xl font-extrabold">SEVENT X</span>
      </Link>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1 -mr-1 space-y-4">
        <nav className="space-y-1">
          {mainLinks.map((l) => {
            const active = isRouteActive(pathname, l.href);
            const badge = l.showPendingBadge ? reviewCounts.pendingReview : 0;

            if (l.submenu && l.submenu.length > 0) {
              const isOpen = openGroup === l.href;
              const hasActiveSubItem = l.submenu.some((item) =>
                isRouteActive(pathname, item.href)
              );

              return (
                <div key={l.href}>
                  <button
                    type="button"
                    onClick={() => setOpenGroup(isOpen ? null : l.href)}
                    aria-expanded={isOpen}
                    className={`flex w-full items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors text-left ${
                      active || hasActiveSubItem
                        ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.25)]"
                        : "text-white/60 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <l.icon className="w-5 h-5 shrink-0" />
                    <span className="flex-1 truncate">{l.label}</span>
                    {badge > 0 && (
                      <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                        {badge > 99 ? "99+" : badge}
                      </span>
                    )}
                    <span
                      className={`text-xs transition-transform ${
                        isOpen ? "rotate-90" : ""
                      }`}
                      aria-hidden="true"
                    >
                      ›
                    </span>
                  </button>

                  {isOpen && (
                    <div className="mt-1 ml-5 space-y-1 border-l border-white/10 pl-3">
                      {l.submenu.map((s) => {
                        const subActive = isRouteActive(pathname, s.href);
                        return (
                          <Link
                            key={`${l.href}-${s.href}`}
                            href={s.href}
                            onClick={onNavigate}
                            className={`block px-3 py-2 rounded-lg text-sm transition-colors ${
                              subActive
                                ? "bg-white/10 text-white font-medium"
                                : "text-white/50 hover:text-white hover:bg-white/5"
                            }`}
                          >
                            {s.label}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={onNavigate}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.25)]"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
              >
                <l.icon className="w-5 h-5 shrink-0" />
                <span className="flex-1 truncate">{l.label}</span>
                {badge > 0 && (
                  <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                    {badge > 99 ? "99+" : badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div>
          <p className="mb-2 text-[10px] tracking-widest text-white/40">
            WEB INFORMATION
          </p>
          <nav className="space-y-1">
            {webLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={onNavigate}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  isRouteActive(pathname, l.href)
                    ? "bg-white text-black"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
              >
                <l.icon className="w-5 h-5 shrink-0" />
                <span className="flex-1 truncate">{l.label}</span>
              </Link>
            ))}
          </nav>
        </div>
      </div>

      <button
        onClick={onLogout}
        className="mt-4 flex shrink-0 items-center gap-3 px-4 py-3 text-sm text-white/60 hover:text-white transition-colors"
      >
        <LogOut className="w-5 h-5" />
        Log out
      </button>
    </div>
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
      {/* Navigasi mobile: hamburger melayang + drawer slide-over dengan backdrop.
          Sidebar desktop (md ke atas) tetap sticky dan tidak berubah. */}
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
          className={`absolute left-0 top-0 flex h-full w-80 max-w-[85vw] flex-col overflow-hidden border-r border-white/10 bg-black p-6 shadow-[0_0_50px_rgba(125,140,255,0.4)] transition-all duration-300 ease-out ${isNavOpen ? "translate-x-0" : "-translate-x-full"}`}
        >
          <Image
            src="/assets/image/pattern-landing2.svg"
            alt=""
            width={1440}
            height={1712}
            className="absolute inset-0 w-full h-full object-cover opacity-[0.12] pointer-events-none"
          />
          <button
            onClick={() => setIsNavOpen(false)}
            aria-label="Tutup menu navigasi"
            className="absolute right-4 top-4 z-20 text-white/60 hover:text-white"
          >
            <X className="h-6 w-6" />
          </button>
          <div className="relative z-10 flex min-h-0 flex-1 flex-col">
            <SidebarContent
              key={pathname ?? "admin-mobile"}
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
          menyusut sehingga nav yang panjang malah terpotong. Area nav di dalam
          SidebarContent punya overflow-y-auto sendiri agar bisa di-scroll
          independen dari konten halaman. */}
      <aside className="hidden md:flex md:sticky top-0 h-screen w-80 shrink-0 border-r border-white/10 p-6 flex-col bg-black shadow-[0_0_50px_rgba(125,140,255,0.4)] overflow-hidden">
        <Image
          src="/assets/image/pattern-landing2.svg"
          alt=""
          width={1440}
          height={1712}
          className="absolute inset-0 w-full h-full object-cover opacity-[0.12] pointer-events-none"
        />
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          <SidebarContent
            key={pathname ?? "admin-desktop"}
            pathname={pathname}
            onLogout={handleLogout}
            reviewCounts={{ pendingReview }}
          />
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 min-w-0 relative p-4 pt-16 sm:p-8 md:pt-8 overflow-x-clip">
        <Image
          src="/assets/image/pattern-landing2.svg"
          alt=""
          width={1440}
          height={1712}
          className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none"
        />
        <div className="relative z-10">{children}</div>
      </main>
    </div>
  );
}
