"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { TournamentForm } from "@/components/tournaments/tournament-form";
import { api } from "@/lib/api";
import type { Tournament } from "@/lib/tournaments";

export default function EditTournamentPage() {
  const params = useParams<{ id: string }>();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    api<Tournament>(`/api/v1/tournaments/${params.id}`)
      .then((item) => {
        if (!cancelled) setTournament(item);
      })
      .catch(() => {
        if (!cancelled) setError("Tournament not found.");
      });
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  if (error) {
    return (
      <div className="rounded-[28px] bg-card px-8 py-16 text-center">
        <h1 className="text-2xl font-semibold text-white">{error}</h1>
      </div>
    );
  }

  if (!tournament) {
    return <p className="text-sm text-zinc-500">Loading tournament...</p>;
  }

  return <TournamentForm tournament={tournament} templates={[]} />;
}
