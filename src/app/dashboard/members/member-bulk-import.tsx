"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Upload } from "lucide-react";

type PreviewRow = {
  rowNumber: number;
  data: {
    firstName: string; middleName: string; lastName: string; phone: string;
    email: string; memberNumber: string; membershipCategory: string; branchCode: string;
  } | null;
  errors: string[];
};
type PreviewResult = { rows: PreviewRow[]; total: number; valid: number; invalid: number; canCommit: boolean };

export default function MemberBulkImport() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function inspectFile(file?: File) {
    if (!file) return;
    setError(""); setNotice(""); setPreview(null); setBusy(true);
    try {
      const body = new FormData(); body.set("file", file);
      const response = await fetch("/api/members/import", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) { setError(result.error || "The workbook could not be checked."); return; }
      setPreview(result as PreviewResult);
    } catch { setError("Unable to reach the server. Please try again."); }
    finally { setBusy(false); }
  }

  async function confirmImport() {
    if (!preview?.canCommit) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const rows = preview.rows.map((row) => row.data).filter((row) => row !== null);
      const response = await fetch("/api/members/import", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rows })
      });
      const result = await response.json();
      if (!response.ok) { setError(result.error || "The import could not be completed."); setPreview(null); return; }
      setNotice(`${result.imported} members were imported successfully. All new memberships are pending approval.`);
      setPreview(null);
      if (inputRef.current) inputRef.current.value = "";
      router.refresh();
    } catch { setError("Unable to reach the server. No import confirmation was received."); }
    finally { setBusy(false); }
  }

  return (
    <section className="bulk-import-card">
      <div className="bulk-import-heading">
        <div className="bulk-import-icon"><FileSpreadsheet size={19}/></div>
        <div><h2>Bulk member registration</h2><p>Complete the Excel template offline, upload it, review every row and confirm the import.</p></div>
      </div>
      <div className="bulk-import-actions">
        <a href="/api/members/import-template"><Download size={15}/> Download Excel template</a>
        <label className="bulk-upload-button"><Upload size={15}/>{busy ? "Checking…" : "Choose completed workbook"}
          <input ref={inputRef} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" disabled={busy} onChange={(event) => inspectFile(event.target.files?.[0])}/>
        </label>
      </div>
      <p className="bulk-import-hint">XLSX only · Maximum 5 MB · Up to 500 member rows · No records are saved during preview.</p>
      {error && <p className="bulk-message error" role="alert"><AlertCircle size={15}/>{error}</p>}
      {notice && <p className="bulk-message success" role="status"><CheckCircle2 size={15}/>{notice}</p>}
      {preview && <div className="bulk-preview">
        <div className="bulk-preview-summary">
          <div><b>{preview.total}</b><span>Rows checked</span></div><div><b>{preview.valid}</b><span>Valid rows</span></div><div><b>{preview.invalid}</b><span>Rows with errors</span></div>
        </div>
        <div className="bulk-preview-table-wrap"><table className="bulk-preview-table">
          <thead><tr><th>Row</th><th>Member</th><th>Member no.</th><th>Phone</th><th>Branch</th><th>Validation</th></tr></thead>
          <tbody>{preview.rows.map((row) => <tr key={row.rowNumber}>
            <td>{row.rowNumber}</td><td>{row.data ? [row.data.firstName,row.data.middleName,row.data.lastName].filter(Boolean).join(" ") : "—"}</td>
            <td>{row.data?.memberNumber || "—"}</td><td>{row.data?.phone || "—"}</td><td>{row.data?.branchCode || "—"}</td>
            <td>{row.errors.length ? <span className="bulk-invalid">{row.errors.join(" ")}</span> : <span className="bulk-valid">Ready</span>}</td>
          </tr>)}</tbody>
        </table></div>
        <div className="bulk-confirm-row">
          <p>{preview.canCommit ? "All rows passed validation. Confirm to save them together in one database transaction." : "Correct every error in the workbook and upload it again. No partial imports are allowed."}</p>
          <button type="button" disabled={!preview.canCommit || busy} onClick={confirmImport}>{busy ? "Importing…" : `Confirm import · ${preview.valid} members`}</button>
        </div>
      </div>}
    </section>
  );
}
