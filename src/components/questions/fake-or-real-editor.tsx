"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { FakeOrRealForm } from "@/components/questions/fake-or-real-form";
import { api } from "@/lib/api";
import type { Category, CategoryListResponse, FakeOrRealSectionType, Question } from "@/lib/questions";

export function NewFakeOrRealPage({ section }: { section: FakeOrRealSectionType }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api<CategoryListResponse>("/api/v1/categories?page_size=50")
      .then((data) => setCategories(data.items))
      .catch(() => setError("Could not load categories."));
  }, []);

  if (error) {
    return (
      <div className="rounded-[28px] bg-card px-8 py-16 text-center">
        <h1 className="text-2xl font-semibold text-white">{error}</h1>
      </div>
    );
  }

  return <FakeOrRealForm section={section} categories={categories} />;
}

export function EditFakeOrRealPage({ section }: { section: FakeOrRealSectionType }) {
  const params = useParams<{ id: string }>();
  const [question, setQuestion] = useState<Question | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api<Question>(`/api/v1/questions/${params.id}`),
      api<CategoryListResponse>("/api/v1/categories?page_size=50"),
    ])
      .then(([item, cats]) => {
        if (cancelled) return;
        if (item.type !== "fake_or_real") {
          setError("Question not found.");
          return;
        }
        setQuestion(item);
        setCategories(cats.items);
      })
      .catch(() => {
        if (!cancelled) setError("Question not found.");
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
    return <p className="text-sm text-zinc-500">Loading question...</p>;
  }

  return <FakeOrRealForm section={section} question={question} categories={categories} />;
}
