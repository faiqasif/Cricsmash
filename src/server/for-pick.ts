import type { Player } from "@/lib/players";
import { TOURNAMENT_QUESTION_PHRASES, type Question } from "@/lib/questions";
import {
  METRIC,
  formatPlayerStatAnswer,
  formatQuizNumber,
  playerBirthValue,
  playerDebutYear,
  playerStatText,
  playerStatValue,
} from "@/server/quiz-metrics";
import { categoryRoles } from "@/server/quiz-pick";
import type { TournamentQuizAnswer } from "@/server/quiz-slots";

export type ForSide = "fake" | "real";

export type BuiltForStatement = {
  title: string;
  side: ForSide;
  answer: string;
  format: string;
  country: string;
  playerName: string;
  values: Record<string, string>;
};

const TEAMS = [
  "India",
  "Australia",
  "England",
  "South Africa",
  "Pakistan",
  "New Zealand",
  "Sri Lanka",
  "West Indies",
  "Bangladesh",
  "Afghanistan",
  "Zimbabwe",
  "Ireland",
];
const COUNTRY_OPTIONS = ["India", "Australia", "England", "South Africa"];
const NAMED_OPPONENTS = ["Pakistan", "India"];
const BATTER_ROLES = ["batsman", "wicketkeeper", "all-rounder"];
const BOWLER_ROLES = ["bowler", "all-rounder"];

function shuffle<T>(values: T[]) {
  const copy = [...values];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

function roleOk(player: Player, roles: string[] | null) {
  return !roles || roles.includes(player.role.trim().toLowerCase());
}

function poolFor(question: Question, players: Player[]) {
  const countries = new Set((question.player_countries ?? []).map((name) => name.trim().toLowerCase()).filter(Boolean));
  const roles = categoryRoles(question.category_name);
  return players.filter((player) => roleOk(player, roles) && (countries.size === 0 || countries.has(player.country.trim().toLowerCase())));
}

function formatsFor(title: string) {
  const text = title.toLowerCase();
  if (title.includes("{tournament}")) return ["odi_wc", "t20_wc", "ct"];
  if (text.includes("t20i")) return ["t20"];
  if (text.includes("test")) return ["test"];
  if (text.includes("odi")) return ["odi"];
  if (title.includes("{format}")) return ["odi", "t20", "test"];
  return [""];
}

function fill(title: string, values: Record<string, string>) {
  let out = title;
  for (const [token, value] of Object.entries(values)) out = out.split(token).join(value);
  return out;
}

function fillKnown(title: string, format: string, country: string, playerName: string) {
  let out = title;
  if (format && format in TOURNAMENT_QUESTION_PHRASES) {
    out = out.split("{tournament}").join(TOURNAMENT_QUESTION_PHRASES[format]);
  } else if (format) {
    const short = format === "odi" ? "ODI" : format === "t20" ? "T20I" : format === "test" ? "Test" : format;
    out = out.split("{format} debut").join(`${short} debut`);
    out = out.split("{format} match").join(`${short} match`);
    const phrase = format === "odi" ? "ODIs" : format === "t20" ? "T20 Internationals" : format === "test" ? "Test cricket" : format;
    out = out.split("{format}").join(phrase);
  }
  if (country) {
    out = out.split("{country}").join(country);
    out = out.split("{country_name}").join(country);
    out = out.split("Pakistan/India").join(country);
  }
  if (playerName) out = out.split("{player_name}").join(playerName);
  return out;
}

function tournamentBowling(player: Player, format: string, field: "bowling_average" | "bowling_economy") {
  const value = (player as unknown as Record<string, unknown>)[`${format}_${field}`];
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}

function totalMatches(player: Player) {
  let sum = 0;
  let found = false;
  for (const stats of [player.odi, player.t20, player.test]) {
    if (typeof stats.matches === "number") {
      sum += stats.matches;
      found = true;
    }
  }
  return found ? sum : null;
}

function earliestDebut(player: Player) {
  return playerDebutYear(player, "");
}

type CompareSpec = {
  lowerWins: boolean;
  value: (player: Player, format: string, country: string) => number | null;
  country?: "versus" | "in" | "named";
};

function compareSpec(title: string): CompareSpec | null {
  const text = title.toLowerCase();
  if (text.includes("dismissed") && text.includes("more times than {player b}")) return null;
  if (text.includes("batted at number")) return null;
  if (text.includes("played more matches in {tournament}") || text.includes("hit more sixes in {tournament}")) return null;
  if (text.includes("international matches in total")) {
    return { lowerWins: false, value: (player) => totalMatches(player) };
  }
  if (text.includes("international debut before")) {
    return { lowerWins: true, value: (player) => earliestDebut(player) };
  }
  if (text.includes("is older")) return { lowerWins: true, value: (player) => playerBirthValue(player) };
  if (text.includes("is younger")) return { lowerWins: false, value: (player) => playerBirthValue(player) };
  if (text.includes("debut before") && title.includes("{Player B}")) {
    return { lowerWins: true, value: (player, format) => playerDebutYear(player, format) };
  }
  if (text.includes("younger than {player b}") && text.includes("debut")) {
    return {
      lowerWins: true,
      value: (player, format) => playerStatValue(player, format, "", METRIC.debutAge),
    };
  }
  if (text.includes("tournament titles")) return { lowerWins: false, value: (player) => playerStatValue(player, "", "", METRIC.tournamentsWon) };
  if (text.includes("balls in test")) return { lowerWins: false, value: (player) => playerStatValue(player, "test", "", METRIC.ballsPlayedTest) };
  if (text.includes("at home in tests") && text.includes("batting average")) {
    return { lowerWins: false, value: (player) => playerStatValue(player, "test", "", METRIC.battingAvgHomeTest) };
  }
  if (text.includes("away from home")) return { lowerWins: false, value: (player) => playerStatValue(player, "test", "", METRIC.battingAvgAway) };
  if (text.includes("bowling average in {tournament}")) {
    return { lowerWins: true, value: (player, format) => tournamentBowling(player, format, "bowling_average") };
  }
  if (text.includes("economy rate in {tournament}")) {
    return { lowerWins: true, value: (player, format) => tournamentBowling(player, format, "bowling_economy") };
  }

  const lower = text.includes("lower") || text.includes("worse");
  let metric = "";
  let country: CompareSpec["country"];
  if (text.includes("batting average") && text.includes("in {country}") && text.includes("test")) {
    metric = METRIC.battingAvgInCountry;
    country = "in";
  } else if (text.includes("hundreds in test matches played in")) {
    metric = METRIC.hundredsInCountryTest;
    country = "in";
  } else if (text.includes("wickets in test matches played in")) {
    metric = METRIC.wicketsInCountry;
    country = "in";
  } else if (text.includes("against {country_name}") && text.includes("batting average")) {
    metric = METRIC.battingAvgVsCountry;
    country = "versus";
  } else if (text.includes("centuries against {country}") || text.includes("hundreds against {country}")) {
    metric = METRIC.hundredsVsCountry;
    country = "versus";
  } else if (text.includes("fifties against {country}")) {
    metric = "fifties_vs_country";
    country = "versus";
  } else if (text.includes("strike rate against {country}")) {
    metric = METRIC.battingSrVsCountryT20;
    country = "versus";
  } else if (text.includes("wickets against {country}")) {
    metric = METRIC.wicketsVsCountry;
    country = "versus";
  } else if (title.includes("{tournament}")) {
    if (text.includes("player of the match")) metric = METRIC.tournamentPlayerOfMatch;
    else if (text.includes("wicket")) metric = METRIC.tournamentWickets;
    else if (text.includes("strike rate")) metric = METRIC.tournamentStrikeRate;
    else if (text.includes("average")) metric = METRIC.tournamentBattingAverage;
    else if (text.includes("50")) metric = METRIC.tournamentFifties;
    else if (text.includes("centur") || text.includes("hundred")) metric = METRIC.tournamentHundreds;
    else if (text.includes("score")) metric = METRIC.tournamentHighestScore;
  } else if (text.includes("bowling strike")) metric = METRIC.bowlingStrikeRate;
  else if (text.includes("economy")) metric = METRIC.bowlingEconomy;
  else if (text.includes("bowling average")) metric = METRIC.bowlingAverage;
  else if (text.includes("five-wicket")) metric = METRIC.wicketHauls;
  else if (text.includes("wicket")) metric = METRIC.wickets;
  else if (text.includes("player of the match") || text.includes("man of the match")) metric = METRIC.manOfTheMatch;
  else if (text.includes("batting average")) metric = lower ? METRIC.battingAvgMin : METRIC.battingAvgMax;
  else if (text.includes("strike rate")) metric = lower ? METRIC.battingSrMin : METRIC.battingSrMax;
  else if (text.includes("centur") || text.includes("hundred")) metric = METRIC.hundreds;
  else if (text.includes("fift")) metric = METRIC.fifties;
  else if (text.includes("six")) metric = METRIC.sixes;
  else if (text.includes("score")) metric = METRIC.highestScore;
  else if (text.includes("runs")) metric = METRIC.runs;
  else if (text.includes("matches")) metric = METRIC.matches;

  if (!metric || metric === "fifties_vs_country") return null;
  const bowlingBetter = metric === METRIC.bowlingAverage || metric === METRIC.bowlingStrikeRate || metric === METRIC.bowlingEconomy;
  return {
    lowerWins: lower || bowlingBetter,
    country,
    value: (player, format, place) => playerStatValue(player, format, place, metric),
  };
}

function countriesFor(kind: CompareSpec["country"], player: Player) {
  if (kind === "versus") return NAMED_OPPONENTS.filter((name) => name.toLowerCase() !== player.country.trim().toLowerCase());
  if (kind === "in") return COUNTRY_OPTIONS;
  return [""];
}

function buildComparison(question: Question, players: Player[], side: ForSide): BuiltForStatement | null {
  const spec = compareSpec(question.title);
  if (!spec) return null;
  const pool = poolFor(question, players);
  for (const format of shuffle(formatsFor(question.title))) {
    for (const left of shuffle(pool).slice(0, 40)) {
      for (const country of shuffle(countriesFor(spec.country, left))) {
        const leftValue = spec.value(left, format, country);
        if (leftValue == null) continue;
        const rivals = shuffle(pool.filter((player) => player.id !== left.id)).slice(0, 30);
        for (const right of rivals) {
          const rightValue = spec.value(right, format, country);
          if (rightValue == null || rightValue === leftValue) continue;
          const leftWins = spec.lowerWins ? leftValue < rightValue : leftValue > rightValue;
          const playerA = side === "real" ? (leftWins ? left : right) : leftWins ? right : left;
          const playerB = playerA.id === left.id ? right : left;
          const playerAValue = playerA.id === left.id ? leftValue : rightValue;
          const playerBValue = playerB.id === left.id ? leftValue : rightValue;
          const title = fill(fillKnown(question.title, format, country, ""), {
            "{Player A}": playerA.name,
            "{Player B}": playerB.name,
          });
          const statA = compareAnswer(playerA, playerAValue, question.title);
          const statB = compareAnswer(playerB, playerBValue, question.title);
          const answer = `${playerA.name}: ${statA}; ${playerB.name}: ${statB}`;
          return {
            title,
            side,
            answer,
            format,
            country,
            playerName: "",
            values: {
              "{Player A}": playerA.name,
              "{Player B}": playerB.name,
              "{stat_a}": statA,
              "{stat_b}": statB,
              "{answer}": answer,
            },
          };
        }
      }
    }
  }
  return null;
}

function alteredNumber(metric: string, value: number) {
  const decimals = metric.includes("average") || metric.includes("strike") || metric.includes("economy") || value !== Math.trunc(value);
  const step = decimals ? Math.max(1.5, Math.abs(value) * 0.12) : Math.max(1, Math.round(Math.abs(value) * 0.15) || 1);
  const direction = Math.random() < 0.5 ? -1 : 1;
  let next = decimals ? Math.round((value + direction * step) * 100) / 100 : Math.round(value + direction * step);
  if (next === value || next < 0) next = decimals ? Math.round((value + step) * 100) / 100 : Math.round(value + step);
  if (next === value) next = value + 1;
  return next;
}

function statMetric(title: string) {
  const text = title.toLowerCase();
  if (text.includes("best bowling figures")) return "figures";
  if (text.includes("centuries") && text.includes("against {team}")) return METRIC.mostHundredsAgainst;
  if (text.includes("dismissed") && text.includes("{bowler_name}")) return METRIC.mostDismissalsBowler;
  if (text.includes("dismissed {batter_name}")) return METRIC.mostDismissedBatter;
  if (text.includes("batted most frequently")) return METRIC.battingPosition;
  if (text.includes("debut against")) return METRIC.debutTeam;
  if (text.includes("debut in {year}")) return METRIC.debutMin;
  if (text.includes("final {format} match in {year}") || text.includes("last {format} match in")) return METRIC.lastMatchYear;
  if (text.includes("last {format} match against")) return METRIC.lastMatchTeam;
  if (text.includes("years old")) return METRIC.debutAge;
  if (text.includes("hundreds vs") && text.includes("test")) return METRIC.hundredsVsCountryTest;
  if (text.includes("hundreds vs") && text.includes("odi")) return METRIC.hundredsVsCountryOdi;
  if (text.includes("batting average vs")) return METRIC.battingAvgVsCountry;
  if (text.includes("played in {country}")) return METRIC.battingAvgInCountry;
  if (title.includes("{tournament}")) {
    if (text.includes("player of the match")) return METRIC.tournamentPlayerOfMatch;
    if (text.includes("50")) return METRIC.tournamentFifties;
    if (text.includes("hundred")) return METRIC.tournamentHundreds;
    if (text.includes("score")) return METRIC.tournamentHighestScore;
  }
  if (text.includes("tournament titles")) return METRIC.tournamentsWon;
  if (text.includes("player of the match")) return METRIC.manOfTheMatch;
  if (text.includes("bowling economy")) return METRIC.bowlingEconomy;
  if (text.includes("bowling strike")) return METRIC.bowlingStrikeRate;
  if (text.includes("bowling average")) return METRIC.bowlingAverage;
  if (text.includes("five-wicket")) return METRIC.wicketHauls;
  if (text.includes("wickets against")) return METRIC.wicketsVsCountry;
  if (text.includes("wickets")) return METRIC.wickets;
  if (text.includes("batting strike")) return METRIC.battingSrMax;
  if (text.includes("batting average")) return METRIC.battingAvgMax;
  if (text.includes("highest")) return METRIC.highestScore;
  if (text.includes("centur")) return METRIC.hundreds;
  if (text.includes("fift")) return METRIC.fifties;
  if (text.includes("sixes")) return METRIC.sixes;
  if (text.includes("runs")) return METRIC.runs;
  if (text.includes("matches")) return METRIC.matches;
  return "";
}

function textStat(player: Player, format: string, metric: string) {
  if (metric === "figures") {
    const stats = format === "t20" ? player.t20 : format === "test" ? player.test : player.odi;
    return stats.best_bowling_figures?.trim() || "";
  }
  return playerStatText(player, format, metric);
}

function fakeText(actual: string, choices: string[]) {
  const options = shuffle(choices.filter((item) => item && item.toLowerCase() !== actual.toLowerCase()));
  return options[0] ?? "";
}

function statAnswer(metric: string, value: number) {
  if (metric === METRIC.debutMin || metric === METRIC.lastMatchYear || metric === METRIC.debutAge) {
    return String(Math.round(value));
  }
  return formatPlayerStatAnswer(metric, value);
}

function compareAnswer(player: Player, value: number, title: string) {
  const text = title.toLowerCase();
  if (text.includes("is older") || text.includes("is younger")) {
    return player.date_of_birth?.slice(0, 10) || formatQuizNumber(value);
  }
  return formatQuizNumber(value);
}

function singularStat(title: string, value: string) {
  if (Math.round(Number(value)) !== 1) return title;
  return title
    .replace(/\bmatches\b/, "match")
    .replace(/\bcenturies\b/, "century")
    .replace(/\bhundreds\b/, "hundred")
    .replace(/\bfifties\b/, "fifty")
    .replace(/\bsixes\b/, "six")
    .replace(/\bwickets\b/, "wicket")
    .replace(/\bawards\b/, "award")
    .replace(/\bhauls\b/, "haul")
    .replace(/\btitles\b/, "title")
    .replace(/\bruns\b/, "run");
}

export function fillAnswerStatement(template: string, built: BuiltForStatement) {
  const trimmed = template.trim();
  if (!trimmed) return built.answer;
  const filled = fill(fillKnown(trimmed, built.format, built.country, built.playerName), {
    ...built.values,
    "{answer}": built.answer,
  });
  return singularStat(filled, built.values["{number}"] ?? "");
}

function tournamentValues(template: string, parts: RegExpMatchArray, real: string) {
  const values: Record<string, string> = { "{answer}": real };
  const tournament = parts[parts.length - 1] ?? "";
  if (template.includes("{tournament_name}")) values["{tournament_name}"] = tournament;
  if (template.includes("{team}")) values["{team}"] = real;
  if (template.includes("{player_name}")) values["{player_name}"] = real;
  if (template.includes("{country}")) values["{country}"] = real;
  if (template.includes("{stadium}")) values["{stadium}"] = real;
  if (template.includes("{number}")) values["{number}"] = real.match(/won by (.+)$/i)?.[1] ?? real;
  if (template.includes("{Team A}") || template.includes("{Team B}")) {
    if (template.includes("faced {Team B}")) {
      values["{Team A}"] = parts[1] ?? "";
      values["{Team B}"] = real;
    } else if (template.includes("won the match between")) {
      values["{Team A}"] = real;
      values["{Team B}"] = real === parts[1] ? (parts[2] ?? "") : (parts[1] ?? "");
    } else {
      values["{Team A}"] = parts[1] ?? "";
      values["{Team B}"] = parts[2] ?? "";
    }
  }
  return values;
}

function buildNamedStat(question: Question, players: Player[], side: ForSide): BuiltForStatement | null {
  const metric = statMetric(question.title);
  if (!metric) return null;
  const pool = poolFor(question, players);
  const textMetric = [METRIC.mostHundredsAgainst, METRIC.mostDismissalsBowler, METRIC.mostDismissedBatter, METRIC.debutTeam, METRIC.lastMatchTeam, "figures"].includes(metric);
  for (const format of shuffle(formatsFor(question.title))) {
    for (const player of shuffle(pool).slice(0, 50)) {
      const countries =
        metric === METRIC.battingAvgInCountry
          ? COUNTRY_OPTIONS
          : metric === METRIC.battingAvgVsCountry || metric === METRIC.hundredsVsCountryTest || metric === METRIC.hundredsVsCountryOdi || metric === METRIC.wicketsVsCountry
            ? NAMED_OPPONENTS.filter((name) => name.toLowerCase() !== player.country.trim().toLowerCase())
            : [""];
      for (const country of shuffle(countries)) {
        const base = fillKnown(question.title, format, country, player.name);

        if (textMetric || metric === METRIC.battingPosition) {
          const actual = metric === METRIC.battingPosition ? String(playerStatValue(player, format, "", metric) ?? "") : textStat(player, format, metric);
          if (!actual) continue;
          let shown = actual;
          if (side === "fake") {
            if (metric === METRIC.battingPosition) {
              const position = Number(actual);
              shown = String(position === 7 ? 3 : position + 2);
            } else if (metric === "figures") {
              shown = fakeText(actual, pool.map((item) => textStat(item, format, "figures")).filter(Boolean));
            } else if (metric === METRIC.mostDismissalsBowler || metric === METRIC.mostDismissedBatter) {
              shown = fakeText(actual, players.map((item) => item.name));
            } else {
              shown = fakeText(actual, TEAMS.filter((team) => team.toLowerCase() !== player.country.trim().toLowerCase()));
            }
          }
          if (!shown || (side === "fake" && shown.toLowerCase() === actual.toLowerCase())) continue;
          return {
            side,
            answer: actual,
            format,
            country,
            playerName: player.name,
            values: {
              "{player_name}": player.name,
              "{team}": actual,
              "{bowler_name}": actual,
              "{batter_name}": actual,
              "{position}": actual,
              "{figures}": actual,
              "{answer}": actual,
            },
            title: fill(base, {
              "{team}": shown,
              "{bowler_name}": shown,
              "{batter_name}": shown,
              "{position}": shown,
              "{figures}": shown,
            }),
          };
        }

        const value = playerStatValue(player, format, country, metric);
        if (value == null) continue;
        if ((metric === METRIC.hundreds || metric === METRIC.tournamentHundreds) && value <= 0 && side === "real") continue;
        const shown = side === "real" ? value : alteredNumber(metric, value);
        if (side === "fake" && shown === value) continue;
        const year = metric === METRIC.debutMin || metric === METRIC.lastMatchYear ? String(Math.round(shown)) : "";
        const age = metric === METRIC.debutAge ? String(Math.round(shown)) : "";
        const number = metric === METRIC.debutMin || metric === METRIC.lastMatchYear || metric === METRIC.debutAge ? "" : formatPlayerStatAnswer(metric, shown);
        let title = fill(base, {
          "{number}": number || formatQuizNumber(shown),
          "{year}": year,
          "{age}": age,
        });
        if (Math.round(shown) === 1) {
          title = title
            .replace(/\bmatches\b/, "match")
            .replace(/\bcenturies\b/, "century")
            .replace(/\bhundreds\b/, "hundred")
            .replace(/\bfifties\b/, "fifty")
            .replace(/\bsixes\b/, "six")
            .replace(/\bwickets\b/, "wicket")
            .replace(/\bawards\b/, "award")
            .replace(/\bhauls\b/, "haul")
            .replace(/\btitles\b/, "title")
            .replace(/\bruns\b/, "run");
        }
        const real = statAnswer(metric, value);
        return {
          side,
          title,
          answer: real,
          format,
          country,
          playerName: player.name,
          values: {
            "{player_name}": player.name,
            "{number}": real,
            "{year}": metric === METRIC.debutMin || metric === METRIC.lastMatchYear ? real : "",
            "{age}": metric === METRIC.debutAge ? real : "",
            "{answer}": real,
          },
        };
      }
    }
  }
  return null;
}

function buildSpecial(question: Question, players: Player[], side: ForSide): BuiltForStatement | null {
  const text = question.title.toLowerCase();
  const pool = poolFor(question, players);

  if (text.includes("captained his country")) {
    const wantCaptain = side === "real";
    const player = shuffle(pool).find((item) => item.captained_international === wantCaptain);
    if (!player) return null;
    const answer = player.captained_international ? "Yes" : "No";
    return {
      side,
      title: question.title.split("{Player A}").join(player.name),
      answer,
      format: "",
      country: "",
      playerName: player.name,
      values: { "{Player A}": player.name, "{answer}": answer },
    };
  }

  if (text.includes("dismissed him more times than any other bowler")) {
    const batters = players.filter((player) => BATTER_ROLES.includes(player.role.trim().toLowerCase()) && player.most_dismissals_against_bowler.trim());
    const batter = shuffle(batters)[0];
    if (!batter) return null;
    const actual = batter.most_dismissals_against_bowler.trim();
    const bowler = side === "real" ? actual : fakeText(actual, players.filter((player) => BOWLER_ROLES.includes(player.role.trim().toLowerCase())).map((player) => player.name));
    if (!bowler) return null;
    return {
      side,
      title: fill(question.title, { "{batter_name}": batter.name, "{bowler_name}": bowler }),
      answer: actual,
      format: "",
      country: "",
      playerName: "",
      values: { "{batter_name}": batter.name, "{bowler_name}": actual, "{answer}": actual },
    };
  }

  if (text.includes("same year as")) {
    for (const subject of shuffle(pool).slice(0, 40)) {
      const year = playerDebutYear(subject, "odi");
      if (year == null) continue;
      const match = shuffle(pool).find((player) => player.id !== subject.id && playerDebutYear(player, "odi") === year);
      const other = shuffle(pool).find((player) => player.id !== subject.id && playerDebutYear(player, "odi") != null && playerDebutYear(player, "odi") !== year);
      const playerA = side === "real" ? match : other;
      if (!playerA) continue;
      const otherYear = playerDebutYear(playerA, "odi");
      if (otherYear == null) continue;
      const answer = `${subject.name}: ${year}; ${playerA.name}: ${otherYear}`;
      return {
        side,
        title: fill(question.title, { "{Player A}": playerA.name, "{player_name}": subject.name, "{year}": String(year) }),
        answer,
        format: "odi",
        country: "",
        playerName: subject.name,
        values: {
          "{Player A}": playerA.name,
          "{player_name}": subject.name,
          "{year}": String(year),
          "{stat_a}": String(otherYear),
          "{stat_b}": String(year),
          "{answer}": answer,
        },
      };
    }
    return null;
  }

  if (text.includes("debut after {player_name}") || text.includes("debut before {player_name}")) {
    const after = text.includes("debut after");
    for (const format of shuffle(formatsFor(question.title))) {
      for (const subject of shuffle(pool).slice(0, 30)) {
        const year = playerDebutYear(subject, format);
        if (year == null) continue;
        const rival = shuffle(pool).find((player) => {
          if (player.id === subject.id) return false;
          const other = playerDebutYear(player, format);
          if (other == null || other === year) return false;
          const subjectIsAfter = other > year;
          return side === "real" ? (after ? subjectIsAfter : !subjectIsAfter) : after ? !subjectIsAfter : subjectIsAfter;
        });
        if (!rival) continue;
        const rivalYear = playerDebutYear(rival, format);
        if (rivalYear == null) continue;
        const answer = `${subject.name}: ${year}; ${rival.name}: ${rivalYear}`;
        return {
          side,
          title: fill(fillKnown(question.title, format, "", subject.name), {
            "{Player A}": rival.name,
          }),
          answer,
          format,
          country: "",
          playerName: subject.name,
          values: {
            "{Player A}": rival.name,
            "{player_name}": subject.name,
            "{stat_a}": String(rivalYear),
            "{stat_b}": String(year),
            "{answer}": answer,
          },
        };
      }
    }
    return null;
  }

  if (text.includes("{player a}") && text.includes("debut against {team}")) {
    for (const format of shuffle(formatsFor(question.title))) {
      const player = shuffle(pool).find((item) => playerStatText(item, format, METRIC.debutTeam));
      if (!player) continue;
      const actual = playerStatText(player, format, METRIC.debutTeam);
      const team = side === "real" ? actual : fakeText(actual, TEAMS.filter((name) => name.toLowerCase() !== player.country.trim().toLowerCase()));
      if (!team) continue;
      return {
        side,
        title: fill(fillKnown(question.title, format, "", ""), { "{Player A}": player.name, "{team}": team }),
        answer: actual,
        format,
        country: "",
        playerName: player.name,
        values: { "{Player A}": player.name, "{player_name}": player.name, "{team}": actual, "{answer}": actual },
      };
    }
    return null;
  }

  if (text.includes("{player a}") && text.includes("debut in {year}")) {
    for (const format of shuffle(formatsFor(question.title))) {
      const player = shuffle(pool).find((item) => playerDebutYear(item, format) != null);
      if (!player) continue;
      const year = playerDebutYear(player, format) as number;
      const shown = side === "real" ? year : year + (Math.random() < 0.5 ? -2 : 2);
      return {
        side,
        title: fill(fillKnown(question.title, format, "", ""), { "{Player A}": player.name, "{year}": String(shown) }),
        answer: String(year),
        format,
        country: "",
        playerName: player.name,
        values: { "{Player A}": player.name, "{player_name}": player.name, "{year}": String(year), "{answer}": String(year) },
      };
    }
  }

  return null;
}

function answerOptions(answer: TournamentQuizAnswer) {
  return [answer.option1, answer.option2, answer.option3, answer.option4].map((value) => value.trim()).filter(Boolean);
}

function correctAnswer(answer: TournamentQuizAnswer) {
  return answerOptions(answer)[answer.correctOption - 1] ?? "";
}

function wrongAnswers(answer: TournamentQuizAnswer) {
  const correct = correctAnswer(answer).toLowerCase();
  return answerOptions(answer).filter((value) => value.toLowerCase() !== correct && !/^none of the above$/i.test(value) && !/^match (drawn|tied)$/i.test(value));
}

function usableAnswer(answer: TournamentQuizAnswer) {
  const correct = correctAnswer(answer);
  return Boolean(correct) && !/^none of the above$/i.test(correct);
}

type TournamentRule = {
  test: (title: string) => boolean;
  match: RegExp;
  build: (parts: RegExpMatchArray, answer: TournamentQuizAnswer, shown: string) => string | null;
};

const TOURNAMENT_RULES: TournamentRule[] = [
  { test: (title) => title.startsWith("{team} won the {tournament_name}"), match: /^Which team won the (.+)\?$/i, build: (_p, _a, shown) => `${shown} won the ${_p[1]}.` },
  { test: (title) => title.includes("runner-up"), match: /^Which team was the runner-up in the (.+)\?$/i, build: (parts, _a, shown) => `${shown} was the runner-up in the ${parts[1]}.` },
  { test: (title) => title.includes("leading run-scorer in the {tournament_name}"), match: /^Who was the leading run[- ]scorer in the (.+)\?$/i, build: (parts, _a, shown) => `${shown} was the leading run-scorer in the ${parts[1]}.` },
  { test: (title) => title.includes("leading wicket-taker in the {tournament_name}"), match: /^Who was the leading wicket-taker in the (.+)\?$/i, build: (parts, _a, shown) => `${shown} was the leading wicket-taker in the ${parts[1]}.` },
  { test: (title) => title.includes("highest team total"), match: /^Which team recorded the highest team total in the (.+)\?$/i, build: (parts, _a, shown) => `${shown} recorded the highest team total in the ${parts[1]}.` },
  { test: (title) => title.includes("Player of the Tournament"), match: /^Who was the Player of the Tournament in the (.+)\?$/i, build: (parts, _a, shown) => `${shown} was the Player of the Tournament in the ${parts[1]}.` },
  { test: (title) => title.includes("remained unbeaten"), match: /^Which team remained unbeaten throughout the (.+)\?$/i, build: (parts, _a, shown) => `${shown} remained unbeaten throughout the ${parts[1]}.` },
  { test: (title) => title.includes("hosted by"), match: /^Which country hosted the (.+)\?$/i, build: (parts, _a, shown) => `The ${parts[1]} was hosted by ${shown}.` },
  { test: (title) => title.includes("final was played at"), match: /^At which stadium was the (.+) final played\?$/i, build: (parts, _a, shown) => `The ${parts[1]} final was played at ${shown}.` },
  { test: (title) => title.includes("most sixes in the {tournament_name}"), match: /^Who hit the most sixes in the (.+)\?$/i, build: (parts, _a, shown) => `${shown} hit the most sixes in the ${parts[1]}.` },
  { test: (title) => title.includes("highest individual score in the {tournament_name}"), match: /^Who scored the highest individual score in the (.+)\?$/i, build: (parts, _a, shown) => `${shown} scored the highest individual score in the ${parts[1]}.` },
  { test: (title) => title.includes("most hundreds in the {tournament_name}"), match: /^Who scored the most hundreds in the (.+)\?$/i, build: (parts, _a, shown) => `${shown} scored the most hundreds in the ${parts[1]}.` },
  { test: (title) => title.includes("teams participated"), match: /^How many teams participated in the (.+)\?$/i, build: (parts, _a, shown) => `${shown} teams participated in the ${parts[1]}.` },
  { test: (title) => title.includes("was not a semifinalist"), match: /^Which of these teams was not a semifinalist in the (.+)\?$/i, build: (parts, _a, shown) => `${shown} was not a semifinalist in the ${parts[1]}.` },
  { test: (title) => title.includes("faced {Team B} in the semifinal"), match: /^Which team did (.+) face in the semifinal of the (.+)\?$/i, build: (parts, _a, shown) => `${parts[1]} faced ${shown} in the semifinal of the ${parts[2]}.` },
  { test: (title) => title.includes("semifinal of the {tournament_name}") && title.includes("Player of the Match"), match: /^Who was the Player of the Match in the (.+) vs (.+) semifinal of the (.+)\?$/i, build: (parts, _a, shown) => `${shown} was the Player of the Match in the ${parts[1]} vs ${parts[2]} semifinal of the ${parts[3]}.` },
  { test: (title) => title.includes("highest run-scorer in the {tournament_name} final"), match: /^Who was the highest run-scorer in the (.+) final\?$/i, build: (parts, _a, shown) => `${shown} was the highest run-scorer in the ${parts[1]} final.` },
  { test: (title) => title.includes("winning runs"), match: /^Who hit the winning runs in the (.+) final\?$/i, build: (parts, _a, shown) => `${shown} hit the winning runs in the ${parts[1]} final.` },
  { test: (title) => title.includes("Player of the Match in the {tournament_name} final"), match: /^Who was named Player of the Match in the (.+) final\?$/i, build: (parts, _a, shown) => `${shown} was named Player of the Match in the ${parts[1]} final.` },
  {
    test: (title) => title.includes("final by {number}"),
    match: /^By how many runs \/ wickets did (.+) win the (.+) final\?$/i,
    build: (parts, answer, shown) => {
      const margin = shown.match(/won by (.+)$/i)?.[1];
      if (!margin) return null;
      if (!shown.toLowerCase().startsWith(parts[1].toLowerCase()) && shown !== correctAnswer(answer)) return null;
      return `${parts[1]} won the ${parts[2]} final by ${margin}.`;
    },
  },
  { test: (title) => title.includes("captain"), match: /^Who was (.+)'s captain in the (.+)\?$/i, build: (parts, _a, shown) => `${shown} was ${parts[1]}'s captain in the ${parts[2]}.` },
  { test: (title) => title.includes("not part of"), match: /^Which of these players was not part of (.+)'s squad for the (.+)\?$/i, build: (parts, _a, shown) => `${shown} was not part of ${parts[1]}'s squad for the ${parts[2]}.` },
  { test: (title) => title.includes("leading run-scorer in the {tournament_name}") === false && title.includes("{Team A}'s leading run-scorer"), match: /^Who was (.+)'s leading run-scorer in the (.+)\?$/i, build: (parts, _a, shown) => `${shown} was ${parts[1]}'s leading run-scorer in the ${parts[2]}.` },
  { test: (title) => title.includes("{Team A}'s leading wicket-taker"), match: /^Who was (.+)'s leading wicket-taker in the (.+)\?$/i, build: (parts, _a, shown) => `${shown} was ${parts[1]}'s leading wicket-taker in the ${parts[2]}.` },
  { test: (title) => title.includes("wicketkeeper"), match: /^Who was (.+)'s wicketkeeper in the (.+)\?$/i, build: (parts, _a, shown) => `${shown} was ${parts[1]}'s wicketkeeper in the ${parts[2]}.` },
  {
    test: (title) => title.includes("won the match between"),
    match: /^Who won the match between (.+) and (.+) in the (.+)\?$/i,
    build: (parts, _a, shown) => {
      if (shown !== parts[1] && shown !== parts[2]) return null;
      return `${shown} won the match between ${parts[1]} and ${parts[2]} in the ${parts[3]}.`;
    },
  },
  { test: (title) => title.includes("Player of the Match in the {Team A} vs {Team B} match"), match: /^Who was the Player of the Match in the (.+) and (.+) match at the (.+)\?$/i, build: (parts, _a, shown) => `${shown} was the Player of the Match in the ${parts[1]} vs ${parts[2]} match at the ${parts[3]}.` },
  { test: (title) => title.includes("scored the most runs in the {Team A} vs {Team B} match"), match: /^Who scored the most runs in the (.+) and (.+) match at the (.+)\?$/i, build: (parts, _a, shown) => `${shown} scored the most runs in the ${parts[1]} vs ${parts[2]} match at the ${parts[3]}.` },
  { test: (title) => title.includes("took the most wickets in the {Team A} vs {Team B} match"), match: /^Who took the most wickets in the (.+) and (.+) match at the (.+)\?$/i, build: (parts, _a, shown) => `${shown} took the most wickets in the ${parts[1]} vs ${parts[2]} match at the ${parts[3]}.` },
];

function buildTournament(question: Question, answers: TournamentQuizAnswer[], side: ForSide): BuiltForStatement | null {
  const rule = TOURNAMENT_RULES.find((item) => item.test(question.title));
  if (!rule) return null;
  const matches = shuffle(answers.filter((answer) => answer.questionStatus === "active" && rule.match.test(answer.questionTitle)));
  for (const answer of matches) {
    const parts = answer.questionTitle.match(rule.match);
    if (!parts) continue;
    if (side === "real" && !usableAnswer(answer)) continue;
    const real = correctAnswer(answer);
    const shown = side === "real" ? real : shuffle(wrongAnswers(answer))[0];
    if (!shown || !real) continue;
    if (question.title.includes("most hundreds") && side === "real" && /^0\b/.test(shown)) continue;
    const title = rule.build(parts, answer, shown);
    if (!title) continue;
    return {
      title,
      side,
      answer: real,
      format: "",
      country: "",
      playerName: "",
      values: tournamentValues(question.use_answer_statement ? (question.answer_template ?? "") : "", parts, real),
    };
  }
  return null;
}

export function buildForStatement(
  question: Question,
  players: Player[],
  answers: TournamentQuizAnswer[],
  side: ForSide,
): BuiltForStatement | null {
  if (question.category_name.toLowerCase().includes("tournament") && !question.category_name.toLowerCase().includes("comparison")) {
    return buildTournament(question, answers, side);
  }
  return buildSpecial(question, players, side) ?? (question.title.includes("{Player A}") && question.title.includes("{Player B}") ? buildComparison(question, players, side) : buildNamedStat(question, players, side));
}

export function unusedSides(used: string[] | undefined): ForSide[] {
  const sides: ForSide[] = [];
  if (!used?.includes("real")) sides.push("real");
  if (!used?.includes("fake")) sides.push("fake");
  return sides;
}
