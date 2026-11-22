// import { useState } from "react";
// import type { ChangeEvent, FormEvent } from "react";
// import toast from "react-hot-toast";
// import { employeeService } from "../services/employeeService";
// import { getErrorMessage } from "../services/api";
// import type { Employee, Workplace } from "../types";

// interface Props {
//   employee?: Employee; // present = edit mode, missing = invite mode
//   workplaces: Workplace[];
//   onClose: () => void;
//   onSaved: () => void;
// }

// const input =
//   "w-full rounded-lg border border-gray-300 p-2.5 text-sm focus:border-blue-500 focus:ring-blue-500";

// export default function EmployeeModal({ employee, workplaces, onClose, onSaved }: Props) {
//   const editing = Boolean(employee);
//   const currentWorkplace =
//     typeof employee?.workplaceId === "object" ? employee.workplaceId?._id : employee?.workplaceId;

//   const [form, setForm] = useState({
//     fullName: employee?.fullName ?? "",
//     email: employee?.email ?? "",
//     employeeId: "",
//     phone: employee?.phone ?? "",
//     department: employee?.department ?? "",
//     position: employee?.position ?? "",
//     workplaceId: currentWorkplace ?? "",
//     dailyRate: employee?.dailyRate ? String(employee.dailyRate) : "",
//   });
//   const [submitting, setSubmitting] = useState(false);

//   const set = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
//     setForm({ ...form, [key]: e.target.value });

//   const onSubmit = async (e: FormEvent) => {
//     e.preventDefault();
//     setSubmitting(true);

//     // Build the request. Empty optional fields are left out (the backend rejects "").
//     const payload: Record<string, unknown> = { fullName: form.fullName.trim() };
//     for (const key of ["phone", "department", "position"] as const) {
//       if (form[key].trim()) payload[key] = form[key].trim();
//     }
//     if (form.workplaceId) payload.workplaceId = form.workplaceId;
//     if (form.dailyRate !== "") payload.dailyRate = Number(form.dailyRate);

//     try {
//       if (editing && employee) {
//         await employeeService.update(employee._id, payload);
//         toast.success("Employee updated");
//       } else {
//         payload.email = form.email.trim();
//         if (form.employeeId.trim()) payload.employeeId = form.employeeId.trim();
//         const result = await employeeService.invite(payload);
//         if (result.emailSent) toast.success(result.message);
//         else toast(result.message, { icon: "⚠️" });
//       }
//       onSaved();
//       onClose();
//     } catch (err) {
//       toast.error(getErrorMessage(err));
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   return (
//     <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
//       <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
//         <h2 className="text-lg font-bold">{editing ? "Edit employee" : "Invite employee"}</h2>
//         {!editing && (
//           <p className="mt-1 text-sm text-gray-500">
//             We email a link so the employee can create their own password.
//           </p>
//         )}

//         <form onSubmit={onSubmit} className="mt-4 space-y-3">
//           <div>
//             <label className="mb-1 block text-sm font-medium">Full name *</label>
//             <input className={input} value={form.fullName} onChange={set("fullName")} required minLength={2} />
//           </div>

//           <div>
//             <label className="mb-1 block text-sm font-medium">Email *</label>
//             <input
//               className={`${input} disabled:bg-gray-100`}
//               type="email"
//               value={form.email}
//               onChange={set("email")}
//               required
//               disabled={editing} // changing an email needs its own flow
//             />
//           </div>

//           {!editing && (
//             <div>
//               <label className="mb-1 block text-sm font-medium">Special ID (optional)</label>
//               <input
//                 className={`${input} uppercase`}
//                 value={form.employeeId}
//                 onChange={set("employeeId")}
//                 placeholder="Leave empty to auto-generate, or type CEO, DGM..."
//                 pattern="[A-Za-z0-9\-]{2,20}"
//                 title="2-20 letters, numbers or dashes"
//               />
//             </div>
//           )}

//           <div className="grid gap-3 sm:grid-cols-2">
//             <div>
//               <label className="mb-1 block text-sm font-medium">Phone</label>
//               <input className={input} value={form.phone} onChange={set("phone")} maxLength={20} />
//             </div>
//             <div>
//               <label className="mb-1 block text-sm font-medium">Department</label>
//               <input className={input} value={form.department} onChange={set("department")} />
//             </div>
//             <div>
//               <label className="mb-1 block text-sm font-medium">Position</label>
//               <input className={input} value={form.position} onChange={set("position")} placeholder="Worker, Operator..." />
//             </div>
//             <div>
//               <label className="mb-1 block text-sm font-medium">Daily rate</label>
//               <input className={input} type="number" min={0} step="any" value={form.dailyRate} onChange={set("dailyRate")} placeholder="1200" />
//             </div>
//           </div>

//           <div>
//             <label className="mb-1 block text-sm font-medium">Workplace</label>
//             <select className={input} value={form.workplaceId} onChange={set("workplaceId")}>
//               <option value="">Not assigned yet</option>
//               {workplaces
//                 .filter((w) => w.status === "active")
//                 .map((w) => (
//                   <option key={w._id} value={w._id}>
//                     {w.name}
//                   </option>
//                 ))}
//             </select>
//             <p className="mt-1 text-xs text-gray-500">An employee can't check in until a workplace is assigned.</p>
//           </div>

//           <div className="flex justify-end gap-2 pt-2">
//             <button type="button" onClick={onClose} className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-50">
//               Cancel
//             </button>
//             <button
//               type="submit"
//               disabled={submitting}
//               className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
//             >
//               {submitting ? "Saving..." : editing ? "Save changes" : "Send invitation"}
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// }

import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import toast from "react-hot-toast";
import { employeeService } from "../services/employeeService";
import { getErrorMessage } from "../services/api";
import type { Employee, Workplace } from "../types";

interface Props {
  employee?: Employee; // present = edit mode, missing = invite mode
  workplaces: Workplace[];
  onClose: () => void;
  onSaved: () => void;
}

export default function EmployeeModal({ employee, workplaces, onClose, onSaved }: Props) {
  const editing = Boolean(employee);
  const currentWorkplace =
    typeof employee?.workplaceId === "object" ? employee.workplaceId?._id : employee?.workplaceId;

  const [form, setForm] = useState({
    fullName: employee?.fullName ?? "",
    email: employee?.email ?? "",
    employeeId: "",
    phone: employee?.phone ?? "",
    department: employee?.department ?? "",
    position: employee?.position ?? "",
    workplaceId: currentWorkplace ?? "",
    dailyRate: employee?.dailyRate ? String(employee.dailyRate) : "",
  });
  const [submitting, setSubmitting] = useState(false);

  const set = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [key]: e.target.value });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    // Empty optional fields are left out (the backend rejects "")
    const payload: Record<string, unknown> = { fullName: form.fullName.trim() };
    for (const key of ["phone", "department", "position"] as const) {
      if (form[key].trim()) payload[key] = form[key].trim();
    }
    if (form.workplaceId) payload.workplaceId = form.workplaceId;
    if (form.dailyRate !== "") payload.dailyRate = Number(form.dailyRate);

    try {
      if (editing && employee) {
        await employeeService.update(employee._id, payload);
        toast.success("Employee updated");
      } else {
        payload.email = form.email.trim();
        if (form.employeeId.trim()) payload.employeeId = form.employeeId.trim();
        const result = await employeeService.invite(payload);
        if (result.emailSent) toast.success(result.message);
        else toast(result.message, { icon: "⚠️" });
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="card max-h-[90vh] w-full max-w-lg overflow-y-auto p-6 shadow-xl">
        <h2 className="text-lg font-bold">{editing ? "Edit employee" : "Invite employee"}</h2>
        {!editing && <p className="mt-1 text-sm text-slate-500">We email a link so the employee can create their own password.</p>}

        <form onSubmit={onSubmit} className="mt-4 space-y-3">
          <div>
            <label className="label">Full name *</label>
            <input className="field" value={form.fullName} onChange={set("fullName")} required minLength={2} />
          </div>
          <div>
            <label className="label">Email *</label>
            <input className="field" type="email" value={form.email} onChange={set("email")} required disabled={editing} />
          </div>

          {!editing && (
            <div>
              <label className="label">Special ID (optional)</label>
              <input
                className="field uppercase"
                value={form.employeeId}
                onChange={set("employeeId")}
                placeholder="Leave empty to auto-generate, or type CEO, DGM..."
                pattern="[A-Za-z0-9\-]{2,20}"
                title="2-20 letters, numbers or dashes"
              />
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Phone</label>
              <input className="field" value={form.phone} onChange={set("phone")} maxLength={20} />
            </div>
            <div>
              <label className="label">Department</label>
              <input className="field" value={form.department} onChange={set("department")} />
            </div>
            <div>
              <label className="label">Position</label>
              <input className="field" value={form.position} onChange={set("position")} placeholder="Worker, Operator..." />
            </div>
            <div>
              <label className="label">Daily rate</label>
              <input className="field" type="number" min={0} step="any" value={form.dailyRate} onChange={set("dailyRate")} placeholder="1200" />
            </div>
          </div>

          <div>
            <label className="label">Workplace</label>
            <select className="field" value={form.workplaceId} onChange={set("workplaceId")}>
              <option value="">Not assigned yet</option>
              {workplaces.filter((w) => w.status === "active").map((w) => (
                <option key={w._id} value={w._id}>{w.name}</option>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-500">An employee can't check in until a workplace is assigned.</p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? "Saving..." : editing ? "Save changes" : "Send invitation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}