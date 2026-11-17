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

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-blue-700 px-4 text-center text-white">
      {error ? (
        <p className="text-lg">{error}</p>
      ) : (
        <>
          <div className="text-xl opacity-90">{name}</div>
          <div className="mt-2 text-sm opacity-75">Attendance code</div>
          <div className="my-6 font-mono text-7xl font-bold tracking-[0.25em] sm:text-9xl">{code || "······"}</div>
          <div className="text-lg">Changes in {mm}:{ss}</div>
          <p className="mt-6 max-w-md text-sm opacity-75">
            Enter this code in the WorkPluse app to mark your attendance. Do not share it outside the workplace.
          </p>
        </>
      )}
      <Link to="/admin/daily-code" className="mt-10 text-xs underline opacity-60">
        Back to admin
      </Link>
    </div>
  );
}