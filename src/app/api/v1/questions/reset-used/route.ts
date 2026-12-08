import { errorResponse, ok } from "@/server/http";
import { asUser } from "@/server/auth";
import { resetSectionUsed } from "@/server/catalog";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    return await asUser(request, async () => ok(await resetSectionUsed(payload)));
  } catch (err) {
    return errorResponse(err);
  }
}
