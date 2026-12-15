export type FeedPostStatus = "draft" | "published";

export type FeedPost = {
  id: string;
  post_date: string;
  author_name: string;
  caption: string;
  image_url: string;
  storage_path: string;
  image_width: number;
  image_height: number;
  image_size_bytes: number;
  status: FeedPostStatus;
  likes_count: number;
  comments_count: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type FeedPostSaved = FeedPost & {
  original_size_bytes?: number;
};

export const FEED_DAILY_LIMIT = 3;
export const FEED_DEFAULT_AUTHOR = "CricSmash Official";
export const FEED_MAX_INPUT_BYTES = 10 * 1024 * 1024;
export const FEED_ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function formatBytes(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
