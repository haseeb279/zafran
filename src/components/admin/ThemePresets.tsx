"use client";

export const PRESETS = {
  "Saffron Night": { primary: "#C9A45C", accent: "#9B2F24", background: "#0D0A07", surface: "#17120D", text: "#F2E9DA", muted: "#A89A86" },
  "Emerald Majlis": { primary: "#D4B26A", accent: "#1F6F5C", background: "#071512", surface: "#0E211C", text: "#EEF1E8", muted: "#93A79F" },
  "Ivory Palace": { primary: "#8C5A1E", accent: "#7A1F2B", background: "#FBF7EF", surface: "#F2EADB", text: "#211A12", muted: "#7B6E5D" },
  "Pomegranate": { primary: "#E2A66B", accent: "#B3283A", background: "#140808", surface: "#211010", text: "#F7E8E1", muted: "#B39A92" },
  "Indigo Mughal": { primary: "#D9B46C", accent: "#3E4C9B", background: "#0A0C1A", surface: "#141832", text: "#ECEAF5", muted: "#9A9CB8" },
} as const;

export function ThemePresets() {
  return (
    <div className="flex flex-wrap gap-2">
      {Object.entries(PRESETS).map(([name, p]) => (
        <button
          type="button"
          key={name}
          onClick={(e) => {
            const form = (e.currentTarget as HTMLElement).closest("form")!;
            Object.entries(p).forEach(([k, v]) => {
              const input = form.querySelector<HTMLInputElement>(`[name="${k}"]`);
              if (input) {
                input.value = v;
                input.dispatchEvent(new Event("input", { bubbles: true }));
              }
            });
          }}
          className="flex items-center gap-2 rounded-full border border-stone-200 py-1.5 pe-3 ps-1.5 text-xs font-medium hover:border-amber-500"
        >
          <span className="flex -space-x-1">
            {[p.background, p.primary, p.accent].map((c) => (
              <span key={c} className="size-5 rounded-full border border-white" style={{ background: c }} />
            ))}
          </span>
          {name}
        </button>
      ))}
    </div>
  );
}
