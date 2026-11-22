import { Link } from "react-router";

interface Props {
  label: string;
  value: string | number;
  color?: string;
  to?: string;
}

export default function StatCard({ label, value, color = "text-slate-900", to }: Props) {
  const body = (
    <div className="card p-4 transition hover:shadow-md">
      <div className={`text-2xl font-bold sm:text-3xl ${color}`}>{value}</div>
      <div className="mt-1 text-xs text-slate-500">{label}</div>
    </div>
  );
  return to ? <Link to={to} className="block">{body}</Link> : body;
}