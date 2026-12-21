import { api } from "@/lib/api";
import type { DailyQuizStatus } from "@/lib/daily-quiz";

export type FakeOrRealStatus = DailyQuizStatus;

export type FakeOrRealOption = {
  name: string;
  correct?: boolean;
  option?: number;
};

export type FakeOrRealItem = {
  id: string;
  title: string;
  category_name?: string;
  answer: string;
  options: FakeOrRealOption[];
};

export type FakeOrRealGame = {
  id: string;
  quiz_date: string;
  status: FakeOrRealStatus;
  times_played: number;
  items: FakeOrRealItem[];
};

export type FakeOrRealListItem = {
  id: string;
  quiz_date: string;
  status: FakeOrRealStatus;
  times_played: number;
  question_count: number;
};

export type FakeOrRealListResponse = {
  items: FakeOrRealListItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
};

export type FakeOrRealAnswer = {
  correct: boolean;
  selected_option?: number;
  correct_option?: number;
  answer?: string;
};

export function listFakeOrRealGames(params: {
  page?: number;
  pageSize?: number;
  status?: string;
  from?: string;
  to?: string;
}) {
  const query = new URLSearchParams();
  query.set("page", String(params.page ?? 1));
  query.set("page_size", String(params.pageSize ?? 10));
  if (params.status) query.set("status", params.status);
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);
  return api<FakeOrRealListResponse>(`/api/v1/fake-or-real?${query.toString()}`);
}

export async function fetchFakeOrRealCategories() {
  const data = await api<{ items: import("@/lib/questions").Category[] }>("/api/v1/fake-or-real/categories");
  return data.items;
}

export function getTodayFakeOrRealGame() {
  return api<FakeOrRealGame>("/api/v1/fake-or-real/today");
}

export function getFakeOrRealGame(id: string) {
  return api<FakeOrRealGame>(`/api/v1/fake-or-real/${id}`);
}

export function generateFakeOrRealGame(input: {
  quiz_date?: string;
  categories: { category_id: string; count: number }[];
}) {
  return api<FakeOrRealGame>("/api/v1/fake-or-real/generate", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateFakeOrRealStatus(id: string, status: FakeOrRealStatus) {
  return api<FakeOrRealGame>(`/api/v1/fake-or-real/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export function deleteFakeOrRealGame(id: string) {
  return api<void>(`/api/v1/fake-or-real/${id}`, { method: "DELETE" });
}

export function answerFakeOrRealItem(itemId: string, option: number) {
  return api<FakeOrRealAnswer>(`/api/v1/fake-or-real/items/${itemId}/answer`, {
    method: "POST",
    body: JSON.stringify({ option }),
  });
}
