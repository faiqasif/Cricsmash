"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, Pencil, Plus, Trash2 } from "lucide-react";
import { FeedPageHeader } from "@/components/feed/feed-page-header";
import { localToday } from "@/components/feed/feed-post-form";
import { ConfirmDeleteModal, openConfirm } from "@/components/ui/confirm-delete-modal";
import { api } from "@/lib/api";
import { FEED_DAILY_LIMIT, formatBytes, type FeedPost } from "@/lib/feed";

export default function FeedPage() {
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [date, setDate] = useState("");
  const [pendingDelete, setPendingDelete] = useState<FeedPost | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items: FeedPost[] }>("/api/v1/feed");
      setPosts(data.items);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load feed posts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => void load(), 0);
    return () => clearTimeout(timeout);
  }, [load]);

  const visible = useMemo(
    () => posts.filter((post) => (!status || post.status === status) && (!date || post.post_date === date)),
    [date, posts, status],
  );
  const indicatorDate = date || localToday();
  const publishedOnDate = posts.filter((post) => post.post_date === indicatorDate && post.status === "published").length;

  return (
    <div>
      <FeedPageHeader title={`Feed (${posts.length})`} subtitle="Posts shown in the app feed. The plan is 3 published posts per day." />

      {error ? (
        <p className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>
      ) : null}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative shrink-0">
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="h-12 appearance-none rounded-full border border-white/8 bg-[#16122A] py-0 pl-5 pr-11 text-sm text-zinc-300 outline-none"
          >
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
        </div>
        <input
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          className="h-12 rounded-full border border-white/8 bg-[#16122A] px-5 text-sm text-zinc-300 outline-none"
        />
        {date ? (
          <button type="button" onClick={() => setDate("")} className="text-sm text-purple hover:underline">
            All dates
          </button>
        ) : null}
        <span
          className={`rounded-full px-4 py-2 text-sm ${publishedOnDate >= FEED_DAILY_LIMIT ? "bg-green/15 text-green" : "bg-white/5 text-zinc-300"}`}
        >
          {publishedOnDate} / {FEED_DAILY_LIMIT} daily posts published {date ? `on ${date}` : "today"}
        </span>
        <Link
          href="/feed/new"
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-purple px-6 text-sm font-medium text-white shadow-[0_0_24px_rgba(124,92,255,0.4)] transition hover:bg-[#6d4dff] lg:ml-auto"
        >
          <Plus className="size-4" />
          Create Post
        </Link>
      </div>

      <div className="mt-6 overflow-x-auto rounded-[28px] bg-card">
        <table className="min-w-full text-left">
          <thead>
            <tr className="bg-[#16122A] text-xs font-medium uppercase tracking-wide text-zinc-400">
              <th className="px-5 py-4 font-medium">Image</th>
              <th className="px-5 py-4 font-medium">Caption</th>
              <th className="px-5 py-4 font-medium">Post Date</th>
              <th className="px-5 py-4 font-medium">Status</th>
              <th className="px-5 py-4 font-medium">Size</th>
              <th className="px-5 py-4 font-medium">Published</th>
              <th className="px-5 py-4 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="px-5 py-12 text-center text-sm text-zinc-500">
                  Loading posts...
                </td>
              </tr>
            ) : visible.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-12 text-center text-sm text-zinc-500">
                  No feed posts found.
                </td>
              </tr>
            ) : (
              visible.map((post) => (
                <tr key={post.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-3">
                    <img src={post.image_url} alt="" className="size-14 rounded-xl object-cover" />
                  </td>
                  <td className="max-w-[360px] px-5 py-3">
                    <p className="line-clamp-2 text-sm text-white">{post.caption}</p>
                    <p className="mt-1 text-xs text-zinc-500">{post.author_name}</p>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-sm text-zinc-300">{post.post_date}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                        post.status === "published" ? "bg-green/15 text-green" : "bg-zinc-700/80 text-zinc-300"
                      }`}
                    >
                      {post.status === "published" ? "Published" : "Draft"}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span className="inline-flex rounded-full bg-purple/15 px-3 py-1 text-xs font-medium text-purple">
                      {formatBytes(post.image_size_bytes)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-sm text-zinc-400">
                    {post.published_at ? new Date(post.published_at).toLocaleString() : "—"}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Link href={`/feed/${post.id}/edit`} className="text-zinc-400 transition hover:text-white" aria-label="Edit post">
                        <Pencil className="size-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => openConfirm(setPendingDelete, post)}
                        className="text-red-400 transition hover:text-red-300"
                        aria-label="Delete post"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDeleteModal
        open={Boolean(pendingDelete)}
        title="Delete post?"
        description="The post and its image will be permanently deleted from the app feed. This cannot be undone."
        onClose={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (!pendingDelete) return;
          await api(`/api/v1/feed/${pendingDelete.id}`, { method: "DELETE" });
          await load();
        }}
      />
    </div>
  );
}
