"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { FeedPageHeader } from "@/components/feed/feed-page-header";
import { FeedPostForm } from "@/components/feed/feed-post-form";
import { api } from "@/lib/api";
import type { FeedPost } from "@/lib/feed";

export default function EditFeedPostPage() {
  const params = useParams<{ id: string }>();
  const [post, setPost] = useState<FeedPost | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    api<FeedPost>(`/api/v1/feed/${params.id}`)
      .then((data) => {
        if (!cancelled) setPost(data);
      })
      .catch(() => {
        if (!cancelled) setError("Feed post not found.");
      });
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  return (
    <div>
      <FeedPageHeader title="Edit Feed Post" subtitle="Change the caption, date, or status, or replace the image." crumb="Edit" />
      {error ? (
        <p className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>
      ) : post ? (
        <FeedPostForm post={post} />
      ) : (
        <p className="text-sm text-zinc-500">Loading post...</p>
      )}
    </div>
  );
}
