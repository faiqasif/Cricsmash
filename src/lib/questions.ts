import { api } from "@/lib/api";

export type QuestionType =
  | "player"
  | "general"
  | "tournament"
  | "image"
  | "recent_match"
  | "famous_match"
  | "guess_match"
  | "fake_or_real"
  | "for_template";
export type QuestionStatus = "active" | "inactive";

export type Category = {
  id: string;
  name: string;
  status: QuestionStatus;
  daily_question_limit: number;
};

export type CategoryListResponse = {
  items: Category[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
};

export type CategoryPayload = {
  name: string;
  daily_question_limit: number;
};

export const GENERAL_CATEGORY_NAME = "General Questions";
export const RECENT_MATCHES_CATEGORY_NAME = "Recent Matches";
export const FAMOUS_MATCHES_CATEGORY_NAME = "Famous Matches";
export const GUESS_MATCH_CATEGORY_NAME = "Guess the Match";

export const FOR_CATEGORY_NAMES = {
  general: "FoR General Questions",
  recent_match: "FoR Recent Matches",
  famous_match: "FoR Famous Matches",
} as const;

export type FakeOrRealSectionType = keyof typeof FOR_CATEGORY_NAMES;

export function fakeOrRealCategoryName(type: string) {
  return type in FOR_CATEGORY_NAMES ? FOR_CATEGORY_NAMES[type as FakeOrRealSectionType] : null;
}

export function isForTemplateCategory(name: string) {
  return name.trim().toLowerCase().startsWith("fake or real ");
}

export function forTemplateCategories(categories: Category[]) {
  return categories.filter((item) => isForTemplateCategory(item.name));
}

export const CHOICE_QUESTION_SECTIONS = {
  general: {
    type: "general",
    name: GENERAL_CATEGORY_NAME,
    path: "/questions/general",
    heading: "General Questions",
  },
  recent_match: {
    type: "recent_match",
    name: RECENT_MATCHES_CATEGORY_NAME,
    path: "/questions/recent",
    heading: "Recent Matches",
  },
  famous_match: {
    type: "famous_match",
    name: FAMOUS_MATCHES_CATEGORY_NAME,
    path: "/questions/famous",
    heading: "Famous Matches",
  },
  guess_match: {
    type: "guess_match",
    name: GUESS_MATCH_CATEGORY_NAME,
    path: "/questions/guess-match",
    heading: "Guess the Match",
  },
} as const;

export type ChoiceQuestionType = keyof typeof CHOICE_QUESTION_SECTIONS;

export function choiceQuestionSection(type: string) {
  return type in CHOICE_QUESTION_SECTIONS ? CHOICE_QUESTION_SECTIONS[type as ChoiceQuestionType] : null;
}

export function isQuizTournamentCategory(name: string) {
  const value = name.trim().toLowerCase().replace(/[\s-]+/g, "_");
  return value.startsWith("quiz_tournament") || value.startsWith("quiz_tournmant");
}

export function tournamentQuestionCategories(categories: Category[]) {
  return categories.filter((item) => isQuizTournamentCategory(item.name));
}

export const TOURNAMENT_NAME_TOKEN = "{tournament}";
export const FORMAT_NAME_TOKEN = "{format}";
export const COUNTRY_NAME_TOKEN = "{country}";
export const PLAYER_NAME_TOKEN = "{player_name}";
export const YEAR_NAME_TOKEN = "{year}";
export const NUMBER_NAME_TOKEN = "{number}";

export const FORMAT_QUESTION_PHRASES = {
  odi: "ODIs",
  t20: "T20 Internationals",
  test: "Test cricket",
} as const;

const FORMAT_SHORT_NAMES: Record<string, string> = { odi: "ODI", t20: "T20I", test: "Test" };

export const TOURNAMENT_QUESTION_PHRASES: Record<string, string> = {
  odi_wc: "the ODI World Cup",
  t20_wc: "the T20 World Cup",
  ct: "the Champions Trophy",
};

export const PLAYER_QUESTION_FORMATS = ["odi", "t20", "test"] as const;
export type PlayerQuestionFormat = (typeof PLAYER_QUESTION_FORMATS)[number];

export function insertTitleToken(title: string, token: string) {
  if (title.includes(token)) return title;
  const trimmed = title.trim();
  if (!trimmed) return token;
  if (trimmed.endsWith("?")) {
    return `${trimmed.slice(0, -1).trimEnd()} ${token}?`;
  }
  return `${trimmed} ${token}`;
}

export function fillTournamentTitle(title: string, tournamentName: string) {
  const name = tournamentName.trim() || "this tournament";
  return title.split(TOURNAMENT_NAME_TOKEN).join(name);
}

export function insertTournamentNameToken(title: string) {
  return insertTitleToken(title, TOURNAMENT_NAME_TOKEN);
}

export function fillPlayerQuestionTitle(
  title: string,
  options?: { format?: PlayerQuestionFormat | string; country?: string; playerName?: string; year?: number | string; number?: number | string },
) {
  let out = title;
  const format = options?.format;
  if (format && format in TOURNAMENT_QUESTION_PHRASES) {
    out = out.split(TOURNAMENT_NAME_TOKEN).join(TOURNAMENT_QUESTION_PHRASES[format]);
  } else if (format) {
    if (format in FORMAT_SHORT_NAMES) out = out.split(`${FORMAT_NAME_TOKEN} debut`).join(`${FORMAT_SHORT_NAMES[format]} debut`);
    const phrase =
      format in FORMAT_QUESTION_PHRASES
        ? FORMAT_QUESTION_PHRASES[format as PlayerQuestionFormat]
        : format;
    out = out.split(FORMAT_NAME_TOKEN).join(phrase);
  }
  const country = options?.country?.trim();
  if (country) {
    out = out.split(COUNTRY_NAME_TOKEN).join(country);
    out = out.split("{country_name}").join(country);
  }
  const playerName = options?.playerName?.trim();
  if (playerName) {
    out = out.split(PLAYER_NAME_TOKEN).join(playerName);
  }
  if (out.includes(YEAR_NAME_TOKEN) || out.includes("[year]")) {
    const year = String(options?.year ?? 2011);
    out = out.split(YEAR_NAME_TOKEN).join(year);
    out = out.split("[year]").join(year);
  }
  if (out.includes(NUMBER_NAME_TOKEN)) {
    out = out.split(NUMBER_NAME_TOKEN).join(String(options?.number ?? 50));
  }
  return out;
}

export function insertFormatToken(title: string) {
  return insertTitleToken(title, FORMAT_NAME_TOKEN);
}

export function insertCountryToken(title: string) {
  return insertTitleToken(title, COUNTRY_NAME_TOKEN);
}

export function insertPlayerNameToken(title: string) {
  return insertTitleToken(title, PLAYER_NAME_TOKEN);
}

export function insertYearToken(title: string) {
  return insertTitleToken(title, YEAR_NAME_TOKEN);
}

export async function fetchAllQuestions(params: {
  type: QuestionType;
  status?: QuestionStatus;
  tournamentId?: string;
}): Promise<Question[]> {
  const pageSize = 50;
  const search = new URLSearchParams({
    type: params.type,
    page: "1",
    page_size: String(pageSize),
  });
  if (params.status) search.set("status", params.status);
  if (params.tournamentId) search.set("tournament_id", params.tournamentId);
  const first = await api<QuestionListResponse>(`/api/v1/questions?${search.toString()}`);
  const items = [...first.items];
  for (let page = 2; page <= first.total_pages; page += 1) {
    search.set("page", String(page));
    const next = await api<QuestionListResponse>(`/api/v1/questions?${search.toString()}`);
    items.push(...next.items);
  }
  return items;
}

export async function fetchAllCategories(): Promise<Category[]> {
  const pageSize = 50;
  const first = await api<CategoryListResponse>(`/api/v1/categories?page=1&page_size=${pageSize}`);
  const items = [...first.items];
  for (let page = 2; page <= first.total_pages; page += 1) {
    const next = await api<CategoryListResponse>(`/api/v1/categories?page=${page}&page_size=${pageSize}`);
    items.push(...next.items);
  }
  return items.sort((a, b) => a.name.localeCompare(b.name));
}

export type Question = {
  id: string;
  type: QuestionType;
  title: string;
  category_id: string;
  category_name: string;
  status: QuestionStatus;
  tournament_id?: string | null;
  image_url: string | null;
  option_1: string | null;
  option_2: string | null;
  option_3: string | null;
  option_4: string | null;
  correct_option: number | null;
  used: boolean;
  last_used_on: string | null;
  used_formats?: string[];
  metric?: string;
  player_countries?: string[];
  answer_template?: string;
  use_answer_statement?: boolean;
  created_at: string;
  updated_at: string;
};

export type QuestionListResponse = {
  items: Question[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
};

export type QuestionPayload = {
  type: QuestionType;
  title: string;
  category_id: string;
  status: QuestionStatus;
  image_url?: string | null;
  option_1?: string;
  option_2?: string;
  option_3?: string;
  option_4?: string;
  correct_option?: number;
  player_countries?: string[];
  answer_template?: string;
  use_answer_statement?: boolean;
};
