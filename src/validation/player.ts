import * as Yup from "yup";
import { isReleaseVersion, type FormatStats, type Player, type PlayerPayload } from "@/lib/players";

export type FormFormat = Record<keyof FormatStats, string>;

export type PlayerFormValues = {
  name: string;
  country: string;
  role: string;
  release_version: string;
  date_of_birth: string;
  playing_hand: string;
  tournaments_won: string;
  captain: string;
  catches: string;
  most_dismissed_batter: string;
  most_dismissals_against_bowler: string;
  most_dismissals_against_bowler_count: string;
  batting_avg_home_test: string;
  batting_avg_away_test: string;
  batting_avg_in_india_test: string;
  batting_avg_in_australia_test: string;
  batting_avg_in_england_test: string;
  batting_avg_in_south_africa_test: string;
  batting_avg_vs_pakistan_test: string;
  batting_avg_vs_india_test: string;
  batting_avg_vs_australia_test: string;
  batting_avg_vs_england_test: string;
  batting_avg_vs_south_africa_test: string;
  batting_avg_vs_pakistan_odi: string;
  batting_avg_vs_india_odi: string;
  batting_avg_vs_australia_odi: string;
  batting_avg_vs_england_odi: string;
  batting_avg_vs_south_africa_odi: string;
  batting_avg_vs_pakistan_t20: string;
  batting_avg_vs_india_t20: string;
  batting_avg_vs_australia_t20: string;
  batting_avg_vs_england_t20: string;
  batting_avg_vs_south_africa_t20: string;
  batting_sr_vs_pakistan_t20: string;
  batting_sr_vs_india_t20: string;
  batting_sr_vs_australia_t20: string;
  batting_sr_vs_england_t20: string;
  batting_sr_vs_south_africa_t20: string;
  wickets_home_test: string;
  wickets_away_test: string;
  wickets_vs_pakistan_test: string;
  wickets_vs_india_test: string;
  wickets_vs_australia_test: string;
  wickets_vs_england_test: string;
  wickets_vs_south_africa_test: string;
  wickets_vs_pakistan_odi: string;
  wickets_vs_india_odi: string;
  wickets_vs_australia_odi: string;
  wickets_vs_england_odi: string;
  wickets_vs_south_africa_odi: string;
  wickets_vs_pakistan_t20: string;
  wickets_vs_india_t20: string;
  wickets_vs_australia_t20: string;
  wickets_vs_england_t20: string;
  wickets_vs_south_africa_t20: string;
  wickets_in_india_test: string;
  wickets_in_australia_test: string;
  wickets_in_england_test: string;
  wickets_in_south_africa_test: string;
  hundreds_vs_pakistan_test: string;
  hundreds_vs_india_test: string;
  hundreds_vs_australia_test: string;
  hundreds_vs_england_test: string;
  hundreds_vs_south_africa_test: string;
  hundreds_in_india_test: string;
  hundreds_in_australia_test: string;
  hundreds_in_england_test: string;
  hundreds_in_south_africa_test: string;
  hundreds_vs_pakistan_odi: string;
  hundreds_vs_india_odi: string;
  hundreds_vs_australia_odi: string;
  hundreds_vs_england_odi: string;
  hundreds_vs_south_africa_odi: string;
  balls_played_test: string;
  odi_wc_batting_average: string;
  odi_wc_strike_rate: string;
  odi_wc_hundreds: string;
  odi_wc_fifties: string;
  odi_wc_player_of_match: string;
  odi_wc_highest_score: string;
  odi_wc_final_batting_average: string;
  odi_wc_final_hundreds: string;
  odi_wc_final_fifties: string;
  odi_wc_final_highest_score: string;
  odi_wc_semi_batting_average: string;
  odi_wc_semi_hundreds: string;
  odi_wc_semi_fifties: string;
  odi_wc_semi_highest_score: string;
  odi_wc_wickets: string;
  odi_wc_bowling_strike_rate: string;
  t20_wc_batting_average: string;
  t20_wc_strike_rate: string;
  t20_wc_hundreds: string;
  t20_wc_fifties: string;
  t20_wc_player_of_match: string;
  t20_wc_highest_score: string;
  t20_wc_final_batting_average: string;
  t20_wc_final_strike_rate: string;
  t20_wc_final_fifties: string;
  t20_wc_final_highest_score: string;
  t20_wc_semi_batting_average: string;
  t20_wc_semi_strike_rate: string;
  t20_wc_semi_fifties: string;
  t20_wc_semi_highest_score: string;
  t20_wc_wickets: string;
  t20_wc_bowling_strike_rate: string;
  odi_wc_bowling_average: string;
  odi_wc_bowling_economy: string;
  t20_wc_bowling_average: string;
  t20_wc_bowling_economy: string;
  ct_batting_average: string;
  ct_strike_rate: string;
  ct_fifties: string;
  ct_hundreds: string;
  ct_highest_score: string;
  ct_wickets: string;
  ct_bowling_strike_rate: string;
  ct_bowling_average: string;
  ct_bowling_economy: string;
  ct_player_of_match: string;
  status: "active" | "inactive";
  photo: File | null;
  odi: FormFormat;
  t20: FormFormat;
  test: FormFormat;
  custom_fields: Record<string, { odi: string; t20: string; test: string }>;
};

export function showsBatting(role: string) {
  const value = role.trim().toLowerCase();
  return value === "batsman" || value === "wicketkeeper" || value === "all-rounder";
}

export function showsBowling(role: string) {
  const value = role.trim().toLowerCase();
  return value === "bowler" || value === "all-rounder";
}

export function showsKeeping(role: string) {
  return role.trim().toLowerCase() === "wicketkeeper";
}

export function showsHundreds(role: string) {
  return showsBatting(role) || role.trim().toLowerCase() === "bowler";
}

export function showsWickets(role: string) {
  const value = role.trim().toLowerCase();
  return showsBowling(role) || value === "batsman" || value === "wicketkeeper";
}

export const BATTING_KEYS: (keyof FormatStats)[] = [
  "runs",
  "most_hundreds_against",
  "batting_average",
  "batting_strike_rate",
  "hundreds",
  "fifties",
  "highest_score",
  "sixes",
  "batting_position",
];

export const BOWLING_KEYS: (keyof FormatStats)[] = [
  "wickets",
  "bowling_average",
  "bowling_strike_rate",
  "bowling_economy",
  "wicket_hauls",
  "best_bowling_figures",
];

export const KEEPING_KEYS: (keyof FormatStats)[] = ["catches", "stumpings"];

export const BATTING_TEST_KEYS = [
  "batting_avg_home_test",
  "batting_avg_away_test",
  "batting_avg_in_india_test",
  "batting_avg_in_australia_test",
  "batting_avg_in_england_test",
  "batting_avg_in_south_africa_test",
  "batting_avg_vs_pakistan_test",
  "batting_avg_vs_india_test",
  "batting_avg_vs_australia_test",
  "batting_avg_vs_england_test",
  "batting_avg_vs_south_africa_test",
  "batting_avg_vs_pakistan_odi",
  "batting_avg_vs_india_odi",
  "batting_avg_vs_australia_odi",
  "batting_avg_vs_england_odi",
  "batting_avg_vs_south_africa_odi",
  "batting_avg_vs_pakistan_t20",
  "batting_avg_vs_india_t20",
  "batting_avg_vs_australia_t20",
  "batting_avg_vs_england_t20",
  "batting_avg_vs_south_africa_t20",
  "batting_sr_vs_pakistan_t20",
  "batting_sr_vs_india_t20",
  "batting_sr_vs_australia_t20",
  "batting_sr_vs_england_t20",
  "batting_sr_vs_south_africa_t20",
] as const;

export const BOWLING_TEST_KEYS = [
  "wickets_home_test",
  "wickets_away_test",
  "wickets_vs_pakistan_test",
  "wickets_vs_india_test",
  "wickets_vs_australia_test",
  "wickets_vs_england_test",
  "wickets_vs_south_africa_test",
  "wickets_vs_pakistan_odi",
  "wickets_vs_india_odi",
  "wickets_vs_australia_odi",
  "wickets_vs_england_odi",
  "wickets_vs_south_africa_odi",
  "wickets_vs_pakistan_t20",
  "wickets_vs_india_t20",
  "wickets_vs_australia_t20",
  "wickets_vs_england_t20",
  "wickets_vs_south_africa_t20",
  "wickets_in_india_test",
  "wickets_in_australia_test",
  "wickets_in_england_test",
  "wickets_in_south_africa_test",
] as const;

export const BATTING_EXTRA_INT_KEYS = [
  "hundreds_vs_pakistan_test",
  "hundreds_vs_india_test",
  "hundreds_vs_australia_test",
  "hundreds_vs_england_test",
  "hundreds_vs_south_africa_test",
  "hundreds_in_india_test",
  "hundreds_in_australia_test",
  "hundreds_in_england_test",
  "hundreds_in_south_africa_test",
  "hundreds_vs_pakistan_odi",
  "hundreds_vs_india_odi",
  "hundreds_vs_australia_odi",
  "hundreds_vs_england_odi",
  "hundreds_vs_south_africa_odi",
  "balls_played_test",
  "odi_wc_hundreds",
  "odi_wc_fifties",
  "odi_wc_highest_score",
  "odi_wc_final_hundreds",
  "odi_wc_final_fifties",
  "odi_wc_final_highest_score",
  "odi_wc_semi_hundreds",
  "odi_wc_semi_fifties",
  "odi_wc_semi_highest_score",
  "t20_wc_hundreds",
  "t20_wc_fifties",
  "t20_wc_highest_score",
  "t20_wc_final_fifties",
  "t20_wc_final_highest_score",
  "t20_wc_semi_fifties",
  "t20_wc_semi_highest_score",
  "ct_fifties",
  "ct_hundreds",
  "ct_highest_score",
] as const;

export const BATTING_EXTRA_FLOAT_KEYS = [
  "odi_wc_batting_average",
  "odi_wc_strike_rate",
  "odi_wc_final_batting_average",
  "odi_wc_semi_batting_average",
  "t20_wc_batting_average",
  "t20_wc_strike_rate",
  "t20_wc_final_batting_average",
  "t20_wc_final_strike_rate",
  "t20_wc_semi_batting_average",
  "t20_wc_semi_strike_rate",
  "ct_batting_average",
  "ct_strike_rate",
] as const;

export const BOWLING_WC_INT_KEYS = ["odi_wc_wickets", "t20_wc_wickets", "ct_wickets"] as const;
export const BOWLING_WC_FLOAT_KEYS = [
  "odi_wc_bowling_strike_rate",
  "t20_wc_bowling_strike_rate",
  "odi_wc_bowling_average",
  "odi_wc_bowling_economy",
  "t20_wc_bowling_average",
  "t20_wc_bowling_economy",
  "ct_bowling_strike_rate",
  "ct_bowling_average",
  "ct_bowling_economy",
] as const;
const WC_SHARED_INT_KEYS = ["odi_wc_player_of_match", "t20_wc_player_of_match"] as const;

export const emptyFormat = (): FormFormat => ({
  debut_year: "",
  debut_team: "",
  last_match_year: "",
  last_match_team: "",
  matches: "",
  runs: "",
  most_hundreds_against: "",
  batting_average: "",
  batting_strike_rate: "",
  hundreds: "",
  fifties: "",
  highest_score: "",
  sixes: "",
  batting_position: "",
  wickets: "",
  bowling_average: "",
  bowling_strike_rate: "",
  bowling_economy: "",
  wicket_hauls: "",
  best_bowling_figures: "",
  man_of_the_match: "",
  catches: "",
  stumpings: "",
});

function formatFromPlayer(stats?: FormatStats | null): FormFormat {
  const base = emptyFormat();
  if (!stats) return base;
  (Object.keys(base) as (keyof FormatStats)[]).forEach((key) => {
    const value = stats[key];
    base[key] = value == null ? "" : String(value);
  });
  return base;
}

export function playerInitialValues(player?: Player): PlayerFormValues {
  return {
    name: player?.name ?? "",
    country: player?.country ?? "",
    role: player?.role ?? "",
    release_version: player?.release_version ?? "",
    date_of_birth: dateToForm(player?.date_of_birth),
    playing_hand: player?.playing_hand ?? "",
    tournaments_won: player?.tournaments_won != null ? String(player.tournaments_won) : "",
    captain: player?.captained_international == null ? "" : player.captained_international ? "yes" : "no",
    catches: player?.catches != null ? String(player.catches) : "",
    most_dismissed_batter: player?.most_dismissed_batter ?? "",
    most_dismissals_against_bowler: player?.most_dismissals_against_bowler ?? "",
    most_dismissals_against_bowler_count:
      player?.most_dismissals_against_bowler_count != null
        ? String(player.most_dismissals_against_bowler_count)
        : "",
    batting_avg_home_test: numToForm(player?.batting_avg_home_test),
    batting_avg_away_test: numToForm(player?.batting_avg_away_test),
    batting_avg_in_india_test: numToForm(player?.batting_avg_in_india_test),
    batting_avg_in_australia_test: numToForm(player?.batting_avg_in_australia_test),
    batting_avg_in_england_test: numToForm(player?.batting_avg_in_england_test),
    batting_avg_in_south_africa_test: numToForm(player?.batting_avg_in_south_africa_test),
    batting_avg_vs_pakistan_test: numToForm(player?.batting_avg_vs_pakistan_test),
    batting_avg_vs_india_test: numToForm(player?.batting_avg_vs_india_test),
    batting_avg_vs_australia_test: numToForm(player?.batting_avg_vs_australia_test),
    batting_avg_vs_england_test: numToForm(player?.batting_avg_vs_england_test),
    batting_avg_vs_south_africa_test: numToForm(player?.batting_avg_vs_south_africa_test),
    batting_avg_vs_pakistan_odi: numToForm(player?.batting_avg_vs_pakistan_odi),
    batting_avg_vs_india_odi: numToForm(player?.batting_avg_vs_india_odi),
    batting_avg_vs_australia_odi: numToForm(player?.batting_avg_vs_australia_odi),
    batting_avg_vs_england_odi: numToForm(player?.batting_avg_vs_england_odi),
    batting_avg_vs_south_africa_odi: numToForm(player?.batting_avg_vs_south_africa_odi),
    batting_avg_vs_pakistan_t20: numToForm(player?.batting_avg_vs_pakistan_t20),
    batting_avg_vs_india_t20: numToForm(player?.batting_avg_vs_india_t20),
    batting_avg_vs_australia_t20: numToForm(player?.batting_avg_vs_australia_t20),
    batting_avg_vs_england_t20: numToForm(player?.batting_avg_vs_england_t20),
    batting_avg_vs_south_africa_t20: numToForm(player?.batting_avg_vs_south_africa_t20),
    batting_sr_vs_pakistan_t20: numToForm(player?.batting_sr_vs_pakistan_t20),
    batting_sr_vs_india_t20: numToForm(player?.batting_sr_vs_india_t20),
    batting_sr_vs_australia_t20: numToForm(player?.batting_sr_vs_australia_t20),
    batting_sr_vs_england_t20: numToForm(player?.batting_sr_vs_england_t20),
    batting_sr_vs_south_africa_t20: numToForm(player?.batting_sr_vs_south_africa_t20),
    wickets_home_test: numToForm(player?.wickets_home_test),
    wickets_away_test: numToForm(player?.wickets_away_test),
    wickets_vs_pakistan_test: numToForm(player?.wickets_vs_pakistan_test),
    wickets_vs_india_test: numToForm(player?.wickets_vs_india_test),
    wickets_vs_pakistan_odi: numToForm(player?.wickets_vs_pakistan_odi),
    wickets_vs_india_odi: numToForm(player?.wickets_vs_india_odi),
    wickets_vs_australia_odi: numToForm(player?.wickets_vs_australia_odi),
    wickets_vs_england_odi: numToForm(player?.wickets_vs_england_odi),
    wickets_vs_south_africa_odi: numToForm(player?.wickets_vs_south_africa_odi),
    wickets_vs_pakistan_t20: numToForm(player?.wickets_vs_pakistan_t20),
    wickets_vs_india_t20: numToForm(player?.wickets_vs_india_t20),
    wickets_vs_australia_t20: numToForm(player?.wickets_vs_australia_t20),
    wickets_vs_england_t20: numToForm(player?.wickets_vs_england_t20),
    wickets_vs_south_africa_t20: numToForm(player?.wickets_vs_south_africa_t20),
    wickets_vs_australia_test: numToForm(player?.wickets_vs_australia_test),
    wickets_vs_england_test: numToForm(player?.wickets_vs_england_test),
    wickets_vs_south_africa_test: numToForm(player?.wickets_vs_south_africa_test),
    wickets_in_india_test: numToForm(player?.wickets_in_india_test),
    wickets_in_australia_test: numToForm(player?.wickets_in_australia_test),
    wickets_in_england_test: numToForm(player?.wickets_in_england_test),
    wickets_in_south_africa_test: numToForm(player?.wickets_in_south_africa_test),
    hundreds_vs_pakistan_test: numToForm(player?.hundreds_vs_pakistan_test),
    hundreds_vs_india_test: numToForm(player?.hundreds_vs_india_test),
    hundreds_vs_australia_test: numToForm(player?.hundreds_vs_australia_test),
    hundreds_vs_england_test: numToForm(player?.hundreds_vs_england_test),
    hundreds_vs_south_africa_test: numToForm(player?.hundreds_vs_south_africa_test),
    hundreds_in_india_test: numToForm(player?.hundreds_in_india_test),
    hundreds_in_australia_test: numToForm(player?.hundreds_in_australia_test),
    hundreds_in_england_test: numToForm(player?.hundreds_in_england_test),
    hundreds_in_south_africa_test: numToForm(player?.hundreds_in_south_africa_test),
    hundreds_vs_pakistan_odi: numToForm(player?.hundreds_vs_pakistan_odi),
    hundreds_vs_india_odi: numToForm(player?.hundreds_vs_india_odi),
    hundreds_vs_australia_odi: numToForm(player?.hundreds_vs_australia_odi),
    hundreds_vs_england_odi: numToForm(player?.hundreds_vs_england_odi),
    hundreds_vs_south_africa_odi: numToForm(player?.hundreds_vs_south_africa_odi),
    balls_played_test: numToForm(player?.balls_played_test),
    odi_wc_batting_average: numToForm(player?.odi_wc_batting_average),
    odi_wc_strike_rate: numToForm(player?.odi_wc_strike_rate),
    odi_wc_hundreds: numToForm(player?.odi_wc_hundreds),
    odi_wc_fifties: numToForm(player?.odi_wc_fifties),
    odi_wc_player_of_match: numToForm(player?.odi_wc_player_of_match),
    odi_wc_highest_score: numToForm(player?.odi_wc_highest_score),
    odi_wc_final_batting_average: numToForm(player?.odi_wc_final_batting_average),
    odi_wc_final_hundreds: numToForm(player?.odi_wc_final_hundreds),
    odi_wc_final_fifties: numToForm(player?.odi_wc_final_fifties),
    odi_wc_final_highest_score: numToForm(player?.odi_wc_final_highest_score),
    odi_wc_semi_batting_average: numToForm(player?.odi_wc_semi_batting_average),
    odi_wc_semi_hundreds: numToForm(player?.odi_wc_semi_hundreds),
    odi_wc_semi_fifties: numToForm(player?.odi_wc_semi_fifties),
    odi_wc_semi_highest_score: numToForm(player?.odi_wc_semi_highest_score),
    odi_wc_wickets: numToForm(player?.odi_wc_wickets),
    odi_wc_bowling_strike_rate: numToForm(player?.odi_wc_bowling_strike_rate),
    t20_wc_batting_average: numToForm(player?.t20_wc_batting_average),
    t20_wc_strike_rate: numToForm(player?.t20_wc_strike_rate),
    t20_wc_hundreds: numToForm(player?.t20_wc_hundreds),
    t20_wc_fifties: numToForm(player?.t20_wc_fifties),
    t20_wc_player_of_match: numToForm(player?.t20_wc_player_of_match),
    t20_wc_highest_score: numToForm(player?.t20_wc_highest_score),
    t20_wc_final_batting_average: numToForm(player?.t20_wc_final_batting_average),
    t20_wc_final_strike_rate: numToForm(player?.t20_wc_final_strike_rate),
    t20_wc_final_fifties: numToForm(player?.t20_wc_final_fifties),
    t20_wc_final_highest_score: numToForm(player?.t20_wc_final_highest_score),
    t20_wc_semi_batting_average: numToForm(player?.t20_wc_semi_batting_average),
    t20_wc_semi_strike_rate: numToForm(player?.t20_wc_semi_strike_rate),
    t20_wc_semi_fifties: numToForm(player?.t20_wc_semi_fifties),
    t20_wc_semi_highest_score: numToForm(player?.t20_wc_semi_highest_score),
    t20_wc_wickets: numToForm(player?.t20_wc_wickets),
    t20_wc_bowling_strike_rate: numToForm(player?.t20_wc_bowling_strike_rate),
    odi_wc_bowling_average: numToForm(player?.odi_wc_bowling_average),
    odi_wc_bowling_economy: numToForm(player?.odi_wc_bowling_economy),
    t20_wc_bowling_average: numToForm(player?.t20_wc_bowling_average),
    t20_wc_bowling_economy: numToForm(player?.t20_wc_bowling_economy),
    ct_batting_average: numToForm(player?.ct_batting_average),
    ct_strike_rate: numToForm(player?.ct_strike_rate),
    ct_fifties: numToForm(player?.ct_fifties),
    ct_hundreds: numToForm(player?.ct_hundreds),
    ct_highest_score: numToForm(player?.ct_highest_score),
    ct_wickets: numToForm(player?.ct_wickets),
    ct_bowling_strike_rate: numToForm(player?.ct_bowling_strike_rate),
    ct_bowling_average: numToForm(player?.ct_bowling_average),
    ct_bowling_economy: numToForm(player?.ct_bowling_economy),
    ct_player_of_match: numToForm(player?.ct_player_of_match),
    status: player?.status ?? "active",
    photo: null,
    odi: formatFromPlayer(player?.odi),
    t20: formatFromPlayer(player?.t20),
    test: formatFromPlayer(player?.test),
    custom_fields: customFieldsFromPlayer(player),
  };
}

function numToForm(value?: number | null) {
  return value != null ? String(value) : "";
}

function dateToForm(value?: string | null) {
  if (!value) return "";
  return value.slice(0, 10);
}

function customFieldsFromPlayer(player?: Player): PlayerFormValues["custom_fields"] {
  const out: PlayerFormValues["custom_fields"] = {};
  for (const item of player?.custom_fields ?? []) {
    out[item.field_id] = {
      odi: item.odi ?? "",
      t20: item.t20 ?? "",
      test: item.test ?? "",
    };
  }
  return out;
}

function optionalWholeNumber(message: string, min = 0, max = 100000) {
  return Yup.string()
    .trim()
    .test("whole", message, (value) => !value || /^-?\d+$/.test(value))
    .test("range", message, (value) => {
      if (!value) return true;
      const parsed = Number.parseInt(value, 10);
      return Number.isFinite(parsed) && parsed >= min && parsed <= max;
    });
}

function optionalDecimal(message: string, min = 0, max = 1000) {
  return Yup.string()
    .trim()
    .test("number", message, (value) => !value || Number.isFinite(Number(value)))
    .test("range", message, (value) => {
      if (!value) return true;
      const parsed = Number(value);
      return parsed >= min && parsed <= max;
    });
}

function optionalText(max = 150) {
  return Yup.string().trim().max(max, `Must be ${max} characters or fewer`);
}

const formatSchema = Yup.object({
  debut_year: optionalWholeNumber("Enter a valid debut year", 1850, 2100),
  debut_team: optionalText(80),
  last_match_year: optionalWholeNumber("Enter a valid last match year", 1850, 2100),
  last_match_team: optionalText(80),
  matches: optionalWholeNumber("Enter a valid match count"),
  runs: optionalWholeNumber("Enter a valid run count"),
  most_hundreds_against: optionalText(80),
  batting_average: optionalDecimal("Enter a valid batting average"),
  batting_strike_rate: optionalDecimal("Enter a valid batting strike rate", 0, 1000),
  hundreds: optionalWholeNumber("Enter a valid hundreds count"),
  fifties: optionalWholeNumber("Enter a valid fifties count"),
  highest_score: optionalWholeNumber("Enter a valid highest score"),
  sixes: optionalWholeNumber("Enter a valid sixes count"),
  batting_position: optionalWholeNumber("Enter a batting position from 1 to 11", 1, 11),
  wickets: optionalWholeNumber("Enter a valid wicket count"),
  bowling_average: optionalDecimal("Enter a valid bowling average"),
  bowling_strike_rate: optionalDecimal("Enter a valid bowling strike rate"),
  bowling_economy: optionalDecimal("Enter a valid economy rate", 0, 50),
  wicket_hauls: optionalWholeNumber("Enter a valid wicket hauls count"),
  best_bowling_figures: optionalText(20),
  man_of_the_match: optionalWholeNumber("Enter a valid awards count"),
  catches: optionalWholeNumber("Enter a valid catch count"),
  stumpings: optionalWholeNumber("Enter a valid stumpings count"),
}).test("year-order", function (value) {
  if (!value?.debut_year || !value?.last_match_year) return true;
  if (Number.parseInt(value.last_match_year, 10) >= Number.parseInt(value.debut_year, 10)) return true;
  return this.createError({
    path: `${this.path}.last_match_year`,
    message: "Last match year cannot be before debut year",
  });
});

const photoTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export const playerSchema = Yup.object({
  name: Yup.string().trim().required("Player name is required").min(2, "Enter at least 2 characters").max(150, "Must be 150 characters or fewer"),
  country: Yup.string().trim().required("Select a player country").max(80, "Must be 80 characters or fewer"),
  role: Yup.string()
    .oneOf(["batsman", "bowler", "all-rounder", "wicketkeeper"], "Select a playing role")
    .required("Select a playing role"),
  release_version: Yup.string()
    .trim()
    .required("Enter a version such as 1.1")
    .test("release-version", "Use a version such as 1.1", (value) => Boolean(value && isReleaseVersion(value))),
  date_of_birth: Yup.string()
    .trim()
    .test("date", "Enter a valid date of birth", (value) => {
      if (!value) return true;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
      const parsed = new Date(`${value}T00:00:00`);
      return Number.isFinite(parsed.getTime());
    })
    .test("range", "Date of birth cannot be in the future", (value) => {
      if (!value) return true;
      return value <= new Date().toISOString().slice(0, 10);
    })
    .test("min", "Enter a valid date of birth", (value) => {
      if (!value) return true;
      return value >= "1850-01-01";
    }),
  playing_hand: Yup.string().oneOf(["", "righty", "lefty"], "Select a playing hand"),
  tournaments_won: optionalWholeNumber("Enter a valid tournament count"),
  captain: Yup.string().oneOf(["", "yes", "no"]),
  catches: optionalWholeNumber("Enter a valid catch count"),
  most_dismissed_batter: Yup.string().when("role", {
    is: (role: string) => showsBowling(role ?? ""),
    then: (schema) => schema.trim().max(150, "Must be 150 characters or fewer"),
    otherwise: (schema) => schema.trim(),
  }),
  most_dismissals_against_bowler: Yup.string().when("role", {
    is: (role: string) => showsBatting(role ?? ""),
    then: (schema) =>
      schema
        .trim()
        .test("min", "Enter at least 2 characters", (value) => !value || value.length >= 2)
        .max(150, "Must be 150 characters or fewer"),
    otherwise: (schema) => schema.trim(),
  }),
  most_dismissals_against_bowler_count: optionalWholeNumber("Enter a valid dismissal count"),
  batting_avg_home_test: optionalDecimal("Enter a valid batting average"),
  batting_avg_away_test: optionalDecimal("Enter a valid batting average"),
  batting_avg_in_india_test: optionalDecimal("Enter a valid batting average"),
  batting_avg_in_australia_test: optionalDecimal("Enter a valid batting average"),
  batting_avg_in_england_test: optionalDecimal("Enter a valid batting average"),
  batting_avg_in_south_africa_test: optionalDecimal("Enter a valid batting average"),
  batting_avg_vs_pakistan_test: optionalDecimal("Enter a valid batting average"),
  batting_avg_vs_india_test: optionalDecimal("Enter a valid batting average"),
  batting_avg_vs_australia_test: optionalDecimal("Enter a valid batting average"),
  batting_avg_vs_england_test: optionalDecimal("Enter a valid batting average"),
  batting_avg_vs_south_africa_test: optionalDecimal("Enter a valid batting average"),
  batting_avg_vs_pakistan_odi: optionalDecimal("Enter a valid batting average"),
  batting_avg_vs_india_odi: optionalDecimal("Enter a valid batting average"),
  batting_avg_vs_australia_odi: optionalDecimal("Enter a valid batting average"),
  batting_avg_vs_england_odi: optionalDecimal("Enter a valid batting average"),
  batting_avg_vs_south_africa_odi: optionalDecimal("Enter a valid batting average"),
  batting_avg_vs_pakistan_t20: optionalDecimal("Enter a valid batting average"),
  batting_avg_vs_india_t20: optionalDecimal("Enter a valid batting average"),
  batting_avg_vs_australia_t20: optionalDecimal("Enter a valid batting average"),
  batting_avg_vs_england_t20: optionalDecimal("Enter a valid batting average"),
  batting_avg_vs_south_africa_t20: optionalDecimal("Enter a valid batting average"),
  batting_sr_vs_pakistan_t20: optionalDecimal("Enter a valid strike rate", 0, 1000),
  batting_sr_vs_india_t20: optionalDecimal("Enter a valid strike rate", 0, 1000),
  batting_sr_vs_australia_t20: optionalDecimal("Enter a valid strike rate", 0, 1000),
  batting_sr_vs_england_t20: optionalDecimal("Enter a valid strike rate", 0, 1000),
  batting_sr_vs_south_africa_t20: optionalDecimal("Enter a valid strike rate", 0, 1000),
  wickets_home_test: optionalWholeNumber("Enter a valid wicket count"),
  wickets_away_test: optionalWholeNumber("Enter a valid wicket count"),
  wickets_vs_pakistan_test: optionalWholeNumber("Enter a valid wicket count"),
  wickets_vs_india_test: optionalWholeNumber("Enter a valid wicket count"),
  wickets_vs_pakistan_odi: optionalWholeNumber("Enter a valid wicket count"),
  wickets_vs_india_odi: optionalWholeNumber("Enter a valid wicket count"),
  wickets_vs_australia_odi: optionalWholeNumber("Enter a valid wicket count"),
  wickets_vs_england_odi: optionalWholeNumber("Enter a valid wicket count"),
  wickets_vs_south_africa_odi: optionalWholeNumber("Enter a valid wicket count"),
  wickets_vs_pakistan_t20: optionalWholeNumber("Enter a valid wicket count"),
  wickets_vs_india_t20: optionalWholeNumber("Enter a valid wicket count"),
  wickets_vs_australia_t20: optionalWholeNumber("Enter a valid wicket count"),
  wickets_vs_england_t20: optionalWholeNumber("Enter a valid wicket count"),
  wickets_vs_south_africa_t20: optionalWholeNumber("Enter a valid wicket count"),
  wickets_vs_australia_test: optionalWholeNumber("Enter a valid wicket count"),
  wickets_vs_england_test: optionalWholeNumber("Enter a valid wicket count"),
  wickets_vs_south_africa_test: optionalWholeNumber("Enter a valid wicket count"),
  wickets_in_india_test: optionalWholeNumber("Enter a valid wicket count"),
  wickets_in_australia_test: optionalWholeNumber("Enter a valid wicket count"),
  wickets_in_england_test: optionalWholeNumber("Enter a valid wicket count"),
  wickets_in_south_africa_test: optionalWholeNumber("Enter a valid wicket count"),
  hundreds_vs_pakistan_test: optionalWholeNumber("Enter a valid hundreds count"),
  hundreds_vs_india_test: optionalWholeNumber("Enter a valid hundreds count"),
  hundreds_vs_australia_test: optionalWholeNumber("Enter a valid hundreds count"),
  hundreds_vs_england_test: optionalWholeNumber("Enter a valid hundreds count"),
  hundreds_vs_south_africa_test: optionalWholeNumber("Enter a valid hundreds count"),
  hundreds_in_india_test: optionalWholeNumber("Enter a valid hundreds count"),
  hundreds_in_australia_test: optionalWholeNumber("Enter a valid hundreds count"),
  hundreds_in_england_test: optionalWholeNumber("Enter a valid hundreds count"),
  hundreds_in_south_africa_test: optionalWholeNumber("Enter a valid hundreds count"),
  hundreds_vs_pakistan_odi: optionalWholeNumber("Enter a valid hundreds count"),
  hundreds_vs_india_odi: optionalWholeNumber("Enter a valid hundreds count"),
  hundreds_vs_australia_odi: optionalWholeNumber("Enter a valid hundreds count"),
  hundreds_vs_england_odi: optionalWholeNumber("Enter a valid hundreds count"),
  hundreds_vs_south_africa_odi: optionalWholeNumber("Enter a valid hundreds count"),
  balls_played_test: optionalWholeNumber("Enter a valid balls count"),
  odi_wc_batting_average: optionalDecimal("Enter a valid batting average"),
  odi_wc_strike_rate: optionalDecimal("Enter a valid strike rate", 0, 1000),
  odi_wc_hundreds: optionalWholeNumber("Enter a valid hundreds count"),
  odi_wc_fifties: optionalWholeNumber("Enter a valid fifties count"),
  odi_wc_player_of_match: optionalWholeNumber("Enter a valid awards count"),
  odi_wc_highest_score: optionalWholeNumber("Enter a valid highest score"),
  odi_wc_final_batting_average: optionalDecimal("Enter a valid batting average"),
  odi_wc_final_hundreds: optionalWholeNumber("Enter a valid hundreds count"),
  odi_wc_final_fifties: optionalWholeNumber("Enter a valid fifties count"),
  odi_wc_final_highest_score: optionalWholeNumber("Enter a valid highest score"),
  odi_wc_semi_batting_average: optionalDecimal("Enter a valid batting average"),
  odi_wc_semi_hundreds: optionalWholeNumber("Enter a valid hundreds count"),
  odi_wc_semi_fifties: optionalWholeNumber("Enter a valid fifties count"),
  odi_wc_semi_highest_score: optionalWholeNumber("Enter a valid highest score"),
  odi_wc_wickets: optionalWholeNumber("Enter a valid wicket count"),
  odi_wc_bowling_strike_rate: optionalDecimal("Enter a valid bowling strike rate"),
  t20_wc_batting_average: optionalDecimal("Enter a valid batting average"),
  t20_wc_strike_rate: optionalDecimal("Enter a valid strike rate", 0, 1000),
  t20_wc_hundreds: optionalWholeNumber("Enter a valid hundreds count"),
  t20_wc_fifties: optionalWholeNumber("Enter a valid fifties count"),
  t20_wc_player_of_match: optionalWholeNumber("Enter a valid awards count"),
  t20_wc_highest_score: optionalWholeNumber("Enter a valid highest score"),
  t20_wc_final_batting_average: optionalDecimal("Enter a valid batting average"),
  t20_wc_final_strike_rate: optionalDecimal("Enter a valid strike rate", 0, 1000),
  t20_wc_final_fifties: optionalWholeNumber("Enter a valid fifties count"),
  t20_wc_final_highest_score: optionalWholeNumber("Enter a valid highest score"),
  t20_wc_semi_batting_average: optionalDecimal("Enter a valid batting average"),
  t20_wc_semi_strike_rate: optionalDecimal("Enter a valid strike rate", 0, 1000),
  t20_wc_semi_fifties: optionalWholeNumber("Enter a valid fifties count"),
  t20_wc_semi_highest_score: optionalWholeNumber("Enter a valid highest score"),
  t20_wc_wickets: optionalWholeNumber("Enter a valid wicket count"),
  t20_wc_bowling_strike_rate: optionalDecimal("Enter a valid bowling strike rate"),
  odi_wc_bowling_average: optionalDecimal("Enter a valid bowling average"),
  odi_wc_bowling_economy: optionalDecimal("Enter a valid bowling economy"),
  t20_wc_bowling_average: optionalDecimal("Enter a valid bowling average"),
  t20_wc_bowling_economy: optionalDecimal("Enter a valid bowling economy"),
  ct_batting_average: optionalDecimal("Enter a valid batting average"),
  ct_strike_rate: optionalDecimal("Enter a valid strike rate", 0, 1000),
  ct_fifties: optionalWholeNumber("Enter a valid fifties count"),
  ct_hundreds: optionalWholeNumber("Enter a valid hundreds count"),
  ct_highest_score: optionalWholeNumber("Enter a valid highest score"),
  ct_wickets: optionalWholeNumber("Enter a valid wicket count"),
  ct_bowling_strike_rate: optionalDecimal("Enter a valid bowling strike rate"),
  ct_bowling_average: optionalDecimal("Enter a valid bowling average"),
  ct_bowling_economy: optionalDecimal("Enter a valid bowling economy"),
  ct_player_of_match: optionalWholeNumber("Enter a valid awards count"),
  status: Yup.string().oneOf(["active", "inactive"], "Select a status").required("Select a status"),
  photo: Yup.mixed<File>()
    .nullable()
    .test("type", "Use a JPEG, PNG, WebP, or GIF image", (file) => !file || photoTypes.includes(file.type))
    .test("size", "Photo must be 5MB or smaller", (file) => !file || file.size <= 5 * 1024 * 1024),
  odi: formatSchema,
  t20: formatSchema,
  test: formatSchema,
  custom_fields: Yup.object(),
});

function toNumber(value: string, kind: "int" | "float"): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = kind === "int" ? Number.parseInt(trimmed, 10) : Number.parseFloat(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

const FORMAT_KINDS: Record<keyof FormatStats, "int" | "float" | "text"> = {
  debut_year: "int",
  debut_team: "text",
  last_match_year: "int",
  last_match_team: "text",
  matches: "int",
  runs: "int",
  most_hundreds_against: "text",
  batting_average: "float",
  batting_strike_rate: "float",
  hundreds: "int",
  fifties: "int",
  highest_score: "int",
  sixes: "int",
  batting_position: "int",
  wickets: "int",
  bowling_average: "float",
  bowling_strike_rate: "float",
  bowling_economy: "float",
  wicket_hauls: "int",
  best_bowling_figures: "text",
  man_of_the_match: "int",
  catches: "int",
  stumpings: "int",
};

function toFormatPayload(form: FormFormat, role: string): FormatStats {
  const battingVisible = showsBatting(role);
  const bowlingVisible = showsBowling(role);
  const keepingVisible = showsKeeping(role);
  const hundredsVisible = showsHundreds(role);
  const wicketsVisible = showsWickets(role);
  const out = {} as FormatStats;
  (Object.keys(form) as (keyof FormatStats)[]).forEach((key) => {
    const hidden =
      (key === "hundreds" && !hundredsVisible) ||
      (key === "wickets" && !wicketsVisible) ||
      (key !== "hundreds" && BATTING_KEYS.includes(key) && !battingVisible) ||
      (key !== "wickets" && BOWLING_KEYS.includes(key) && !bowlingVisible) ||
      (KEEPING_KEYS.includes(key) && !keepingVisible);
    const kind = FORMAT_KINDS[key];
    if (hidden) {
      (out[key] as string | number | null) = null;
      return;
    }
    if (kind === "text") {
      (out[key] as string | null) = form[key].trim() || null;
      return;
    }
    (out[key] as number | null) = toNumber(form[key], kind);
  });
  return out;
}

export function playerPayloadFromValues(values: PlayerFormValues, photoUrl: string | null): PlayerPayload {
  const battingVisible = showsBatting(values.role);
  const bowlingVisible = showsBowling(values.role);
  const keepingVisible = showsKeeping(values.role);
  const payload: PlayerPayload = {
    name: values.name.trim(),
    country: values.country,
    role: values.role,
    release_version: values.release_version.trim(),
    date_of_birth: values.date_of_birth.trim() || null,
    playing_hand: values.playing_hand.trim() || null,
    photo_url: photoUrl,
    tournaments_won: toNumber(values.tournaments_won, "int"),
    captained_international: values.captain === "" ? null : values.captain === "yes",
    catches: keepingVisible ? toNumber(values.catches, "int") : null,
    most_dismissed_batter: bowlingVisible ? values.most_dismissed_batter.trim() || null : null,
    most_dismissals_against_bowler: battingVisible ? values.most_dismissals_against_bowler.trim() : "",
    most_dismissals_against_bowler_count: battingVisible
      ? toNumber(values.most_dismissals_against_bowler_count, "int")
      : null,
    status: values.status,
    odi: toFormatPayload(values.odi, values.role),
    t20: toFormatPayload(values.t20, values.role),
    test: toFormatPayload(values.test, values.role),
    custom_fields: Object.entries(values.custom_fields).map(([fieldId, formats]) => ({
      field_id: fieldId,
      odi: formats.odi.trim() || null,
      t20: formats.t20.trim() || null,
      test: formats.test.trim() || null,
    })),
  };

  for (const key of BATTING_TEST_KEYS) {
    payload[key] = battingVisible ? toNumber(values[key], "float") : null;
  }
  for (const key of BOWLING_TEST_KEYS) {
    payload[key] = bowlingVisible ? toNumber(values[key], "int") : null;
  }
  for (const key of BATTING_EXTRA_INT_KEYS) {
    payload[key] = battingVisible ? toNumber(values[key], "int") : null;
  }
  for (const key of BATTING_EXTRA_FLOAT_KEYS) {
    payload[key] = battingVisible ? toNumber(values[key], "float") : null;
  }
  for (const key of BOWLING_WC_INT_KEYS) {
    payload[key] = bowlingVisible ? toNumber(values[key], "int") : null;
  }
  for (const key of BOWLING_WC_FLOAT_KEYS) {
    payload[key] = bowlingVisible ? toNumber(values[key], "float") : null;
  }
  for (const key of WC_SHARED_INT_KEYS) {
    payload[key] = battingVisible || bowlingVisible ? toNumber(values[key], "int") : null;
  }
  return payload;
}

