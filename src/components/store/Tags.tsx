import type { Dict } from "@/lib/dictionaries";

export function Tags({ tags, spice, dict, max = 3 }: { tags: string[]; spice: number; dict: Dict; max?: number }) {
  const shown = tags.filter((t) => t !== "halal").slice(0, max);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {shown.map((t) => (
        <span
          key={t}
          className={`rounded-full border px-2.5 py-0.5 text-[0.68rem] font-semibold ${
            t === "vegetarian" || t === "vegan" ? "border-emerald-500/40 text-emerald-400" : "border-primary/35 text-primary"
          }`}
        >
          {dict.tags[t] ?? t}
        </span>
      ))}
      {spice > 0 && (
        <span className="text-[0.75rem] text-red-400" title={dict.spicy} aria-label={`${dict.spicy} ${spice}/3`}>
          {"🌶".repeat(Math.min(3, spice))}
        </span>
      )}
    </div>
  );
}
