import { createSign } from "node:crypto";
import { listDocuments } from "@/lib/firebase";
import { compressJsonBytes } from "@/lib/gzip-json";

const SCOPE = "https://www.googleapis.com/auth/devstorage.read_write";

type ServiceAccount = {
  client_email: string;
  private_key: string;
};

let cachedToken: { value: string; expiresAt: number } | null = null;

export function playersJsonPath(version: number) {
  return `players/v${version}.json.gz`;
}

export function statsJsonPath(version: number) {
  return `stats/v${version}.json.gz`;
}

export const PLAYERS_LATEST_JSON = "players/latest.json.gz";
export const STATS_LATEST_JSON = "stats/latest.json.gz";
const PLAYERS_PLAIN_LATEST_JSON = "players/latest.json";
const STATS_PLAIN_LATEST_JSON = "stats/latest.json";
const KEEP_VERSIONED_JSON = 3;

function storageBucket() {
  const bucket = process.env.FIREBASE_STORAGE_BUCKET?.trim();
  if (!bucket) throw new Error("FIREBASE_STORAGE_BUCKET is not set.");
  return bucket;
}

export function playersJsonDownloadUrl(objectPath: string) {
  return `https://firebasestorage.googleapis.com/v0/b/${storageBucket()}/o/${encodeURIComponent(objectPath)}?alt=media`;
}

function serviceAccount(): ServiceAccount {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not set.");
  const json = raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
  const parsed = JSON.parse(json) as { client_email?: string; private_key?: string };
  if (!parsed.client_email || !parsed.private_key) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is missing client_email or private_key.");
  }
  return {
    client_email: parsed.client_email,
    private_key: parsed.private_key.replace(/\\n/g, "\n"),
  };
}

async function storageToken() {
  const now = Date.now();
  if (cachedToken && cachedToken.expiresAt > now + 60_000) return cachedToken.value;
  const account = serviceAccount();
  const issued = Math.floor(now / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      iss: account.client_email,
      scope: SCOPE,
      aud: "https://oauth2.googleapis.com/token",
      iat: issued,
      exp: issued + 3600,
    }),
  ).toString("base64url");
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${payload}`);
  signer.end();
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${payload}.${signer.sign(account.private_key, "base64url")}`,
    }),
  });
  const body = (await response.json()) as { access_token?: string; expires_in?: number; error_description?: string };
  if (!response.ok || !body.access_token) {
    throw new Error(body.error_description || "Could not authorize Firebase Storage.");
  }
  cachedToken = { value: body.access_token, expiresAt: now + (body.expires_in ?? 3600) * 1000 };
  return body.access_token;
}

export function playersSnapshot(
  version: number,
  release: string,
  docs: { id: string; data: Record<string, unknown> }[],
) {
  const players = docs
    .map((doc) => {
      const player: Record<string, unknown> = { id: doc.id };
      for (const [key, value] of Object.entries(doc.data)) {
        if (value == null || key === "version" || key === "release_version") continue;
        player[key] = value;
      }
      return player;
    })
    .sort((left, right) => String(left.name ?? "").localeCompare(String(right.name ?? "")));
  return {
    version,
    player_version_number: version,
    release_version: release,
    players,
  };
}

async function putGzip(objectPath: string, gzip: Uint8Array, cacheControl: string) {
  await putStorageObject(objectPath, gzip, "application/gzip", cacheControl);
}

export async function putStorageObject(objectPath: string, bytes: Uint8Array, contentType: string, cacheControl: string) {
  const boundary = `upload${Date.now()}`;
  const head = new TextEncoder().encode(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({
      contentType,
      cacheControl,
    })}\r\n--${boundary}\r\nContent-Type: ${contentType}\r\n\r\n`,
  );
  const tail = new TextEncoder().encode(`\r\n--${boundary}--\r\n`);
  const body = new Uint8Array(head.length + bytes.length + tail.length);
  body.set(head, 0);
  body.set(bytes, head.length);
  body.set(tail, head.length + bytes.length);
  const url = new URL(`https://storage.googleapis.com/upload/storage/v1/b/${storageBucket()}/o`);
  url.searchParams.set("uploadType", "multipart");
  url.searchParams.set("name", objectPath);
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${await storageToken()}`,
      "Content-Type": `multipart/related; boundary=${boundary}`,
    },
    body,
  });
  if (!response.ok) {
    const text = await response.text();
    let message = text.slice(0, 240);
    try {
      const parsed = JSON.parse(text) as { error?: { message?: string } };
      message = parsed.error?.message || message;
    } catch {
      // The storage API returned a non-JSON error page.
    }
    throw new Error(message || "Could not save the file to Firebase Storage.");
  }
}

export function statsSnapshot(
  version: number,
  release: string,
  docs: { id: string; data: Record<string, unknown> }[],
) {
  const questions = docs
    .map((doc) => ({
      id: doc.id,
      question: typeof doc.data.question === "string" ? doc.data.question : "",
      answer: typeof doc.data.answer === "string" ? doc.data.answer : "",
    }))
    .filter((item) => item.question && item.answer)
    .sort((left, right) => left.question.localeCompare(right.question));
  return {
    guess_the_stat_version_number: version,
    release_version: release,
    questions,
  };
}

async function listObjectNames(prefix: string) {
  const names: string[] = [];
  let pageToken = "";
  do {
    const url = new URL(`https://storage.googleapis.com/storage/v1/b/${storageBucket()}/o`);
    url.searchParams.set("prefix", prefix);
    if (pageToken) url.searchParams.set("pageToken", pageToken);
    const response = await fetch(url, { headers: { Authorization: `Bearer ${await storageToken()}` } });
    if (!response.ok) {
      const text = await response.text();
      let message = text.slice(0, 240);
      try {
        const parsed = JSON.parse(text) as { error?: { message?: string } };
        message = parsed.error?.message || message;
      } catch {
        // The storage API returned a non-JSON error page.
      }
      throw new Error(message || "Could not list the JSON files.");
    }
    const body = (await response.json()) as { items?: { name?: string }[]; nextPageToken?: string };
    for (const item of body.items ?? []) {
      if (item.name) names.push(item.name);
    }
    pageToken = body.nextPageToken ?? "";
  } while (pageToken);
  return names;
}

export async function deleteStorageObject(name: string) {
  await deleteObject(name);
}

async function deleteObject(name: string) {
  const response = await fetch(`https://storage.googleapis.com/storage/v1/b/${storageBucket()}/o/${encodeURIComponent(name)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${await storageToken()}` },
  });
  if (!response.ok && response.status !== 404) {
    const text = await response.text();
    throw new Error(text.slice(0, 240) || "Could not remove an old file from Firebase Storage.");
  }
}

export async function keepLatestVersionedJson(folder: "players" | "stats") {
  const byVersion = new Map<number, string[]>();
  for (const name of await listObjectNames(`${folder}/`)) {
    const match = new RegExp(`^${folder}/v(\\d+)\\.json(?:\\.gz)?$`).exec(name);
    if (!match) continue;
    const version = Number(match[1]);
    byVersion.set(version, [...(byVersion.get(version) ?? []), name]);
  }
  const versions = [...byVersion.keys()].sort((left, right) => right - left);
  for (const version of versions.slice(KEEP_VERSIONED_JSON)) {
    for (const name of byVersion.get(version) ?? []) await deleteObject(name);
  }
}

export async function uploadPlayersSnapshot(version: number, release: string) {
  const docs = await listDocuments("players");
  const gzip = await compressJsonBytes(playersSnapshot(version, release, docs));
  const path = playersJsonPath(version);
  await putGzip(path, gzip, "public, max-age=31536000, immutable");
  await putGzip(PLAYERS_LATEST_JSON, gzip, "no-cache");
  await deleteObject(PLAYERS_PLAIN_LATEST_JSON);
  await keepLatestVersionedJson("players");
  return path;
}

export async function uploadStatsSnapshot(version: number, release: string) {
  const docs = await listDocuments("guessPlayerStats");
  const gzip = await compressJsonBytes(statsSnapshot(version, release, docs));
  const path = statsJsonPath(version);
  await putGzip(path, gzip, "public, max-age=31536000, immutable");
  await putGzip(STATS_LATEST_JSON, gzip, "no-cache");
  await deleteObject(STATS_PLAIN_LATEST_JSON);
  await keepLatestVersionedJson("stats");
  return path;
}
