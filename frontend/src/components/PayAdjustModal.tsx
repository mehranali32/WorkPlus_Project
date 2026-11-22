// import { useState } from "react";
// import type { FormEvent } from "react";
// import toast from "react-hot-toast";
// import { adminService } from "../services/adminService";
// import { getErrorMessage } from "../services/api";
// import type { SalaryDay } from "../types";

// interface Props {
//   userId: string;
//   day: SalaryDay;
//   onClose: () => void;
//   onSaved: () => void;
// }

// export default function PayAdjustModal({ userId, day, onClose, onSaved }: Props) {
//   const [fraction, setFraction] = useState<"1" | "0.5" | "0">("1");
//   const [reason, setReason] = useState("");
//   const [busy, setBusy] = useState(false);

//   const submit = async (e: FormEvent) => {
//     e.preventDefault();
//     setBusy(true);
//     try {
//       await adminService.setOverride({
//         userId,
//         date: day.date,
//         payFraction: Number(fraction) as 0 | 0.5 | 1,
//         reason: reason.trim(),
//       });
//       toast.success("Pay adjusted");
//       onSaved();
//       onClose();
//     } catch (err) {
//       toast.error(getErrorMessage(err));
//     } finally {
//       setBusy(false);
//     }
//   };

//   return (
//     <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
//       <form onSubmit={submit} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
//         <h2 className="text-lg font-bold">Adjust pay for {day.date}</h2>
//         <p className="mt-1 text-sm text-gray-500">
//           Use this when something important happened, so the day should not be cut. The reason is saved and the employee can see it.
//         </p>

//         <div className="mt-4 space-y-2 text-sm">
//           {([["1", "Full pay (100%)"], ["0.5", "Half pay (50%)"], ["0", "No pay (0%)"]] as const).map(([v, label]) => (
//             <label key={v} className="flex items-center gap-2">
//               <input type="radio" name="fraction" checked={fraction === v} onChange={() => setFraction(v)} />
//               {label}
//             </label>
//           ))}
//         </div>

//         <label className="mb-1 mt-4 block text-sm font-medium">Reason *</label>
//         <textarea
//           value={reason}
//           onChange={(e) => setReason(e.target.value)}
//           required
//           minLength={3}
//           maxLength={300}
//           rows={3}
//           className="w-full rounded-lg border border-gray-300 p-2.5 text-sm focus:border-blue-500 focus:ring-blue-500"
//           placeholder="Family emergency, approved by manager"
//         />

//         <div className="mt-4 flex justify-end gap-2">
//           <button type="button" onClick={onClose} className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-50">
//             Cancel
//           </button>
//           <button
//             type="submit"
//             disabled={busy}
//             className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
//           >
//             {busy ? "Saving..." : "Save"}
//           </button>
//         </div>
//       </form>
//     </div>
//   );
// }
import { useState } from "react";
import type { FormEvent } from "react";
import toast from "react-hot-toast";
import { adminService } from "../services/adminService";
import { getErrorMessage } from "../services/api";
import type { SalaryDay } from "../types";

interface Props {
  userId: string;
  day: SalaryDay;
  onClose: () => void;
  onSaved: () => void;
}

const options = [
  ["1", "Full pay (100%)"],
  ["0.5", "Half pay (50%)"],
  ["0", "No pay (0%)"],
] as const;

export default function PayAdjustModal({ userId, day, onClose, onSaved }: Props) {
  const [fraction, setFraction] = useState<"1" | "0.5" | "0">("1");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await adminService.setOverride({
        userId,
        date: day.date,
        payFraction: Number(fraction) as 0 | 0.5 | 1,
        reason: reason.trim(),
      });
      toast.success("Pay adjusted");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form onSubmit={submit} className="card w-full max-w-md p-6 shadow-xl">
        <h2 className="text-lg font-bold">Adjust pay for {day.date}</h2>
        <p className="mt-1 text-sm text-slate-500">
          Use this when something important happened, so the day should not be cut. The reason is saved and the employee can see it.
        </p>

        <div className="mt-4 space-y-2 text-sm">
          {options.map(([v, label]) => (
            <label key={v} className="flex items-center gap-2">
              <input type="radio" name="fraction" checked={fraction === v} onChange={() => setFraction(v)} />
              {label}
            </label>
          ))}
        </div>

        <label className="label mt-4">Reason *</label>
        <textarea
          className="field"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
          minLength={3}
          maxLength={300}
          rows={3}
          placeholder="Family emergency, approved by manager"
        />

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={busy} className="btn-primary">{busy ? "Saving..." : "Save"}</button>
        </div>
      </form>
    </div>
  );
}