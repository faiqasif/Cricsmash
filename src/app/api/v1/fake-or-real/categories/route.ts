import { errorResponse, ok } from "@/server/http";
import { asUser } from "@/server/auth";
import { fakeOrRealCategories } from "@/server/catalog";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    return await asUser(request, async () => ok({ items: await fakeOrRealCategories() }));
  } catch (err) {
    return errorResponse(err);
  }
}
