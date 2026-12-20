"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { QuestionForm } from "@/components/questions/question-form";
import { api } from "@/lib/api";
import { fetchAllCategories, forTemplateCategories, type Category, type Question } from "@/lib/questions";

export default function EditForTemplatePage() {
  const params = useParams<{ id: string }>();
  const [question, setQuestion] = useState<Question | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([api<Question>(`/api/v1/questions/${params.id}`), fetchAllCategories()])
      .then(([item, cats]) => {
        if (cancelled) return;
        setQuestion(item);
        setCategories(forTemplateCategories(cats));
      })
      .catch(() => {
        if (!cancelled) setError("Template not found.");
      });
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  if (error) {
    return (
      <div className="rounded-[28px] bg-card px-8 py-16 text-center">
        <h1 className="text-2xl font-semibold text-white">{error}</h1>
      </div>
    );
  }

  if (!question) {
    return <p className="text-sm text-zinc-500">Loading template...</p>;
  }

  return <QuestionForm question={question} categories={categories} type="for_template" />;
}
