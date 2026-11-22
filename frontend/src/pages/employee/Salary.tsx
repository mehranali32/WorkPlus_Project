// import { useEffect, useState } from "react";
// import toast from "react-hot-toast";
// import StatCard from "../../components/StatCard";
// import { salaryService } from "../../services/salaryService";
// import { getErrorMessage } from "../../services/api";
// import { currentMonth } from "../../utils/location";
// import { fractionColor, money, salaryLabel } from "../../utils/format";
// import type { Salary as SalaryData } from "../../types";

// export default function Salary() {
//   const [month, setMonth] = useState(currentMonth());
//   const [data, setData] = useState<SalaryData | null>(null);
//   const [problem, setProblem] = useState("");
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     let cancelled = false;
//     setLoading(true);
//     salaryService
//       .mine(month)
//       .then((s) => {
//         if (cancelled) return;
//         setData(s);
//         setProblem("");
//       })
//       .catch((err) => {
//         if (cancelled) return;
//         setData(null);
//         setProblem(getErrorMessage(err));
//       })
//       .finally(() => !cancelled && setLoading(false));
//     return () => {
//       cancelled = true;
//     };
//   }, [month]);

//   return (
//     <div>
//       <div className="flex flex-wrap items-center justify-between gap-3">
//         <h1 className="text-2xl font-bold">My salary</h1>
//         <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="field w-auto" />
//       </div>

//       {loading ? (
//         <p className="mt-6 text-slate-500">Loading...</p>
//       ) : !data ? (
//         <p className="mt-6 rounded-xl bg-yellow-50 p-6 text-sm text-yellow-800">{problem}</p>
//       ) : (
//         <>
//           {data.dailyRate === 0 && (
//             <p className="mt-4 rounded-xl bg-yellow-50 p-4 text-sm text-yellow-800">Your daily rate is not set yet. Ask your admin.</p>
//           )}

//           <div className="mt-4 grid gap-3 sm:grid-cols-3">
//             <StatCard label="Earned so far" value={money(data.earned)} color="text-green-700" />
//             <StatCard label="Deducted so far" value={money(data.deducted)} color="text-red-600" />
//             <StatCard label="Expected by month end" value={money(data.projected)} />
//           </div>
//           <p className="mt-2 text-xs text-slate-500">
//             Daily rate {money(data.dailyRate)} · {data.workingDaysInMonth} working days. "Expected" assumes you lose no more days.
//           </p>

//           <div className="card mt-4 overflow-x-auto">
//             <table className="w-full text-left text-sm">
//               <thead className="bg-slate-50">
//                 <tr>
//                   <th className="th">Date</th>
//                   <th className="th">Result</th>
//                   <th className="th text-right">Amount</th>
//                 </tr>
//               </thead>
//               <tbody className="divide-y divide-slate-100">
//                 {data.days.map((d) => (
//                   <tr key={d.date}>
//                     <td className="whitespace-nowrap px-4 py-2.5">{d.date}</td>
//                     <td className="px-4 py-2.5">
//                       <span className={fractionColor(d.fraction)}>{salaryLabel[d.status] ?? d.status}</span>
//                       {d.note && <div className="text-xs text-slate-500">{d.note}</div>}
//                     </td>
//                     <td className="px-4 py-2.5 text-right">{d.amount === null ? "—" : money(d.amount)}</td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         </>
//       )}
//     </div>
//   );
// }



import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import StatCard from "../../components/StatCard";
import { salaryService } from "../../services/salaryService";
import { getErrorMessage } from "../../services/api";
import { currentMonth } from "../../utils/location";
import { fractionColor, money, salaryLabel } from "../../utils/format";
import type { Salary as SalaryData } from "../../types";

export default function Salary() {
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState<SalaryData | null>(null);
  const [problem, setProblem] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    salaryService
      .mine(month)
      .then((s) => {
        if (cancelled) return;

        setData(s);
        setProblem("");
        toast.success("Salary data loaded successfully!");
      })
      .catch((err) => {
        if (cancelled) return;

        setData(null);
        const message = getErrorMessage(err);
        setProblem(message);
        toast.error(message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [month]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">My salary</h1>
        <input
          type="month"
          value={month}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
          className="field w-auto"
        />
      </div>

      {loading ? (
        <p className="mt-6 text-slate-500">Loading...</p>
      ) : !data ? (
        <p className="mt-6 rounded-xl bg-yellow-50 p-6 text-sm text-yellow-800">
          {problem}
        </p>
      ) : (
        <>
          {data.dailyRate === 0 && (
            <p className="mt-4 rounded-xl bg-yellow-50 p-4 text-sm text-yellow-800">
              Your daily rate is not set yet. Ask your admin.
            </p>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <StatCard
              label="Earned so far"
              value={money(data.earned)}
              color="text-green-700"
            />
            <StatCard
              label="Deducted so far"
              value={money(data.deducted)}
              color="text-red-600"
            />
            <StatCard
              label="Expected by month end"
              value={money(data.projected)}
            />
          </div>

          <p className="mt-2 text-xs text-slate-500">
            Daily rate {money(data.dailyRate)} · {data.workingDaysInMonth} working days.
            "Expected" assumes you lose no more days.
          </p>

          <div className="card mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="th">Date</th>
                  <th className="th">Result</th>
                  <th className="th text-right">Amount</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {data.days.map((d) => (
                  <tr key={d.date}>
                    <td className="whitespace-nowrap px-4 py-2.5">
                      {d.date}
                    </td>

                    <td className="px-4 py-2.5">
                      <span className={fractionColor(d.fraction)}>
                        {salaryLabel[d.status] ?? d.status}
                      </span>

                      {d.note && (
                        <div className="text-xs text-slate-500">
                          {d.note}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-2.5 text-right">
                      {d.amount === null ? "—" : money(d.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
