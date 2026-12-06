import { ok, errorResponse } from "@/server/http";
import { asUser } from "@/server/auth";
import { recheckDailyQuiz } from "@/server/daily-quiz";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    return await asUser(request, async () => ok(await recheckDailyQuiz(id)));
  } catch (err) {
    return errorResponse(err);
  }
}
