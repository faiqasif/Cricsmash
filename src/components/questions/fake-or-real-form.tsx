"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { ErrorText } from "@/components/form/error-text";
import { StatusCard } from "@/components/questions/tournament-question-fields";
import { api, ApiError } from "@/lib/api";
import { FOR_CATEGORY_NAMES, type Category, type FakeOrRealSectionType, type Question } from "@/lib/questions";

const inputClass =
  "w-full rounded-[22px] border bg-[#0c0c10] px-5 py-4 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-purple/50";
const labelClass = "mb-1 block text-sm font-medium text-white";

const SECTION_PATH = {
  general: "/questions/general",
  recent_match: "/questions/recent",
  famous_match: "/questions/famous",
} as const;

export function FakeOrRealForm({
  section,
  question,
  categories,
}: {
  section: FakeOrRealSectionType;
  question?: Question;
  categories: Category[];
}) {
  const router = useRouter();
  const categoryName = FOR_CATEGORY_NAMES[section];
  const listHref = `${SECTION_PATH[section]}?tab=fake`;
  const existing = categories.find((item) => item.name.toLowerCase() === categoryName.toLowerCase());
  const [title, setTitle] = useState(question?.title ?? "");
  const [answer, setAnswer] = useState<"Fake" | "Real" | "">(
    question?.correct_option === 1 ? "Fake" : question?.correct_option === 2 ? "Real" : "",
  );
  const [useAnswerStatement, setUseAnswerStatement] = useState(question?.use_answer_statement === true);
  const [answerStatement, setAnswerStatement] = useState(question?.answer_template ?? "");
  const [statementError, setStatementError] = useState("");
  const [status, setStatus] = useState<"active" | "inactive">(question?.status ?? "active");
  const [titleError, setTitleError] = useState("");
  const [answerError, setAnswerError] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!question) return;
    setTitle(question.title);
    setAnswer(question.correct_option === 1 ? "Fake" : question.correct_option === 2 ? "Real" : "");
    setUseAnswerStatement(question.use_answer_statement === true);
    setAnswerStatement(question.answer_template ?? "");
    setStatus(question.status);
  }, [question]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = title.trim();
    let invalid = false;
    if (trimmed.length < 8) {
      setTitleError("Enter at least 8 characters");
      invalid = true;
    } else if (trimmed.length > 500) {
      setTitleError("Must be 500 characters or fewer");
      invalid = true;
    } else {
      setTitleError("");
    }
    if (answer !== "Fake" && answer !== "Real") {
      setAnswerError("Select Fake or Real");
      invalid = true;
    } else {
      setAnswerError("");
    }
    const statement = answerStatement.trim();
    if (useAnswerStatement && (statement.length < 8 || statement.length > 500)) {
      setStatementError(statement.length > 500 ? "Must be 500 characters or fewer" : "Enter at least 8 characters");
      invalid = true;
    } else {
      setStatementError("");
    }
    if (invalid) return;
    setSaving(true);
    setFormError("");
    try {
      const body = {
        type: "fake_or_real",
        title: trimmed,
        category_id: existing?.id ?? question?.category_id ?? "",
        category_name: categoryName,
        status,
        correct_answer: answer,
        correct_option: answer === "Fake" ? 1 : 2,
        use_answer_statement: useAnswerStatement,
        answer_template: statement,
      };
      if (question) {
        await api(`/api/v1/questions/${question.id}`, { method: "PUT", body: JSON.stringify(body) });
      } else {
        await api("/api/v1/questions", { method: "POST", body: JSON.stringify(body) });
      }
      router.push(listHref);
      router.refresh();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Could not save question.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(event) => void save(event)} noValidate className="pb-10">
      <div className="rounded-[28px] bg-[#14141a] px-6 py-8 sm:px-8">
        <Link href={listHref} className="mb-5 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white">
          <ArrowLeft className="size-4" />
          Back to all questions
        </Link>
        <h1 className="text-[32px] font-semibold tracking-tight text-white">
          {question ? "Edit question" : "Add a new question"}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">Create a statement for the Fake or Real game.</p>
        {formError ? (
          <p className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{formError}</p>
        ) : null}
        <div className="mt-8">
          <label className="block">
            <span className={labelClass}>
              Statement title<span className="text-red-400">*</span>
            </span>
            <p className="mb-3 text-sm text-zinc-500">Enter the statement exactly as it will appear to users.</p>
            <textarea
              name="title"
              rows={4}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. India won the 2011 Cricket World Cup."
              className={`${inputClass} resize-none ${titleError ? "border-red-500/50" : "border-white/8"}`}
            />
            <ErrorText message={titleError} />
          </label>
        </div>
        <div className="mt-8">
          <span className={labelClass}>
            Correct answer<span className="text-red-400">*</span>
          </span>
          <p className="mb-4 text-sm text-zinc-500">Choose whether the statement is fake or real.</p>
          <div className="flex flex-wrap gap-3">
            {(["Fake", "Real"] as const).map((option) => {
              const selected = answer === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setAnswer(option)}
                  className={`h-12 rounded-full px-8 text-sm font-medium ${
                    selected ? "bg-purple text-white" : "border border-white/10 text-zinc-300"
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
          <ErrorText message={answerError} />
        </div>
        <div className="mt-8">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={useAnswerStatement}
              onChange={(event) => setUseAnswerStatement(event.target.checked)}
              className="mt-1 size-4 shrink-0 accent-[var(--purple)]"
            />
            <span>
              <span className={labelClass}>Use an answer statement</span>
              <span className="block text-sm text-zinc-500">
                Optional. Turn this on to save the real answer that is shown with this statement.
              </span>
            </span>
          </label>
          {useAnswerStatement ? (
            <label className="mt-4 block">
              <span className={labelClass}>
                Answer statement<span className="text-red-400">*</span>
              </span>
              <textarea
                rows={4}
                value={answerStatement}
                onChange={(event) => setAnswerStatement(event.target.value)}
                placeholder="e.g. Virat Kohli has scored 80 international centuries."
                className={`${inputClass} resize-none ${statementError ? "border-red-500/50" : "border-white/8"}`}
              />
              <ErrorText message={statementError} />
            </label>
          ) : null}
        </div>
        <div className="mt-8">
          <span className={labelClass}>
            Category<span className="text-red-400">*</span>
          </span>
          <p className="mb-3 text-sm text-zinc-500">This statement is assigned to {categoryName}.</p>
          <span className="inline-flex h-12 items-center rounded-full border border-white/8 bg-[#0c0c10] px-5 text-sm text-white">
            {categoryName}
          </span>
        </div>
        <div className="mt-8">
          <p className={labelClass}>
            Status<span className="text-red-400">*</span>
          </p>
          <p className="mb-3 text-sm text-zinc-500">Set the status of this question</p>
          <div className="grid gap-4 md:grid-cols-2">
            <StatusCard
              selected={status === "active"}
              title="Active"
              description="Question will be available in games."
              onClick={() => setStatus("active")}
            />
            <StatusCard
              selected={status === "inactive"}
              title="Inactive"
              description="Question will not be available in games."
              onClick={() => setStatus("inactive")}
            />
          </div>
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={listHref} className="inline-flex h-12 items-center rounded-full border border-purple px-8 text-sm font-medium text-purple">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-12 items-center rounded-full bg-purple px-8 text-sm font-medium text-white shadow-[0_0_24px_rgba(124,92,255,0.35)] disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Question"}
          </button>
        </div>
      </div>
    </form>
  );
}
