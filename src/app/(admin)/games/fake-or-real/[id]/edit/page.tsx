"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Menu } from "lucide-react";
import { HeaderActions } from "@/components/layout/header-actions";
import { useOpenMenu } from "@/components/layout/admin-shell";
import { FakeOrRealGenerateForm } from "@/components/games/fake-or-real-generate-form";
import { ApiError } from "@/lib/api";
import { getFakeOrRealGame } from "@/lib/fake-or-real-game";

export default function EditFakeOrRealPage() {
  const openMenu = useOpenMenu();
  const params = useParams<{ id: string }>();
  const [date, setDate] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getFakeOrRealGame(params.id)
      .then((game) => setDate(game.quiz_date))
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load this game."));
  }, [params.id]);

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
        <span className="text-white">Edit</span>
      </p>

      <div className="mb-5 flex items-center justify-between gap-4 rounded-[28px] bg-[#14141a] px-5 py-5 sm:px-7">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={openMenu}
            className="rounded-lg p-2 text-zinc-400 hover:bg-white/5 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </button>
          <div>
            <h1 className="text-[28px] font-semibold tracking-tight text-white">Regenerate Fake or Real</h1>
            <p className="mt-1 text-sm text-zinc-500">Creates a new set of questions for this date.</p>
          </div>
        </div>
        <HeaderActions />
      </div>

      {error ? (
        <p className="mb-5 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>
      ) : null}

      {date ? <FakeOrRealGenerateForm initialDate={date} lockDate /> : <p className="text-sm text-zinc-500">Loading…</p>}
    </div>
  );
}
