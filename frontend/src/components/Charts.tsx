import { money } from "../utils/format";
import type { TrendData } from "../types";

export function AttendanceChart({ days }: { days: TrendData["days"] }) {
  const max = Math.max(1, ...days.map((d) => d.present + d.late + d.rejected));
  return (
    <div>
      <div className="flex h-36 items-end gap-1">
        {days.map((d) => {
          const total = d.present + d.late + d.rejected;
          return (
            <div key={d.date} className="flex h-full flex-1 flex-col justify-end" title={`${d.date}: ${d.present} present, ${d.late} late, ${d.rejected} rejected`}>
              <div className="flex flex-col overflow-hidden rounded-t" style={{ height: `${(total / max) * 100}%` }}>
                <div className="bg-red-400" style={{ flexGrow: d.rejected, flexBasis: 0 }} />
                <div className="bg-yellow-400" style={{ flexGrow: d.late, flexBasis: 0 }} />
                <div className="bg-green-500" style={{ flexGrow: d.present, flexBasis: 0 }} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex gap-1">
        {days.map((d) => (
          <div key={d.date} className="flex-1 text-center text-[10px] text-slate-500">{d.date.slice(8)}</div>
        ))}
      </div>
      <div className="mt-2 flex gap-4 text-xs text-slate-500">
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-green-500" />Present</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-yellow-400" />Late</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-red-400" />Rejected</span>
      </div>
    </div>
  );
}

export function PayrollChart({ items }: { items: TrendData["payroll"] }) {
  if (items.length === 0) return <p className="text-sm text-slate-500">No closed months yet.</p>;
  const max = Math.max(1, ...items.map((i) => i.net));
  return (
    <div className="flex h-36 items-end gap-3">
      {items.map((i) => (
        <div key={i.month} className="flex h-full flex-1 flex-col items-center justify-end">
          <div className="mb-1 text-[10px] text-slate-500">{money(i.net)}</div>
          <div className="w-full rounded-t bg-blue-500" style={{ height: `${(i.net / max) * 75}%` }} />
          <div className="mt-1 text-[10px] text-slate-500">{i.month.slice(2)}</div>
        </div>
      ))}
    </div>
  );
}