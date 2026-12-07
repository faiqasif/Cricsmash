import { errorResponse, ok } from "@/server/http";
import { asUser } from "@/server/auth";
import { updateDailyQuizItem } from "@/server/daily-quiz";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; itemId: string }> };

export async function PATCH(request: Request, context: Context) {
  try {
    const { id, itemId } = await context.params;
    const payload = await request.json();
    return await asUser(request, async () => ok(await updateDailyQuizItem(id, itemId, payload)));
  } catch (err) {
    return errorResponse(err);
  }
}
