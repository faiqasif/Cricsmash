"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function EditDailyQuizPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();

  useEffect(() => {
    router.replace(`/games/daily-quiz/${params.id}`);
  }, [params.id, router]);

  return <p className="text-sm text-zinc-500">Opening quiz…</p>;
}
