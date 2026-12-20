"use client";

import { useEffect, useState } from "react";
import { QuestionForm } from "@/components/questions/question-form";
import { fetchAllCategories, forTemplateCategories, type Category } from "@/lib/questions";

export default function NewForTemplatePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAllCategories()
      .then((items) => setCategories(forTemplateCategories(items)))
      .catch(() => setError("Could not load categories."));
  }, []);

  if (error) {
    return (
      <div className="rounded-[28px] bg-card px-8 py-16 text-center">
        <h1 className="text-2xl font-semibold text-white">{error}</h1>
      </div>
    );
  }

  return <QuestionForm categories={categories} type="for_template" />;
}
