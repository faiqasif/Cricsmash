"use client";

import { FeedPageHeader } from "@/components/feed/feed-page-header";
import { FeedPostForm } from "@/components/feed/feed-post-form";

export default function NewFeedPostPage() {
  return (
    <div>
      <FeedPageHeader title="Create Feed Post" subtitle="Upload an image for the app feed. It is compressed to WebP on the server." crumb="Create" />
      <FeedPostForm />
    </div>
  );
}
