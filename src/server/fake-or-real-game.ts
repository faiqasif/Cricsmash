import { deleteDocument, getDocument, listDocuments, queryDocuments, setDocument } from "@/lib/firebase";
import type {
  FakeOrRealAnswer,
  FakeOrRealGame,
  FakeOrRealItem,
  FakeOrRealListResponse,
  FakeOrRealOption,
  FakeOrRealStatus,
} from "@/lib/fake-or-real-game";
import { allQuestions, CatalogInputError, CatalogNotFoundError, getCategory, saveQuestionUsage } from "@/server/catalog";
import type { Question } from "@/lib/questions";
import { listActivePlayers } from "@/server/players";
import { listTournamentQuizAnswers } from "@/server/tournaments";
import { buildForStatement, fillAnswerStatement, unusedSides, type ForSide } from "@/server/for-pick";

const COLLECTION = "fakeOrRealGames";
const STATUSES = ["pending", "active", "past"] as const;

type StoredItem = FakeOrRealItem & { question_id: string; side?: ForSide };

type StoredGame = {
  quiz_date: string;
  status: FakeOrRealStatus;
  times_played: number;
  items: StoredItem[];
  created_at: string;
  updated_at: string;
};

function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

function defaultStatus(quizDate: string, today = todayUTC()): FakeOrRealStatus {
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

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    const current = copy[index];
    copy[index] = copy[swap] as T;
    copy[swap] = current as T;
  }
  return copy;
}

function readOptions(value: unknown): FakeOrRealOption[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const name = typeof row.name === "string" ? row.name : "";
    if (!name) return [];
    return [
      {
        name,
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
  return {
    id,
    question_id: typeof row.question_id === "string" ? row.question_id : "",
    title: typeof row.title === "string" ? row.title : "",
    category_name: typeof row.category_name === "string" ? row.category_name : undefined,
    answer: typeof row.answer === "string" ? row.answer : "",
    options: readOptions(row.options),
    side: row.side === "fake" || row.side === "real" ? row.side : undefined,
  };
}

function readGame(id: string, data: Record<string, unknown>): StoredGame & { id: string } {
  const status = STATUSES.includes(data.status as FakeOrRealStatus) ? (data.status as FakeOrRealStatus) : "pending";
  const items = Array.isArray(data.items)
    ? data.items.flatMap((item) => {
        const parsed = readItem(item);
        return parsed ? [parsed] : [];
      })
    : [];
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

function toGame(game: StoredGame & { id: string }): FakeOrRealGame {
  return {
    id: game.id,
    quiz_date: game.quiz_date,
    status: game.status,
    times_played: game.times_played,
    items: game.items.map(({ question_id: _questionId, side: _side, ...item }) => item),
  };
}

function storedBody(game: StoredGame & { id: string }): StoredGame {
  const { id: _id, ...data } = game;
  return data;
}

async function allGames() {
  const docs = await listDocuments(COLLECTION);
  return docs.map((item) => readGame(item.id, item.data));
}

async function refreshPast(game: StoredGame & { id: string }) {
  const desired = defaultStatus(game.quiz_date);
  if (game.status === "active" && desired === "past") {
    game.status = "past";
    game.updated_at = new Date().toISOString();
    await setDocument(COLLECTION, game.id, storedBody(game));
  }
  return game;
}

function sameSides(saved: string[] | undefined, sides: string[]) {
  const left = [...(saved ?? [])].sort().join("|");
  const right = [...sides].sort().join("|");
  return left === right;
}

function generatedOptions(side: ForSide): FakeOrRealOption[] {
  return [
    { name: "Fake", correct: side === "fake", option: 1 },
    { name: "Real", correct: side === "real", option: 2 },
  ];
}

function statementOptions(question: Question): FakeOrRealOption[] {
  const correct = question.correct_option === 1 ? 1 : 2;
  return [
    { name: "Fake", correct: correct === 1, option: 1 },
    { name: "Real", correct: correct === 2, option: 2 },
  ];
}

function pickStatements(pool: Question[], count: number, held: Set<string>, already: Set<string>) {
  const available = pool.filter((question) => !already.has(question.id));
  const unused = shuffle(available.filter((question) => !question.used || held.has(question.id)));
  const used = shuffle(available.filter((question) => question.used && !held.has(question.id)));
  return [...unused, ...used].slice(0, count);
}

async function syncUsage(
  questions: Question[],
  games: (StoredGame & { id: string })[],
  quizDate: string,
  previous: (StoredGame & { id: string }) | undefined,
  nextItems: StoredItem[],
) {
  const nextIds = new Set(nextItems.map((item) => item.question_id).filter(Boolean));
  const previousIds = new Set((previous?.items ?? []).map((item) => item.question_id).filter(Boolean));
  const elsewhere = new Set<string>();
  for (const game of games) {
    if (previous && game.id === previous.id) continue;
    for (const item of game.items) {
      if (item.question_id) elsewhere.add(item.question_id);
    }
  }
  const templateSides = new Map<string, Set<string>>();
  for (const game of games) {
    if (previous && game.id === previous.id) continue;
    for (const item of game.items) {
      if (!item.question_id || !item.side) continue;
      const sides = templateSides.get(item.question_id) ?? new Set<string>();
      sides.add(item.side);
      templateSides.set(item.question_id, sides);
    }
  }
  for (const item of nextItems) {
    if (!item.question_id || !item.side) continue;
    const sides = templateSides.get(item.question_id) ?? new Set<string>();
    sides.add(item.side);
    templateSides.set(item.question_id, sides);
  }
  for (const question of questions) {
    if (question.type === "for_template") {
      const sides = [...(templateSides.get(question.id) ?? [])];
      const touched =
        nextIds.has(question.id) ||
        previousIds.has(question.id) ||
        sides.length > 0 ||
        (question.used_formats ?? []).length > 0;
      if (!touched) continue;
      const used = sides.includes("fake") && sides.includes("real");
      const lastUsedOn = sides.length > 0 ? (nextIds.has(question.id) ? quizDate : question.last_used_on) : null;
      if (question.used === used && question.last_used_on === lastUsedOn && sameSides(question.used_formats, sides)) continue;
      await saveQuestionUsage(question, { used, lastUsedOn, usedFormats: sides });
      continue;
    }
    if (question.type !== "fake_or_real") continue;
    const onNext = nextIds.has(question.id);
    const onPrevious = previousIds.has(question.id);
    if (!onNext && !onPrevious) continue;
    if (onNext) {
      if (question.used && question.last_used_on === quizDate) continue;
      await saveQuestionUsage(question, { used: true, lastUsedOn: quizDate, usedFormats: [] });
      continue;
    }
    if (elsewhere.has(question.id)) continue;
    if (!question.used && !question.last_used_on) continue;
    await saveQuestionUsage(question, { used: false, lastUsedOn: null, usedFormats: [] });
  }
}

export async function listFakeOrRealGames(input: {
  status: string;
  from: string;
  to: string;
  page: number;
  pageSize: number;
}): Promise<FakeOrRealListResponse> {
  if (input.status && !STATUSES.includes(input.status as FakeOrRealStatus)) throw new CatalogInputError("Invalid status");
  const page = Number.isFinite(input.page) && input.page > 0 ? Math.floor(input.page) : 1;
  const pageSize = Number.isFinite(input.pageSize) && input.pageSize > 0 ? Math.min(Math.floor(input.pageSize), 50) : 10;
  const from = input.from ? dateKey(input.from) : "";
  const to = input.to ? dateKey(input.to) : "";
  const games = await Promise.all(
    (
      await queryDocuments(COLLECTION, {
        where: input.status ? [{ field: "status", value: input.status }] : [],
        orderBy: { field: "quiz_date", direction: "DESCENDING" },
      })
    )
      .map((item) => readGame(item.id, item.data))
      .map((game) => refreshPast(game)),
  );
  const filtered = games.filter((game) => {
    if (input.status && game.status !== input.status) return false;
    if (from && game.quiz_date < from) return false;
    if (to && game.quiz_date > to) return false;
    return true;
  });
  filtered.sort((a, b) => (a.quiz_date < b.quiz_date ? 1 : a.quiz_date > b.quiz_date ? -1 : 0));
  const total = filtered.length;
  const totalPages = pageSize > 0 ? Math.ceil(total / pageSize) : 0;
  const start = (page - 1) * pageSize;
  return {
    items: filtered.slice(start, start + pageSize).map((game) => ({
      id: game.id,
      quiz_date: game.quiz_date,
      status: game.status,
      times_played: game.times_played,
      question_count: game.items.length,
    })),
    total,
    page,
    page_size: pageSize,
    total_pages: totalPages,
  };
}

export async function findFakeOrRealByDate(playDate: string) {
  const games = await Promise.all((await allGames()).map((game) => refreshPast(game)));
  const match = games.find((game) => game.quiz_date === playDate);
  return match ? toGame(match) : null;
}

export async function getFakeOrRealGame(id: string) {
  const snap = await getDocument(COLLECTION, id);
  if (!snap) throw new CatalogNotFoundError("Fake or Real game not found.");
  return toGame(await refreshPast(readGame(snap.id, snap.data)));
}

export async function getTodayFakeOrRealGame() {
  const today = todayUTC();
  const game = (await allGames()).find((item) => item.quiz_date === today);
  if (!game) throw new CatalogNotFoundError("No Fake or Real game for today.");
  return toGame(await refreshPast(game));
}

export async function generateFakeOrRealGame(value: unknown) {
  const body = asRecord(value, "Game body is invalid");
  const rawDate = typeof body.quiz_date === "string" && body.quiz_date.trim() ? body.quiz_date : todayUTC();
  const quizDate = dateKey(rawDate);
  if (quizDate < todayUTC()) throw new CatalogInputError("Game date cannot be in the past");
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
    total += count;
    allocations.push({ category_id: categoryId, count, name: category.name });
  }
  if (total > 50) throw new CatalogInputError("Total number of questions cannot exceed 50");

  const questions = await allQuestions();
  const games = await allGames();
  const existing = games.find((game) => game.quiz_date === quizDate);
  const held = new Set((existing?.items ?? []).map((item) => item.question_id).filter(Boolean));
  const items: StoredItem[] = [];
  const pickedIds = new Set<string>();
  const players = await listActivePlayers();
  const answers = await listTournamentQuizAnswers();
  const sideUses = new Map<string, string[]>();
  for (const game of games) {
    if (existing && game.id === existing.id) continue;
    for (const item of game.items) {
      if (!item.question_id || !item.side) continue;
      const sides = sideUses.get(item.question_id) ?? [];
      if (!sides.includes(item.side)) sides.push(item.side);
      sideUses.set(item.question_id, sides);
    }
  }
  for (const allocation of allocations) {
    const written = questions.filter(
      (question) =>
        question.type === "fake_or_real" && question.category_id === allocation.category_id && question.status === "active",
    );
    const templates = questions.filter(
      (question) =>
        question.type === "for_template" && question.category_id === allocation.category_id && question.status === "active",
    );
    if (written.length === 0 && templates.length === 0) {
      throw new CatalogInputError(`${allocation.name} has no Fake or Real questions`);
    }
    if (templates.length > 0) {
      const ordered = [
        ...shuffle(templates.filter((question) => unusedSides(sideUses.get(question.id)).length > 0)),
        ...shuffle(templates.filter((question) => unusedSides(sideUses.get(question.id)).length === 0)),
      ];
      let made = 0;
      for (const question of ordered) {
        if (made >= allocation.count) break;
        if (pickedIds.has(question.id)) continue;
        const open = unusedSides(sideUses.get(question.id));
        const sides = shuffle(open.length > 0 ? open : (["fake", "real"] as ForSide[]));
        let built = null;
        let side: ForSide = sides[0] ?? "real";
        for (const choice of sides) {
          for (let attempt = 0; attempt < 6 && !built; attempt += 1) {
            built = buildForStatement(question, players, answers, choice);
          }
          if (built) {
            side = choice;
            break;
          }
        }
        if (!built) continue;
        pickedIds.add(question.id);
        items.push({
          id: crypto.randomUUID(),
          question_id: question.id,
          title: built.title,
          category_name: allocation.name,
          answer: question.use_answer_statement
            ? fillAnswerStatement(question.answer_template ?? "", built)
            : built.answer,
          side,
          options: generatedOptions(side),
        });
        made += 1;
      }
      if (made < allocation.count) {
        throw new CatalogInputError(`${allocation.name} does not have enough statements that can be answered from the saved data`);
      }
      continue;
    }
    const chosen = pickStatements(written, allocation.count, held, pickedIds);
    if (chosen.length < allocation.count) {
      throw new CatalogInputError(`${allocation.name} does not have enough Fake or Real questions`);
    }
    for (const question of chosen) {
      pickedIds.add(question.id);
      items.push({
        id: crypto.randomUUID(),
        question_id: question.id,
        title: question.title,
        category_name: allocation.name,
        answer: question.use_answer_statement ? (question.answer_template ?? "") : "",
        options: statementOptions(question),
      });
    }
  }

  await syncUsage(questions, games, quizDate, existing, items);

  const now = new Date().toISOString();
  if (existing) {
    const stored: StoredGame = {
      ...storedBody(existing),
      status: defaultStatus(quizDate),
      items,
      updated_at: now,
    };
    await setDocument(COLLECTION, existing.id, stored);
    return toGame({ ...stored, id: existing.id });
  }
  const id = crypto.randomUUID();
  const stored: StoredGame = {
    quiz_date: quizDate,
    status: defaultStatus(quizDate),
    times_played: 0,
    items,
    created_at: now,
    updated_at: now,
  };
  await setDocument(COLLECTION, id, stored);
  return toGame({ ...stored, id });
}

export async function updateFakeOrRealStatus(id: string, value: unknown) {
  const body = asRecord(value, "Status body is invalid");
  const status = typeof body.status === "string" ? body.status.trim() : "";
  if (!STATUSES.includes(status as FakeOrRealStatus)) throw new CatalogInputError("Invalid status");
  const snap = await getDocument(COLLECTION, id);
  if (!snap) throw new CatalogNotFoundError("Fake or Real game not found.");
  const existing = readGame(snap.id, snap.data);
  const stored: StoredGame = { ...storedBody(existing), status: status as FakeOrRealStatus, updated_at: new Date().toISOString() };
  await setDocument(COLLECTION, id, stored);
  return toGame({ ...stored, id });
}

export async function deleteFakeOrRealGame(id: string) {
  const snap = await getDocument(COLLECTION, id);
  if (!snap) throw new CatalogNotFoundError("Fake or Real game not found.");
  const game = readGame(snap.id, snap.data);
  // Every statement and template on a deleted game goes back to unused, even if another game also uses it.
  const onGame = new Set(game.items.map((item) => item.question_id).filter(Boolean));
  for (const question of await allQuestions()) {
    if (!onGame.has(question.id)) continue;
    if (!question.used && !question.last_used_on && (question.used_formats ?? []).length === 0) continue;
    await saveQuestionUsage(question, { used: false, lastUsedOn: null, usedFormats: [] });
  }
  await deleteDocument(COLLECTION, id);
}

export async function answerFakeOrRealItem(itemId: string, value: unknown): Promise<FakeOrRealAnswer> {
  const body = asRecord(value, "Answer body is invalid");
  const option = typeof body.option === "number" ? body.option : undefined;
  const games = await allGames();
  for (const game of games) {
    const item = game.items.find((entry) => entry.id === itemId);
    if (!item) continue;
    const correct = item.options.find((entry) => entry.correct);
    const selected = item.options.find((entry) => option != null && entry.option === option);
    return {
      correct: Boolean(selected?.correct),
      selected_option: selected?.option,
      correct_option: correct?.option,
      answer: item.answer || undefined,
    };
  }
  throw new CatalogNotFoundError("Fake or Real question not found.");
}
