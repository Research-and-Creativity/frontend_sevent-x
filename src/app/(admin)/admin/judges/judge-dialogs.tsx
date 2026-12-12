"use client";

import { useEffect, useMemo, useState } from "react";
import { Copy, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { getErrorMessageWithDefault } from "@/lib/errors";
import {
  AdminCompetitionOption,
  CreateJudgePayload,
  JudgeRound,
  ManagedJudge,
  useAdminJudgeUserSearch,
  useCreateJudge,
  useSetRevisionSetting,
  useUpdateJudge,
} from "@/hooks/use-judge-management";

const inputClass =
  "w-full rounded-lg border border-white/15 bg-[#101115] px-3 py-2.5 text-sm text-white placeholder:text-white/30 outline-none transition-colors focus:border-white/40";
const labelClass = "mb-1.5 block text-xs font-medium text-white/55";
const secondaryButton =
  "cursor-pointer rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white/70 transition-colors hover:border-white/30 hover:text-white disabled:opacity-50";
const primaryButton =
  "cursor-pointer rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#15161A] transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50";

interface CreateJudgeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  competitions: AdminCompetitionOption[];
  initialCompetitionSlug?: string;
}

type CreateMode = "new" | "existing";

export function CreateJudgeDialog({
  open,
  onOpenChange,
  competitions,
  initialCompetitionSlug,
}: CreateJudgeDialogProps) {
  const createJudge = useCreateJudge();
  const [mode, setMode] = useState<CreateMode>("new");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [institution, setInstitution] = useState("");
  const [competitionSlug, setCompetitionSlug] = useState(
    initialCompetitionSlug || competitions[0]?.slug || ""
  );
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedUserName, setSelectedUserName] = useState("");
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);

  const { data: users = [], isFetching } = useAdminJudgeUserSearch(debouncedSearch);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const canSubmit = useMemo(() => {
    if (!competitionSlug) return false;
    if (mode === "existing") return Boolean(selectedUserId);
    return fullName.trim().length >= 2 && email.trim().length > 3;
  }, [competitionSlug, mode, selectedUserId, fullName, email]);

  const handleSubmit = async () => {
    if (!canSubmit) return;

    const payload: CreateJudgePayload =
      mode === "existing"
        ? { competitionSlug, userId: selectedUserId }
        : {
            competitionSlug,
            fullName: fullName.trim(),
            email: email.trim(),
            institution: institution.trim() || undefined,
          };

    try {
      const result = await createJudge.mutateAsync(payload);
      if (result.temporaryPassword) {
        setTemporaryPassword(result.temporaryPassword);
        toast.success("Akun juri berhasil dibuat");
      } else {
        toast.success("Juri berhasil ditugaskan");
        onOpenChange(false);
      }
    } catch (err) {
      toast.error(getErrorMessageWithDefault(err, "Gagal menambahkan juri"));
    }
  };

  const copyPassword = async () => {
    if (!temporaryPassword) return;
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      toast.success("Password disalin");
    } catch {
      toast.error("Gagal menyalin. Salin password secara manual.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-w-xl rounded-2xl border border-white/10 bg-[#15161A] p-6 text-white sm:p-7"
      >
        {temporaryPassword ? (
          <div className="space-y-5">
            <div>
              <DialogTitle className="font-display text-lg font-semibold text-white">
                Password sementara
              </DialogTitle>
              <DialogDescription className="mt-1 text-sm leading-relaxed text-white/55">
                Berikan password ini ke juri. Password hanya ditampilkan sekali
                dan wajib diganti saat login pertama.
              </DialogDescription>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#101115] p-3">
              <code className="flex-1 select-all font-mono text-sm tracking-wide text-white">
                {temporaryPassword}
              </code>
              <button
                type="button"
                onClick={copyPassword}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-white/60 transition-colors hover:border-white/25 hover:text-white"
              >
                <Copy className="h-3.5 w-3.5" />
                Salin
              </button>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className={primaryButton}
              >
                Selesai
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div>
              <DialogTitle className="font-display text-lg font-semibold text-white">
                Tambah juri
              </DialogTitle>
              <DialogDescription className="mt-1 text-sm text-white/55">
                Buat akun baru atau tugaskan akun yang sudah terdaftar.
              </DialogDescription>
            </div>

            <div className="inline-flex rounded-lg border border-white/10 bg-white/[0.02] p-1">
              <button
                type="button"
                onClick={() => setMode("new")}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  mode === "new"
                    ? "bg-white text-[#15161A]"
                    : "text-white/55 hover:text-white"
                }`}
              >
                Akun baru
              </button>
              <button
                type="button"
                onClick={() => setMode("existing")}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  mode === "existing"
                    ? "bg-white text-[#15161A]"
                    : "text-white/55 hover:text-white"
                }`}
              >
                Akun terdaftar
              </button>
            </div>

            {mode === "new" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelClass}>Nama lengkap</label>
                  <input
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="Nama juri"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="nama@email.com"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Institusi</label>
                  <input
                    value={institution}
                    onChange={(event) => setInstitution(event.target.value)}
                    placeholder="Opsional"
                    className={inputClass}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className={labelClass}>Cari akun</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
                    <input
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value);
                        setSelectedUserId("");
                        setSelectedUserName("");
                      }}
                      placeholder="Nama atau email"
                      className={`${inputClass} pl-9`}
                    />
                    {isFetching && (
                      <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-white/30" />
                    )}
                  </div>
                </div>

                {selectedUserId ? (
                  <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2.5">
                    <span className="text-sm text-white">{selectedUserName}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedUserId("");
                        setSelectedUserName("");
                      }}
                      className="text-xs text-white/50 hover:text-white"
                    >
                      Ganti
                    </button>
                  </div>
                ) : (
                  debouncedSearch && (
                    <div className="max-h-56 divide-y divide-white/5 overflow-y-auto rounded-lg border border-white/10">
                      {users.length === 0 ? (
                        <p className="p-3 text-xs text-white/40">
                          Tidak ada akun yang cocok.
                        </p>
                      ) : (
                        users.map((user) => (
                          <button
                            key={user.id}
                            type="button"
                            onClick={() => {
                              setSelectedUserId(user.id);
                              setSelectedUserName(`${user.fullName} · ${user.email}`);
                              setSearch(user.fullName);
                            }}
                            className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-white/[0.04]"
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-sm text-white">
                                {user.fullName}
                              </span>
                              <span className="block truncate text-xs text-white/40">
                                {user.email}
                              </span>
                            </span>
                            <span className="text-[10px] text-white/35">{user.role}</span>
                          </button>
                        ))
                      )}
                    </div>
                  )
                )}
              </div>
            )}

            <div>
              <label className={labelClass}>Kompetisi</label>
              <select
                value={competitionSlug}
                onChange={(event) => setCompetitionSlug(event.target.value)}
                className={`${inputClass} cursor-pointer`}
              >
                {competitions.map((competition) => (
                  <option key={competition.id} value={competition.slug}>
                    {competition.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className={secondaryButton}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!canSubmit || createJudge.isPending}
                className={primaryButton}
              >
                {createJudge.isPending ? "Menyimpan..." : "Tambah juri"}
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

interface EditJudgeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  judge: ManagedJudge | null;
  competitions: AdminCompetitionOption[];
  publishedRounds?: Record<JudgeRound, boolean>;
}

type OverrideValue = "inherit" | "on" | "off";
type OverrideState = Record<JudgeRound, OverrideValue>;

const rounds: JudgeRound[] = ["PENYISIHAN", "FINAL"];

function roundLabel(round: JudgeRound) {
  return round === "FINAL" ? "Final" : "Penyisihan";
}

function toOverrideState(judge: ManagedJudge): OverrideState {
  const resolve = (round: JudgeRound): OverrideValue => {
    const value = judge.revision.judge?.[round];
    if (value === undefined) return "inherit";
    return value ? "on" : "off";
  };

  return {
    PENYISIHAN: resolve("PENYISIHAN"),
    FINAL: resolve("FINAL"),
  };
}

export function EditJudgeDialog({
  open,
  onOpenChange,
  judge,
  competitions,
  publishedRounds,
}: EditJudgeDialogProps) {
  const updateJudge = useUpdateJudge();
  const setRevisionSetting = useSetRevisionSetting();
  const [fullName, setFullName] = useState(judge?.user.fullName ?? "");
  const [email, setEmail] = useState(judge?.user.email ?? "");
  const [institution, setInstitution] = useState(judge?.user.institution ?? "");
  const [competitionSlug, setCompetitionSlug] = useState(judge?.competitionSlug ?? "");
  const [isActive, setIsActive] = useState(judge?.user.isActive ?? true);
  const [overrides, setOverrides] = useState<OverrideState>(
    judge
      ? toOverrideState(judge)
      : {
          PENYISIHAN: "inherit",
          FINAL: "inherit",
        }
  );

  const handleSave = async () => {
    if (!judge) return;

    try {
      await updateJudge.mutateAsync({
        judgeId: judge.id,
        fullName: fullName.trim(),
        email: email.trim(),
        institution: institution.trim(),
        competitionSlug,
        isActive,
      });

      const initial = toOverrideState(judge);
      for (const round of rounds) {
        if (overrides[round] === initial[round]) continue;
        await setRevisionSetting.mutateAsync({
          competitionSlug,
          round,
          judgeId: judge.id,
          enabled:
            overrides[round] === "inherit"
              ? null
              : overrides[round] === "on",
        });
      }

      toast.success("Data juri diperbarui");
      onOpenChange(false);
    } catch (err) {
      toast.error(getErrorMessageWithDefault(err, "Gagal memperbarui juri"));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-w-xl rounded-2xl border border-white/10 bg-[#15161A] p-6 text-white sm:p-7"
      >
        <div>
          <DialogTitle className="font-display text-lg font-semibold text-white">
            Kelola juri
          </DialogTitle>
          <DialogDescription className="mt-1 text-sm text-white/55">
            Perbarui data akun, penugasan, dan akses revisi nilai.
          </DialogDescription>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={labelClass}>Nama lengkap</label>
            <input
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Institusi</label>
            <input
              value={institution}
              onChange={(event) => setInstitution(event.target.value)}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Kompetisi</label>
            <select
              value={competitionSlug}
              onChange={(event) => setCompetitionSlug(event.target.value)}
              className={`${inputClass} cursor-pointer`}
            >
              {competitions.map((competition) => (
                <option key={competition.id} value={competition.slug}>
                  {competition.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-white">Akun aktif</p>
              <p className="mt-0.5 text-xs text-white/45">
                Akun nonaktif tidak bisa login, tetapi riwayat nilainya tetap tersimpan.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              onClick={() => setIsActive((value) => !value)}
              className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors ${
                isActive
                  ? "border-emerald-400/40 bg-emerald-500/30"
                  : "border-white/15 bg-white/10"
              }`}
            >
              <span
                className={`absolute top-0.5 h-[18px] w-[18px] rounded-full bg-white transition-transform ${
                  isActive ? "left-[21px]" : "left-0.5"
                }`}
              />
            </button>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <div>
            <p className="text-sm font-medium text-white">Mode revisi nilai</p>
            <p className="mt-0.5 text-xs text-white/45">
              Pengaturan khusus per juri. Pilih “Ikuti kompetisi” untuk memakai pengaturan umum.
            </p>
          </div>

          {rounds.map((round) => {
            const isPublished = Boolean(publishedRounds?.[round]);
            return (
              <div
                key={round}
                className="flex flex-col gap-2 border-t border-white/5 pt-3 first:border-t-0 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-xs font-medium text-white/80">{roundLabel(round)}</p>
                  <p className="text-[11px] text-white/35">
                    {isPublished
                      ? "Sudah dipublikasikan · hanya baca"
                      : `Kompetisi: ${
                          judge?.revision.competition[round] ? "aktif" : "nonaktif"
                        }`}
                  </p>
                </div>
                <div className="inline-flex w-fit rounded-lg border border-white/10 bg-[#101115] p-0.5">
                  {(
                    [
                      ["inherit", "Ikuti"],
                      ["on", "Aktif"],
                      ["off", "Nonaktif"],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      disabled={isPublished}
                      onClick={() =>
                        setOverrides((current) => ({ ...current, [round]: value }))
                      }
                      className={`rounded-md px-2.5 py-1.5 text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                        overrides[round] === value
                          ? "bg-white text-[#15161A]"
                          : "text-white/50 hover:text-white"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className={secondaryButton}
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={updateJudge.isPending || setRevisionSetting.isPending}
            className={primaryButton}
          >
            {updateJudge.isPending || setRevisionSetting.isPending
              ? "Menyimpan..."
              : "Simpan"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface PasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  password: string | null;
  judgeName?: string;
}

export function PasswordDialog({
  open,
  onOpenChange,
  password,
  judgeName,
}: PasswordDialogProps) {
  const copyPassword = async () => {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      toast.success("Password disalin");
    } catch {
      toast.error("Gagal menyalin. Salin password secara manual.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-w-md rounded-2xl border border-white/10 bg-[#15161A] p-6 text-white"
      >
        <div>
          <DialogTitle className="font-display text-lg font-semibold text-white">
            Password sementara
          </DialogTitle>
          <DialogDescription className="mt-1 text-sm leading-relaxed text-white/55">
            {judgeName ? `Password baru untuk ${judgeName}. ` : ""}
            Hanya ditampilkan sekali. Juri wajib menggantinya saat login.
          </DialogDescription>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#101115] p-3">
          <code className="flex-1 select-all font-mono text-sm tracking-wide text-white">
            {password ?? ""}
          </code>
          <button
            type="button"
            onClick={copyPassword}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-white/60 transition-colors hover:border-white/25 hover:text-white"
          >
            <Copy className="h-3.5 w-3.5" />
            Salin
          </button>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className={primaryButton}
          >
            Selesai
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  pending?: boolean;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  destructive = false,
  pending = false,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-w-md rounded-2xl border border-white/10 bg-[#15161A] p-6 text-white"
      >
        <div>
          <DialogTitle className="font-display text-lg font-semibold text-white">
            {title}
          </DialogTitle>
          <DialogDescription className="mt-1.5 text-sm leading-relaxed text-white/55">
            {description}
          </DialogDescription>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className={secondaryButton}
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className={
              destructive
                ? "cursor-pointer rounded-lg bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/25 disabled:opacity-50"
                : primaryButton
            }
          >
            {pending ? "Memproses..." : confirmLabel}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
