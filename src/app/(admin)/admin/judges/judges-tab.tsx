"use client";

import { useMemo, useState } from "react";
import { Loader2, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessageWithDefault } from "@/lib/errors";
import {
  AdminCompetitionOption,
  JudgeRound,
  ManagedJudge,
  useDeleteJudge,
  useManagedJudges,
  useResetJudgePassword,
  useRevisionSettings,
  useSetRevisionSetting,
  useUpdateJudge,
} from "@/hooks/use-judge-management";
import {
  ConfirmDialog,
  CreateJudgeDialog,
  EditJudgeDialog,
  PasswordDialog,
} from "./judge-dialogs";

const selectClass =
  "h-10 rounded-lg border border-white/15 bg-[#101115] px-3 text-sm text-white outline-none transition-colors focus:border-white/40";
const secondaryButton =
  "cursor-pointer rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-white/60 transition-colors hover:border-white/25 hover:text-white";

const rounds: JudgeRound[] = ["PENYISIHAN", "FINAL"];

function roundLabel(round: JudgeRound) {
  return round === "FINAL" ? "Final" : "Penyisihan";
}

function RevisionSwitch({
  checked,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        checked
          ? "border-emerald-400/40 bg-emerald-500/30"
          : "border-white/15 bg-white/10"
      }`}
    >
      <span
        className={`absolute top-0.5 h-[18px] w-[18px] rounded-full bg-white transition-transform ${
          checked ? "left-[21px]" : "left-0.5"
        }`}
      />
    </button>
  );
}

interface JudgesTabProps {
  competitions: AdminCompetitionOption[];
}

export function JudgesTab({ competitions }: JudgesTabProps) {
  const [competitionSlug, setCompetitionSlug] = useState("");
  const [search, setSearch] = useState("");
  const effectiveCompetitionSlug = competitionSlug || competitions[0]?.slug || "";
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingJudge, setEditingJudge] = useState<ManagedJudge | null>(null);
  const [passwordDialog, setPasswordDialog] = useState<{
    name: string;
    password: string;
  } | null>(null);
  const [confirmState, setConfirmState] = useState<{
    judge: ManagedJudge;
    action: "delete" | "deactivate" | "activate";
  } | null>(null);

  const { data: judges = [], isLoading } = useManagedJudges(
    effectiveCompetitionSlug || undefined
  );
  const { data: revisionData } = useRevisionSettings(
    effectiveCompetitionSlug || undefined
  );
  const setRevisionSetting = useSetRevisionSetting();
  const resetPassword = useResetJudgePassword();
  const deleteJudge = useDeleteJudge();
  const updateJudge = useUpdateJudge();

  const activeCompetition = competitions.find(
    (competition) => competition.slug === effectiveCompetitionSlug
  );

  const competitionRevision = useMemo(() => {
    const result: Record<JudgeRound, boolean> = {
      PENYISIHAN: false,
      FINAL: false,
    };
    for (const setting of revisionData?.settings ?? []) {
      if (!setting.judgeId) result[setting.round] = setting.enabled;
    }
    return result;
  }, [revisionData]);

  const filteredJudges = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return judges;
    return judges.filter((judge) => {
      return (
        judge.user.fullName.toLowerCase().includes(keyword) ||
        judge.user.email.toLowerCase().includes(keyword) ||
        (judge.user.institution ?? "").toLowerCase().includes(keyword)
      );
    });
  }, [judges, search]);

  const summary = useMemo(() => {
    const active = judges.filter((judge) => judge.user.isActive).length;
    const revisionActive = judges.filter((judge) => {
      return rounds.some((round) => judge.revision.effective[round]);
    }).length;
    return { active, revisionActive };
  }, [judges]);

  const toggleCompetitionRevision = async (round: JudgeRound) => {
    if (!effectiveCompetitionSlug) return;
    if (revisionData?.published?.[round]) {
      toast.error("Babak ini sudah dipublikasikan dan hanya bisa dibaca.");
      return;
    }
    try {
      await setRevisionSetting.mutateAsync({
        competitionSlug: effectiveCompetitionSlug,
        round,
        enabled: !competitionRevision[round],
      });
      toast.success(
        `Mode revisi ${roundLabel(round).toLowerCase()} ${
          competitionRevision[round] ? "dinonaktifkan" : "diaktifkan"
        }`
      );
    } catch (err) {
      toast.error(getErrorMessageWithDefault(err, "Gagal mengubah mode revisi"));
    }
  };

  const handleResetPassword = async (judge: ManagedJudge) => {
    try {
      const result = await resetPassword.mutateAsync(judge.id);
      setPasswordDialog({
        name: judge.user.fullName,
        password: result.temporaryPassword,
      });
    } catch (err) {
      toast.error(getErrorMessageWithDefault(err, "Gagal mengatur ulang password"));
    }
  };

  const handleConfirm = async () => {
    if (!confirmState) return;
    const { judge, action } = confirmState;

    try {
      if (action === "delete") {
        await deleteJudge.mutateAsync(judge.id);
        toast.success("Akun juri dihapus");
      } else {
        await updateJudge.mutateAsync({
          judgeId: judge.id,
          isActive: action === "activate",
        });
        toast.success(
          action === "activate" ? "Akun juri diaktifkan" : "Akun juri dinonaktifkan"
        );
      }
      setConfirmState(null);
    } catch (err) {
      toast.error(
        getErrorMessageWithDefault(
          err,
          action === "delete" ? "Gagal menghapus juri" : "Gagal mengubah status akun"
        )
      );
    }
  };

  if (competitions.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#15161A] p-8 text-center text-sm text-white/50">
        Belum ada kompetisi. Buat kompetisi terlebih dahulu sebelum menambahkan juri.
      </div>
    );
  }

  return (
    <>
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/10 bg-[#15161A] p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <select
                value={effectiveCompetitionSlug}
                onChange={(event) => setCompetitionSlug(event.target.value)}
                className={selectClass}
                aria-label="Filter kompetisi"
              >
                {competitions.map((competition) => (
                  <option key={competition.id} value={competition.slug}>
                    {competition.name}
                  </option>
                ))}
              </select>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari juri"
                  className="h-10 w-full rounded-lg border border-white/15 bg-[#101115] pl-9 pr-3 text-sm text-white placeholder:text-white/30 outline-none transition-colors focus:border-white/40 sm:w-64"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 lg:justify-end">
              <p className="text-xs text-white/40">
                {activeCompetition?.name ?? "Kompetisi"} · {judges.length} juri ·{" "}
                {summary.active} aktif
              </p>
              <button
                type="button"
                onClick={() => setIsCreateOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#15161A] transition-colors hover:bg-white/90"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah juri
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#15161A] p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">Mode revisi</h2>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-white/45">
                Saat aktif, juri bisa memperbaiki nilai yang sudah dikunci. Catatan
                tetap bisa diedit kapan saja.
              </p>
            </div>
            <p className="text-xs text-white/35">
              {summary.revisionActive} juri punya akses revisi
            </p>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {rounds.map((round) => {
              const isPublished = Boolean(revisionData?.published?.[round]);
              return (
                <div
                  key={round}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3"
                >
                  <div>
                    <p className="text-sm text-white">{roundLabel(round)}</p>
                    <p className="mt-0.5 text-[11px] text-white/35">
                      {isPublished
                        ? "Sudah dipublikasikan · hanya baca"
                        : competitionRevision[round]
                          ? "Aktif untuk semua juri"
                          : "Nonaktif"}
                    </p>
                  </div>
                  <RevisionSwitch
                    checked={competitionRevision[round]}
                    disabled={setRevisionSetting.isPending || isPublished}
                    onChange={() => toggleCompetitionRevision(round)}
                    label={`Mode revisi ${roundLabel(round)}`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#15161A]">
          <div className="hidden grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.2fr)_auto] gap-4 border-b border-white/10 px-5 py-3 text-[11px] font-medium uppercase tracking-wide text-white/35 lg:grid">
            <span>Juri</span>
            <span>Kompetisi</span>
            <span>Progres</span>
            <span className="text-right">Aksi</span>
          </div>

          {isLoading ? (
            <div className="divide-y divide-white/5">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="flex items-center gap-4 px-5 py-4">
                  <div className="h-9 w-9 animate-pulse rounded-full bg-white/5" />
                  <div className="space-y-2">
                    <div className="h-3 w-40 animate-pulse rounded bg-white/5" />
                    <div className="h-2.5 w-52 animate-pulse rounded bg-white/5" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredJudges.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-white/40">
              {search ? "Tidak ada juri yang cocok." : "Belum ada juri di kompetisi ini."}
            </p>
          ) : (
            <div className="divide-y divide-white/5">
              {filteredJudges.map((judge) => {
                const revisionRounds = rounds.filter(
                  (round) => judge.revision.effective[round]
                );
                return (
                  <div
                    key={judge.id}
                    className={`grid gap-4 px-5 py-4 transition-colors hover:bg-white/[0.02] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.2fr)_auto] lg:items-center ${
                      judge.user.isActive ? "" : "opacity-60"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-medium text-white">
                          {judge.user.fullName}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] ${
                            judge.user.isActive ? "text-emerald-300/80" : "text-white/35"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              judge.user.isActive ? "bg-emerald-400" : "bg-white/25"
                            }`}
                          />
                          {judge.user.isActive ? "Aktif" : "Nonaktif"}
                        </span>
                        {judge.user.mustChangePassword && (
                          <span className="text-[11px] text-amber-300/70">
                            Password belum diganti
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-xs text-white/40">{judge.user.email}</p>
                      {judge.user.institution && (
                        <p className="mt-0.5 truncate text-[11px] text-white/30">
                          {judge.user.institution}
                        </p>
                      )}
                    </div>

                    <div className="text-xs text-white/55">
                      {judge.competition.name}
                    </div>

                    <div className="space-y-1 text-[11px] text-white/45">
                      <p>
                        Penyisihan {judge.progress.PENYISIHAN.evaluated}/
                        {judge.progress.PENYISIHAN.total}
                      </p>
                      <p>
                        Final {judge.progress.FINAL.evaluated}/{judge.progress.FINAL.total}
                        {revisionRounds.length > 0 && (
                          <span className="ml-2 text-emerald-300/70">
                            Revisi {revisionRounds.map(roundLabel).join(", ").toLowerCase()}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                      <button
                        type="button"
                        onClick={() => setEditingJudge(judge)}
                        className={secondaryButton}
                      >
                        Kelola
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResetPassword(judge)}
                        disabled={resetPassword.isPending}
                        className={secondaryButton}
                      >
                        Atur ulang password
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            judge,
                            action: judge.user.isActive ? "deactivate" : "activate",
                          })
                        }
                        className={secondaryButton}
                      >
                        {judge.user.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmState({ judge, action: "delete" })}
                        className="cursor-pointer rounded-lg border border-rose-500/15 px-2.5 py-1.5 text-xs text-rose-300/80 transition-colors hover:border-rose-500/30 hover:text-rose-300"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {setRevisionSetting.isPending && (
          <p className="flex items-center gap-2 text-xs text-white/35">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Menyimpan pengaturan revisi...
          </p>
        )}
      </div>

      {isCreateOpen && (
        <CreateJudgeDialog
          open={isCreateOpen}
          onOpenChange={setIsCreateOpen}
          competitions={competitions}
          initialCompetitionSlug={effectiveCompetitionSlug}
        />
      )}

      {editingJudge && (
        <EditJudgeDialog
          open={Boolean(editingJudge)}
          onOpenChange={(open) => {
            if (!open) setEditingJudge(null);
          }}
          judge={editingJudge}
          competitions={competitions}
          publishedRounds={revisionData?.published}
        />
      )}

      <PasswordDialog
        open={Boolean(passwordDialog)}
        onOpenChange={(open) => {
          if (!open) setPasswordDialog(null);
        }}
        password={passwordDialog?.password ?? null}
        judgeName={passwordDialog?.name}
      />

      <ConfirmDialog
        open={Boolean(confirmState)}
        onOpenChange={(open) => {
          if (!open) setConfirmState(null);
        }}
        title={
          confirmState?.action === "delete"
            ? "Hapus akun juri?"
            : confirmState?.action === "activate"
              ? "Aktifkan akun juri?"
              : "Nonaktifkan akun juri?"
        }
        description={
          confirmState?.action === "delete"
            ? "Akun hanya bisa dihapus jika belum punya riwayat penilaian. Jika sudah ada riwayat, gunakan nonaktifkan."
            : confirmState?.action === "activate"
              ? "Juri akan bisa login dan mengakses penilaian lagi."
              : "Juri tidak akan bisa login, tetapi seluruh riwayat penilaian tetap tersimpan."
        }
        confirmLabel={
          confirmState?.action === "delete"
            ? "Hapus"
            : confirmState?.action === "activate"
              ? "Aktifkan"
              : "Nonaktifkan"
        }
        destructive={confirmState?.action === "delete"}
        pending={deleteJudge.isPending || updateJudge.isPending}
        onConfirm={handleConfirm}
      />
    </>
  );
}
