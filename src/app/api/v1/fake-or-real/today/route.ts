import { errorResponse, ok } from "@/server/http";
import { asUser } from "@/server/auth";
import { getTodayFakeOrRealGame } from "@/server/fake-or-real-game";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    return await asUser(request, async () => ok(await getTodayFakeOrRealGame()));
  } catch (err) {
    return errorResponse(err);
  }
}
