"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Pencil, X } from "lucide-react";
import { FORMATS, FORMAT_LABELS, OPPONENT_COUNTRIES, flagUrl, roleLabel } from "@/data/cricket";
import { api } from "@/lib/api";
import type { FormatStats, Player, PlayerCustomField } from "@/lib/players";

type Value = string | number | boolean | null | undefined;
type Row = { label: string; values: Value[] };

const CAREER_ROWS: { label: string; key: keyof FormatStats }[] = [
  { label: "Debut year", key: "debut_year" },
  { label: "Debut against", key: "debut_team" },
  { label: "Last match year", key: "last_match_year" },
  { label: "Last match against", key: "last_match_team" },
  { label: "Matches", key: "matches" },
  { label: "Runs", key: "runs" },
  { label: "Batting average", key: "batting_average" },
  { label: "Batting strike rate", key: "batting_strike_rate" },
  { label: "Hundreds", key: "hundreds" },
  { label: "Fifties", key: "fifties" },
  { label: "Highest score", key: "highest_score" },
  { label: "Sixes", key: "sixes" },
  { label: "Usual batting position", key: "batting_position" },
  { label: "Most hundreds against", key: "most_hundreds_against" },
  { label: "Wickets", key: "wickets" },
  { label: "Bowling average", key: "bowling_average" },
  { label: "Bowling strike rate", key: "bowling_strike_rate" },
  { label: "Economy", key: "bowling_economy" },
  { label: "Five-wicket hauls", key: "wicket_hauls" },
  { label: "Best bowling", key: "best_bowling_figures" },
  { label: "Player of the Match", key: "man_of_the_match" },
  { label: "Catches", key: "catches" },
  { label: "Stumpings", key: "stumpings" },
];

const COUNTRY_COLUMNS: { label: string; key: (slug: string) => string }[] = [
  { label: "Bat avg in (Test)", key: (slug) => `batting_avg_in_${slug}_test` },
  { label: "Bat avg vs (Test)", key: (slug) => `batting_avg_vs_${slug}_test` },
  { label: "Bat avg vs (ODI)", key: (slug) => `batting_avg_vs_${slug}_odi` },
  { label: "Bat avg vs (T20)", key: (slug) => `batting_avg_vs_${slug}_t20` },
  { label: "SR vs (T20)", key: (slug) => `batting_sr_vs_${slug}_t20` },
  { label: "100s in (Test)", key: (slug) => `hundreds_in_${slug}_test` },
  { label: "100s vs (Test)", key: (slug) => `hundreds_vs_${slug}_test` },
  { label: "100s vs (ODI)", key: (slug) => `hundreds_vs_${slug}_odi` },
  { label: "Wkts in (Test)", key: (slug) => `wickets_in_${slug}_test` },
  { label: "Wkts vs (Test)", key: (slug) => `wickets_vs_${slug}_test` },
  { label: "Wkts vs (ODI)", key: (slug) => `wickets_vs_${slug}_odi` },
  { label: "Wkts vs (T20)", key: (slug) => `wickets_vs_${slug}_t20` },
];

const TOURNAMENT_ROWS: { label: string; prefix: string }[] = [
  { label: "ODI World Cup", prefix: "odi_wc" },
  { label: "ODI World Cup semi-finals", prefix: "odi_wc_semi" },
  { label: "ODI World Cup finals", prefix: "odi_wc_final" },
  { label: "T20 World Cup", prefix: "t20_wc" },
  { label: "T20 World Cup semi-finals", prefix: "t20_wc_semi" },
  { label: "T20 World Cup finals", prefix: "t20_wc_final" },
  { label: "Champions Trophy", prefix: "ct" },
];

const TOURNAMENT_COLUMNS: { label: string; field: string }[] = [
  { label: "Avg", field: "batting_average" },
  { label: "SR", field: "strike_rate" },
  { label: "100s", field: "hundreds" },
  { label: "50s", field: "fifties" },
  { label: "HS", field: "highest_score" },
  { label: "PoM", field: "player_of_match" },
  { label: "Wkts", field: "wickets" },
  { label: "Bowl avg", field: "bowling_average" },
  { label: "Bowl SR", field: "bowling_strike_rate" },
  { label: "Econ", field: "bowling_economy" },
];

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function hasValue(value: Value) {
  return value !== null && value !== undefined && value !== "";
}

function show(value: Value) {
  if (!hasValue(value)) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return Number.isInteger(value) ? String(value) : value.toFixed(2);
  return String(value);
}

function age(dateOfBirth: string | null) {
  if (!dateOfBirth) return null;
  const born = new Date(`${dateOfBirth.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(born.getTime())) return null;
  const now = new Date();
  let years = now.getUTCFullYear() - born.getUTCFullYear();
  const beforeBirthday =
    now.getUTCMonth() < born.getUTCMonth() || (now.getUTCMonth() === born.getUTCMonth() && now.getUTCDate() < born.getUTCDate());
  if (beforeBirthday) years -= 1;
  return years;
}

function field(player: Player, key: string): Value {
  return (player as unknown as Record<string, Value>)[key];
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-400">{title}</h3>
      {children}
    </section>
  );
}

function StatTable({ columns, rows }: { columns: string[]; rows: Row[] }) {
  const visible = rows.filter((row) => row.values.some(hasValue));
  if (visible.length === 0) return <p className="text-sm text-zinc-500">No data yet.</p>;
  return (
    <div className="overflow-x-auto rounded-2xl border border-white/8">
      <table className="min-w-full text-left text-sm">
        <thead>
          <tr className="bg-[#16122A] text-xs uppercase tracking-wide text-zinc-400">
            <th className="px-4 py-3 font-medium" />
            {columns.map((column) => (
              <th key={column} className="whitespace-nowrap px-4 py-3 font-medium">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.map((row) => (
            <tr key={row.label} className="border-t border-white/5">
              <td className="whitespace-nowrap px-4 py-2.5 text-zinc-400">{row.label}</td>
              {row.values.map((value, index) => (
                <td key={index} className="whitespace-nowrap px-4 py-2.5 text-white">
                  {show(value)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DetailGrid({ items }: { items: { label: string; value: Value }[] }) {
  return (
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <div key={item.label} className="rounded-2xl border border-white/8 bg-[#0c0c10] px-4 py-3">
          <dt className="text-xs text-zinc-500">{item.label}</dt>
          <dd className="mt-1 text-sm font-medium text-white">{show(item.value)}</dd>
        </div>
      ))}
    </dl>
  );
}

function PlayerDetails({ player, fields }: { player: Player; fields: PlayerCustomField[] }) {
  const years = age(player.date_of_birth);
  const dismissedBy = player.most_dismissals_against_bowler?.trim()
    ? `${player.most_dismissals_against_bowler.trim()}${player.most_dismissals_against_bowler_count ? ` (${player.most_dismissals_against_bowler_count})` : ""}`
    : null;

  const careerRows: Row[] = CAREER_ROWS.map((row) => ({
    label: row.label,
    values: FORMATS.map((format) => player[format]?.[row.key]),
  }));

  const countryRows: Row[] = OPPONENT_COUNTRIES.map((country) => {
    const slug = country.toLowerCase().replace(/\s+/g, "_");
    return { label: country, values: COUNTRY_COLUMNS.map((column) => field(player, column.key(slug))) };
  });

  const tournamentRows: Row[] = TOURNAMENT_ROWS.map((row) => ({
    label: row.label,
    values: TOURNAMENT_COLUMNS.map((column) => field(player, `${row.prefix}_${column.field}`)),
  }));

  const customRows: Row[] = fields.flatMap((item) => {
    const value = player.custom_fields?.find((entry) => entry.field_id === item.id);
    return value ? [{ label: item.name, values: FORMATS.map((format) => value[format]) }] : [];
  });

  return (
    <>
      <Section title="Profile">
        <DetailGrid
          items={[
            { label: "Date of birth", value: player.date_of_birth ? `${player.date_of_birth.slice(0, 10)}${years != null ? ` (age ${years})` : ""}` : null },
            { label: "Playing hand", value: player.playing_hand ? player.playing_hand.charAt(0).toUpperCase() + player.playing_hand.slice(1) : null },
            { label: "Release version", value: player.release_version },
            { label: "International titles won", value: player.tournaments_won },
            { label: "Captained country", value: player.captained_international },
            { label: "International catches", value: player.catches },
            { label: "Batter dismissed most", value: player.most_dismissed_batter },
            { label: "Dismissed most by", value: dismissedBy },
            { label: "Balls faced in Tests", value: player.balls_played_test },
          ]}
        />
      </Section>

      <Section title="Career by format">
        <StatTable columns={FORMATS.map((format) => FORMAT_LABELS[format])} rows={careerRows} />
      </Section>

      <Section title="Home and away (Tests)">
        <DetailGrid
          items={[
            { label: "Batting average at home", value: player.batting_avg_home_test },
            { label: "Batting average away", value: player.batting_avg_away_test },
            { label: "Wickets at home", value: player.wickets_home_test },
            { label: "Wickets away", value: player.wickets_away_test },
          ]}
        />
      </Section>

      <Section title="By country">
        <StatTable columns={COUNTRY_COLUMNS.map((column) => column.label)} rows={countryRows} />
      </Section>

      <Section title="ICC tournaments">
        <StatTable columns={TOURNAMENT_COLUMNS.map((column) => column.label)} rows={tournamentRows} />
      </Section>

      {customRows.length > 0 ? (
        <Section title="Custom fields">
          <StatTable columns={FORMATS.map((format) => FORMAT_LABELS[format])} rows={customRows} />
        </Section>
      ) : null}
    </>
  );
}

type PlayerViewModalProps = {
  playerId: string | null;
  onClose: () => void;
};

export function PlayerViewModal({ playerId, onClose }: PlayerViewModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [player, setPlayer] = useState<Player | null>(null);
  const [fields, setFields] = useState<PlayerCustomField[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (playerId && !dialog.open) dialog.showModal();
    if (!playerId && dialog.open) dialog.close();
  }, [playerId]);

  useEffect(() => {
    if (!playerId) return;
    let cancelled = false;
    Promise.all([
      api<Player>(`/api/v1/players/${playerId}`),
      api<PlayerCustomField[]>("/api/v1/player-fields").catch(() => []),
    ])
      .then(([data, items]) => {
        if (cancelled) return;
        setPlayer(data);
        setFields(Array.isArray(items) ? items : []);
        setError("");
      })
      .catch(() => {
        if (!cancelled) setError("Could not load this player.");
      });
    return () => {
      cancelled = true;
      setPlayer(null);
      setError("");
    };
  }, [playerId]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="app-modal max-h-[90vh] w-[min(100%-2rem,64rem)] rounded-[28px] border-0 bg-[#14141a] p-0 text-white shadow-[0_24px_80px_rgba(0,0,0,0.55)]"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="px-6 py-7 sm:px-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            {player?.photo_url ? (
              <img src={player.photo_url} alt={player.name} className="size-16 shrink-0 rounded-full object-cover" />
            ) : (
              <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-purple-soft text-lg font-semibold text-purple">
                {player ? initials(player.name) : ""}
              </span>
            )}
            <div className="min-w-0">
              <h2 id={titleId} className="truncate text-[26px] font-semibold tracking-tight text-white">
                {player?.name ?? (error ? "Player" : "Loading player...")}
              </h2>
              {player ? (
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-400">
                  <span className="flex items-center gap-2">
                    <Image src={flagUrl(player.country)} alt="" width={20} height={14} className="h-3.5 w-5 rounded-sm object-cover" />
                    {player.country}
                  </span>
                  <span>{roleLabel(player.role)}</span>
                  <span
                    className={`inline-flex rounded-full px-3 py-0.5 text-xs font-medium ${
                      player.status === "active" ? "bg-green/15 text-green" : "bg-zinc-700/80 text-zinc-300"
                    }`}
                  >
                    {player.status === "active" ? "Active" : "Inactive"}
                  </span>
                </div>
              ) : null}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {player ? (
              <Link
                href={`/players/${player.id}/edit`}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-purple px-4 text-sm font-medium text-purple"
              >
                <Pencil className="size-4" />
                Edit
              </Link>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"
              aria-label="Close"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>

        {error ? (
          <p className="mt-6 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>
        ) : player ? (
          <PlayerDetails player={player} fields={fields} />
        ) : null}
      </div>
    </dialog>,
    document.body,
  );
}
