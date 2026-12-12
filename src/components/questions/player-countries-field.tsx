"use client";

import { Check } from "lucide-react";
import { COUNTRIES } from "@/data/cricket";

const labelClass = "mb-1 block text-sm font-medium text-white";

export function PlayerCountriesField({ value, onChange }: { value: string[]; onChange: (value: string[]) => void }) {
  const selected = new Set(value);

  function toggle(name: string) {
    onChange(selected.has(name) ? value.filter((item) => item !== name) : [...value, name]);
  }

  return (
    <div>
      <span className={labelClass}>Player countries</span>
      <p className="mb-3 text-sm text-zinc-500">
        Choose one or more countries to build this question only from players of those countries. Leave all unselected
        to use players from every country.
      </p>
      <div className="flex flex-wrap gap-2">
        {COUNTRIES.map((item) => {
          const active = selected.has(item.name);
          return (
            <button
              key={item.code}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(item.name)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-sm transition ${
                active ? "border-purple bg-purple/15 text-white" : "border-white/10 text-zinc-400 hover:text-white"
              }`}
            >
              {active ? <Check className="size-3.5 text-purple" /> : null}
              {item.name}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-sm text-zinc-400">
        {value.length === 0 ? "All countries" : `Only players from ${value.join(", ")}`}
        {value.length > 0 ? (
          <button type="button" onClick={() => onChange([])} className="ml-3 font-medium text-purple hover:underline">
            Clear
          </button>
        ) : null}
      </p>
    </div>
  );
}
