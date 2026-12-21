"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, Menu, Pencil, Trash2 } from "lucide-react";
import { HeaderActions } from "@/components/layout/header-actions";
import { useOpenMenu } from "@/components/layout/admin-shell";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { ApiError } from "@/lib/api";
import { formatQuizDate, quizStatusLabel } from "@/lib/daily-quiz";
import { deleteFakeOrRealGame, getFakeOrRealGame, type FakeOrRealGame } from "@/lib/fake-or-real-game";

function statusClass(status: string) {
  if (status === "active") return "bg-emerald-500/15 text-emerald-300";
  if (status === "past") return "bg-red-500/15 text-red-300";
  return "bg-amber-500/15 text-amber-300";
}

export default function FakeOrRealDetailPage() {
  const openMenu = useOpenMenu();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const [game, setGame] = useState<FakeOrRealGame | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setGame(await getFakeOrRealGame(params.id));
    } catch (err) {
      setGame(null);
      setError(err instanceof ApiError ? err.message : "Could not load this game.");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const date = game ? formatQuizDate(game.quiz_date) : null;

  return (
    <div>
      <p className="mb-4 text-sm text-zinc-500">
        <Link href="/games" className="hover:text-zinc-300">
          Games
        </Link>
        <span className="mx-1.5">/</span>
        <Link href="/games/fake-or-real" className="hover:text-zinc-300">
          Fake or Real
        </Link>
        <span className="mx-1.5">/</span>
        <span className="text-white">Fake or Real Details</span>
      </p>

      <Link href="/games/fake-or-real" className="mb-4 inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white">
        <ArrowLeft className="size-4" />
        Back to Fake or Real
      </Link>

      {error ? (
        <p className="mb-5 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>
      ) : null}

      {loading || !game || !date ? (
        <p className="text-sm text-zinc-500">{loading ? "Loading game…" : ""}</p>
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
                <img src="/games/fake-or-real.png" alt="" className="size-full object-cover" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-semibold tracking-tight text-white">Fake or Real - {date.label}</h1>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass(game.status)}`}>
                    {quizStatusLabel(game.status, true)}
                  </span>
                </div>
                <p className="mt-1 flex items-center gap-2 text-sm text-zinc-400">
                  <CalendarDays className="size-4" />
                  Available {date.label}, 12:00 AM to 11:59 PM
                </p>
                <p className="mt-0.5 text-xs text-zinc-500">Each game contains {game.items.length} questions</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <HeaderActions />
              <Link
                href={`/games/fake-or-real/${game.id}/edit`}
                className="rounded-full p-2 text-zinc-400 hover:bg-white/5 hover:text-white"
                aria-label="Edit game"
              >
                <Pencil className="size-4" />
              </Link>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="rounded-full p-2 text-zinc-400 hover:bg-white/5 hover:text-red-300"
                aria-label="Delete game"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>

          <h2 className="mt-6 text-lg font-semibold text-white">All Question({game.items.length})</h2>
          <div className="mt-4 space-y-4">
            {game.items.map((item, index) => (
              <section key={item.id} className="rounded-[28px] bg-[#14141a] px-5 py-5 sm:px-7">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                    Question {String(index + 1).padStart(2, "0")}
                  </span>
                  {item.category_name ? (
                    <span className="rounded-full border border-white/10 bg-[#0c0c10] px-2.5 py-0.5 text-xs font-medium text-zinc-300">
                      {item.category_name}
                    </span>
                  ) : null}
                </div>
                <p className="text-base font-medium text-white">{item.title}</p>
                {item.answer ? (
                  <p className="mt-2 text-sm text-zinc-400">
                    Real stat: <span className="text-zinc-200">{item.answer}</span>
                  </p>
                ) : null}
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {item.options.map((option, optionIndex) => (
                    <div
                      key={`${item.id}-${option.option ?? optionIndex}`}
                      className={`flex items-center gap-3 rounded-full border px-4 py-3 ${
                        option.correct
                          ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                          : "border-white/8 bg-[#0c0c10] text-zinc-200"
                      }`}
                    >
                      <span className="text-sm font-semibold">{option.name}</span>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}

      <ConfirmDeleteModal
        open={confirmDelete}
        title="Delete game?"
        description="This removes the game and frees those statements so they can be picked again."
        onClose={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await deleteFakeOrRealGame(params.id);
          router.push("/games/fake-or-real");
        }}
      />
    </div>
  );
}
