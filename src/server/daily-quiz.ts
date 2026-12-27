import { deleteDocument, getDocument, listDocuments, queryDocuments, setDocument } from "@/lib/firebase";
import type { DailyQuiz, DailyQuizAnswer, DailyQuizItem, DailyQuizListResponse, DailyQuizPlayer, DailyQuizStatus } from "@/lib/daily-quiz";
import { allQuestions, getCategory, saveQuestionUsage } from "@/server/catalog";
import { CatalogInputError, CatalogNotFoundError } from "@/server/catalog";
import type { Question } from "@/lib/questions";
import { isChoiceQuestion } from "@/lib/question-types";
import type { Player } from "@/lib/players";
import { getPlayer, listActivePlayers, listAllPlayers } from "@/server/players";
import { correctPlayerIndexes, FIXED_ANSWER_METRICS, formatOptionStat, playerStatValue } from "@/server/quiz-metrics";
import { pickPlayerCategory, pickTournamentCategory, type FormatUses, type TournamentQuizAnswer } from "@/server/quiz-slots";
import { listTournamentQuizAnswers, saveTournamentAnswerDates } from "@/server/tournaments";

const COLLECTION = "dailyQuizzes";
const STATUSES = ["pending", "active", "past"] as const;

type StoredItem = DailyQuizItem & { question_id: string };

type StoredQuiz = {
  quiz_date: string;
  status: DailyQuizStatus;
  times_played: number;
  items: StoredItem[];
  created_at: string;
  updated_at: string;
};

function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

function defaultStatus(quizDate: string, today = todayUTC()): DailyQuizStatus {
  if (quizDate > today) return "pending";
  if (quizDate < today) return "past";
  return "active";
}

function dateKey(value: string) {
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) throw new CatalogInputError("Choose a valid date");
  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
    throw new CatalogInputError("Choose a valid date");
  }
  return trimmed;
}

function asRecord(value: unknown, message: string) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new CatalogInputError(message);
  return value as Record<string, unknown>;
}

function readOptions(value: unknown): DailyQuizPlayer[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    return [
      {
        player_id: typeof row.player_id === "string" ? row.player_id : "",
        name: typeof row.name === "string" ? row.name : "",
        country: typeof row.country === "string" ? row.country : "",
        photo_url: typeof row.photo_url === "string" ? row.photo_url : null,
        value: typeof row.value === "string" ? row.value : undefined,
        correct: row.correct === true,
        option: typeof row.option === "number" ? row.option : undefined,
      },
    ];
  });
}

function readItem(value: unknown): StoredItem | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const id = typeof row.id === "string" ? row.id : "";
  if (!id) return null;
  const kind = row.kind === "general" || row.kind === "tournament" || row.kind === "player_stat" ? row.kind : undefined;
  return {
    id,
    question_id: typeof row.question_id === "string" ? row.question_id : "",
    title: typeof row.title === "string" ? row.title : "",
    format: typeof row.format === "string" ? row.format : "",
    metric: typeof row.metric === "string" ? row.metric : undefined,
    kind,
    category_name: typeof row.category_name === "string" ? row.category_name : undefined,
    country: typeof row.country === "string" ? row.country : "",
    options: readOptions(row.options),
  };
}

function readQuiz(id: string, data: Record<string, unknown>): StoredQuiz & { id: string } {
  const status = STATUSES.includes(data.status as DailyQuizStatus) ? (data.status as DailyQuizStatus) : "pending";
  const items = Array.isArray(data.items) ? data.items.flatMap((item) => {
    const parsed = readItem(item);
    return parsed ? [parsed] : [];
  }) : [];
  return {
    id,
    quiz_date: typeof data.quiz_date === "string" ? data.quiz_date : "",
    status,
    times_played: typeof data.times_played === "number" ? data.times_played : 0,
    items,
    created_at: typeof data.created_at === "string" ? data.created_at : "",
    updated_at: typeof data.updated_at === "string" ? data.updated_at : "",
  };
}

function toQuiz(quiz: StoredQuiz & { id: string }, categories?: { category_id: string; count: number }[]): DailyQuiz {
  return {
    id: quiz.id,
    quiz_date: quiz.quiz_date,
    status: quiz.status,
    times_played: quiz.times_played,
    items: quiz.items.map(({ question_id: _questionId, ...item }) => item),
    ...(categories ? { categories } : {}),
  };
}

function categoriesFromItems(items: StoredItem[], questions: Question[]) {
  const byId = new Map(questions.map((question) => [question.id, question.category_id]));
  const counts = new Map<string, number>();
  const order: string[] = [];
  for (const item of items) {
    const categoryId = item.question_id ? byId.get(item.question_id) : "";
    if (!categoryId) continue;
    if (!counts.has(categoryId)) order.push(categoryId);
    counts.set(categoryId, (counts.get(categoryId) ?? 0) + 1);
  }
  return order.map((categoryId) => ({ category_id: categoryId, count: counts.get(categoryId) ?? 0 }));
}

function storedBody(quiz: StoredQuiz & { id: string }): StoredQuiz {
  const { id: _id, ...data } = quiz;
  return data;
}

async function allQuizzes() {
  const docs = await listDocuments(COLLECTION);
  return docs.map((item) => readQuiz(item.id, item.data));
}

async function refreshPast(quiz: StoredQuiz & { id: string }) {
  const desired = defaultStatus(quiz.quiz_date);
  if (quiz.status === "active" && desired === "past") {
    quiz.status = "past";
    quiz.updated_at = new Date().toISOString();
    await setDocument(COLLECTION, quiz.id, storedBody(quiz));
  }
  return quiz;
}

export async function listDailyQuizzes(input: {
  status: string;
  from: string;
  to: string;
  page: number;
  pageSize: number;
}): Promise<DailyQuizListResponse> {
  if (input.status && !STATUSES.includes(input.status as DailyQuizStatus)) throw new CatalogInputError("Invalid status");
  const page = Number.isFinite(input.page) && input.page > 0 ? Math.floor(input.page) : 1;
  const pageSize = Number.isFinite(input.pageSize) && input.pageSize > 0 ? Math.min(Math.floor(input.pageSize), 50) : 10;
  const from = input.from ? dateKey(input.from) : "";
  const to = input.to ? dateKey(input.to) : "";
  const quizzes = await Promise.all(
    (
      await queryDocuments(COLLECTION, {
        where: input.status ? [{ field: "status", value: input.status }] : [],
        orderBy: { field: "quiz_date", direction: "DESCENDING" },
      })
    )
      .map((item) => readQuiz(item.id, item.data))
      .map((quiz) => refreshPast(quiz)),
  );
  const filtered = quizzes.filter((quiz) => {
    if (input.status && quiz.status !== input.status) return false;
    if (from && quiz.quiz_date < from) return false;
    if (to && quiz.quiz_date > to) return false;
    return true;
  });
  filtered.sort((a, b) => (a.quiz_date < b.quiz_date ? 1 : a.quiz_date > b.quiz_date ? -1 : 0));
  const total = filtered.length;
  const totalPages = pageSize > 0 ? Math.ceil(total / pageSize) : 0;
  const start = (page - 1) * pageSize;
  return {
    items: filtered.slice(start, start + pageSize).map((quiz) => ({
      id: quiz.id,
      quiz_date: quiz.quiz_date,
      status: quiz.status,
      times_played: quiz.times_played,
      question_count: quiz.items.length,
    })),
    total,
    page,
    page_size: pageSize,
    total_pages: totalPages,
  };
}

export async function findDailyQuizByDate(playDate: string) {
  const quizzes = await Promise.all((await allQuizzes()).map((quiz) => refreshPast(quiz)));
  const match = quizzes.find((quiz) => quiz.quiz_date === playDate);
  return match ? toQuiz(match) : null;
}

export async function getDailyQuiz(id: string) {
  const snap = await getDocument(COLLECTION, id);
  if (!snap) throw new CatalogNotFoundError("Daily quiz not found.");
  const quiz = await refreshPast(readQuiz(snap.id, snap.data));
  return toQuiz(quiz, categoriesFromItems(quiz.items, await allQuestions()));
}

function optionChanged(left: DailyQuizPlayer, right: DailyQuizPlayer) {
  return (
    left.name !== right.name ||
    left.country !== right.country ||
    (left.photo_url ?? null) !== (right.photo_url ?? null) ||
    (left.value ?? "") !== (right.value ?? "") ||
    (left.correct === true) !== (right.correct === true)
  );
}

export async function recheckDailyQuiz(id: string) {
  const snap = await getDocument(COLLECTION, id);
  if (!snap) throw new CatalogNotFoundError("Daily quiz not found.");
  const quiz = await refreshPast(readQuiz(snap.id, snap.data));
  const players = new Map((await listAllPlayers()).map((player) => [player.id, player]));
  const updated = new Set<string>();
  const missing: string[] = [];
  let changed = false;

  function loadPlayer(playerId: string) {
    return players.get(playerId) ?? null;
  }

  const items: StoredItem[] = [];
  for (const item of quiz.items) {
    const hasPlayers = item.options.some((option) => option.player_id);
    if (!hasPlayers || item.kind === "general" || item.kind === "tournament" || item.metric === "general" || item.metric === "tournament") {
      items.push(item);
      continue;
    }
    const loaded: Player[] = [];
    let complete = true;
    const refreshed = [];
    for (const option of item.options) {
      if (!option.player_id) {
        refreshed.push(option);
        continue;
      }
      const player = loadPlayer(option.player_id);
      if (!player) {
        complete = false;
        if (!missing.includes(option.name || option.player_id)) missing.push(option.name || option.player_id);
        refreshed.push(option);
        continue;
      }
      loaded.push(player);
      const value = item.metric && !FIXED_ANSWER_METRICS.has(item.metric)
        ? formatOptionStat(item.metric, playerStatValue(player, item.format, item.country ?? "", item.metric)) || undefined
        : option.value;
      refreshed.push({
        ...option,
        name: player.name,
        country: player.country,
        photo_url: player.photo_url,
        value,
      });
    }
    const nextOptions = refreshed;
    if (complete && item.metric && !FIXED_ANSWER_METRICS.has(item.metric)) {
      const correct = new Set(correctPlayerIndexes(loaded, item.format, item.country ?? "", item.metric, item.title));
      const unique = correct.size === 1;
      let playerIndex = 0;
      for (let index = 0; index < nextOptions.length; index += 1) {
        const option = nextOptions[index];
        if (!option.player_id) continue;
        nextOptions[index] = { ...option, correct: unique && correct.has(playerIndex) };
        playerIndex += 1;
      }
    }
    item.options.forEach((option, index) => {
      const next = nextOptions[index];
      if (!option.player_id || !next || !optionChanged(option, next)) return;
      changed = true;
      updated.add(option.player_id);
    });
    items.push({ ...item, options: nextOptions });
  }

  const nextQuiz = { ...quiz, items, updated_at: changed ? new Date().toISOString() : quiz.updated_at };
  if (changed) await setDocument(COLLECTION, quiz.id, storedBody(nextQuiz));
  return {
    quiz: toQuiz(nextQuiz),
    updated_players: updated.size,
    missing_players: missing,
  };
}

export async function getTodayDailyQuiz() {
  const today = todayUTC();
  const quiz = (await allQuizzes()).find((item) => item.quiz_date === today);
  if (!quiz) throw new CatalogNotFoundError("No daily quiz for today.");
  return toQuiz(await refreshPast(quiz));
}

function formatUses(questions: Question[], quizzes: { items: StoredItem[] }[]): FormatUses {
  const fromQuizzes = new Map<string, Set<string>>();
  for (const quiz of quizzes) {
    for (const item of quiz.items) {
      if (!item.question_id || item.kind === "general" || item.kind === "tournament") continue;
      const formats = fromQuizzes.get(item.question_id) ?? new Set<string>();
      formats.add(item.format ?? "");
      fromQuizzes.set(item.question_id, formats);
    }
  }
  const uses: FormatUses = new Map();
  for (const question of questions) {
    if (question.type !== "player") continue;
    if (question.used_formats) uses.set(question.id, new Set(question.used_formats));
    else if (fromQuizzes.has(question.id)) uses.set(question.id, new Set(fromQuizzes.get(question.id)));
  }
  return uses;
}

function forgetQuizFormats(uses: FormatUses, quizItems: StoredItem[], otherQuizzes: { items: StoredItem[] }[]) {
  const kept = new Map<string, Set<string>>();
  for (const quiz of otherQuizzes) {
    for (const item of quiz.items) {
      if (!item.question_id || item.kind === "general" || item.kind === "tournament") continue;
      const formats = kept.get(item.question_id) ?? new Set<string>();
      formats.add(item.format ?? "");
      kept.set(item.question_id, formats);
    }
  }
  for (const item of quizItems) {
    if (!item.question_id || item.kind === "general" || item.kind === "tournament") continue;
    const formats = uses.get(item.question_id);
    if (!formats) continue;
    if (!kept.get(item.question_id)?.has(item.format ?? "")) formats.delete(item.format ?? "");
    if (formats.size === 0) uses.delete(item.question_id);
  }
}

function sameFormats(left: Set<string> | undefined, right: string[] | undefined) {
  const stored = new Set(right ?? []);
  const next = left ?? new Set<string>();
  if (stored.size !== next.size) return false;
  for (const format of stored) if (!next.has(format)) return false;
  return true;
}

export async function generateDailyQuiz(value: unknown) {
  const body = asRecord(value, "Quiz body is invalid");
  const rawDate = typeof body.quiz_date === "string" && body.quiz_date.trim() ? body.quiz_date : todayUTC();
  const quizDate = dateKey(rawDate);
  if (!Array.isArray(body.categories) || body.categories.length === 0) {
    throw new CatalogInputError("Select at least one category");
  }
  const seen = new Set<string>();
  const allocations: { category_id: string; count: number; name: string }[] = [];
  let total = 0;
  for (const entry of body.categories) {
    const row = asRecord(entry, "Category is required");
    const categoryId = typeof row.category_id === "string" ? row.category_id.trim() : "";
    const count = typeof row.count === "number" ? row.count : Number.NaN;
    if (!categoryId) throw new CatalogInputError("Category is required");
    if (seen.has(categoryId)) throw new CatalogInputError("Each category can only be selected once");
    seen.add(categoryId);
    if (!Number.isInteger(count) || count < 1 || count > 50) {
      throw new CatalogInputError("Number of questions must be between 1 and 50");
    }
    const category = await getCategory(categoryId);
    if (category.status !== "active") throw new CatalogInputError("Category is not active");
    seen.add(categoryId);
    total += count;
    allocations.push({ category_id: categoryId, count, name: category.name });
  }
  if (total > 50) throw new CatalogInputError("Total number of questions cannot exceed 50");

  const questions = await allQuestions();
  const players = await listActivePlayers();
  const quizzes = await allQuizzes();
  const existing = quizzes.find((quiz) => quiz.quiz_date === quizDate);
  if (quizDate < todayUTC() && !existing) throw new CatalogInputError("Quiz date cannot be in the past");
  const uses = formatUses(questions, quizzes);
  if (existing) forgetQuizFormats(uses, existing.items, quizzes.filter((quiz) => quiz.id !== existing.id));
  const generalLastUsed = new Map(questions.filter((question) => isChoiceQuestion(question.type)).map((question) => [question.id, question.last_used_on]));
  if (existing) {
    for (const item of existing.items) {
      if (item.kind === "general" && item.question_id) generalLastUsed.set(item.question_id, null);
    }
  }
  const questionById = new Map(questions.map((question) => [question.id, question]));
  const loadedAnswers = await listTournamentQuizAnswers();
  const originalAnswers = new Map(loadedAnswers.map((answer) => [answer.id, answer.lastUsedOn]));
  const answers: TournamentQuizAnswer[] = loadedAnswers.map((answer) => {
    const question = questionById.get(answer.questionId);
    return {
      ...answer,
      questionTitle: question?.title || answer.questionTitle,
      questionCategoryId: question?.category_id || answer.questionCategoryId,
      questionStatus: question?.status || answer.questionStatus,
      lastUsedOn: existing && answer.lastUsedOn === quizDate ? null : answer.lastUsedOn,
    };
  });
  const items: StoredItem[] = [];
  const usedSubjects = new Set<string>();
  const today = todayUTC();
  for (const allocation of allocations) {
    const active = questions.filter((question) => question.category_id === allocation.category_id && question.status === "active");
    const hasPlayer = active.some((question) => question.type === "player" || isChoiceQuestion(question.type));
    const hasTournament = active.some((question) => question.type === "tournament");
    if (!hasPlayer && answers.some((answer) => answer.questionCategoryId === allocation.category_id && answer.questionStatus === "active")) {
      const picked = pickTournamentCategory(answers, allocation.category_id, allocation.count, quizDate);
      if (picked.answers === 0) throw new CatalogInputError(`${allocation.name} has no completed tournament answers`);
      if (picked.items.length < allocation.count) {
        throw new CatalogInputError(`${allocation.name} does not have enough completed tournament answers`);
      }
      for (const item of picked.items) {
        items.push({
          id: crypto.randomUUID(),
          question_id: item.questionId,
          title: item.title,
          format: item.format,
          metric: item.metric,
          kind: item.kind,
          category_name: allocation.name,
          country: item.country,
          options: item.options,
        });
      }
      continue;
    }
    if (!hasPlayer && hasTournament) throw new CatalogInputError(`${allocation.name} has no completed tournament answers`);
    if (!hasPlayer) throw new CatalogInputError(`${allocation.name} has no question templates`);
    const picked = pickPlayerCategory({
      questions,
      categoryId: allocation.category_id,
      count: allocation.count,
      players,
      uses,
      usedSubjects,
      generalLastUsed,
      today,
    });
    if (picked.templates === 0) throw new CatalogInputError(`${allocation.name} has no question templates`);
    if (picked.items.length < allocation.count) {
      throw new CatalogInputError(`${allocation.name} does not have enough questions whose stats can make a fair set of options`);
    }
    for (const item of picked.items) {
      items.push({
        id: crypto.randomUUID(),
        question_id: item.questionId,
        title: item.title,
        format: item.format,
        metric: item.metric,
        kind: item.kind,
        category_name: allocation.name,
        country: item.country,
        options: item.options,
      });
    }
  }

  for (const question of questions) {
    if (question.type === "player") {
      const formats = [...(uses.get(question.id) ?? [])];
      const hadFormats = question.used_formats != null;
      if (hadFormats && sameFormats(uses.get(question.id), question.used_formats)) continue;
      if (!hadFormats && formats.length === 0 && !question.used) continue;
      const touched = items.some((item) => item.question_id === question.id) || existing?.items.some((item) => item.question_id === question.id);
      if (!touched && hadFormats) continue;
      await saveQuestionUsage(question, {
        used: formats.length > 0,
        lastUsedOn: formats.length > 0 ? (items.some((item) => item.question_id === question.id) ? quizDate : question.last_used_on) : null,
        usedFormats: formats,
      });
      continue;
    }
    if (!isChoiceQuestion(question.type)) continue;
    const last = generalLastUsed.get(question.id) ?? null;
    if (last === question.last_used_on) continue;
    await saveQuestionUsage(question, { used: last === today, lastUsedOn: last, usedFormats: [] });
  }
  const answerUpdates = answers.flatMap((answer) => {
    if (answer.lastUsedOn === originalAnswers.get(answer.id)) return [];
    return [{ tournamentId: answer.tournamentId, answerId: answer.id, lastUsedOn: answer.lastUsedOn }];
  });
  await saveTournamentAnswerDates(answerUpdates);

  const now = new Date().toISOString();
  if (existing) {
    const stored: StoredQuiz = {
      ...storedBody(existing),
      items,
      updated_at: now,
    };
    await setDocument(COLLECTION, existing.id, stored);
    return toQuiz({ ...stored, id: existing.id });
  }
  const id = crypto.randomUUID();
  const stored: StoredQuiz = {
    quiz_date: quizDate,
    status: defaultStatus(quizDate),
    times_played: 0,
    items,
    created_at: now,
    updated_at: now,
  };
  await setDocument(COLLECTION, id, stored);
  return toQuiz({ ...stored, id });
}

export async function updateDailyQuizItem(quizId: string, itemId: string, value: unknown) {
  const body = asRecord(value, "Question body is invalid.");
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (title.length < 4 || title.length > 300) throw new CatalogInputError("Title must be between 4 and 300 characters.");
  const submitted = body.options;
  if (!Array.isArray(submitted)) throw new CatalogInputError("Options are required.");
  const snap = await getDocument(COLLECTION, quizId);
  if (!snap) throw new CatalogNotFoundError("Daily quiz not found.");
  const existing = readQuiz(snap.id, snap.data);
  const current = existing.items.find((item) => item.id === itemId);
  if (!current) throw new CatalogNotFoundError("Question not found.");
  if (submitted.length !== current.options.length) throw new CatalogInputError("Keep the same number of options.");
  let correctCount = 0;
  const options = current.options.map((option, index) => {
    const row = asRecord(submitted[index], "Option is invalid.");
    const name = typeof row.name === "string" ? row.name.trim() : "";
    if (name.length < 1 || name.length > 120) throw new CatalogInputError("Each option needs a name between 1 and 120 characters.");
    const detail = typeof row.value === "string" ? row.value.trim() : "";
    if (detail.length > 80) throw new CatalogInputError("Option detail must be 80 characters or less.");
    const correct = row.correct === true;
    if (correct) correctCount += 1;
    return {
      ...option,
      name,
      value: detail || undefined,
      correct,
      option: typeof option.option === "number" ? option.option : index + 1,
    };
  });
  if (correctCount !== 1) throw new CatalogInputError("Mark one option as the correct answer.");
  const stored: StoredQuiz = {
    ...storedBody(existing),
    items: existing.items.map((item) => (item.id === itemId ? { ...item, title, options } : item)),
    updated_at: new Date().toISOString(),
  };
  await setDocument(COLLECTION, existing.id, stored);
  return toQuiz({ ...stored, id: existing.id });
}

export async function updateDailyQuizStatus(id: string, value: unknown) {
  const body = asRecord(value, "Status body is invalid");
  const status = typeof body.status === "string" ? body.status.trim() : "";
  if (!STATUSES.includes(status as DailyQuizStatus)) throw new CatalogInputError("Invalid status");
  const snap = await getDocument(COLLECTION, id);
  if (!snap) throw new CatalogNotFoundError("Daily quiz not found.");
  const existing = readQuiz(snap.id, snap.data);
  const stored: StoredQuiz = { ...storedBody(existing), status: status as DailyQuizStatus, updated_at: new Date().toISOString() };
  await setDocument(COLLECTION, id, stored);
  return toQuiz({ ...stored, id });
}

export async function deleteDailyQuiz(id: string) {
  const snap = await getDocument(COLLECTION, id);
  if (!snap) throw new CatalogNotFoundError("Daily quiz not found.");
  const quiz = readQuiz(snap.id, snap.data);
  // Every question on a deleted quiz goes back to unused, whatever its category or type,
  // including every format of a player question.
  const onQuiz = new Set(quiz.items.map((item) => item.question_id).filter(Boolean));
  for (const question of await allQuestions()) {
    if (!onQuiz.has(question.id)) continue;
    if (!question.used && !question.last_used_on && (question.used_formats ?? []).length === 0) continue;
    await saveQuestionUsage(question, { used: false, lastUsedOn: null, usedFormats: [] });
  }
  // Tournament answers this quiz used: matched by question and tournament, or stamped with the quiz date.
  const tournamentPairs = new Set(
    quiz.items.filter((item) => item.kind === "tournament").map((item) => `${item.question_id}|${(item.country ?? "").trim()}`),
  );
  const answers = await listTournamentQuizAnswers();
  await saveTournamentAnswerDates(
    answers
      .filter(
        (answer) =>
          answer.lastUsedOn &&
          (answer.lastUsedOn === quiz.quiz_date || tournamentPairs.has(`${answer.questionId}|${answer.tournamentName.trim()}`)),
      )
      .map((answer) => ({ tournamentId: answer.tournamentId, answerId: answer.id, lastUsedOn: null })),
  );
  await deleteDocument(COLLECTION, id);
}

export async function answerDailyQuizItem(itemId: string, value: unknown): Promise<DailyQuizAnswer> {
  const body = asRecord(value, "Answer body is invalid");
  const playerId = typeof body.player_id === "string" ? body.player_id : "";
  const option = typeof body.option === "number" ? body.option : undefined;
  const quizzes = await allQuizzes();
  for (const quiz of quizzes) {
    const item = quiz.items.find((entry) => entry.id === itemId);
    if (!item) continue;
    const marked = item.options.filter((entry) => entry.correct);
    if (marked.length === 1) {
      const correct = marked[0];
      const selected = item.options.find((entry) => (playerId && entry.player_id === playerId) || (option != null && entry.option === option));
      const selectedMatches = Boolean(
        selected &&
          ((playerId && selected.player_id && selected.player_id === correct.player_id) ||
            (option != null && selected.option === correct.option) ||
            selected === correct),
      );
      return {
        correct: selectedMatches,
        selected_player_id: playerId || selected?.player_id || undefined,
        correct_player_ids: correct.player_id ? [correct.player_id] : undefined,
        selected_option: selected?.option,
        correct_option: correct.option,
      };
    }
    const playerOptions = item.options.filter((entry) => entry.player_id);
    if (playerOptions.length >= 4 && item.metric && item.metric !== "general" && item.metric !== "tournament") {
      const players: Player[] = [];
      for (const option of item.options) {
        if (!option.player_id) continue;
        players.push(await getPlayer(option.player_id));
      }
      const best = correctPlayerIndexes(players, item.format, item.country ?? "", item.metric, item.title);
      if (best.length === 0) throw new CatalogInputError("Could not score this question from current player stats");
      const correctIds = best.map((index) => players[index]?.id).filter(Boolean);
      const selected = item.options.find((entry) => (playerId && entry.player_id === playerId) || (option != null && entry.option === option));
      return {
        correct: Boolean(selected?.player_id && correctIds.includes(selected.player_id)),
        selected_player_id: playerId || selected?.player_id || undefined,
        correct_player_ids: correctIds,
        selected_option: selected?.option,
        correct_option: item.options.find((entry) => entry.player_id && correctIds.includes(entry.player_id))?.option,
      };
    }
    const correct = item.options.find((entry) => entry.correct);
    const selected = item.options.find((entry) => (playerId && entry.player_id === playerId) || (option != null && entry.option === option));
    return {
      correct: Boolean(selected?.correct),
      selected_player_id: playerId || undefined,
      correct_player_ids: correct?.player_id ? [correct.player_id] : undefined,
      selected_option: selected?.option,
      correct_option: correct?.option,
    };
  }
  throw new CatalogNotFoundError("Quiz question not found.");
}
