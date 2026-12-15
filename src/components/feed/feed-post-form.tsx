"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import {
  FEED_ACCEPTED_TYPES,
  FEED_DAILY_LIMIT,
  FEED_DEFAULT_AUTHOR,
  FEED_MAX_INPUT_BYTES,
  formatBytes,
  type FeedPost,
  type FeedPostSaved,
  type FeedPostStatus,
} from "@/lib/feed";

const UPLOAD_SAFE_BYTES = 4 * 1024 * 1024;
const inputClass =
  "w-full rounded-2xl border border-white/8 bg-[#0c0c10] px-5 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-purple/50";

export function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

async function shrinkForUpload(file: File) {
  if (file.size <= UPLOAD_SAFE_BYTES) return file;
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 2160 / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  if (!blob) throw new Error("Could not prepare this image for upload.");
  return new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" });
}

type FeedPostFormProps = {
  post?: FeedPost;
};

export function FeedPostForm({ post }: FeedPostFormProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState(post?.caption ?? "");
  const [author, setAuthor] = useState(post?.author_name ?? FEED_DEFAULT_AUTHOR);
  const [postDate, setPostDate] = useState(post?.post_date ?? localToday());
  const [status, setStatus] = useState<FeedPostStatus>(post?.status ?? "published");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState(post?.image_url ?? "");
  const [allPosts, setAllPosts] = useState<FeedPost[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<FeedPostSaved | null>(null);

  useEffect(() => {
    api<{ items: FeedPost[] }>("/api/v1/feed")
      .then((data) => setAllPosts(data.items))
      .catch(() => setAllPosts([]));
  }, [saved]);

  const filePreview = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  useEffect(() => {
    if (!filePreview) return;
    return () => URL.revokeObjectURL(filePreview);
  }, [filePreview]);
  const shownImage = filePreview || preview;

  const publishedThatDay = useMemo(
    () => allPosts.filter((item) => item.post_date === postDate && item.status === "published" && item.id !== post?.id).length,
    [allPosts, post?.id, postDate],
  );
  const dayTotal = publishedThatDay + (status === "published" ? 1 : 0);
  const overLimit = dayTotal > FEED_DAILY_LIMIT;

  function pickFile(next: File | undefined) {
    setError("");
    if (!next) return;
    if (!FEED_ACCEPTED_TYPES.includes(next.type)) {
      setError("Upload a JPG, PNG, or WebP image.");
      return;
    }
    if (next.size > FEED_MAX_INPUT_BYTES) {
      setError("Image must be 10 MB or smaller.");
      return;
    }
    setFile(next);
  }

  async function submit() {
    setError("");
    if (!post && !file) {
      setError("Choose an image for this post.");
      return;
    }
    if (!caption.trim()) {
      setError("Caption is required.");
      return;
    }
    setSaving(true);
    try {
      const form = new FormData();
      form.set("caption", caption.trim());
      form.set("author_name", author.trim());
      form.set("post_date", postDate);
      form.set("status", status);
      if (file) {
        form.set("image", await shrinkForUpload(file));
        form.set("original_size_bytes", String(file.size));
      }
      const result = await api<FeedPostSaved>(post ? `/api/v1/feed/${post.id}` : "/api/v1/feed", {
        method: post ? "PATCH" : "POST",
        body: form,
      });
      setSaved(result);
      setFile(null);
      setPreview(result.image_url);
      if (!post) {
        setCaption("");
        setStatus("published");
        setPreview("");
        if (fileRef.current) fileRef.current.value = "";
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : err instanceof Error ? err.message : "Could not save this post.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      className="rounded-[28px] bg-[#14141a] p-5 sm:p-7"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      {error ? (
        <p className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>
      ) : null}
      {saved ? (
        <div className="mb-4 rounded-2xl border border-green/30 bg-green/10 px-4 py-3 text-sm text-green">
          {post ? "Post updated." : "Post created."}
          {saved.original_size_bytes ? ` Image compressed ${formatBytes(saved.original_size_bytes)} → ${formatBytes(saved.image_size_bytes)} WebP (${saved.image_width}×${saved.image_height}).` : ""}{" "}
          <Link href="/feed" className="font-medium underline">
            View all posts
          </Link>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div>
          <span className="mb-2 block text-sm font-medium text-white">
            Image{post ? "" : <span className="text-red-400">*</span>}
          </span>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-[22px] border border-dashed border-white/15 bg-[#0c0c10] text-zinc-500 transition hover:border-purple/50"
          >
            {shownImage ? (
              <img src={shownImage} alt="Post preview" className="size-full object-cover" />
            ) : (
              <span className="flex flex-col items-center gap-2 text-sm">
                <ImagePlus className="size-8" />
                Choose image
              </span>
            )}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => pickFile(event.target.files?.[0])}
          />
          <p className="mt-2 text-xs text-zinc-500">
            {file
              ? `Selected ${file.name} (${formatBytes(file.size)}). It is converted to WebP, max 1080px wide, about 150 KB.`
              : post
                ? `Current image ${formatBytes(post.image_size_bytes)} WebP (${post.image_width}×${post.image_height}). Click to replace.`
                : "JPG, PNG, or WebP up to 10 MB. It is converted to WebP, max 1080px wide, about 150 KB."}
          </p>
        </div>

        <div className="space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-white">
              Caption<span className="text-red-400">*</span>
            </span>
            <textarea
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              rows={4}
              maxLength={2200}
              placeholder="Big Hits. Bigger Moments. Which shot was your favourite?"
              className={`${inputClass} py-3`}
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-white">Author</span>
            <input value={author} onChange={(event) => setAuthor(event.target.value)} maxLength={80} className={`${inputClass} h-12 rounded-full`} />
          </label>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-white">Post date</span>
              <input
                type="date"
                value={postDate}
                onChange={(event) => setPostDate(event.target.value)}
                className={`${inputClass} h-12 rounded-full`}
              />
            </label>
            <div>
              <span className="mb-2 block text-sm font-medium text-white">Status</span>
              <div className="flex gap-2">
                {(["published", "draft"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setStatus(value)}
                    className={`h-12 flex-1 rounded-full border text-sm font-medium capitalize transition ${
                      status === value ? "border-purple bg-purple/10 text-white" : "border-white/8 bg-[#0c0c10] text-zinc-400"
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className={`rounded-2xl px-4 py-3 text-sm ${overLimit ? "bg-amber-500/10 text-amber-300" : "bg-white/5 text-zinc-300"}`}>
            {dayTotal} / {FEED_DAILY_LIMIT} daily posts published for {postDate}
            {status === "published" ? " (including this one)" : ""}.
            {overLimit ? " This is more than the daily plan of 3 posts." : ""}
          </p>

          <div className="flex flex-wrap gap-3">
            <Link href="/feed" className="inline-flex h-12 items-center rounded-full border border-purple px-8 text-sm font-medium text-purple">
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-12 items-center rounded-full bg-purple px-8 text-sm font-medium text-white shadow-[0_0_24px_rgba(124,92,255,0.35)] disabled:opacity-60"
            >
              {saving ? "Compressing and saving…" : post ? "Save changes" : "Create post"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
