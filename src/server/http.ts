import { NextResponse } from "next/server";

export function ok(data: unknown, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function fail(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export function empty() {
  return new NextResponse(null, { status: 204 });
}

export function errorResponse(err: unknown) {
  if (err instanceof Error && (err.name === "PlayerInputError" || err.name === "PlayerVersionError")) {
    return fail(400, "invalid_input", err.message);
  }
  if (err instanceof Error && err.name === "PlayerNotFoundError") {
    return fail(404, "not_found", err.message);
  }
  if (err instanceof Error && err.name === "TeamInputError") {
    return fail(400, "invalid_input", err.message);
  }
  if (err instanceof Error && err.name === "TeamNotFoundError") {
    return fail(404, "not_found", err.message);
  }
  if (err instanceof Error && err.name === "TeamConflictError") {
    return fail(409, "conflict", err.message);
  }
  if (err instanceof Error && err.name === "PlayerDayInputError") {
    return fail(400, "invalid_input", err.message);
  }
  if (err instanceof Error && err.name === "PlayerDayNotFoundError") {
    return fail(404, "not_found", err.message);
  }
  if (err instanceof Error && err.name === "PlayerDayConflictError") {
    return fail(409, "conflict", err.message);
  }
  if (err instanceof Error && (err.name === "GuessStatInputError")) {
    return fail(400, "invalid_input", err.message);
  }
  if (err instanceof Error && err.name === "GuessStatNotFoundError") {
    return fail(404, "not_found", err.message);
  }
  if (err instanceof Error && err.name === "NotificationInputError") {
    return fail(400, "invalid_input", err.message);
  }
  if (err instanceof Error && err.name === "FeedInputError") {
    return fail(400, "invalid_input", err.message);
  }
  if (err instanceof Error && err.name === "FeedNotFoundError") {
    return fail(404, "not_found", err.message);
  }
  if (err instanceof Error && err.name === "CatalogInputError") {
    return fail(400, "invalid_input", err.message);
  }
  if (err instanceof Error && err.name === "CatalogNotFoundError") {
    return fail(404, "not_found", err.message);
  }
  if (err instanceof Error && err.name === "CatalogConflictError") {
    return fail(409, "conflict", err.message);
  }
  if (err instanceof Error && err.name === "AuthError") {
    const status = "status" in err && typeof err.status === "number" ? err.status : 401;
    return fail(status, "unauthorized", err.message);
  }
  if (err instanceof Error && err.name === "FirebaseError") {
    const code = "code" in err ? String(err.code) : "";
    if (code === "permission-denied" || code === "storage/unauthorized") {
      return fail(
        403,
        "permission_denied",
        "Firebase blocked this request. Sign in, and publish rules that allow signed-in access to players, playerCatalog, playerChanges, guessPlayerStats, notifications, categories, questions, teamOfTheDay, playerOfTheDay, dailyQuizzes, and fakeOrRealGames.",
      );
    }
    return fail(502, "firebase_error", err.message);
  }
  const message = err instanceof Error ? err.message : "Request failed";
  return fail(500, "error", message);
}
