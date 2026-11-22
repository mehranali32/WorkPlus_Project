import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { codeService } from "../../services/workplaceService";
import { getErrorMessage } from "../../services/api";

export default function DisplayCode() {
  const { workplaceId = "" } = useParams();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [period, setPeriod] = useState(120);
  const [left, setLeft] = useState(0);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    codeService
      .live(workplaceId)
      .then((d) => {
        setCode(d.code);
        setName(d.workplace);
        setPeriod(d.periodSeconds);
        setLeft(d.secondsLeft);
        setError("");
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [workplaceId]);

  useEffect(load, [load]);

  // Count down every second; fetch the next code when it reaches 0
  useEffect(() => {
    const t = setInterval(() => {
      setLeft((s) => {
        if (s <= 1) {
          load();
          return period;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [load, period]);

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const percent = Math.max(0, Math.min(100, (left / period) * 100));

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-blue-700 to-indigo-800 px-4 text-center text-white">
      {error ? (
        <p className="text-lg">{error}</p>
      ) : (
        <>
          <div className="text-xl font-semibold opacity-90">{name}</div>
          <div className="mt-1 text-sm uppercase tracking-widest opacity-70">Attendance code</div>
          <div className="my-8 font-mono text-6xl font-bold tracking-[0.2em] sm:text-8xl lg:text-9xl">{code || "······"}</div>

          <div className="w-full max-w-sm">
            <div className="h-2 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-white transition-all duration-1000 ease-linear" style={{ width: `${percent}%` }} />
            </div>
            <div className="mt-2 text-lg">Changes in {mm}:{ss}</div>
          </div>

          <p className="mt-8 max-w-md text-sm opacity-75">
            Enter this code in the WorkPluse app to mark your attendance. Do not share it outside the workplace.
          </p>
        </>
      )}
      <Link to="/admin/daily-code" className="mt-10 text-xs underline opacity-60">Back to admin</Link>
    </div>
  );
}