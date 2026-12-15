import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { deleteDocument, getDocument, listDocuments, setDocument } from "@/lib/firebase";
import { FEED_DEFAULT_AUTHOR, FEED_MAX_INPUT_BYTES, type FeedPost, type FeedPostSaved, type FeedPostStatus } from "@/lib/feed";
import { deleteStorageObject, playersJsonDownloadUrl, putStorageObject } from "@/server/player-storage";

const FEED_POSTS = "feedPosts";
const MAX_WIDTH = 1080;
const STEP_DOWN_BYTES = 180 * 1024;
const HARD_CAP_BYTES = 300 * 1024;
const IMMUTABLE = "public, max-age=31536000, immutable";
const INPUT_FORMATS = new Set(["jpeg", "png", "webp"]);

export class FeedInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FeedInputError";
  }
}

export class FeedNotFoundError extends Error {
  constructor(message = "Feed post not found.") {
    super(message);
    this.name = "FeedNotFoundError";
  }
}

type FeedFields = {
  caption: string;
  post_date: string;
  status: FeedPostStatus;
  author_name: string;
};

function readPost(id: string, data: Record<string, unknown>): FeedPost {
  const text = (value: unknown) => (typeof value === "string" ? value : "");
  const count = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : 0);
  return {
    id,
    post_date: text(data.post_date),
    author_name: text(data.author_name) || FEED_DEFAULT_AUTHOR,
    caption: text(data.caption),
    image_url: text(data.image_url),
    storage_path: text(data.storage_path),
    image_width: count(data.image_width),
    image_height: count(data.image_height),
    image_size_bytes: count(data.image_size_bytes),
    status: data.status === "published" ? "published" : "draft",
    likes_count: count(data.likes_count),
    comments_count: count(data.comments_count),
    published_at: typeof data.published_at === "string" ? data.published_at : null,
    created_at: text(data.created_at),
    updated_at: text(data.updated_at),
  };
}

function toStored(post: FeedPost) {
  const stored: Partial<FeedPost> = { ...post };
  delete stored.id;
  return stored;
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function readFeedFields(form: FormData): FeedFields {
  const caption = String(form.get("caption") ?? "").trim();
  if (!caption) throw new FeedInputError("Caption is required.");
  if (caption.length > 2200) throw new FeedInputError("Caption must be 2200 characters or fewer.");
  const postDate = String(form.get("post_date") ?? "").trim();
  if (!validDate(postDate)) throw new FeedInputError("Post date must be a valid date (YYYY-MM-DD).");
  const status = String(form.get("status") ?? "").trim();
  if (status !== "draft" && status !== "published") throw new FeedInputError("Status must be draft or published.");
  const author = String(form.get("author_name") ?? "").trim() || FEED_DEFAULT_AUTHOR;
  if (author.length > 80) throw new FeedInputError("Author name must be 80 characters or fewer.");
  return { caption, post_date: postDate, status, author_name: author };
}

export async function readFeedImage(form: FormData, required: boolean) {
  const file = form.get("image");
  if (!(file instanceof File) || file.size === 0) {
    if (required) throw new FeedInputError("Choose an image for this post.");
    return null;
  }
  if (file.size > FEED_MAX_INPUT_BYTES) throw new FeedInputError("Image must be 10 MB or smaller.");
  const originalSize = Number(form.get("original_size_bytes"));
  return {
    buffer: Buffer.from(await file.arrayBuffer()),
    originalSize: Number.isFinite(originalSize) && originalSize > 0 ? originalSize : file.size,
  };
}

async function toWebp(input: Buffer, quality: number, effort: number) {
  return sharp(input).rotate().resize({ width: MAX_WIDTH, withoutEnlargement: true }).webp({ quality, effort }).toBuffer();
}

export async function compressFeedImage(input: Buffer) {
  const format = await sharp(input)
    .metadata()
    .then((meta) => meta.format ?? "")
    .catch(() => "");
  if (!INPUT_FORMATS.has(format)) throw new FeedInputError("Upload a JPG, PNG, or WebP image.");
  let output = await toWebp(input, 80, 4);
  if (output.length > STEP_DOWN_BYTES) output = await toWebp(input, 68, 5);
  if (output.length > HARD_CAP_BYTES) output = await toWebp(input, 55, 6);
  if (output.length > HARD_CAP_BYTES) throw new FeedInputError("This image is still over 300 KB after compression. Try a simpler image.");
  const meta = await sharp(output).metadata();
  return { buffer: output, width: meta.width ?? MAX_WIDTH, height: meta.height ?? MAX_WIDTH };
}

async function uploadFeedImage(input: Buffer, postDate: string, fileName: string) {
  const image = await compressFeedImage(input);
  const storagePath = `feed/${postDate}/${fileName}.webp`;
  await putStorageObject(storagePath, new Uint8Array(image.buffer), "image/webp", IMMUTABLE);
  return {
    storage_path: storagePath,
    image_url: playersJsonDownloadUrl(storagePath),
    image_width: image.width,
    image_height: image.height,
    image_size_bytes: image.buffer.length,
  };
}

export async function listFeedPosts() {
  const docs = await listDocuments(FEED_POSTS);
  return docs
    .map((doc) => readPost(doc.id, doc.data))
    .sort((left, right) => (right.published_at ?? right.created_at).localeCompare(left.published_at ?? left.created_at));
}

export async function getFeedPost(id: string) {
  const snap = await getDocument(FEED_POSTS, id);
  if (!snap) throw new FeedNotFoundError();
  return readPost(snap.id, snap.data);
}

export async function createFeedPost(form: FormData): Promise<FeedPostSaved> {
  const fields = readFeedFields(form);
  const image = await readFeedImage(form, true);
  if (!image) throw new FeedInputError("Choose an image for this post.");
  const id = randomUUID();
  const uploaded = await uploadFeedImage(image.buffer, fields.post_date, id);
  const now = new Date().toISOString();
  const post: FeedPost = {
    id,
    ...fields,
    ...uploaded,
    likes_count: 0,
    comments_count: 0,
    published_at: fields.status === "published" ? now : null,
    created_at: now,
    updated_at: now,
  };
  try {
    await setDocument(FEED_POSTS, id, toStored(post));
  } catch (err) {
    await deleteStorageObject(uploaded.storage_path).catch(() => undefined);
    throw err;
  }
  return { ...post, original_size_bytes: image.originalSize };
}

export async function updateFeedPost(id: string, form: FormData): Promise<FeedPostSaved> {
  const current = await getFeedPost(id);
  const fields = readFeedFields(form);
  const image = await readFeedImage(form, false);
  const uploaded = image ? await uploadFeedImage(image.buffer, fields.post_date, `${id}-${Date.now().toString(36)}`) : null;
  const now = new Date().toISOString();
  const post: FeedPost = {
    ...current,
    ...fields,
    ...(uploaded ?? {}),
    published_at: fields.status === "published" ? (current.published_at ?? now) : null,
    updated_at: now,
  };
  try {
    await setDocument(FEED_POSTS, id, toStored(post));
  } catch (err) {
    if (uploaded) await deleteStorageObject(uploaded.storage_path).catch(() => undefined);
    throw err;
  }
  if (uploaded && current.storage_path && current.storage_path !== uploaded.storage_path) {
    await deleteStorageObject(current.storage_path);
  }
  return { ...post, original_size_bytes: image?.originalSize };
}

export async function deleteFeedPost(id: string) {
  const current = await getFeedPost(id);
  await deleteDocument(FEED_POSTS, id);
  if (current.storage_path) await deleteStorageObject(current.storage_path);
}
