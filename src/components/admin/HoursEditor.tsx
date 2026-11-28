import { weekdayName } from "@/lib/hours";
import type { DayHours } from "@/lib/types";
import { inputCls } from "./ui";

export function HoursEditor({ hours }: { hours: DayHours[] }) {
  return (
    <div className="divide-y divide-stone-100">
      {[0, 1, 2, 3, 4, 5, 6].map((d) => {
        const h = hours.find((x) => x.day === d) ?? { day: d, open: "12:00", close: "23:00" };
        return (
          <div key={d} className="flex flex-wrap items-center gap-3 py-2.5">
            <span className="w-28 text-sm font-medium">{weekdayName(d, "en")}</span>
            <input type="time" name={`hours.${d}.open`} defaultValue={h.open} className={`${inputCls} w-32`} />
            <span className="text-stone-400">→</span>
            <input type="time" name={`hours.${d}.close`} defaultValue={h.close} className={`${inputCls} w-32`} />
            <label className="flex items-center gap-2 text-sm text-stone-600">
              <input type="checkbox" name={`hours.${d}.closed`} defaultChecked={h.closed} className="accent-amber-600" /> Closed
            </label>
          </div>
        );
      })}
    </div>
  );
}
