import { errorResponse, ok } from "@/server/http";
import { asUser } from "@/server/auth";
import { importGuessPlayerStats } from "@/server/guess-player-stats";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    return await asUser(request, async () => ok(await importGuessPlayerStats(payload)));
  } catch (err) {
    return errorResponse(err);
  }
}
