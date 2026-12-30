import { commitWrites, deleteWrite, getDocument, listDocuments, replaceWrite } from "@/lib/firebase";
import { isReleaseVersion, nextReleaseVersion } from "@/lib/players";
import { uploadStatsSnapshot } from "@/server/player-storage";

const COLLECTION = "guessPlayerStats";
const PENDING = "guessPlayerStatsPending";

export class GuessStatInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GuessStatInputError";
  }
}

export class GuessStatNotFoundError extends Error {
  constructor(message = "Question not found.") {
    super(message);
    this.name = "GuessStatNotFoundError";
  }
}

export type GuessPlayerStat = {
  id: string;
  question: string;
  answer: string;
  created_at: string;
  updated_at: string;
};

export type PendingStatQuestion = {
  id: string;
  question_id: string;
  op: "upsert" | "delete";
  question: string;
  answer: string;
  created: boolean;
};

function asRecord(value: unknown, message: string) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new GuessStatInputError(message);
  return value as Record<string, unknown>;
}

function text(value: unknown, min: number, max: number, label: string) {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (trimmed.length < min || trimmed.length > max) {
    throw new GuessStatInputError(`${label} must be between ${min} and ${max} characters.`);
  }
  return trimmed;
}

function toResponse(id: string, data: Record<string, unknown>): GuessPlayerStat {
  return {
    id,
    question: typeof data.question === "string" ? data.question : "",
    answer: typeof data.answer === "string" ? data.answer : "",
    created_at: typeof data.created_at === "string" ? data.created_at : "",
    updated_at: typeof data.updated_at === "string" ? data.updated_at : "",
  };
}

function readPending(id: string, data: Record<string, unknown>): PendingStatQuestion | null {
  if (data.op !== "upsert" && data.op !== "delete") return null;
  return {
    id,
    question_id: typeof data.question_id === "string" ? data.question_id : id,
    op: data.op,
    question: typeof data.question === "string" ? data.question : "",
    answer: typeof data.answer === "string" ? data.answer : "",
    created: data.created === true,
  };
}

export async function listPendingStatQuestions() {
  const docs = await listDocuments(PENDING);
  return docs.flatMap((item) => {
    const pending = readPending(item.id, item.data);
    return pending ? [pending] : [];
  });
}

export async function pendingStatQuestionCount() {
  return (await listPendingStatQuestions()).length;
}

function wholeNumber(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : fallback;
}

function releaseForStatInteger(version: number) {
  if (version <= 0) return null;
  return (Math.round((1 + (version - 1) * 0.01) * 100) / 100).toFixed(2);
}

export function nextStatRelease(catalog: Record<string, unknown> | undefined, currentInteger: number) {
  const stored = typeof catalog?.guess_the_stat_release_version === "string" ? catalog.guess_the_stat_release_version.trim() : "";
  if (stored && isReleaseVersion(stored)) return nextReleaseVersion(stored);
  return nextReleaseVersion(releaseForStatInteger(currentInteger));
}

export function currentStatRelease(catalog: Record<string, unknown> | undefined, currentInteger: number) {
  const stored = typeof catalog?.guess_the_stat_release_version === "string" ? catalog.guess_the_stat_release_version.trim() : "";
  if (stored && isReleaseVersion(stored)) return stored;
  return releaseForStatInteger(currentInteger) ?? "";
}

/** Most questions one stat version can hold; keeps the version record well under Firestore's 1 MiB document limit. */
export const MAX_WAITING = 1000;
const COMMIT_SIZE = 400;

export async function publishQueuedStatVersion() {
  const questions = await listPendingStatQuestions();
  if (!questions.length) throw new GuessStatInputError("No stat questions are waiting for a version.");
  if (questions.length > MAX_WAITING) {
    throw new GuessStatInputError(`${questions.length} stat questions are waiting; one version can hold up to ${MAX_WAITING}.`);
  }
  const now = new Date().toISOString();
  const catalog = await getDocument("playerCatalog", "current");
  const currentInteger = wholeNumber(catalog?.data.guess_the_stat_version_number, 0);
  const nextVersion = currentInteger + 1;
  const release = nextStatRelease(catalog?.data, currentInteger);
  const statsPath = await uploadStatsSnapshot(nextVersion, release);
  const playerVersion = wholeNumber(catalog?.data.version, 0);
  const playerRelease = typeof catalog?.data.release_version === "string" ? catalog.data.release_version : "";
  const catalogData: Record<string, unknown> = {
    version: playerVersion,
    player_version_number: wholeNumber(catalog?.data.player_version_number, playerVersion),
    guess_the_stat_version_number: nextVersion,
    guess_the_stat_release_version: release,
    stats_json_path: statsPath,
    updated_at: now,
  };
  if (playerRelease) catalogData.release_version = playerRelease;
  const playersJson = typeof catalog?.data.players_json_path === "string" ? catalog.data.players_json_path : "";
  if (playersJson) catalogData.players_json_path = playersJson;
  const catalogWrite = replaceWrite("playerCatalog", "current", catalogData);
  catalogWrite.currentDocument = catalog?.updateTime ? { updateTime: catalog.updateTime } : { exists: false };
  const writes = [
    replaceWrite("playerChanges", `stat-${nextVersion}`, {
      guess_the_stat_version_number: nextVersion,
      release_version: release,
      stat_questions: questions.map((item) => ({
        question_id: item.question_id,
        op: item.op,
        question: item.op === "delete" ? "" : item.question,
        answer: item.op === "delete" ? "" : item.answer,
      })),
      created_at: now,
    }),
    catalogWrite,
  ];
  // Firestore takes at most 500 writes per commit. The version record, the catalog and the first
  // batch of waiting-list deletes commit together; the rest of the waiting list is cleared after.
  // If a later batch fails, those questions stay waiting and are simply included again next version
  // (phones download the full stats file, so repeating an upsert or delete is harmless).
  const clears = questions.map((item) => deleteWrite(PENDING, item.id));
  await commitWrites([...writes, ...clears.slice(0, COMMIT_SIZE - writes.length)]);
  for (let index = COMMIT_SIZE - writes.length; index < clears.length; index += COMMIT_SIZE) {
    await commitWrites(clears.slice(index, index + COMMIT_SIZE));
  }
  return { guess_the_stat_version_number: nextVersion, release_version: release, count: questions.length, stats_json_path: statsPath };
}

export async function listGuessPlayerStats(params: { q?: string; page?: number; pageSize?: number }) {
  const q = params.q?.trim().toLowerCase() ?? "";
  const pageSize = Math.min(Math.max(params.pageSize ?? 10, 1), 50);
  const docs = await listDocuments(COLLECTION);
  const filtered = docs
    .map((item) => toResponse(item.id, item.data))
    .filter((item) => !q || item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q))
    .sort((left, right) => (left.updated_at < right.updated_at ? 1 : left.updated_at > right.updated_at ? -1 : 0));
  const total = filtered.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / pageSize);
  const page = Math.min(Math.max(params.page ?? 1, 1), Math.max(totalPages, 1));
  const start = (page - 1) * pageSize;
  return { items: filtered.slice(start, start + pageSize), total, page, page_size: pageSize, total_pages: totalPages };
}

export async function getGuessPlayerStat(id: string) {
  const snap = await getDocument(COLLECTION, id);
  if (!snap) throw new GuessStatNotFoundError();
  return toResponse(snap.id, snap.data);
}

export async function createGuessPlayerStat(value: unknown) {
  const body = asRecord(value, "Question body is invalid.");
  const question = text(body.question, 4, 500, "Question");
  const answer = text(body.answer, 1, 120, "Correct answer");
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await commitWrites([
    replaceWrite(COLLECTION, id, { question, answer, created_at: now, updated_at: now }),
    replaceWrite(PENDING, id, {
      question_id: id,
      op: "upsert",
      question,
      answer,
      created: true,
      updated_at: now,
    }),
  ]);
  return toResponse(id, { question, answer, created_at: now, updated_at: now });
}

const IMPORT_LIMIT = 500;

/**
 * Saves rows from an Excel import. Each saved row is queued for the next stat version,
 * exactly like a question added by hand. Rows whose question already exists (or repeats
 * an earlier row of the same file) are reported as failed instead of saved twice.
 */
export async function importGuessPlayerStats(value: unknown) {
  const body = asRecord(value, "Import body is invalid.");
  if (!Array.isArray(body.questions) || body.questions.length === 0) throw new GuessStatInputError("Add at least one question.");
  if (body.questions.length > IMPORT_LIMIT) throw new GuessStatInputError(`Import up to ${IMPORT_LIMIT} questions at a time.`);
  const waiting = (await listDocuments(PENDING)).length;
  if (waiting + body.questions.length > MAX_WAITING) {
    throw new GuessStatInputError(
      `${waiting} questions are already waiting for a stat version. Create a version first, or import at most ${Math.max(MAX_WAITING - waiting, 0)} now.`,
    );
  }
  const key = (question: string) => question.trim().toLowerCase().replace(/\s+/g, " ");
  const seen = new Set(
    (await listDocuments(COLLECTION)).map((doc) => key(typeof doc.data.question === "string" ? doc.data.question : "")),
  );
  const saved: { row: number; id: string; question: string }[] = [];
  const failed: { row: number; message: string }[] = [];
  const writes: ReturnType<typeof replaceWrite>[] = [];
  const now = new Date().toISOString();
  for (const entry of body.questions) {
    const record = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
    const row = typeof record.row === "number" ? record.row : 0;
    try {
      const question = text(record.question, 4, 500, "Question");
      const answer = text(typeof record.answer === "number" ? String(record.answer) : record.answer, 1, 120, "Correct answer");
      if (seen.has(key(question))) throw new GuessStatInputError("This question already exists.");
      seen.add(key(question));
      const id = crypto.randomUUID();
      writes.push(
        replaceWrite(COLLECTION, id, { question, answer, created_at: now, updated_at: now }),
        replaceWrite(PENDING, id, { question_id: id, op: "upsert", question, answer, created: true, updated_at: now }),
      );
      saved.push({ row, id, question });
    } catch (err) {
      failed.push({ row, message: err instanceof GuessStatInputError ? err.message : "This row could not be saved." });
    }
  }
  // Firestore allows 500 writes per commit; each question is two writes.
  for (let index = 0; index < writes.length; index += 400) await commitWrites(writes.slice(index, index + 400));
  return { saved, failed };
}

export async function updateGuessPlayerStat(id: string, value: unknown) {
  const existing = await getDocument(COLLECTION, id);
  if (!existing) throw new GuessStatNotFoundError();
  const body = asRecord(value, "Question body is invalid.");
  const question = text(body.question, 4, 500, "Question");
  const answer = text(body.answer, 1, 120, "Correct answer");
  const createdAt = typeof existing.data.created_at === "string" ? existing.data.created_at : new Date().toISOString();
  const now = new Date().toISOString();
  const currentQuestion = typeof existing.data.question === "string" ? existing.data.question : "";
  const currentAnswer = typeof existing.data.answer === "string" ? existing.data.answer : "";
  if (question === currentQuestion && answer === currentAnswer) return toResponse(id, existing.data);
  const pending = await getDocument(PENDING, id);
  const created = pending?.data.created === true;
  await commitWrites([
    replaceWrite(COLLECTION, id, { question, answer, created_at: createdAt, updated_at: now }),
    replaceWrite(PENDING, id, {
      question_id: id,
      op: "upsert",
      question,
      answer,
      created,
      updated_at: now,
    }),
  ]);
  return toResponse(id, { question, answer, created_at: createdAt, updated_at: now });
}

export async function deleteGuessPlayerStat(id: string) {
  const existing = await getDocument(COLLECTION, id);
  if (!existing) throw new GuessStatNotFoundError();
  const pending = await getDocument(PENDING, id);
  const now = new Date().toISOString();
  if (pending?.data.created === true) {
    await commitWrites([deleteWrite(COLLECTION, id), deleteWrite(PENDING, id)]);
    return;
  }
  await commitWrites([
    deleteWrite(COLLECTION, id),
    replaceWrite(PENDING, id, {
      question_id: id,
      op: "delete",
      question: "",
      answer: "",
      created: false,
      updated_at: now,
    }),
  ]);
}
