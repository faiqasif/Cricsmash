import { empty, errorResponse, ok } from "@/server/http";
import { asUser } from "@/server/auth";
import { deleteFeedPost, getFeedPost, updateFeedPost } from "@/server/feed";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    return await asUser(request, async () => ok(await getFeedPost(id)));
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const form = await request.formData();
    return await asUser(request, async () => ok(await updateFeedPost(id, form)));
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    return await asUser(request, async () => {
      await deleteFeedPost(id);
      return empty();
    });
  } catch (err) {
    return errorResponse(err);
  }
}
