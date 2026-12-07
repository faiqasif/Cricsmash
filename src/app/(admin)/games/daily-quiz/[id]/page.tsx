"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, Menu, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { HeaderActions } from "@/components/layout/header-actions";
import { useOpenMenu } from "@/components/layout/admin-shell";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { ApiError } from "@/lib/api";
import {
  deleteDailyQuiz,
  formatQuizDate,
  getDailyQuiz,
  quizStatusLabel,
  recheckDailyQuiz,
  updateDailyQuizItem,
  type DailyQuiz,
  type DailyQuizItem,
} from "@/lib/daily-quiz";

const OPTION_LABELS = ["A", "B", "C", "D"];

function QuestionEditor({
  quizId,
  item,
  onCancel,
  onSaved,
}: {
  quizId: string;
  item: DailyQuizItem;
  onCancel: () => void;
  onSaved: (quiz: DailyQuiz) => void;
}) {
  const [title, setTitle] = useState(item.title);
  const [options, setOptions] = useState(() =>
    item.options.map((option) => ({
      name: option.name,
      value: option.value ?? "",
      correct: option.correct === true,
    })),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function updateOption(index: number, patch: Partial<(typeof options)[number]>) {
    setOptions((current) => current.map((option, optionIndex) => (optionIndex === index ? { ...option, ...patch } : option)));
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      const quiz = await updateDailyQuizItem(quizId, item.id, {
        title,
        options: options.map((option) => ({
          name: option.name,
          value: option.value,
          correct: option.correct,
        })),
      });
      onSaved(quiz);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save this question.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      className="mt-4 space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      {error ? <p className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p> : null}
      <label className="block">
        <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-500">Title</span>
        <textarea
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          rows={3}
          className="w-full rounded-2xl border border-white/8 bg-[#0c0c10] px-4 py-3 text-sm text-white outline-none focus:border-purple/50"
        />
      </label>
      <div className="grid gap-3">
        {options.map((option, index) => (
          <div key={`${item.id}-edit-${index}`} className="grid gap-2 rounded-2xl border border-white/8 bg-[#0c0c10] p-3 sm:grid-cols-[auto_1fr_10rem] sm:items-center">
            <label className="flex items-center gap-2 text-sm text-zinc-300">
              <input
                type="radio"
                name={`correct-${item.id}`}
                checked={option.correct}
                onChange={() =>
                  setOptions((current) => current.map((entry, entryIndex) => ({ ...entry, correct: entryIndex === index })))
                }
                className="accent-[var(--purple)]"
              />
              {OPTION_LABELS[index] ?? index + 1}
            </label>
            <input
              value={option.name}
              onChange={(event) => updateOption(index, { name: event.target.value })}
              aria-label={`Option ${OPTION_LABELS[index] ?? index + 1} name`}
              className="h-10 rounded-full border border-white/8 bg-[#14141a] px-4 text-sm text-white outline-none focus:border-purple/50"
            />
            <input
              value={option.value}
              onChange={(event) => updateOption(index, { value: event.target.value })}
              placeholder="Detail"
              aria-label={`Option ${OPTION_LABELS[index] ?? index + 1} detail`}
              className="h-10 rounded-full border border-white/8 bg-[#14141a] px-4 text-sm text-white outline-none focus:border-purple/50"
            />
          </div>
        ))}
      </div>
      <p className="text-xs text-zinc-500">Select the correct option. The question and these four choices stay on this date.</p>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={saving} className="h-10 rounded-full px-4 text-sm text-zinc-300 hover:bg-white/5">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="h-10 rounded-full bg-purple px-5 text-sm font-medium text-white disabled:opacity-60">
          {saving ? "Saving…" : "Save question"}
        </button>
      </div>
    </form>
  );
}

function statusClass(status: string) {
  if (status === "active") return "bg-emerald-500/15 text-emerald-300";
  if (status === "past") return "bg-red-500/15 text-red-300";
  return "bg-amber-500/15 text-amber-300";
}

export default function DailyQuizDetailPage() {
  const openMenu = useOpenMenu();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const [quiz, setQuiz] = useState<DailyQuiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [rechecking, setRechecking] = useState(false);
  const [notice, setNotice] = useState("");
  const [editingId, setEditingId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setQuiz(await getDailyQuiz(params.id));
    } catch (err) {
      setQuiz(null);
      setError(err instanceof ApiError ? err.message : "Could not load this quiz.");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function recheck() {
    setRechecking(true);
    setError("");
    setNotice("");
    try {
      const result = await recheckDailyQuiz(params.id);
      setQuiz(result.quiz);
      const missing = result.missing_players.length > 0 ? ` Could not find ${result.missing_players.join(", ")}.` : "";
      setNotice(
        result.updated_players === 0
          ? `Every player in this quiz already has the latest data.${missing}`
          : `Updated ${result.updated_players} player${result.updated_players === 1 ? "" : "s"} with their latest data.${missing}`,
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not recheck this quiz.");
    } finally {
      setRechecking(false);
    }
  }

  const date = quiz ? formatQuizDate(quiz.quiz_date) : null;

  return (
    <div>
      <p className="mb-4 text-sm text-zinc-500">
        <Link href="/games" className="hover:text-zinc-300">
          Games
        </Link>
        <span className="mx-1.5">/</span>
        <Link href="/games/daily-quiz" className="hover:text-zinc-300">
          Daily Quiz
        </Link>
        <span className="mx-1.5">/</span>
        <span className="text-white">Daily Quiz Details</span>
      </p>

      <Link
        href="/games/daily-quiz"
        className="mb-4 inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
      >
        <ArrowLeft className="size-4" />
        Back to daily quiz
      </Link>

      {error ? (
        <p className="mb-5 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      ) : null}

      {loading || !quiz || !date ? (
        <p className="text-sm text-zinc-500">{loading ? "Loading quiz…" : ""}</p>
      ) : (
        <>
          <div className="flex flex-col gap-4 rounded-[28px] bg-[#14141a] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div className="flex min-w-0 items-center gap-4">
              <button
                type="button"
                onClick={openMenu}
                className="rounded-lg p-2 text-zinc-400 hover:bg-white/5 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="size-5" />
              </button>
              <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-[#0c0c10]">
                <img src="/games/daily-quiz.png" alt="" className="size-full object-cover" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-semibold tracking-tight text-white">
                    Daily Quiz - {date.label}
                  </h1>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass(quiz.status)}`}>
                    {quizStatusLabel(quiz.status, true)}
                  </span>
                </div>
                <p className="mt-1 flex items-center gap-2 text-sm text-zinc-400">
                  <CalendarDays className="size-4" />
                  Available {date.label}, 12:00 AM to 11:59 PM
                </p>
                <p className="mt-0.5 text-xs text-zinc-500">Each quiz contains {quiz.items.length} questions</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <HeaderActions />
              <button
                type="button"
                onClick={() => void recheck()}
                disabled={rechecking}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-purple px-4 text-sm font-medium text-white disabled:opacity-60"
              >
                <RefreshCw className={`size-4 ${rechecking ? "animate-spin" : ""}`} />
                {rechecking ? "Rechecking…" : "Recheck"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="rounded-full p-2 text-zinc-400 hover:bg-white/5 hover:text-red-300"
                aria-label="Delete quiz"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>

          {notice ? (
            <p className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">{notice}</p>
          ) : null}

          <h2 className="mt-6 text-lg font-semibold text-white">All Question({quiz.items.length})</h2>
          <div className="mt-4 space-y-4">
            {quiz.items.map((item, index) => (
              <section key={item.id} className="rounded-[28px] bg-[#14141a] px-5 py-5 sm:px-7">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                      Question {String(index + 1).padStart(2, "0")}
                    </span>
                    {item.category_name ? (
                      <span className="rounded-full border border-white/10 bg-[#0c0c10] px-2.5 py-0.5 text-xs font-medium text-zinc-300">
                        {item.category_name}
                      </span>
                    ) : null}
                  </div>
                  {editingId === item.id ? null : (
                    <button
                      type="button"
                      onClick={() => setEditingId(item.id)}
                      className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm text-zinc-300 hover:bg-white/5 hover:text-white"
                    >
                      <Pencil className="size-4" />
                      Edit
                    </button>
                  )}
                </div>
                {editingId === item.id ? (
                  <QuestionEditor
                    quizId={quiz.id}
                    item={item}
                    onCancel={() => setEditingId("")}
                    onSaved={(next) => {
                      setQuiz(next);
                      setEditingId("");
                      setNotice("Saved this question.");
                      setError("");
                    }}
                  />
                ) : (
                  <>
                    <p className="text-base font-medium text-white">{item.title}</p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {item.options.map((option, optionIndex) => (
                        <div
                          key={option.player_id || `${item.id}-${optionIndex}`}
                          className={`flex items-center gap-3 rounded-full border px-4 py-3 ${
                            option.correct
                              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                              : "border-white/8 bg-[#0c0c10] text-zinc-200"
                          }`}
                        >
                          <span className="text-sm font-semibold">{OPTION_LABELS[optionIndex] ?? optionIndex + 1}</span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{option.name}</p>
                            {option.value ? <p className="text-xs opacity-70">{option.value}</p> : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </section>
            ))}
          </div>
        </>
      )}

      <ConfirmDeleteModal
        open={confirmDelete}
        title="Delete quiz?"
        description="This removes the quiz and frees those question formats for later dates."
        onClose={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await deleteDailyQuiz(params.id);
          router.push("/games/daily-quiz");
        }}
      />
    </div>
  );
}
