"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useChangePassword } from "@/hooks/use-peserta";
import { useAuthStore } from "@/store/auth-store";
import { getErrorMessageWithDefault } from "@/lib/errors";
import { passwordSchema } from "@/lib/password";

export default function ChangePasswordPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const changePassword = useChangePassword();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const parsed = passwordSchema.safeParse(newPassword);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Password belum memenuhi syarat.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Konfirmasi password tidak sama.");
      return;
    }

    try {
      await changePassword.mutateAsync({ currentPassword, newPassword });
      updateUser({ mustChangePassword: false });
      toast.success("Password berhasil diganti.");

      const role = user?.role?.toUpperCase();
      if (role === "ADMIN") router.push("/admin/dashboard");
      else if (role === "JURI" || role === "JUDGE") router.push("/juri/dashboard");
      else router.push("/peserta/dashboard");
    } catch (err) {
      toast.error(getErrorMessageWithDefault(err, "Gagal mengganti password."));
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-black px-4 py-12 text-white">
      <Image
        src="/assets/image/pattern-landing2.svg"
        alt=""
        width={1440}
        height={1712}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
      />

      <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#15161A] p-6 sm:p-8">
        <div className="mb-6">
          <p className="text-xs font-medium text-white/40">SEVENT X</p>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight">
            Ganti password
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-white/50">
            Password sementara hanya dipakai sekali. Buat password baru sebelum
            melanjutkan.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="current-password" className="mb-1.5 block text-xs text-white/55">
              Password sementara
            </label>
            <input
              id="current-password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#101115] px-3 py-2.5 text-sm text-white outline-none transition-colors focus:border-white/40"
              required
            />
          </div>

          <div>
            <label htmlFor="new-password" className="mb-1.5 block text-xs text-white/55">
              Password baru
            </label>
            <div className="relative">
              <input
                id="new-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#101115] px-3 py-2.5 pr-10 text-sm text-white outline-none transition-colors focus:border-white/40"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-white/30">
              Minimal 8 karakter, mengandung huruf besar, huruf kecil, dan angka.
            </p>
          </div>

          <div>
            <label htmlFor="confirm-password" className="mb-1.5 block text-xs text-white/55">
              Ulangi password baru
            </label>
            <input
              id="confirm-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#101115] px-3 py-2.5 text-sm text-white outline-none transition-colors focus:border-white/40"
              required
            />
          </div>

          <button
            type="submit"
            disabled={changePassword.isPending}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#15161A] transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {changePassword.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {changePassword.isPending ? "Menyimpan..." : "Simpan password"}
          </button>
        </form>
      </div>
    </div>
  );
}
