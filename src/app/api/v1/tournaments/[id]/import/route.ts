import { errorResponse, ok } from "@/server/http";
import { asUser } from "@/server/auth";
import { CatalogInputError } from "@/server/catalog";
import { importTournamentQuestions } from "@/server/tournaments";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as unknown;
    if (!body || typeof body !== "object" || !Array.isArray((body as { questions?: unknown }).questions)) {
      throw new CatalogInputError("Add at least one question");
    }
    return await asUser(request, async () => ok(await importTournamentQuestions(id, body)));
  } catch (err) {
    return errorResponse(err);
  }
}
