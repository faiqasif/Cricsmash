import { errorResponse, ok } from "@/server/http";
import { asUser } from "@/server/auth";
import { createFeedPost, listFeedPosts } from "@/server/feed";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    return await asUser(request, async () => ok({ items: await listFeedPosts() }));
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    return await asUser(request, async () => ok(await createFeedPost(form), 201));
  } catch (err) {
    return errorResponse(err);
  }
}
