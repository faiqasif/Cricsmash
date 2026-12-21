"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useFormik } from "formik";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { ErrorText } from "@/components/form/error-text";
import { StatusCard, TournamentQuestionFields } from "@/components/questions/tournament-question-fields";
import { PlayerCountriesField } from "@/components/questions/player-countries-field";
import { PlayerQuestionTitle } from "@/components/questions/player-question-title";
import { api, ApiError } from "@/lib/api";
import { choiceQuestionSection, forTemplateCategories, isQuizTournamentCategory, tournamentQuestionCategories, type Category, type Question, type QuestionType } from "@/lib/questions";
import {
  questionInitialValues,
  questionPayloadFromValues,
  questionSchema,
  type QuestionFormValues,
} from "@/validation/question";

const inputClass =
  "w-full rounded-[22px] border bg-[#0c0c10] px-5 py-4 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-purple/50";
const fieldClass =
  "h-12 w-full appearance-none rounded-full border bg-[#0c0c10] px-5 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-purple/50";
const labelClass = "mb-1 block text-sm font-medium text-white";
const OPTION_KEYS = ["option_1", "option_2", "option_3", "option_4"] as const;
const OPTION_LABELS = ["A", "B", "C", "D"] as const;

type QuestionFormProps = {
  question?: Question;
  categories: Category[];
  type?: QuestionType;
};

export function QuestionForm({ question, categories, type = "player" }: QuestionFormProps) {
  const router = useRouter();
  const editing = Boolean(question);
  const choiceSection = choiceQuestionSection(type);
  const isChoice = Boolean(choiceSection);
  const isTournament = type === "tournament";
  const isPlayer = type === "player";
  const isTemplate = type === "for_template";
  const tournamentCategories = isTournament ? tournamentQuestionCategories(categories) : isTemplate ? forTemplateCategories(categories) : categories;
  const listHref = choiceSection?.path ?? (type === "tournament" ? "/questions/tournament" : isTemplate ? "/questions/fake-or-real-templates" : "/questions/player");

  const formik = useFormik<QuestionFormValues>({
    initialValues: questionInitialValues(question),
    enableReinitialize: true,
    validationSchema: questionSchema(type),
    onSubmit: async (values, helpers) => {
      helpers.setStatus("");
      try {
        const body = questionPayloadFromValues(values, type);
        if (editing && question) {
          await api(`/api/v1/questions/${question.id}`, {
            method: "PUT",
            body: JSON.stringify(body),
          });
        } else {
          await api("/api/v1/questions", {
            method: "POST",
            body: JSON.stringify(body),
          });
        }
        router.push(listHref);
        router.refresh();
      } catch (err) {
        helpers.setStatus(err instanceof ApiError ? err.message : "Could not save question.");
      }
    },
  });

  useEffect(() => {
    if (!isChoice || !choiceSection || formik.values.category_id) return;
    const category =
      categories.find((item) => item.name.toLowerCase() === choiceSection.name.toLowerCase()) ??
      (choiceSection.type === "general"
        ? categories.find((item) => item.name.toLowerCase() === "general knowledge")
        : undefined);
    if (category) {
      void formik.setFieldValue("category_id", category.id, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories, isChoice, choiceSection, formik.values.category_id]);

  useEffect(() => {
    if (!isTournament || formik.values.category_id) return;
    const category = categories.find((item) => isQuizTournamentCategory(item.name));
    if (category) {
      void formik.setFieldValue("category_id", category.id, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories, isTournament, formik.values.category_id]);

  function fieldError(name: keyof QuestionFormValues) {
    const error = formik.touched[name] ? formik.errors[name] : undefined;
    return typeof error === "string" ? error : undefined;
  }

  return (
    <form onSubmit={formik.handleSubmit} noValidate className="pb-10">
      <div className="rounded-[28px] bg-[#14141a] px-6 py-8 sm:px-8">
        <Link
          href={listHref}
          className="mb-5 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
        >
          <ArrowLeft className="size-4" />
          Back to all questions
        </Link>

        <h1 className="text-[32px] font-semibold tracking-tight text-white">
          {editing ? "Edit question" : "Add a new question"}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">Create a new question to be used in games.</p>

        {formik.status ? (
          <p className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {formik.status}
          </p>
        ) : null}

        {isTournament ? (
          <div className="mt-8">
            <TournamentQuestionFields
              values={formik.values}
              categories={tournamentCategories}
              fieldError={fieldError}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              onStatusChange={(status) => void formik.setFieldValue("status", status)}
              onTitleChange={(title) => void formik.setFieldValue("title", title)}
            />
          </div>
        ) : (
          <>
            <div className="mt-8">
              {isPlayer || isTemplate ? (
                isTemplate ? (
                  <div>
                    <label className="block">
                    <span className={labelClass}>
                      Statement template<span className="text-red-400">*</span>
                    </span>
                    <p className="mb-3 text-sm text-zinc-500">
                      The Fake or Real answer is filled in when a game is generated. Use tokens such as {"{Player A}"}, {"{player_name}"}, {"{format}"}, {"{number}"}, and {"{tournament_name}"}.
                    </p>
                    <textarea
                      name="title"
                      rows={4}
                      value={formik.values.title}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      className={`${inputClass} resize-none ${fieldError("title") ? "border-red-500/50" : "border-white/8"}`}
                    />
                    <ErrorText message={fieldError("title")} />
                    </label>
                    <label className="mt-6 flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        name="use_answer_statement"
                        checked={formik.values.use_answer_statement}
                        onChange={(event) => void formik.setFieldValue("use_answer_statement", event.target.checked)}
                        className="mt-1 size-4 shrink-0 accent-[var(--purple)]"
                      />
                      <span>
                        <span className={labelClass}>Use an answer statement</span>
                        <span className="block text-sm text-zinc-500">
                          Optional. Turn this on to write the real-stat answer that is saved with each generated statement.
                        </span>
                      </span>
                    </label>
                    {formik.values.use_answer_statement ? (
                      <label className="mt-4 block">
                        <span className={labelClass}>
                          Answer statement<span className="text-red-400">*</span>
                        </span>
                        <p className="mb-3 text-sm text-zinc-500">
                          Edit this statement at any time. When a game is generated, the same tokens are filled with the real values, even if the statement shown to the player is Fake. Use the statement tokens, plus {"{stat_a}"} and {"{stat_b}"} for each player in a comparison.
                        </p>
                        <textarea
                          name="answer_template"
                          rows={4}
                          value={formik.values.answer_template}
                          onChange={formik.handleChange}
                          onBlur={formik.handleBlur}
                          placeholder="e.g. {player_name}'s highest individual score in {format} is {number}."
                          className={`${inputClass} resize-none ${fieldError("answer_template") ? "border-red-500/50" : "border-white/8"}`}
                        />
                        <ErrorText message={fieldError("answer_template")} />
                      </label>
                    ) : null}
                  </div>
                ) : (
                <PlayerQuestionTitle
                  title={formik.values.title}
                  error={fieldError("title")}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  onTitleChange={(title) => void formik.setFieldValue("title", title)}
                />
                )
              ) : (
                <label className="block">
                  <span className={labelClass}>
                    Question Title<span className="text-red-400">*</span>
                  </span>
                  <p className="mb-3 text-sm text-zinc-500">
                    Enter the question exactly as it will appear to users.
                  </p>
                  <textarea
                    name="title"
                    rows={4}
                    value={formik.values.title}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    placeholder={
                      isChoice
                        ? "e.g. Who won the 2023 ODI World Cup?"
                        : "e.g. Which of these players has the highest batting average (odi/test/t20) ?"
                    }
                    className={`${inputClass} resize-none ${
                      fieldError("title") ? "border-red-500/50" : "border-white/8"
                    }`}
                  />
                  <ErrorText message={fieldError("title")} />
                </label>
              )}
            </div>

            {isChoice ? (
              <div className="mt-8">
                <span className={labelClass}>
                  Answer Options<span className="text-red-400">*</span>
                </span>
                <p className="mb-4 text-sm text-zinc-500">
                  Enter four options, then select the radio next to the correct answer.
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  {OPTION_KEYS.map((name, optionIndex) => {
                    const selected = formik.values.correct_option === String(optionIndex + 1);
                    return (
                      <div key={name}>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              void formik.setFieldValue("correct_option", String(optionIndex + 1));
                              void formik.setFieldTouched("correct_option", true, false);
                            }}
                            className={`flex size-6 shrink-0 items-center justify-center rounded-full border ${
                              selected ? "border-purple" : "border-zinc-500"
                            }`}
                            aria-label={`Mark option ${OPTION_LABELS[optionIndex]} as correct`}
                          >
                            {selected ? <span className="size-3 rounded-full bg-purple" /> : null}
                          </button>
                          <span className="w-4 shrink-0 text-sm font-medium text-zinc-400">
                            {OPTION_LABELS[optionIndex]}
                          </span>
                          <div className="min-w-0 flex-1">
                            <input
                              name={name}
                              value={formik.values[name]}
                              onChange={formik.handleChange}
                              onBlur={formik.handleBlur}
                              placeholder={`Option ${optionIndex + 1}`}
                              className={`${fieldClass} ${
                                fieldError(name) ? "border-red-500/50" : "border-white/8"
                              }`}
                            />
                          </div>
                        </div>
                        <div className="pl-[52px]">
                          <ErrorText message={fieldError(name)} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <ErrorText message={fieldError("correct_option")} />
              </div>
            ) : null}

            <div className="mt-8">
              <span className={labelClass}>
                Category<span className="text-red-400">*</span>
              </span>
              {isChoice ? (
                <>
                  <p className="mb-3 text-sm text-zinc-500">
                    All questions in this section are assigned to {choiceSection?.name}.
                  </p>
                  <span className="inline-flex h-12 items-center rounded-full border border-white/8 bg-[#0c0c10] px-5 text-sm text-white">
                    {choiceSection?.name}
                  </span>
                </>
              ) : (
                <>
                  <p className="mb-3 text-sm text-zinc-500">Select the category this questions belong to.</p>
                  <div className="relative max-w-xl">
                    <select
                      name="category_id"
                      value={formik.values.category_id}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      className={`${fieldClass} pr-10 ${
                        fieldError("category_id") ? "border-red-500/50" : "border-white/8"
                      }`}
                    >
                      <option value="">Select Category</option>
                      {categories.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
                  </div>
                  <ErrorText message={fieldError("category_id")} />
                </>
              )}
            </div>

            {isPlayer || isTemplate ? (
              <div className="mt-8">
                <PlayerCountriesField
                  value={formik.values.player_countries}
                  onChange={(value) => void formik.setFieldValue("player_countries", value)}
                />
              </div>
            ) : null}

            <div className="mt-8">
              <p className={labelClass}>
                Status<span className="text-red-400">*</span>
              </p>
              <p className="mb-3 text-sm text-zinc-500">Set the status of this question</p>
              <div className="grid gap-4 md:grid-cols-2">
                <StatusCard
                  selected={formik.values.status === "active"}
                  title="Active"
                  description="Question will be available in games."
                  onClick={() => formik.setFieldValue("status", "active")}
                />
                <StatusCard
                  selected={formik.values.status === "inactive"}
                  title="Inactive"
                  description="Question will not be available in games."
                  onClick={() => formik.setFieldValue("status", "inactive")}
                />
              </div>
              <ErrorText message={fieldError("status")} />
            </div>
          </>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href={listHref}
            className="inline-flex h-12 items-center rounded-full border border-purple px-8 text-sm font-medium text-purple"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={formik.isSubmitting}
            className="inline-flex h-12 items-center rounded-full bg-purple px-8 text-sm font-medium text-white shadow-[0_0_24px_rgba(124,92,255,0.35)] disabled:opacity-60"
          >
            {formik.isSubmitting ? "Saving..." : "Save Question"}
          </button>
        </div>
      </div>
    </form>
  );
}
