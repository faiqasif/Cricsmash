"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ConfirmDeleteModal, openConfirm } from "@/components/ui/confirm-delete-modal";
import { FakeOrRealImport } from "@/components/questions/fake-or-real-import";
import { GeneralQuestionImport } from "@/components/questions/general-question-import";
import { QuestionsTable } from "@/components/questions/questions-table";
import { api } from "@/lib/api";
import {
  CHOICE_QUESTION_SECTIONS,
  FOR_CATEGORY_NAMES,
  type Category,
  type CategoryListResponse,
  type ChoiceQuestionType,
  type Question,
  type QuestionListResponse,
} from "@/lib/questions";

export function ChoiceQuestionsPage({ type }: { type: ChoiceQuestionType }) {
  const section = CHOICE_QUESTION_SECTIONS[type];
  const forName = FOR_CATEGORY_NAMES[type];
  const [tab, setTab] = useState<"quiz" | "fake">("quiz");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(5);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [used, setUsed] = useState("");
  const [error, setError] = useState("");
  const [pendingDelete, setPendingDelete] = useState<Question | null>(null);
  const [togglingUsedId, setTogglingUsedId] = useState<string | null>(null);
  const fake = tab === "fake";
  const requestId = useRef(0);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tab") === "fake") setTab("fake");
  }, []);

  useEffect(() => {
    api<CategoryListResponse>("/api/v1/categories?page_size=50")
      .then((data) => setCategories(data.items))
      .catch(() => setCategories([]));
  }, []);

  const load = useCallback(async (silent = false) => {
    const current = ++requestId.current;
    if (!silent) setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("page_size", String(pageSize));
      if (query.trim()) params.set("q", query.trim());
      if (used) params.set("used", used);
      if (fake) {
        const listed = await api<CategoryListResponse>("/api/v1/categories?page_size=50");
        if (current !== requestId.current) return;
        setCategories(listed.items);
        const match = listed.items.find((item) => item.name.toLowerCase() === forName.toLowerCase());
        if (!match) {
          setQuestions([]);
          setTotal(0);
          setTotalPages(0);
          return;
        }
        params.set("type", "fake_or_real");
        params.set("category_id", match.id);
      } else {
        params.set("type", type);
      }
      const data = await api<QuestionListResponse>(`/api/v1/questions?${params.toString()}`);
      if (current !== requestId.current) return;
      if (data.total_pages > 0 && page > data.total_pages) {
        setPage(data.total_pages);
        return;
      }
      setQuestions(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (err) {
      if (current !== requestId.current) return;
      setError(err instanceof Error ? err.message : "Could not load questions.");
      setQuestions([]);
      setTotal(0);
      setTotalPages(0);
    } finally {
      if (current === requestId.current && !silent) setLoading(false);
    }
  }, [query, used, page, pageSize, type, fake, forName]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      void load();
    }, 250);
    return () => clearTimeout(timeout);
  }, [load]);

  const tabs = (
    <div className="mt-4 flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => {
          setTab("quiz");
          setPage(1);
          setQuestions([]);
          setTotal(0);
          setLoading(true);
        }}
        className={`h-10 rounded-full px-5 text-sm font-medium ${tab === "quiz" ? "bg-purple text-white" : "border border-white/10 text-zinc-300"}`}
      >
        Daily quiz
      </button>
      <button
        type="button"
        onClick={() => {
          setTab("fake");
          setPage(1);
          setQuestions([]);
          setTotal(0);
          setLoading(true);
        }}
        className={`h-10 rounded-full px-5 text-sm font-medium ${tab === "fake" ? "bg-purple text-white" : "border border-white/10 text-zinc-300"}`}
      >
        Fake or Real
      </button>
    </div>
  );

  return (
    <div>
      {error ? (
        <p className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      ) : null}
      <QuestionsTable
        questions={questions}
        categories={categories}
        total={total}
        loading={loading}
        query={query}
        status=""
        used={used}
        categoryId=""
        page={page}
        pageSize={pageSize}
        totalPages={totalPages}
        basePath={fake ? `${section.path}/fake` : section.path}
        title={fake ? forName : section.heading}
        description={
          fake
            ? "Upload statements for the Fake or Real game. The correct answer is Fake or Real."
            : `Create and manage ${section.heading.toLowerCase()} used in games and quizzes`
        }
        showCategoryFilter={false}
        showUsed
        showCorrect={fake}
        headerExtra={tabs}
        toolbarExtra={
          fake ? (
            <FakeOrRealImport categoryName={forName} onSaved={() => load(true)} />
          ) : (
            <GeneralQuestionImport
              type={type}
              categoryName={section.name}
              downloadName={`${type.replaceAll("_", "-")}-template.xlsx`}
              heading={`Import ${section.heading.toLowerCase()}`}
              onSaved={() => load(true)}
            />
          )
        }
        onQueryChange={(value) => {
          setQuery(value);
          setPage(1);
        }}
        onStatusChange={() => undefined}
        onUsedChange={(value) => {
          setUsed(value);
          setPage(1);
        }}
        onCategoryChange={() => undefined}
        onPageChange={setPage}
        onDelete={(question) => openConfirm(setPendingDelete, question)}
        onToggleUsed={async (question) => {
          setTogglingUsedId(question.id);
          setError("");
          try {
            await api(`/api/v1/questions/${question.id}/used`, {
              method: "PATCH",
              body: JSON.stringify({ used: !question.used }),
            });
            await load(true);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not update Used.");
          } finally {
            setTogglingUsedId(null);
          }
        }}
        togglingUsedId={togglingUsedId}
      />
      <ConfirmDeleteModal
        open={Boolean(pendingDelete)}
        title="Delete question?"
        description={
          pendingDelete
            ? `“${pendingDelete.title}” will be permanently deleted. This cannot be undone.`
            : ""
        }
        onClose={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (!pendingDelete) return;
          await api(`/api/v1/questions/${pendingDelete.id}`, { method: "DELETE" });
          await load();
        }}
      />
    </div>
  );
}
