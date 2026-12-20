"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useFormik, type FormikErrors } from "formik";
import { ArrowLeft, Trash2 } from "lucide-react";
import { ErrorText } from "@/components/form/error-text";
import { TournamentQuestionImport } from "@/components/tournaments/tournament-question-import";
import { ConfirmDeleteModal, openConfirm } from "@/components/ui/confirm-delete-modal";
import { api, ApiError } from "@/lib/api";
import {
  fetchAllCategories,
  fillTournamentTitle,
  tournamentQuestionCategories,
  type Category,
  type Question,
} from "@/lib/questions";
import type { Tournament } from "@/lib/tournaments";
import {
  firstTournamentError,
  tournamentInitialValues,
  tournamentPayloadFromValues,
  validateTournamentForm,
  type TournamentAnswerFormValues,
  type TournamentFormValues,
} from "@/validation/tournament";

const inputClass =
  "w-full rounded-[22px] border bg-[#0c0c10] px-5 py-4 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-purple/50";
const fieldClass =
  "h-12 w-full rounded-full border bg-[#0c0c10] px-5 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-purple/50";
const labelClass = "mb-1 block text-sm font-medium text-white";
const OPTION_KEYS = ["option_1", "option_2", "option_3", "option_4"] as const;
const OPTION_LABELS = ["A", "B", "C", "D"] as const;

type TournamentFormProps = {
  templates: Question[];
  tournament?: Tournament;
};

export function TournamentForm({ templates, tournament }: TournamentFormProps) {
  const router = useRouter();
  const editing = Boolean(tournament);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [pendingDelete, setPendingDelete] = useState<TournamentAnswerFormValues | null>(null);

  const formik = useFormik<TournamentFormValues>({
    initialValues: tournamentInitialValues(templates, tournament),
    enableReinitialize: true,
    validate: validateTournamentForm,
    onSubmit: async (values, helpers) => {
      helpers.setStatus("");
      helpers.setSubmitting(true);
      try {
        const body = tournamentPayloadFromValues(values);
        if (editing && tournament) {
          await api(`/api/v1/tournaments/${tournament.id}`, {
            method: "PUT",
            body: JSON.stringify(body),
          });
        } else {
          await api("/api/v1/tournaments", {
            method: "POST",
            body: JSON.stringify(body),
          });
        }
        router.push("/tournaments");
        router.refresh();
      } catch (err) {
        helpers.setStatus(err instanceof ApiError ? err.message : "Could not save tournament.");
      } finally {
        helpers.setSubmitting(false);
      }
    },
  });

  useEffect(() => {
    fetchAllCategories()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  const quizCategories = useMemo(() => {
    const byId = new Map(tournamentQuestionCategories(categories).map((item) => [item.id, item]));
    for (const answer of formik.values.answers) {
      if (!answer.category_id || byId.has(answer.category_id)) continue;
      const known = categories.find((item) => item.id === answer.category_id);
      if (known) byId.set(known.id, known);
    }
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [categories, formik.values.answers]);

  useEffect(() => {
    if (quizCategories.length === 0) {
      setSelectedCategoryId("");
      return;
    }
    if (!quizCategories.some((category) => category.id === selectedCategoryId)) {
      setSelectedCategoryId(quizCategories[0].id);
    }
  }, [quizCategories, selectedCategoryId]);

  const visibleAnswers = formik.values.answers
    .map((answer, index) => ({ answer, index }))
    .filter(({ answer }) => selectedCategoryId && answer.category_id === selectedCategoryId);

  function applyTournament(next: Tournament) {
    void formik.setValues(tournamentInitialValues([], next));
    if (next.answers.some((item) => item.question_category_id === selectedCategoryId)) return;
    const first = next.answers.find((item) => item.question_category_id)?.question_category_id;
    if (first) setSelectedCategoryId(first);
  }

  async function deleteAnswer(answer: TournamentAnswerFormValues) {
    const nextAnswers = formik.values.answers.filter((item) => item.client_id !== answer.client_id);
    if (editing && tournament) {
      await api(`/api/v1/tournaments/${tournament.id}`, {
        method: "PUT",
        body: JSON.stringify(tournamentPayloadFromValues({ ...formik.values, answers: nextAnswers })),
      });
      if (answer.is_specific && answer.question_id) {
        await api(`/api/v1/questions/${answer.question_id}`, { method: "DELETE" });
      }
    }
    void formik.setFieldValue("answers", nextAnswers);
  }

  async function saveTournament() {
    const errors = validateTournamentForm(formik.values);
    const message = firstTournamentError(errors);
    void formik.setErrors(errors as FormikErrors<TournamentFormValues>);
    void formik.setTouched({
      name: true,
      answers: formik.values.answers.map(() => ({
        option_1: true,
        option_2: true,
        option_3: true,
        option_4: true,
        correct_option: true,
      })),
    });
    if (message) {
      formik.setStatus(message);
      return;
    }

    formik.setStatus("");
    formik.setSubmitting(true);
    try {
      const body = tournamentPayloadFromValues(formik.values);
      if (editing && tournament) {
        await api(`/api/v1/tournaments/${tournament.id}`, {
          method: "PUT",
          body: JSON.stringify(body),
        });
      } else {
        await api("/api/v1/tournaments", {
          method: "POST",
          body: JSON.stringify(body),
        });
      }
      router.push("/tournaments");
      router.refresh();
    } catch (err) {
      formik.setStatus(err instanceof ApiError ? err.message : "Could not save tournament.");
    } finally {
      formik.setSubmitting(false);
    }
  }

  function fieldError(name: string) {
    const touched = getPath(formik.touched, name);
    const error = getPath(formik.errors, name);
    return touched ? error : undefined;
  }

  return (
    <>
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void saveTournament();
      }}
      noValidate
      className="pb-10"
    >
      <div className="rounded-[28px] bg-[#14141a] px-6 py-8 sm:px-8">
        <Link
          href="/tournaments"
          className="mb-5 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
        >
          <ArrowLeft className="size-4" />
          Back to tournaments
        </Link>

        <h1 className="text-[32px] font-semibold tracking-tight text-white">
          {editing ? "Edit tournament" : "Add a new Tournament"}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          {editing
            ? "Upload an Excel file to add questions. Each row is placed in the category named in the file."
            : "Enter a tournament name. Questions are added from the tournament page after it is saved."}
        </p>

        {formik.status ? (
          <p className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {formik.status}
          </p>
        ) : null}

        <div className="mt-8">
          <label className="block">
            <span className={labelClass}>
              Tournament Name<span className="text-red-400">*</span>
            </span>
            <input
              name="name"
              value={formik.values.name}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              placeholder="Enter Tournament Name"
              className={`mt-3 ${fieldClass} ${fieldError("name") ? "border-red-500/50" : "border-white/8"}`}
            />
            <ErrorText message={fieldError("name")} />
          </label>
        </div>

        {editing && tournament ? (
          <div className="mt-8">
            <div className="flex flex-wrap items-center gap-3">
              <TournamentQuestionImport
                tournamentId={tournament.id}
                categoryName={quizCategories.find((item) => item.id === selectedCategoryId)?.name || quizCategories[0]?.name || "Quiz Tournament Team"}
                onSaved={applyTournament}
              />
            </div>
            {quizCategories.length > 0 ? (
              <div className="mt-8">
                <p className={labelClass}>Category</p>
                <p className="mb-3 text-sm text-zinc-500">
                  Questions from the Excel file appear under the category named in each row.
                </p>
                <div className="flex flex-wrap gap-2">
                  {quizCategories.map((category) => {
                    const selected = category.id === selectedCategoryId;
                    return (
                      <button
                        type="button"
                        key={category.id}
                        onClick={() => setSelectedCategoryId(category.id)}
                        className={`h-10 rounded-full px-5 text-sm font-medium transition ${
                          selected
                            ? "bg-purple text-white"
                            : "border border-white/10 bg-[#121218] text-zinc-300 hover:border-purple/50"
                        }`}
                      >
                        {category.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="mt-8 rounded-2xl border border-white/8 bg-[#121218] px-5 py-4 text-sm text-zinc-400">
                No tournament categories yet. Add a category such as Quiz Tournament Team, then upload the Excel file.
              </p>
            )}
            {quizCategories.length > 0 && visibleAnswers.length === 0 ? (
              <p className="mt-8 rounded-2xl border border-white/8 bg-[#121218] px-5 py-4 text-sm text-zinc-400">
                No questions in this category yet. Upload an Excel file to add them.
              </p>
            ) : null}
            {visibleAnswers.map(({ answer }, visibleIndex) => {
              const correct = Number(answer.correct_option);
              return (
                <div key={answer.client_id || answer.question_id} className="mt-8 rounded-2xl border border-white/8 bg-[#121218] px-5 py-5">
                  <div className="flex items-start gap-3">
                    <h2 className="text-lg font-semibold text-white">Question {visibleIndex + 1}</h2>
                    <span
                      className={`mt-1 rounded-full px-3 py-1 text-xs font-medium ${
                        answer.used ? "bg-green/15 text-green" : "bg-white/8 text-zinc-400"
                      }`}
                    >
                      Used: {answer.used ? "Yes" : "No"}
                    </span>
                    <button
                      type="button"
                      aria-label={`Delete ${answer.title}`}
                      onClick={() => openConfirm(setPendingDelete, answer)}
                      className="ml-auto inline-flex size-9 items-center justify-center rounded-full border border-white/10 text-zinc-400 transition hover:border-red-500/40 hover:text-red-400"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <p className="mt-3 text-sm text-zinc-200">{fillTournamentTitle(answer.title, formik.values.name)}</p>
                  <div className="mt-4 grid gap-2 md:grid-cols-2">
                    {OPTION_KEYS.map((name, optionIndex) => {
                      const selected = correct === optionIndex + 1;
                      return (
                        <p key={name} className={`rounded-full border px-4 py-3 text-sm ${selected ? "border-purple text-white" : "border-white/8 text-zinc-400"}`}>
                          {OPTION_LABELS[optionIndex]}. {answer[name] || "—"}
                          {selected ? " · correct" : ""}
                        </p>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/tournaments"
            className="inline-flex h-12 items-center rounded-full border border-purple px-8 text-sm font-medium text-purple"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={formik.isSubmitting}
            className="inline-flex h-12 items-center rounded-full bg-purple px-8 text-sm font-medium text-white shadow-[0_0_24px_rgba(124,92,255,0.35)] disabled:opacity-60"
          >
            {formik.isSubmitting ? "Saving..." : "Save Tournament"}
          </button>
        </div>
      </div>
    </form>
      <ConfirmDeleteModal
        open={Boolean(pendingDelete)}
        title="Delete question?"
        description={
          pendingDelete
            ? `“${pendingDelete.title}” will be removed from this tournament. This cannot be undone.`
            : ""
        }
        onClose={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (!pendingDelete) return;
          await deleteAnswer(pendingDelete);
        }}
      />
    </>
  );
}

function getPath(source: unknown, path: string): string | undefined {
  const value = path.split(".").reduce<unknown>((current, key) => {
    if (current == null || typeof current !== "object") return undefined;
    return (current as Record<string, unknown>)[key];
  }, source);
  return typeof value === "string" ? value : undefined;
}
