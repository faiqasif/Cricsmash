"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { Tournament } from "@/lib/tournaments";
import { downloadTournamentQuestionTemplate, readTournamentQuestionWorkbook, type TournamentQuestionRow } from "@/lib/tournament-excel";

type ImportResult = {
  saved: { row: number; id: string; title: string }[];
  failed: { row: number; message: string }[];
  tournament: Tournament;
};

export function TournamentQuestionImport({
  tournamentId,
  categoryName,
  onSaved,
}: {
  tournamentId: string;
  categoryName: string;
  onSaved: (tournament: Tournament) => Promise<void> | void;
}) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<TournamentQuestionRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const ready = rows.filter((row) => !row.error);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setReading(true);
    setError("");
    setSavedCount(0);
    try {
      setRows(await readTournamentQuestionWorkbook(await file.arrayBuffer()));
      setFileName(file.name);
    } catch (err) {
      setRows([]);
      setError(err instanceof Error ? err.message : "Could not read that Excel file.");
    } finally {
      setReading(false);
    }
  }

  async function save() {
    if (!ready.length) return;
    setSaving(true);
    setError("");
    try {
      const result = await api<ImportResult>(`/api/v1/tournaments/${tournamentId}/import`, {
        method: "POST",
        body: JSON.stringify({
          questions: ready.map((row) => ({
            row: row.row,
            title: row.title,
            option_1: row.option_1,
            option_2: row.option_2,
            option_3: row.option_3,
            option_4: row.option_4,
            correct_option: row.correct_option,
            category: row.category,
          })),
        }),
      });
      const failed = new Map(result.failed.map((item) => [item.row, item.message]));
      const saved = new Set(result.saved.map((item) => item.row));
      setRows((current) =>
        current.map((row) => {
          if (saved.has(row.row)) return { ...row, error: "" };
          const message = failed.get(row.row);
          return message ? { ...row, error: message } : row;
        }),
      );
      setSavedCount(result.saved.length);
      if (result.saved.length) await onSaved(result.tournament);
      if (!result.failed.length) setOpen(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save the questions.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void downloadTournamentQuestionTemplate(categoryName || "Quiz Tournament Team")}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/10 bg-[#121218] px-5 text-sm font-medium text-white transition hover:border-purple/50"
      >
        <Download className="size-4" />
        Excel template
      </button>
      <button
        type="button"
        onClick={() => {
          setRows([]);
          setFileName("");
          setError("");
          setSavedCount(0);
          if (fileRef.current) fileRef.current.value = "";
          setOpen(true);
        }}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-purple px-5 text-sm font-medium text-white"
      >
        <Upload className="size-4" />
        Import Excel
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="w-[min(960px,calc(100%-2rem))] rounded-[28px] bg-[#14141a] p-0 text-white backdrop:bg-black/70"
        onClose={() => setOpen(false)}
      >
        <div className="px-6 py-6">
          <h2 id={titleId} className="text-xl font-semibold">
            Import tournament questions
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Columns are Title, Option1, Option2, Option3, Option4, Correct option, and Category. Each row is added to the category named in that row.
          </p>
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx"
            className="mt-4 block w-full text-sm text-zinc-300"
            onChange={(event) => void onFile(event.target.files?.[0])}
          />
          {fileName ? <p className="mt-2 text-xs text-zinc-500">{fileName}</p> : null}
          {reading ? <p className="mt-3 text-sm text-zinc-400">Reading the file…</p> : null}
          {error ? <p className="mt-3 text-sm text-red-300">{error}</p> : null}
          {savedCount ? <p className="mt-3 text-sm text-emerald-300">Saved {savedCount} questions.</p> : null}
          {rows.length ? (
            <div className="mt-4 max-h-80 overflow-auto rounded-2xl border border-white/10">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-[#16122A] text-xs uppercase tracking-wide text-zinc-400">
                  <tr>
                    <th className="px-3 py-2">Row</th>
                    <th className="px-3 py-2">Title</th>
                    <th className="px-3 py-2">Category</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.row} className="border-t border-white/8">
                      <td className="px-3 py-2 text-zinc-400">{row.row}</td>
                      <td className="px-3 py-2">
                        {row.title}
                        {row.error ? <p className="mt-1 text-xs text-red-300">{row.error}</p> : null}
                      </td>
                      <td className="px-3 py-2">{row.category}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          <div className="mt-5 flex justify-end gap-3">
            <button type="button" onClick={() => setOpen(false)} className="h-11 rounded-full border border-white/10 px-5 text-sm">
              Close
            </button>
            <button
              type="button"
              disabled={!ready.length || saving}
              onClick={() => void save()}
              className="h-11 rounded-full bg-purple px-5 text-sm font-medium disabled:opacity-50"
            >
              {saving ? "Saving..." : `Save ${ready.length || ""}`.trim()}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
