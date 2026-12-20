import type { FormatStats, Player } from "@/lib/players";

export const METRIC = {
  matches: "matches",
  runs: "runs",
  battingAvgMax: "batting_average_max",
  battingAvgMin: "batting_average_min",
  battingSrMax: "batting_strike_rate_max",
  battingSrMin: "batting_strike_rate_min",
  hundreds: "hundreds",
  fifties: "fifties",
  highestScore: "highest_score",
  sixes: "sixes",
  battingAvgClosest50: "batting_average_closest_50",
  battingAvgAway: "batting_average_away",
  battingAvgInCountry: "batting_average_in_country",
  battingAvgVsCountryTest: "batting_average_vs_country_test",
  battingAvgVsCountryOdi: "batting_average_vs_country_odi",
  wickets: "wickets",
  bowlingAverage: "bowling_average",
  bowlingStrikeRate: "bowling_strike_rate",
  bowlingEconomy: "bowling_economy",
  wicketHauls: "wicket_hauls",
  wicketsClosest300: "wickets_closest_300",
  manOfTheMatch: "man_of_the_match",
  tournamentsWon: "tournaments_won",
  catches: "catches",
  debutMin: "debut_year_min",
  debutMax: "debut_year_max",
  hundredsVsCountryTest: "hundreds_vs_country_test",
  hundredsInCountryTest: "hundreds_in_country_test",
  hundredsVsCountryOdi: "hundreds_vs_country_odi",
  ballsPlayedTest: "balls_played_test",
  battingAvgHomeTest: "batting_avg_home_test",
  wicketsHomeTest: "wickets_home_test",
  wicketsAwayTest: "wickets_away_test",
  wicketsVsCountry: "wickets_vs_country",
  wicketsInCountry: "wickets_in_country",
  odiWcBattingAverage: "odi_wc_batting_average",
  odiWcStrikeRate: "odi_wc_strike_rate",
  odiWcHundreds: "odi_wc_hundreds",
  odiWcFifties: "odi_wc_fifties",
  odiWcHighestScore: "odi_wc_highest_score",
  odiWcPlayerOfMatch: "odi_wc_player_of_match",
  odiWcWickets: "odi_wc_wickets",
  odiWcBowlingSr: "odi_wc_bowling_strike_rate",
  t20WcBattingAverage: "t20_wc_batting_average",
  t20WcStrikeRate: "t20_wc_strike_rate",
  t20WcHundreds: "t20_wc_hundreds",
  t20WcFifties: "t20_wc_fifties",
  t20WcHighestScore: "t20_wc_highest_score",
  t20WcPlayerOfMatch: "t20_wc_player_of_match",
  t20WcWickets: "t20_wc_wickets",
  t20WcBowlingSr: "t20_wc_bowling_strike_rate",
  odiWcFinalBattingAverage: "odi_wc_final_batting_average",
  odiWcFinalHundreds: "odi_wc_final_hundreds",
  odiWcFinalFifties: "odi_wc_final_fifties",
  odiWcFinalHighestScore: "odi_wc_final_highest_score",
  odiWcSemiBattingAverage: "odi_wc_semi_batting_average",
  odiWcSemiHundreds: "odi_wc_semi_hundreds",
  odiWcSemiFifties: "odi_wc_semi_fifties",
  odiWcSemiHighestScore: "odi_wc_semi_highest_score",
  t20WcFinalBattingAverage: "t20_wc_final_batting_average",
  t20WcFinalStrikeRate: "t20_wc_final_strike_rate",
  t20WcFinalFifties: "t20_wc_final_fifties",
  t20WcFinalHighestScore: "t20_wc_final_highest_score",
  t20WcSemiBattingAverage: "t20_wc_semi_batting_average",
  t20WcSemiStrikeRate: "t20_wc_semi_strike_rate",
  t20WcSemiFifties: "t20_wc_semi_fifties",
  t20WcSemiHighestScore: "t20_wc_semi_highest_score",
  mostHundredsAgainst: "most_hundreds_against",
  battingPosition: "batting_position",
  mostDismissalsBowler: "most_dismissals_against_bowler",
  mostDismissedBatter: "most_dismissed_batter",
  debutTeam: "debut_team",
  lastMatchTeam: "last_match_team",
  lastMatchYear: "last_match_year",
  battingSrVsCountryT20: "batting_sr_vs_country_t20",
  captained: "captained_international",
  ageOldest: "age_oldest",
  ageYoungest: "age_youngest",
  debutAge: "debut_age",
  debutAgainstTeam: "debut_against_team",
  bowlerDismissedBatter: "bowler_dismissed_batter_most",
  whoAmI: "who_am_i",
  battingAvgVsCountry: "batting_average_vs_country",
  hundredsVsCountry: "hundreds_vs_country",
  battedAtPosition: "batted_at_position",
  tournamentBattingAverage: "tournament_batting_average",
  tournamentStrikeRate: "tournament_strike_rate",
  tournamentHundreds: "tournament_hundreds",
  tournamentFifties: "tournament_fifties",
  tournamentHighestScore: "tournament_highest_score",
  tournamentPlayerOfMatch: "tournament_player_of_match",
  tournamentWickets: "tournament_wickets",
} as const;

export const FIXED_ANSWER_METRICS = new Set<string>([METRIC.whoAmI, METRIC.bowlerDismissedBatter, METRIC.debutAgainstTeam, METRIC.battedAtPosition]);

const KNOWN = new Set<string>(Object.values(METRIC));
const FORMATS = ["odi", "t20", "test"] as const;
export const TOURNAMENT_FORMATS = ["odi_wc", "t20_wc", "ct"];
const TOURNAMENT_BASE_FORMAT: Record<string, string> = { odi_wc: "odi", t20_wc: "t20", ct: "odi" };
const TOURNAMENT_FIELDS: Record<string, string> = {
  [METRIC.tournamentBattingAverage]: "batting_average",
  [METRIC.tournamentStrikeRate]: "strike_rate",
  [METRIC.tournamentHundreds]: "hundreds",
  [METRIC.tournamentFifties]: "fifties",
  [METRIC.tournamentHighestScore]: "highest_score",
  [METRIC.tournamentPlayerOfMatch]: "player_of_match",
  [METRIC.tournamentWickets]: "wickets",
};

export function isTournamentMetric(metric: string) {
  return metric in TOURNAMENT_FIELDS;
}

export function questionHasFormatToken(title: string) {
  return title.includes("{format}");
}

export function questionHasCountryToken(title: string) {
  return title.includes("{country}") || title.includes("{country_name}");
}

export function questionHasPlayerNameToken(title: string) {
  return title.includes("{player_name}");
}

export function questionHasYearToken(title: string) {
  return title.includes("{year}");
}

export function questionHasNumberToken(title: string) {
  return title.includes("{number}");
}

export function subjectDebutRelation(title: string) {
  if (!questionHasPlayerNameToken(title)) return "";
  const text = title.toLowerCase();
  const comparison = text.includes("which of these") || text.includes("who among these") || text.includes("also made");
  if (!comparison) return "";
  if (text.includes("before")) return "before";
  if (text.includes("after")) return "after";
  return "same_year";
}

export function questionHasTeamToken(title: string) {
  return title.includes("{team}");
}

export function inferPlayerMetric(title: string) {
  const text = title.toLowerCase();
  if (text.includes("who am i")) return METRIC.whoAmI;
  if (title.includes("{batter_name}") && text.includes("dismiss")) return METRIC.bowlerDismissedBatter;
  if (title.includes("{tournament}")) return inferTournamentMetric(text);
  if (questionHasPlayerNameToken(title)) return inferNamedPlayerStatMetric(title);
  if (/\bat number \d+\b/.test(text) && text.includes("batted")) return METRIC.battedAtPosition;
  if (text.includes("captain")) return METRIC.captained;
  if (text.includes("oldest")) return METRIC.ageOldest;
  if (text.includes("youngest")) return METRIC.ageYoungest;
  if (text.includes("debut") && questionHasTeamToken(title)) return METRIC.debutAgainstTeam;
  const worldCup = inferWorldCupMetric(text);
  if (worldCup) return worldCup;
  const country = inferCountryStatMetric(title, text);
  if (country) return country;
  if (text.includes("debut")) {
    if (text.includes("last") || text.includes("latest") || text.includes("most recently")) return METRIC.debutMax;
    return METRIC.debutMin;
  }
  if (text.includes("closest to 300")) return METRIC.wicketsClosest300;
  if (text.includes("closest to")) return METRIC.battingAvgClosest50;
  if (text.includes("five-wicket") || text.includes("five wicket")) return METRIC.wicketHauls;
  if (text.includes("balls") && (text.includes("test") || text.includes("faced"))) return METRIC.ballsPlayedTest;
  if (text.includes("batting average") && text.includes("at home")) return METRIC.battingAvgHomeTest;
  if (text.includes("wicket") && text.includes("test") && text.includes("at home")) return METRIC.wicketsHomeTest;
  if (text.includes("wicket") && text.includes("test") && text.includes("away")) return METRIC.wicketsAwayTest;
  if (text.includes("bowling strike rate")) return METRIC.bowlingStrikeRate;
  if (text.includes("economy")) return METRIC.bowlingEconomy;
  if (text.includes("bowling average")) return METRIC.bowlingAverage;
  if (text.includes("home country") || text.includes("outside their home") || (text.includes("batting average") && text.includes("away"))) {
    return METRIC.battingAvgAway;
  }
  if (text.includes("lowest batting average")) return METRIC.battingAvgMin;
  if (text.includes("highest batting average") || text.includes("best test batting average")) return METRIC.battingAvgMax;
  if (text.includes("highest batting strike rate") || text.includes("best strike rate")) return METRIC.battingSrMax;
  if (text.includes("lowest strike rate") || text.includes("lowest batting strike rate")) return METRIC.battingSrMin;
  if (text.includes("most hundreds") || text.includes("most centuries") || text.includes("highest number of centuries")) return METRIC.hundreds;
  if (text.includes("most fifties") || text.includes("most half-centuries") || text.includes("most half centuries")) return METRIC.fifties;
  if (text.includes("highest individual") || text.includes("highest score")) return METRIC.highestScore;
  if (text.includes("most sixes")) return METRIC.sixes;
  if (text.includes("most matches") || text.includes("most appearances")) return METRIC.matches;
  if (text.includes("most runs") || text.includes("highest run tally")) return METRIC.runs;
  if (text.includes("man of the match") || text.includes("player of the match")) return METRIC.manOfTheMatch;
  if (text.includes("tournament title")) return METRIC.tournamentsWon;
  if (text.includes("catches")) return METRIC.catches;
  if (text.includes("most wickets") || text.includes("highest wicket tally") || text.includes("claimed the most wickets")) return METRIC.wickets;
  return "";
}

function inferNamedPlayerStatMetric(title: string) {
  const text = title.toLowerCase();
  const relation = subjectDebutRelation(title);
  if (relation === "after") return METRIC.debutMax;
  if (relation) return METRIC.debutMin;
  if (text.includes("how old") && text.includes("debut")) return METRIC.debutAge;
  if (text.includes("debut") && text.includes("team")) return METRIC.debutTeam;
  if (text.includes("team") && (text.includes("last") || text.includes("final"))) return METRIC.lastMatchTeam;
  if (text.includes("year") && (text.includes("last") || text.includes("final"))) return METRIC.lastMatchYear;
  if (text.includes("year") && text.includes("debut")) return METRIC.debutMin;
  if (questionHasCountryToken(title) && !text.includes("wicket")) return inferCountryStatMetric(title, text);
  if (text.includes("against which team") || (text.includes("against") && (text.includes("centur") || text.includes("hundred")))) {
    return METRIC.mostHundredsAgainst;
  }
  if (text.includes("batting position")) return METRIC.battingPosition;
  if (text.includes("which bowler") && text.includes("dismiss")) return METRIC.mostDismissalsBowler;
  if (text.includes("which batter") && text.includes("dismiss")) return METRIC.mostDismissedBatter;
  if (text.includes("outside") && text.includes("wicket")) return METRIC.wicketsAwayTest;
  if (text.includes("wicket") && questionHasCountryToken(title)) return METRIC.wicketsHomeTest;
  if (text.includes("five-wicket") || text.includes("five wicket")) return METRIC.wicketHauls;
  if (text.includes("bowling strike")) return METRIC.bowlingStrikeRate;
  if (text.includes("economy")) return METRIC.bowlingEconomy;
  if (text.includes("bowling average")) return METRIC.bowlingAverage;
  if (text.includes("batting strike") || (text.includes("strike rate") && !text.includes("bowling"))) return METRIC.battingSrMax;
  if (text.includes("batting average")) return METRIC.battingAvgMax;
  if (text.includes("highest") && text.includes("score")) return METRIC.highestScore;
  if (text.includes("player of the match") || text.includes("man of the match")) return METRIC.manOfTheMatch;
  if (text.includes("tournament")) return METRIC.tournamentsWon;
  if (text.includes("centur") || text.includes("hundred")) return METRIC.hundreds;
  if (text.includes("wicket")) return METRIC.wickets;
  return "";
}

function inferWorldCupMetric(text: string) {
  const odi = text.includes("odi world cup");
  const t20 = text.includes("t20 world cup");
  if (!odi && !t20) return "";
  const semi = /semi[ -]?final/.test(text);
  const final = !semi && text.includes("final");
  if (semi || final) {
    const stage = semi ? "semi" : "final";
    if (text.includes("strike rate") && !text.includes("bowling")) {
      if (!odi) return stage === "semi" ? METRIC.t20WcSemiStrikeRate : METRIC.t20WcFinalStrikeRate;
      return "";
    }
    if (text.includes("hundred") || text.includes("centur") || text.includes("100")) {
      if (odi) return stage === "semi" ? METRIC.odiWcSemiHundreds : METRIC.odiWcFinalHundreds;
      return "";
    }
    if (text.includes("fift") || text.includes("50")) {
      if (odi) return stage === "semi" ? METRIC.odiWcSemiFifties : METRIC.odiWcFinalFifties;
      return stage === "semi" ? METRIC.t20WcSemiFifties : METRIC.t20WcFinalFifties;
    }
    if (text.includes("highest score") || text.includes("highest individual")) {
      if (odi) return stage === "semi" ? METRIC.odiWcSemiHighestScore : METRIC.odiWcFinalHighestScore;
      return stage === "semi" ? METRIC.t20WcSemiHighestScore : METRIC.t20WcFinalHighestScore;
    }
    if (text.includes("average") && !text.includes("bowling")) {
      if (odi) return stage === "semi" ? METRIC.odiWcSemiBattingAverage : METRIC.odiWcFinalBattingAverage;
      return stage === "semi" ? METRIC.t20WcSemiBattingAverage : METRIC.t20WcFinalBattingAverage;
    }
  }
  if (text.includes("bowling strike")) return odi ? METRIC.odiWcBowlingSr : METRIC.t20WcBowlingSr;
  if (text.includes("wicket")) return odi ? METRIC.odiWcWickets : METRIC.t20WcWickets;
  if (text.includes("player of the match") || text.includes("man of the match")) return odi ? METRIC.odiWcPlayerOfMatch : METRIC.t20WcPlayerOfMatch;
  if (text.includes("strike rate")) return odi ? METRIC.odiWcStrikeRate : METRIC.t20WcStrikeRate;
  if (text.includes("hundred") || text.includes("centur") || text.includes("100")) return odi ? METRIC.odiWcHundreds : METRIC.t20WcHundreds;
  if (text.includes("fift") || text.includes("50")) return odi ? METRIC.odiWcFifties : METRIC.t20WcFifties;
  if (text.includes("highest score") || text.includes("highest individual")) return odi ? METRIC.odiWcHighestScore : METRIC.t20WcHighestScore;
  if (text.includes("average")) return odi ? METRIC.odiWcBattingAverage : METRIC.t20WcBattingAverage;
  return "";
}

function inferTournamentMetric(text: string) {
  if (text.includes("player of the match") || text.includes("man of the match")) return METRIC.tournamentPlayerOfMatch;
  if (text.includes("wicket")) return METRIC.tournamentWickets;
  if (text.includes("strike rate")) return METRIC.tournamentStrikeRate;
  if (text.includes("average")) return METRIC.tournamentBattingAverage;
  if (text.includes("highest") && text.includes("score")) return METRIC.tournamentHighestScore;
  if (text.includes("fift") || /\b50'?’?s\b/.test(text)) return METRIC.tournamentFifties;
  if (text.includes("hundred") || text.includes("centur")) return METRIC.tournamentHundreds;
  return "";
}

function inferCountryStatMetric(title: string, text: string) {
  if (!questionHasCountryToken(title)) return "";
  const hundreds = text.includes("hundred") || text.includes("centur");
  const wickets = text.includes("wicket");
  const versus = text.includes(" vs ") || text.includes("versus") || text.includes("against");
  const odi = text.includes("odi") || text.includes("one-day");
  const anyFormat = questionHasFormatToken(title);
  if (hundreds && versus && anyFormat) return METRIC.hundredsVsCountry;
  if (text.includes("average") && versus && anyFormat) return METRIC.battingAvgVsCountry;
  if (hundreds && odi) return METRIC.hundredsVsCountryOdi;
  if (hundreds && versus) return METRIC.hundredsVsCountryTest;
  if (hundreds) return METRIC.hundredsInCountryTest;
  if (wickets && versus) return METRIC.wicketsVsCountry;
  if (wickets) return METRIC.wicketsInCountry;
  if (text.includes("strike rate") && versus) return METRIC.battingSrVsCountryT20;
  if (text.includes("average") && versus && odi) return METRIC.battingAvgVsCountryOdi;
  if (text.includes("average") && versus) return METRIC.battingAvgVsCountryTest;
  return METRIC.battingAvgInCountry;
}

export function resolvePlayerMetric(title: string, stored = "") {
  const saved = stored.trim();
  const inferred = inferPlayerMetric(title);
  if (!saved) return inferred;
  if (KNOWN.has(saved)) return saved;
  return inferred || saved;
}

export function formatNamedInTitle(title: string) {
  const text = title.toLowerCase();
  if (text.includes("t20 international") || /\bt20is?\b/.test(text)) return "t20";
  if (/\bodis?\b/.test(text)) return "odi";
  if (text.includes("test")) return "test";
  return "";
}

export function slotFormats(title: string, metric: string) {
  if (
    [
      METRIC.battingAvgAway,
      METRIC.battingAvgInCountry,
      METRIC.battingAvgVsCountryTest,
      METRIC.wicketsClosest300,
      METRIC.hundredsVsCountryTest,
      METRIC.hundredsInCountryTest,
      METRIC.ballsPlayedTest,
      METRIC.battingAvgHomeTest,
      METRIC.wicketsHomeTest,
      METRIC.wicketsAwayTest,
    ].some((value) => value === metric)
  ) {
    return ["test"];
  }
  if (metric === METRIC.battingAvgVsCountryOdi || metric === METRIC.hundredsVsCountryOdi) return ["odi"];
  if (metric === METRIC.battingSrVsCountryT20) return ["t20"];
  if (metric === METRIC.whoAmI) return [""];
  if (metric === METRIC.tournamentHundreds) return ["odi_wc", "ct"];
  if (metric === METRIC.tournamentPlayerOfMatch) return ["odi_wc", "t20_wc"];
  if (isTournamentMetric(metric)) return TOURNAMENT_FORMATS;
  if (metric === METRIC.hundredsVsCountry) return ["odi", "test"];
  if (questionHasFormatToken(title)) return ["odi", "t20", "test"];
  const named = formatNamedInTitle(title);
  if (named) return [named];
  return [""];
}

function metricIsBowling(metric: string) {
  return [
    METRIC.wickets,
    METRIC.bowlingAverage,
    METRIC.bowlingStrikeRate,
    METRIC.bowlingEconomy,
    METRIC.wicketHauls,
    METRIC.wicketsClosest300,
    METRIC.wicketsHomeTest,
    METRIC.wicketsAwayTest,
    METRIC.wicketsVsCountry,
    METRIC.wicketsInCountry,
    METRIC.odiWcWickets,
    METRIC.odiWcBowlingSr,
    METRIC.t20WcWickets,
    METRIC.t20WcBowlingSr,
    METRIC.mostDismissedBatter,
    METRIC.bowlerDismissedBatter,
    METRIC.tournamentWickets,
  ].some((value) => value === metric);
}

export function metricIsTextStat(metric: string) {
  return [
    METRIC.mostHundredsAgainst,
    METRIC.battingPosition,
    METRIC.mostDismissalsBowler,
    METRIC.mostDismissedBatter,
    METRIC.debutTeam,
    METRIC.lastMatchTeam,
  ].some((value) => value === metric);
}

export function metricRoleOk(role: string, metric: string) {
  const value = role.trim().toLowerCase();
  if (
    [
      METRIC.matches,
      METRIC.manOfTheMatch,
      METRIC.tournamentsWon,
      METRIC.debutMin,
      METRIC.debutMax,
      METRIC.debutTeam,
      METRIC.lastMatchTeam,
      METRIC.lastMatchYear,
      METRIC.odiWcPlayerOfMatch,
      METRIC.t20WcPlayerOfMatch,
      METRIC.captained,
      METRIC.ageOldest,
      METRIC.ageYoungest,
      METRIC.debutAge,
      METRIC.debutAgainstTeam,
      METRIC.whoAmI,
      METRIC.tournamentPlayerOfMatch,
    ].some((value) => value === metric)
  ) {
    return true;
  }
  if (metric === METRIC.catches) return value === "wicketkeeper";
  if (metricIsBowling(metric)) return value === "bowler" || value === "all-rounder";
  return value === "batsman" || value === "wicketkeeper" || value === "all-rounder";
}

function formatStats(player: Player, format: string): FormatStats | null {
  if (format === "odi") return player.odi;
  if (format === "t20") return player.t20;
  if (format === "test") return player.test;
  return null;
}

function asFloat(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function formatPlayed(stats: FormatStats | null) {
  if (!stats) return false;
  if (typeof stats.matches === "number") return stats.matches > 0;
  return stats.runs != null || stats.wickets != null || stats.batting_average != null || stats.highest_score != null;
}

function countOrZero(played: boolean, value: number | null | undefined) {
  if (typeof value === "number") return value;
  return played ? 0 : null;
}

export function playerDebutYear(player: Player, format: string) {
  if (format) return asFloat(formatStats(player, TOURNAMENT_BASE_FORMAT[format] ?? format)?.debut_year);
  let earliest: number | null = null;
  for (const key of FORMATS) {
    const year = formatStats(player, key)?.debut_year;
    if (typeof year === "number" && (earliest == null || year < earliest)) earliest = year;
  }
  return earliest;
}

function playerLastMatchYear(player: Player, format: string) {
  return asFloat(formatStats(player, format)?.last_match_year);
}

export function playerBirthYear(player: Player) {
  const year = Number(player.date_of_birth?.slice(0, 4));
  return Number.isInteger(year) && year > 1800 ? year : null;
}

export function playerBirthValue(player: Player) {
  const raw = player.date_of_birth?.slice(0, 10) ?? "";
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? Date.parse(`${raw}T00:00:00Z`) : Number.NaN;
  if (!Number.isFinite(parsed)) return null;
  const year = Number(raw.slice(0, 4));
  const start = Date.UTC(year, 0, 1);
  return year + (parsed - start) / (366 * 24 * 60 * 60 * 1000);
}

export function playerEraYear(player: Player, format: string) {
  const debut = playerDebutYear(player, format);
  if (debut != null) return debut;
  const dob = player.date_of_birth?.slice(0, 4);
  const year = dob ? Number(dob) : Number.NaN;
  return Number.isInteger(year) ? year : null;
}

function countryNumber(
  country: string,
  india: number | null | undefined,
  australia: number | null | undefined,
  england: number | null | undefined,
  southAfrica: number | null | undefined,
  pakistan?: number | null,
) {
  switch (country.trim().toLowerCase()) {
    case "india":
      return asFloat(india);
    case "australia":
      return asFloat(australia);
    case "england":
      return asFloat(england);
    case "south africa":
      return asFloat(southAfrica);
    case "pakistan":
      return asFloat(pakistan);
    default:
      return null;
  }
}

function derivedBowlingEconomy(stats: FormatStats | null) {
  if (!stats || stats.bowling_average == null || stats.bowling_strike_rate == null || stats.bowling_strike_rate <= 0) return null;
  const economy = (stats.bowling_average * 6) / stats.bowling_strike_rate;
  if (!Number.isFinite(economy) || economy <= 0) return null;
  return Math.round(economy * 100) / 100;
}

function careerCatches(player: Player) {
  if (player.catches != null) return player.catches;
  let sum = 0;
  let found = false;
  let played = false;
  for (const format of FORMATS) {
    const stats = formatStats(player, format);
    if (!stats) continue;
    if (formatPlayed(stats)) played = true;
    if (stats.catches == null) continue;
    sum += stats.catches;
    found = true;
  }
  if (found) return sum;
  return played ? 0 : null;
}

export function playerStatValue(player: Player, format: string, country: string, metric: string): number | null {
  switch (metric) {
    case METRIC.debutMin:
    case METRIC.debutMax:
      return playerDebutYear(player, format);
    case METRIC.lastMatchYear:
      return playerLastMatchYear(player, format);
    case METRIC.battingAvgAway:
      return asFloat(player.batting_avg_away_test);
    case METRIC.battingAvgHomeTest:
      return asFloat(player.batting_avg_home_test);
    case METRIC.battingAvgInCountry:
      return countryNumber(
        country,
        player.batting_avg_in_india_test,
        player.batting_avg_in_australia_test,
        player.batting_avg_in_england_test,
        player.batting_avg_in_south_africa_test,
      );
    case METRIC.battingAvgVsCountryTest:
      return countryNumber(
        country,
        player.batting_avg_vs_india_test,
        player.batting_avg_vs_australia_test,
        player.batting_avg_vs_england_test,
        player.batting_avg_vs_south_africa_test,
        player.batting_avg_vs_pakistan_test,
      );
    case METRIC.battingAvgVsCountryOdi:
      return countryNumber(
        country,
        player.batting_avg_vs_india_odi,
        player.batting_avg_vs_australia_odi,
        player.batting_avg_vs_england_odi,
        player.batting_avg_vs_south_africa_odi,
        player.batting_avg_vs_pakistan_odi,
      );
    case METRIC.hundredsVsCountryTest:
      return countryNumber(
        country,
        player.hundreds_vs_india_test,
        player.hundreds_vs_australia_test,
        player.hundreds_vs_england_test,
        player.hundreds_vs_south_africa_test,
        player.hundreds_vs_pakistan_test,
      );
    case METRIC.hundredsInCountryTest:
      return countryNumber(country, player.hundreds_in_india_test, player.hundreds_in_australia_test, player.hundreds_in_england_test, player.hundreds_in_south_africa_test);
    case METRIC.hundredsVsCountryOdi:
      return countryNumber(
        country,
        player.hundreds_vs_india_odi,
        player.hundreds_vs_australia_odi,
        player.hundreds_vs_england_odi,
        player.hundreds_vs_south_africa_odi,
        player.hundreds_vs_pakistan_odi,
      );
    case METRIC.battingAvgVsCountry:
      if (format === "test") return playerStatValue(player, format, country, METRIC.battingAvgVsCountryTest);
      if (format === "odi") return playerStatValue(player, format, country, METRIC.battingAvgVsCountryOdi);
      if (format !== "t20") return null;
      return countryNumber(
        country,
        player.batting_avg_vs_india_t20,
        player.batting_avg_vs_australia_t20,
        player.batting_avg_vs_england_t20,
        player.batting_avg_vs_south_africa_t20,
        player.batting_avg_vs_pakistan_t20,
      );
    case METRIC.hundredsVsCountry:
      if (format === "test") return playerStatValue(player, format, country, METRIC.hundredsVsCountryTest);
      if (format === "odi") return playerStatValue(player, format, country, METRIC.hundredsVsCountryOdi);
      return null;
    case METRIC.battingSrVsCountryT20:
      return countryNumber(
        country,
        player.batting_sr_vs_india_t20,
        player.batting_sr_vs_australia_t20,
        player.batting_sr_vs_england_t20,
        player.batting_sr_vs_south_africa_t20,
        player.batting_sr_vs_pakistan_t20,
      );
    case METRIC.captained:
      return player.captained_international == null ? null : player.captained_international ? 1 : 0;
    case METRIC.ageOldest:
    case METRIC.ageYoungest:
      return playerBirthValue(player);
    case METRIC.debutAge: {
      const debut = playerDebutYear(player, format);
      const born = playerBirthYear(player);
      if (debut == null || born == null || debut - born < 14 || debut - born > 45) return null;
      return debut - born;
    }
    case METRIC.ballsPlayedTest:
      return asFloat(player.balls_played_test);
    case METRIC.wicketsHomeTest:
      return asFloat(player.wickets_home_test);
    case METRIC.wicketsAwayTest:
      return asFloat(player.wickets_away_test);
    case METRIC.wicketsVsCountry:
      return countryNumber(country, player.wickets_vs_india_test, player.wickets_vs_australia_test, player.wickets_vs_england_test, player.wickets_vs_south_africa_test);
    case METRIC.wicketsInCountry:
      return countryNumber(country, player.wickets_in_india_test, player.wickets_in_australia_test, player.wickets_in_england_test, player.wickets_in_south_africa_test);
    case METRIC.odiWcBattingAverage:
      return asFloat(player.odi_wc_batting_average);
    case METRIC.odiWcStrikeRate:
      return asFloat(player.odi_wc_strike_rate);
    case METRIC.odiWcHundreds:
      return asFloat(player.odi_wc_hundreds);
    case METRIC.odiWcFifties:
      return asFloat(player.odi_wc_fifties);
    case METRIC.odiWcHighestScore:
      return asFloat(player.odi_wc_highest_score);
    case METRIC.odiWcFinalBattingAverage:
      return asFloat(player.odi_wc_final_batting_average);
    case METRIC.odiWcFinalHundreds:
      return asFloat(player.odi_wc_final_hundreds);
    case METRIC.odiWcFinalFifties:
      return asFloat(player.odi_wc_final_fifties);
    case METRIC.odiWcFinalHighestScore:
      return asFloat(player.odi_wc_final_highest_score);
    case METRIC.odiWcSemiBattingAverage:
      return asFloat(player.odi_wc_semi_batting_average);
    case METRIC.odiWcSemiHundreds:
      return asFloat(player.odi_wc_semi_hundreds);
    case METRIC.odiWcSemiFifties:
      return asFloat(player.odi_wc_semi_fifties);
    case METRIC.odiWcSemiHighestScore:
      return asFloat(player.odi_wc_semi_highest_score);
    case METRIC.odiWcPlayerOfMatch:
      return asFloat(player.odi_wc_player_of_match);
    case METRIC.odiWcWickets:
      return asFloat(player.odi_wc_wickets);
    case METRIC.odiWcBowlingSr:
      return asFloat(player.odi_wc_bowling_strike_rate);
    case METRIC.t20WcBattingAverage:
      return asFloat(player.t20_wc_batting_average);
    case METRIC.t20WcStrikeRate:
      return asFloat(player.t20_wc_strike_rate);
    case METRIC.t20WcHundreds:
      return asFloat(player.t20_wc_hundreds);
    case METRIC.t20WcFifties:
      return asFloat(player.t20_wc_fifties);
    case METRIC.t20WcHighestScore:
      return asFloat(player.t20_wc_highest_score);
    case METRIC.t20WcFinalBattingAverage:
      return asFloat(player.t20_wc_final_batting_average);
    case METRIC.t20WcFinalStrikeRate:
      return asFloat(player.t20_wc_final_strike_rate);
    case METRIC.t20WcFinalFifties:
      return asFloat(player.t20_wc_final_fifties);
    case METRIC.t20WcFinalHighestScore:
      return asFloat(player.t20_wc_final_highest_score);
    case METRIC.t20WcSemiBattingAverage:
      return asFloat(player.t20_wc_semi_batting_average);
    case METRIC.t20WcSemiStrikeRate:
      return asFloat(player.t20_wc_semi_strike_rate);
    case METRIC.t20WcSemiFifties:
      return asFloat(player.t20_wc_semi_fifties);
    case METRIC.t20WcSemiHighestScore:
      return asFloat(player.t20_wc_semi_highest_score);
    case METRIC.t20WcPlayerOfMatch:
      return asFloat(player.t20_wc_player_of_match);
    case METRIC.t20WcWickets:
      return asFloat(player.t20_wc_wickets);
    case METRIC.t20WcBowlingSr:
      return asFloat(player.t20_wc_bowling_strike_rate);
    case METRIC.tournamentsWon:
      return countOrZero(true, player.tournaments_won);
    case METRIC.catches:
      return careerCatches(player);
    case METRIC.wicketsClosest300: {
      const stats = formatStats(player, "test");
      return countOrZero(formatPlayed(stats), stats?.wickets);
    }
    case METRIC.battingPosition: {
      const stats = formatStats(player, format || "odi");
      const position = stats?.batting_position;
      if (position == null || position < 1 || position > 11) return null;
      return position;
    }
    default:
      break;
  }

  const tournamentField = TOURNAMENT_FIELDS[metric];
  if (tournamentField) {
    if (!TOURNAMENT_FORMATS.includes(format)) return null;
    return asFloat((player as unknown as Record<string, number | null | undefined>)[`${format}_${tournamentField}`]);
  }

  const stats = formatStats(player, format || "odi");
  if (!stats) return null;
  const played = formatPlayed(stats);
  if (
    (metric === METRIC.bowlingAverage || metric === METRIC.bowlingStrikeRate || metric === METRIC.bowlingEconomy) &&
    (stats.wickets == null || stats.wickets < 1)
  ) {
    return null;
  }
  switch (metric) {
    case METRIC.matches:
      return asFloat(stats.matches);
    case METRIC.runs:
      return countOrZero(played, stats.runs);
    case METRIC.battingAvgMax:
    case METRIC.battingAvgMin:
    case METRIC.battingAvgClosest50:
      return asFloat(stats.batting_average);
    case METRIC.battingSrMax:
    case METRIC.battingSrMin:
      return asFloat(stats.batting_strike_rate);
    case METRIC.hundreds:
      return countOrZero(played, stats.hundreds);
    case METRIC.fifties:
      return countOrZero(played, stats.fifties);
    case METRIC.highestScore:
      return countOrZero(played, stats.highest_score);
    case METRIC.sixes:
      return countOrZero(played, stats.sixes);
    case METRIC.wickets:
      return countOrZero(played, stats.wickets);
    case METRIC.bowlingAverage:
      return asFloat(stats.bowling_average);
    case METRIC.bowlingStrikeRate:
      return asFloat(stats.bowling_strike_rate);
    case METRIC.bowlingEconomy:
      return asFloat(stats.bowling_economy) ?? derivedBowlingEconomy(stats);
    case METRIC.wicketHauls:
      return countOrZero(played, stats.wicket_hauls);
    case METRIC.manOfTheMatch:
      return countOrZero(played, stats.man_of_the_match);
    default:
      return null;
  }
}

export function playerStatText(player: Player, format: string, metric: string) {
  if (metric === METRIC.mostHundredsAgainst) {
    for (const key of [format, "odi", "t20", "test"]) {
      if (!key) continue;
      const value = formatStats(player, key)?.most_hundreds_against?.trim();
      if (value) return value;
    }
    return "";
  }
  if (metric === METRIC.debutTeam || metric === METRIC.lastMatchTeam) {
    const stats = formatStats(player, format || "odi");
    const value = (metric === METRIC.debutTeam ? stats?.debut_team : stats?.last_match_team)?.trim();
    return value || "";
  }
  if (metric === METRIC.battingPosition) {
    const value = playerStatValue(player, format, "", metric);
    return value == null ? "" : String(Math.round(value));
  }
  if (metric === METRIC.mostDismissalsBowler) return player.most_dismissals_against_bowler.trim();
  if (metric === METRIC.mostDismissedBatter) return player.most_dismissed_batter?.trim() || "";
  return "";
}

export function formatPlayerStatAnswer(metric: string, value: number) {
  const averages = [
    METRIC.battingAvgMax,
    METRIC.battingAvgMin,
    METRIC.battingSrMax,
    METRIC.battingSrMin,
    METRIC.bowlingAverage,
    METRIC.bowlingStrikeRate,
    METRIC.bowlingEconomy,
    METRIC.battingAvgInCountry,
    METRIC.battingAvgVsCountry,
    METRIC.battingAvgVsCountryTest,
    METRIC.battingAvgVsCountryOdi,
    METRIC.battingSrVsCountryT20,
    METRIC.tournamentBattingAverage,
    METRIC.tournamentStrikeRate,
  ];
  if (averages.some((value) => value === metric) && value !== Math.trunc(value)) return value.toFixed(2);
  return String(Math.round(value));
}

function betterStat(metric: string, candidate: number, current: number) {
  if (
    [METRIC.battingAvgMin, METRIC.bowlingAverage, METRIC.bowlingStrikeRate, METRIC.bowlingEconomy, METRIC.debutMin, METRIC.odiWcBowlingSr, METRIC.t20WcBowlingSr, METRIC.ageOldest].some(
      (value) => value === metric,
    )
  ) {
    return candidate < current;
  }
  if (metric === METRIC.battingAvgClosest50) return closerStat(candidate, current, 50);
  if (metric === METRIC.wicketsClosest300) return closerStat(candidate, current, 300);
  return candidate > current;
}

function statsTie(metric: string, left: number, right: number) {
  if (metric === METRIC.battingAvgClosest50) return Math.abs(left - 50) === Math.abs(right - 50);
  if (metric === METRIC.wicketsClosest300) return Math.abs(left - 300) === Math.abs(right - 300);
  return left === right;
}

function closerStat(candidate: number, current: number, target: number) {
  const candidateDistance = Math.abs(candidate - target);
  const currentDistance = Math.abs(current - target);
  if (candidateDistance === currentDistance) return candidate > current;
  return candidateDistance < currentDistance;
}

export function bestPlayerIndexes(players: Player[], format: string, country: string, metric: string) {
  const best: number[] = [];
  let bestValue: number | null = null;
  players.forEach((player, index) => {
    const value = playerStatValue(player, format, country, metric);
    if (value == null) return;
    if (bestValue == null || betterStat(metric, value, bestValue)) {
      bestValue = value;
      best.length = 0;
      best.push(index);
      return;
    }
    if (statsTie(metric, value, bestValue)) best.push(index);
  });
  return best;
}

const debutYearInTitle = /\b(?:19|20)\d{2}\b/;

export function debutTargetYear(title: string) {
  const text = title.toLowerCase();
  if (!text.includes("debut")) return null;
  if (["first", "earliest", "oldest", "last", "latest", "before", "after"].some((word) => text.includes(word))) return null;
  const raw = title.match(debutYearInTitle)?.[0];
  const year = raw ? Number(raw) : Number.NaN;
  return Number.isInteger(year) ? year : null;
}

export function closestTargetNumber(title: string) {
  const text = title.toLowerCase();
  if (!text.includes("closest to") || text.includes("wicket")) return null;
  const raw = title.match(/closest to\s+(\d+(?:\.\d+)?)/i)?.[1];
  const value = raw ? Number(raw) : Number.NaN;
  return Number.isFinite(value) && value > 0 ? value : null;
}

function closestBelowIndexes(players: Player[], format: string, country: string, metric: string, target: number) {
  const best: number[] = [];
  let bestDistance: number | null = null;
  players.forEach((player, index) => {
    const value = playerStatValue(player, format, country, metric);
    if (value == null || value >= target) return;
    const distance = target - value;
    if (bestDistance == null || distance < bestDistance) {
      bestDistance = distance;
      best.length = 0;
      best.push(index);
      return;
    }
    if (distance === bestDistance) best.push(index);
  });
  return best;
}

export function correctPlayerIndexes(players: Player[], format: string, country: string, metric: string, title: string) {
  const year = debutTargetYear(title);
  if (year != null) {
    return players.flatMap((player, index) => (playerDebutYear(player, format) === year ? [index] : []));
  }
  const target = closestTargetNumber(title);
  if (target != null) return closestBelowIndexes(players, format, country, metric, target);
  return bestPlayerIndexes(players, format, country, metric);
}

function formatOptionStatPlural(metric: string, value: number | null) {
  if (value == null) return "";
  const rounded = Math.round(value);
  switch (metric) {
    case METRIC.wickets:
    case METRIC.wicketsHomeTest:
    case METRIC.wicketsAwayTest:
    case METRIC.wicketsVsCountry:
    case METRIC.wicketsInCountry:
    case METRIC.odiWcWickets:
    case METRIC.t20WcWickets:
    case METRIC.tournamentWickets:
      return `${rounded} wickets`;
    case METRIC.runs:
      return `${rounded} runs`;
    case METRIC.matches:
      return `${rounded} matches`;
    case METRIC.hundreds:
    case METRIC.hundredsVsCountryTest:
    case METRIC.hundredsInCountryTest:
    case METRIC.hundredsVsCountryOdi:
    case METRIC.hundredsVsCountry:
    case METRIC.tournamentHundreds:
    case METRIC.odiWcHundreds:
    case METRIC.odiWcFinalHundreds:
    case METRIC.odiWcSemiHundreds:
    case METRIC.t20WcHundreds:
      return `${rounded} centuries`;
    case METRIC.fifties:
    case METRIC.tournamentFifties:
    case METRIC.odiWcFifties:
    case METRIC.odiWcFinalFifties:
    case METRIC.odiWcSemiFifties:
    case METRIC.t20WcFifties:
    case METRIC.t20WcFinalFifties:
    case METRIC.t20WcSemiFifties:
      return `${rounded} fifties`;
    case METRIC.sixes:
      return `${rounded} sixes`;
    case METRIC.manOfTheMatch:
    case METRIC.odiWcPlayerOfMatch:
    case METRIC.t20WcPlayerOfMatch:
    case METRIC.tournamentPlayerOfMatch:
      return `${rounded} awards`;
    case METRIC.tournamentsWon:
      return `${rounded} titles`;
    case METRIC.catches:
      return `${rounded} catches`;
    case METRIC.ballsPlayedTest:
      return `${rounded} balls`;
    case METRIC.wicketHauls:
      return `${rounded} hauls`;
    case METRIC.bowlingEconomy:
      return value.toFixed(2);
    case METRIC.captained:
      return value > 0 ? "Captained" : "Did not captain";
    case METRIC.ageOldest:
    case METRIC.ageYoungest:
      return `Born ${Math.floor(value)}`;
    case METRIC.debutAge:
      return `${rounded} years`;
    default:
      return value === rounded ? String(rounded) : value.toFixed(2);
  }
}

const SINGULAR_UNITS: Record<string, string> = {
  centuries: "century",
  fifties: "fifty",
  sixes: "six",
  matches: "match",
  awards: "award",
  titles: "title",
  catches: "catch",
  balls: "ball",
  hauls: "haul",
  wickets: "wicket",
  runs: "run",
};

export function formatOptionStat(metric: string, value: number | null) {
  const label = formatOptionStatPlural(metric, value);
  const match = label.match(/^1 (\w+)$/);
  return match && SINGULAR_UNITS[match[1]] ? `1 ${SINGULAR_UNITS[match[1]]}` : label;
}

const CLUE_FORMAT_ALIASES: Record<string, string> = {
  centuries: "hundreds",
  strike_rate: "batting_strike_rate",
  average: "batting_average",
  player_of_the_match: "man_of_the_match",
  economy: "bowling_economy",
};

function clueText(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) return formatQuizNumber(value);
  if (typeof value === "string" && value.trim()) return value.trim();
  return null;
}

export function playerClueValue(player: Player, key: string): string | null {
  if (key === "birth_year") {
    const year = playerBirthYear(player);
    return year == null ? null : String(year);
  }
  const record = player as unknown as Record<string, unknown>;
  if (key in record) return clueText(record[key]);
  const match = key.match(/^(odi|test|t20)_(.+)$/);
  if (!match) return null;
  const stats = formatStats(player, match[1]);
  const field = CLUE_FORMAT_ALIASES[match[2]] ?? match[2];
  if (!stats || !(field in stats)) return null;
  if (field === "bowling_economy") {
    const economy = asFloat(stats.bowling_economy) ?? derivedBowlingEconomy(stats);
    return economy == null ? null : economy.toFixed(2);
  }
  return clueText((stats as unknown as Record<string, unknown>)[field]);
}

export function formatQuizNumber(number: number) {
  return number === Math.trunc(number) ? String(Math.trunc(number)) : number.toFixed(2);
}
