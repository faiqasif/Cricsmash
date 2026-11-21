import { errorResponse, ok } from "@/server/http";
import { asUser } from "@/server/auth";
import { answerFakeOrRealItem } from "@/server/fake-or-real-game";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const payload = await request.json();
    return await asUser(request, async () => ok(await answerFakeOrRealItem(id, payload)));
  } catch (err) {
    return errorResponse(err);
  }
}
