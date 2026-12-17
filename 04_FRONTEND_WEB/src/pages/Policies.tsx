import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, AlertTriangle } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { bil, dmy, vnd } from "../lib/format";
import { Card, PageHeader, State, Table } from "../components/ui";

const Legal = ({ p }: { p: any }) => <div data-testid={`legal-${p.kind}-${p.id}`} className="mb-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">
  <div>Căn cứ: <b>{p.instrument ?? "chưa ghi văn bản"}</b>{p.issued_on ? ` · ban hành ${dmy(p.issued_on)}` : ""} · hiệu lực {dmy(p.effective_from)}{p.effective_to ? ` – ${dmy(p.effective_to)}` : " (đang áp dụng)"} · phiên bản {p.version ?? "-"}</div>
  <div>{p.source_url ? <a className="text-blue-600 underline" href={p.source_url} target="_blank" rel="noreferrer">Mở văn bản gốc</a> : "Chưa có đường dẫn văn bản"}{p.review_due ? ` · hạn rà soát ${dmy(p.review_due)}` : ""}</div>
  <div>Xác minh trong hệ thống: {p.is_verified ? "đã xác minh" : "CHƯA xác minh (bảng lương dùng phiên bản này sẽ có cảnh báo)"}</div>
</div>;
const Ver = ({ ok }: { ok: boolean }) => <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${ok ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-700"}`}>{ok ? "Đã xác minh" : "CHƯA xác minh"}</span>;

type PolicyKind = "tax" | "insurance";
type TrialKind = PolicyKind | "config";
type Trial = { kind: TrialKind; salary: string; region: string; values: Record<string, string> };
const trialLabels = { tax: "Thuế TNCN", insurance: "Bảo hiểm", config: "Cấu hình lương" };
const trialMetrics = {
  gross: "Tổng thu nhập", ot_pay: "Tiền tăng ca", tax: "Thuế TNCN",
  bhxh: "BHXH người lao động", bhyt: "BHYT người lao động", bhtn: "BHTN người lao động",
  company_bhtn: "BHTN doanh nghiệp", company_tnld: "TNLĐ-BNN doanh nghiệp",
  company_insurance: "Tổng bảo hiểm doanh nghiệp", net: "Thực nhận",
} as const;
type TaxBracketInput = [number | "" | null, number | ""];
type TaxSlice = { lower: number; upper: number | null; base: number; rate: number; amount: number };
type InsuranceDetail = { base: number; due: boolean; employee_rate: number; company_rate: number; employee: number; company: number };
type TrialResult = Record<keyof typeof trialMetrics, number> & {
  warnings: string[];
  taxable_income: number;
  tax_calculation: { brackets: TaxSlice[] };
  insurance_types: Record<string, InsuranceDetail>;
  tnld_rate: number;
  tnld_base: number;
};

function readBrackets(value: string): TaxBracketInput[] {
  try {
    const rows = JSON.parse(value);
    if (Array.isArray(rows) && rows.length && rows.every(row => Array.isArray(row) && row.length === 2)) return rows;
  } catch {
    // A saved trial from an older version can contain malformed JSON.
  }
  return [[null, ""]];
}

function validBrackets(rows: TaxBracketInput[]) {
  return rows.every(([limit, rate], index) => {
    if (typeof rate !== "number" || !Number.isFinite(rate) || rate < 0 || rate > 100) return false;
    if (index === rows.length - 1) return limit === null;
    return typeof limit === "number" && Number.isFinite(limit) && limit > Number(rows[index - 1]?.[0] ?? 0);
  });
}

function TaxBracketInputs({ value, onChange, error }: {
  value: string; onChange: (value: string) => void; error?: string;
}) {
  const rows = readBrackets(value);
  const edit = (index: number, column: 0 | 1, value: string) => {
    const next = rows.map((row, i): TaxBracketInput => {
      if (i !== index) return row;
      const number = value === "" ? "" : Number(value);
      return column === 0 ? [number, row[1]] : [row[0], number];
    });
    onChange(JSON.stringify(next));
  };
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 font-semibold">Biểu thuế lũy tiến</legend>
      <Table head={["Bậc", "Thu nhập tính thuế đến (đ)", "Thuế suất (%)"]}>
        {rows.map(([limit, rate], index) => (
          <tr key={index}>
            <td>{index + 1}</td>
            <td>{index === rows.length - 1 ? "Không giới hạn" : (
              <input className="input w-full" type="number" min="1" step="1" required
                aria-label={`Giới hạn bậc ${index + 1}`} value={limit ?? ""}
                onChange={e => edit(index, 0, e.target.value)} />
            )}</td>
            <td><input className="input w-full" type="number" min="0" max="100" step="any" required
              aria-label={`Thuế suất bậc ${index + 1}`} value={rate}
              onChange={e => edit(index, 1, e.target.value)} /></td>
          </tr>
        ))}
      </Table>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </fieldset>
  );
}
type PolicyDraft = { kind: PolicyKind; values: Record<string, string> };

export default function Policies() {
  const { can: perm, user } = useAuth();
  const qc = useQueryClient();
  const r = useQuery({ queryKey: ["policies"], queryFn: () => api<any>("/policies") });
  const legal = useQuery({ queryKey: ["legal"], queryFn: () => api<any>("/policies/legal-reference") });
  const verify = useMutation({ mutationFn: (p: { path: string; legal_basis: string; evidence_ref: string }) => api(p.path, { method: "POST", body: { legal_basis: p.legal_basis, evidence_ref: p.evidence_ref, confirm: true } }), onSuccess: () => qc.invalidateQueries({ queryKey: ["policies"] }) });
  const canVerify = perm("policy.verify");
  const ask = (path: string) => { const legal_basis = window.prompt("Căn cứ pháp lý đã đối chiếu (số hiệu, điều khoản)")?.trim(); if (!legal_basis) return; const evidence_ref = window.prompt("Mã chứng từ xác minh")?.trim(); if (!evidence_ref) return; if (window.confirm("Xác nhận đã đối chiếu văn bản có hiệu lực?")) verify.mutate({ path, legal_basis, evidence_ref }); };

  const [draft, setDraft] = useState<Record<string, string> | null>(null);
  const save = useMutation({ mutationFn: (body: Record<string, unknown>) => api("/policies/config", { method: "POST", body }), onSuccess: () => { setDraft(null); qc.invalidateQueries({ queryKey: ["policies"] }); qc.invalidateQueries({ queryKey: ["legal"] }); } });
  const [policyDraft, setPolicyDraft] = useState<PolicyDraft | null>(null);
  const [bracketsError, setBracketsError] = useState("");
  const savePolicy = useMutation({ mutationFn: (body: Record<string, unknown>) => api(`/policies/${policyDraft!.kind}`, { method: "POST", body }), onSuccess: () => { setPolicyDraft(null); qc.invalidateQueries({ queryKey: ["policies"] }); qc.invalidateQueries({ queryKey: ["legal"] }); } });

  const salaryFields = [["ot_mult_weekday", "OT ngày thường", 1.5], ["ot_mult_weekly_off", "OT nghỉ tuần", 2], ["ot_mult_holiday", "OT ngày lễ", 3], ["night_allowance_rate", "Phụ cấp đêm (%)", 30], ["ot_limit_month_hours", "Giới hạn OT tháng", 1], ["ot_limit_year_hours", "Giới hạn OT năm", 1]] as const;
  const taxFields = [["personal_deduction", "Giảm trừ bản thân (VND)", "0"], ["dependent_deduction", "Giảm trừ người phụ thuộc (VND)", "0"], ["flat_rate", "Thuế suất khấu trừ (%)", "10"], ["flat_threshold", "Ngưỡng khấu trừ (VND)", "2000000"], ["nonresident_rate", "Thuế suất không cư trú (%)", "20"], ["meal_exempt_cap", "Mức miễn tiền ăn (VND/tháng)", "0"]] as const;
  const insuranceFields = [["emp_bhxh", "BHXH người lao động (%)", "0"], ["co_bhxh", "BHXH doanh nghiệp (%)", "0"], ["emp_bhyt", "BHYT người lao động (%)", "0"], ["co_bhyt", "BHYT doanh nghiệp (%)", "0"], ["emp_bhtn", "BHTN người lao động (%)", "0"], ["co_bhtn", "BHTN doanh nghiệp (%)", "0"], ["co_tnld", "TNLĐ-BNN doanh nghiệp (%)", "0"], ["reference_salary", "Mức tham chiếu (VND)", "0"], ["salary_cap", "Mức trần đóng (VND)", "0"]] as const;

  const trialKey = `hrpayroll-policy-trial:${user?.id ?? "anonymous"}`;
  const allowedTrials = (Object.keys(trialLabels) as TrialKind[])
    .filter(kind => kind === "config" ? perm("config.manage") : canVerify);
  const [trial, setTrial] = useState<Trial | null>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(trialKey) ?? "null") as Trial | null;
      return saved && allowedTrials.includes(saved.kind) ? saved : null;
    } catch { return null; }
  });
  const [trialMessage, setTrialMessage] = useState("");
  const [trialError, setTrialError] = useState("");
  const preview = useMutation({
    mutationFn: (body: { kind: TrialKind; salary: number; region: number; overrides: Record<string, unknown> }) =>
      api<{ before: TrialResult; after: TrialResult }>("/policies/preview", { method: "POST", body }),
  });
  const trialFields = (kind: TrialKind) => kind === "config" ? salaryFields : kind === "tax"
    ? taxFields.filter(([key]) => key === "personal_deduction")
    : insuranceFields;
  const startTrial = (kind: TrialKind) => {
    const asOf = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
    const current = (r.data?.[kind === "config" ? "configs" : kind] ?? [])
      .filter((p: any) => p.effective_from <= asOf && (!p.effective_to || p.effective_to >= asOf))
      .sort((a: any, b: any) => b.effective_from.localeCompare(a.effective_from) || b.version - a.version)[0] ?? {};
    const values = Object.fromEntries(trialFields(kind).map(([key, , fallback]) => [key, String(current[key] ?? fallback)]));
    if (kind === "tax") values.brackets = JSON.stringify(current.brackets ?? []);
    preview.reset();
    setTrialError("");
    setTrialMessage("");
    setTrial({ kind, values, salary: "35000000", region: "1" });
  };
  const changeTrial = (next: Trial) => {
    preview.reset();
    setTrialError("");
    setTrialMessage("");
    setTrial(next);
  };
  const submitTrial = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!trial) return;
    const overrides: Record<string, unknown> = Object.fromEntries(trialFields(trial.kind)
      .map(([key]) => [key, Number(trial.values[key])]));
    if (trial.kind === "tax") {
      const rows = readBrackets(trial.values.brackets);
      if (!validBrackets(rows)) {
        setTrialError("Nhập giới hạn tăng dần và thuế suất từ 0 đến 100% cho từng bậc.");
        return;
      }
      overrides.brackets = rows;
    }
    preview.mutate({ kind: trial.kind, salary: Number(trial.salary), region: Number(trial.region), overrides });
  };
  const saveTrial = () => {
    try {
      localStorage.setItem(trialKey, JSON.stringify(trial));
      setTrialMessage("Đã lưu bản thử trên trình duyệt này.");
    } catch { setTrialError("Không lưu được bản thử trên trình duyệt này."); }
  };
  const discardTrial = () => {
    try { localStorage.removeItem(trialKey); }
    catch { setTrialError("Không xóa được bản thử trên trình duyệt này."); return; }
    preview.reset();
    setTrial(null);
    setTrialError("");
    setTrialMessage("Đã bỏ bản thử. Bên dưới là cấu hình đang áp dụng.");
  };

  const openPolicy = (kind: PolicyKind) => {
    const current = (r.data?.[kind] ?? []).slice().sort((a: any, b: any) => String(b.effective_from).localeCompare(String(a.effective_from)))[0] ?? {};
    const fields = kind === "tax" ? taxFields : insuranceFields;
    const values: Record<string, string> = Object.fromEntries([["effective_from", ""], ["instrument", ""], ["issued_on", ""], ["source_url", ""], ["review_due", ""], ["note", ""], ...fields.map(([key, , fallback]) => [key, String(current[key] ?? fallback)])]);
    if (kind === "tax") Object.assign(values, { brackets: JSON.stringify(current.brackets ?? [[5000000, 5], [10000000, 10], [18000000, 15], [32000000, 20], [52000000, 25], [80000000, 30], [null, 35]]), ot_exemption_2026: String(current.ot_exemption_2026 ?? true), full_night_exemption: String(current.full_night_exemption ?? false) });
    setBracketsError("");
    setPolicyDraft({ kind, values });
  };
  const updatePolicy = (key: string, value: string) => {
    if (key === "brackets") setBracketsError("");
    setPolicyDraft(p => p ? { ...p, values: { ...p.values, [key]: value } } : p);
  };
  const submitPolicy = (event: FormEvent) => {
    event.preventDefault();
    if (!policyDraft) return;
    const v = policyDraft.values;
    const fields = policyDraft.kind === "tax" ? taxFields : insuranceFields;
    const body: any = { ...v };
    for (const [key] of fields) body[key] = Number(v[key]);
    if (policyDraft.kind === "tax") {
      const rows = readBrackets(v.brackets);
      if (!validBrackets(rows)) {
        setBracketsError("Nhập giới hạn tăng dần và thuế suất từ 0 đến 100% cho từng bậc.");
        return;
      }
      body.brackets = rows;
      body.ot_exemption_2026 = v.ot_exemption_2026 === "true";
      body.full_night_exemption = v.full_night_exemption === "true";
    }
    savePolicy.mutate(body);
  };

  return <div>
    <PageHeader icon={<ShieldCheck />} title="Bảo hiểm & Thuế" sub="Cấu hình BHXH, BHYT, BHTN và thuế TNCN có hiệu lực theo thời gian" />
    <State loading={r.isLoading} error={r.error} />
    {r.isError && <button className="btn-outline" onClick={() => r.refetch()}>Tải lại chính sách</button>}
    <State loading={legal.isLoading} error={legal.error} />
    <State error={verify.error} />
    {r.data && <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800"><AlertTriangle size={18} className="mt-0.5 shrink-0" />Tham số thuế/bảo hiểm trong dữ liệu demo CHƯA được xác minh. Hệ thống chặn gửi duyệt bảng lương cho đến khi đối chiếu.</div>
      {legal.data?.contract_overview && <Card title="Tổng quan: các loại hợp đồng công ty áp dụng – lương, BHXH, thuế TNCN"><p className="mb-2 text-sm">Lương tối thiểu vùng đang áp dụng: {legal.data.contract_overview.minimum_wage}</p><div data-testid="contract-overview" className="grid gap-3 lg:grid-cols-2">{(legal.data.contract_overview.rows ?? []).map((c: any) => <div data-testid="contract-type" key={c.kind} className="rounded-xl border border-slate-200 p-3 text-sm"><div className="mb-1 font-semibold">{c.kind}</div><div className="mb-2 text-xs text-slate-500">{c.used_for}</div><dl className="space-y-1.5">{[["Mức lương", c.salary], ["BHXH / BHYT / BHTN", c.insurance], ["Thuế TNCN", c.tax]].map(([k, v]) => <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-2"><dt className="text-xs font-medium text-slate-500">{k}</dt><dd>{v}</dd></div>)}</dl><div className="mt-2 text-xs text-slate-400">Căn cứ: {c.basis}</div></div>)}</div></Card>}
      {legal.data?.standard_days && <Card title={`Công chuẩn – kỳ ${legal.data.standard_days.period.month}/${legal.data.standard_days.period.year}`}><div data-testid="standard-days" className="mb-2 flex flex-wrap gap-4 text-sm"><span>Văn phòng: <b>{legal.data.standard_days.mode === "fixed" ? legal.data.standard_days.fixed : legal.data.standard_days.office_days} ngày</b></span><span>Sản xuất: <b>theo lịch ca</b></span><span>Kỳ: {dmy(legal.data.standard_days.period.start)} – {dmy(legal.data.standard_days.period.end)}</span></div><ul className="list-disc pl-5 text-sm text-slate-700">{legal.data.standard_days.explanation.map((x: string) => <li key={x}>{x}</li>)}</ul></Card>}
      {legal.data && <Card title="Tra cứu: hệ số tăng ca & giới hạn làm thêm"><Table head={["Loại ngày", "Làm thêm ban ngày", "Làm thêm ban đêm", "Ghi chú"]}>{(legal.data.ot_rates ?? []).map((o: any) => <tr key={o.day_type}><td>{o.day_type}</td><td className="font-semibold">{o.day}</td><td>{o.night}</td><td>{o.note ?? ""}</td></tr>)}</Table><p className="my-2 text-sm">Làm việc ca đêm: {legal.data.night_work_premium}. Giới hạn: {legal.data.limits?.ot_month_hours} giờ/tháng · {legal.data.limits?.ot_year_hours} giờ/năm.</p></Card>}

      {allowedTrials.length > 0 && <Card title="Kiểm thử cấu hình">
        <p className="mb-3 text-sm text-slate-600">So sánh với cấu hình đang áp dụng cho nhân viên mẫu có hợp đồng không xác định thời hạn. Bản thử chỉ lưu trên trình duyệt này.</p>
        {trialMessage && <p role="status" className="mb-3 text-sm text-green-700">{trialMessage}</p>}
        {!trial ? <div className="flex flex-wrap gap-2">{allowedTrials.map(kind =>
          <button key={kind} type="button" className="btn-outline" onClick={() => startTrial(kind)}>Thử {trialLabels[kind]}</button>)}</div>
        : <form className="space-y-4" onSubmit={submitTrial}>
          <h3 className="font-semibold">{trialLabels[trial.kind]}</h3>
          <div className="grid gap-3 md:grid-cols-2">
            <label>Lương tháng mẫu (đ)<input className="input w-full" type="number" min="1" max="10000000000" required value={trial.salary} onChange={e => changeTrial({ ...trial, salary: e.target.value })} /></label>
            <label>Vùng của hồ sơ mẫu<select className="input w-full" value={trial.region} onChange={e => changeTrial({ ...trial, region: e.target.value })}>{[1, 2, 3, 4].map(n => <option key={n} value={n}>Vùng {n}</option>)}</select></label>
            {trialFields(trial.kind).map(([key, label]) => <label key={key}>{label}<input className="input w-full" type="number" min="0" step="any" required value={trial.values[key]} onChange={e => changeTrial({ ...trial, values: { ...trial.values, [key]: e.target.value } })} /></label>)}
          </div>
          {trial.kind === "tax" && <TaxBracketInputs value={trial.values.brackets}
            onChange={brackets => changeTrial({ ...trial, values: { ...trial.values, brackets } })} />}
          {trialError && <p role="alert" className="text-sm text-red-700">{trialError}</p>}
          <State error={preview.error} />
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" type="submit" disabled={preview.isPending}>{preview.isPending ? "Đang tính..." : "Tính thử"}</button>
            <button className="btn-outline" type="button" onClick={saveTrial}>Lưu bản thử</button>
            <button className="btn-outline" type="button" onClick={discardTrial}>Bỏ bản thử, về cấu hình hiện tại</button>
          </div>
          {preview.data && <Table head={["Khoản mục (đ)", "Đang áp dụng", "Bản thử"]}>{Object.entries(trialMetrics).map(([key, label]) => {
            const metric = key as keyof typeof trialMetrics;
            return <tr key={key}><td>{label}</td><td>{vnd(preview.data.before[metric])}</td><td>{vnd(preview.data.after[metric])}</td></tr>;
          })}</Table>}
          {preview.data && (["before", "after"] as const).map(side => {
            const result = preview.data[side];
            if (!result.tax_calculation || !result.insurance_types) return null;
            return <details key={side} className="rounded-lg border p-3">
              <summary className="cursor-pointer font-semibold">{side === "before" ? "Chi tiết đang áp dụng" : "Chi tiết bản thử"}</summary>
              <p className="my-2 text-sm">Thu nhập tính thuế: {vnd(result.taxable_income)} đ</p>
              <Table head={["Khoảng thu nhập", "Phần tính thuế", "Thuế suất", "Tiền thuế"]}>
                {result.tax_calculation.brackets.map(b => <tr key={b.lower}>
                  <td>{vnd(b.lower)} – {b.upper == null ? "không giới hạn" : vnd(b.upper)}</td>
                  <td>{vnd(b.base)}</td><td>{b.rate}%</td><td>{vnd(b.amount)}</td>
                </tr>)}
              </Table>
              <Table head={["Bảo hiểm", "Căn cứ đóng", "Tỷ lệ NLĐ", "NLĐ đóng", "Tỷ lệ DN", "DN đóng"]}>
                {["bhxh", "bhyt", "bhtn"].map(key => {
                  const b = result.insurance_types[key];
                  return <tr key={key}><td>{key.toUpperCase()}</td><td>{vnd(b.base)}</td>
                    <td>{b.due ? `${b.employee_rate}%` : "—"}</td>
                    <td>{vnd(b.employee)}</td>
                    <td>{b.due ? `${key === "bhxh" ? Number((b.company_rate - result.tnld_rate).toFixed(4)) : b.company_rate}%` : "—"}</td><td>{vnd(key === "bhxh" && b.due ? b.company - result.company_tnld : b.company)}</td>
                  </tr>;
                })}
                <tr><td>TNLĐ-BNN</td><td>{vnd(result.tnld_base)}</td>
                  <td>—</td><td>—</td><td>{result.tnld_rate}%</td><td>{vnd(result.company_tnld)}</td></tr>
              </Table>
            </details>;
          })}
          {preview.data?.after.warnings.map(warning => <p key={warning} className="text-sm text-amber-800">{warning}</p>)}
        </form>}
      </Card>}
      <Card title="Cấu hình tính lương & chấm công (có phiên bản)"><Table head={["Phiên bản", "Hiệu lực từ", "Công chuẩn", "OT ngày thường", "OT nghỉ tuần", "OT lễ", "Phụ cấp ca đêm (%)", "Ân hạn/tháng", "Phạt đi muộn"]}>{(r.data.configs ?? []).map((c: any) => <tr key={c.id}><td>{c.version}</td><td>{dmy(c.effective_from)}</td><td>{c.standard_days_mode === "fixed" ? `${c.standard_days} ngày cố định` : "Theo lịch kỳ"}</td><td>{c.ot_mult_weekday}x</td><td>{c.ot_mult_weekly_off}x</td><td>{c.ot_mult_holiday}x</td><td>{c.night_allowance_rate}</td><td>{c.grace_per_month}</td><td>{c.late_fine_enabled ? vnd(c.late_fine_amount) + " đ" : "Tắt"}</td></tr>)}</Table></Card>
      {perm("config.manage") && <Card title="Điều chỉnh cấu hình lương">{!draft ? <button className="btn-outline" onClick={() => { const current = [...(r.data.configs ?? [])].sort((a: any, b: any) => String(b.effective_from).localeCompare(String(a.effective_from)))[0] ?? {}; setDraft(Object.fromEntries([["effective_from", ""], ["attendance_bonus_rule",current.attendance_bonus_rule ?? "grace"], ...salaryFields.map(([k, , min]) => [k, String(current[k] ?? min)]), ["note", ""]])); }}>Tạo phiên bản cấu hình</button> : <form className="space-y-4" onSubmit={e => { e.preventDefault(); save.mutate({ effective_from: draft.effective_from, attendance_bonus_rule: draft.attendance_bonus_rule, note: draft.note, ...Object.fromEntries(salaryFields.map(([k]) => [k, Number(draft[k])])) }); }}><p className="text-sm">Áp dụng theo ngày hiệu lực; không thay đổi bảng lương đã duyệt.</p><label className="block text-sm font-medium">Ngày hiệu lực<input className="input mt-2 w-full" type="date" required value={draft.effective_from} onChange={e => setDraft({ ...draft, effective_from: e.target.value })} /></label><label className="block text-sm font-medium">Chuyên cần khi đủ công chuẩn
        <select className="input mt-2 w-full" value={draft.attendance_bonus_rule} onChange={e => setDraft({...draft,attendance_bonus_rule:e.target.value})}>
          <option value="grace">Tối đa 3 lần mỗi tháng, mỗi lần tối đa 5 phút</option>
          <option value="period20">Tổng thời gian muộn trong kỳ tối đa 20 phút</option>
          <option value="each20">Mỗi lần muộn tối đa 20 phút</option>
        </select>
      </label><div className="grid gap-4 md:grid-cols-2">{salaryFields.map(([k, label, min]) => <label className="block text-sm font-medium leading-6" key={k}><span className="mb-1 block">{label}</span><input className="input w-full" type="number" required min={min} step="any" value={draft[k]} onChange={e => setDraft({ ...draft, [k]: e.target.value })} /></label>)}</div><label className="block text-sm font-medium">Lý do thay đổi<input className="input mt-2 w-full" required value={draft.note} onChange={e => setDraft({ ...draft, note: e.target.value })} /></label><State error={save.error} /><button className="btn-primary" disabled={save.isPending} type="submit">Lưu phiên bản</button> <button className="btn-outline" type="button" onClick={() => setDraft(null)}>Hủy</button></form>}</Card>}

      <Card title="Bảo hiểm bắt buộc"><div className="mb-4 flex items-center justify-between gap-3"><span className="text-sm text-slate-500">Tạo phiên bản mới, có ngày hiệu lực và giữ nguyên lịch sử.</span>{canVerify && <button className="btn-outline" onClick={() => openPolicy("insurance")}>Thêm cấu hình BHXH, BHYT, BHTN</button>}</div>{(r.data.insurance ?? []).map((i: any) => <div key={i.id} className="mb-3"><div className="mb-2 flex items-center gap-3 text-sm">Hiệu lực từ {dmy(i.effective_from)} <Ver ok={i.is_verified} />{canVerify && !i.is_verified && <button className="btn-outline px-2 py-1 text-xs" onClick={() => ask(`/policies/insurance/${i.id}/verify`)}>Xác minh</button>}</div><Legal p={i} /><Table head={["Khoản mục", "Người lao động (%)", "Doanh nghiệp (%)"]}><tr><td>BHXH</td><td>{i.emp_bhxh}</td><td>{i.co_bhxh}</td></tr><tr><td>BHYT</td><td>{i.emp_bhyt}</td><td>{i.co_bhyt}</td></tr><tr><td>BHTN</td><td>{i.emp_bhtn}</td><td>{i.co_bhtn}</td></tr><tr><td>TNLĐ-BNN</td><td>-</td><td>{i.co_tnld}</td></tr></Table><p className="mt-1 text-xs text-slate-500">Mức tham chiếu: {vnd(i.reference_salary)} đ · Trần: {vnd(i.salary_cap)} đ. {i.note}</p></div>)}{r.data.monthly_estimate_uncapped && <p className="text-sm text-slate-600">Ước tính tháng: DN {bil(r.data.monthly_estimate_uncapped.company)} · NLĐ {bil(r.data.monthly_estimate_uncapped.employee)}</p>}</Card>

      <Card title="Thuế TNCN (biểu lũy tiến từng phần theo tháng)"><div className="mb-4 flex items-center justify-between gap-3"><span className="text-sm text-slate-500">Tạo phiên bản mới, có ngày hiệu lực và giữ nguyên lịch sử.</span>{canVerify && <button className="btn-outline" onClick={() => openPolicy("tax")}>Thêm cấu hình thuế TNCN</button>}</div>{(r.data.tax ?? []).map((t: any) => <div key={t.id}><div className="mb-2 flex items-center gap-3 text-sm">Hiệu lực từ {dmy(t.effective_from)} <Ver ok={t.is_verified} />{canVerify && !t.is_verified && <button className="btn-outline px-2 py-1 text-xs" onClick={() => ask(`/policies/tax/${t.id}/verify`)}>Xác minh</button>}</div><Legal p={t} /><p className="text-sm">Giảm trừ bản thân {vnd(t.personal_deduction)} đ · Người phụ thuộc {vnd(t.dependent_deduction)} đ/người</p><p data-testid="tax-exemptions" className="text-sm">Thu nhập miễn thuế đang áp dụng: {t.ot_exemption_2026 ? "toàn bộ tiền lương làm thêm giờ theo mức luật định" : "phần chênh lệch làm thêm giờ"}. Cá nhân không cư trú: {t.nonresident_rate ?? 20}%.</p><Table head={["Bậc", "Thu nhập tính thuế đến (đ/tháng)", "Thuế suất (%)"]}>{(Array.isArray(t.brackets) ? t.brackets.filter((b: any) => Array.isArray(b) && b.length === 2) : []).map((b: any, i: number) => <tr key={i}><td>{i + 1}</td><td>{b[0] ? vnd(b[0]) : "Trên mức trước"}</td><td>{b[1]}</td></tr>)}</Table><p className="mt-1 text-xs text-amber-700">{t.note}</p></div>)}</Card>
    </div>}

    {policyDraft && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4"><form onSubmit={submitPolicy} className="max-h-[94vh] w-full max-w-3xl space-y-5 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl" role="dialog" aria-modal="true"><div className="flex items-start justify-between gap-4"><div><h2 className="text-xl font-bold">{policyDraft.kind === "tax" ? "Thêm cấu hình thuế TNCN" : "Thêm cấu hình BHXH, BHYT, BHTN"}</h2><p className="mt-1 text-sm text-slate-500">Phiên bản mới chỉ áp dụng từ ngày hiệu lực; không thay đổi kỳ đã khóa hoặc phiếu lương đã phát hành.</p></div><button type="button" className="btn-outline" onClick={() => setPolicyDraft(null)}>Đóng</button></div><div className="grid gap-4 md:grid-cols-2">{[["effective_from", "Ngày hiệu lực", "date"], ["instrument", "Số hiệu văn bản", "text"], ["issued_on", "Ngày ban hành", "date"], ["review_due", "Hạn rà soát", "date"], ["source_url", "Đường dẫn văn bản https://", "url"]].map(([key, label, type]) => <label className="block text-sm font-medium leading-6" key={key}><span className="mb-1 block">{label}</span><input className="input w-full" type={type} required={key === "effective_from" || key === "instrument" || key === "source_url"} value={policyDraft.values[key] ?? ""} onChange={e => updatePolicy(key, e.target.value)} /></label>)}</div><div className="grid gap-4 md:grid-cols-2">{(policyDraft.kind === "tax" ? taxFields : insuranceFields).map(([key, label]) => <label className="block text-sm font-medium leading-6" key={key}><span className="mb-1 block">{label}</span><input className="input w-full" type="number" min="0" step="any" required value={policyDraft.values[key] ?? ""} onChange={e => updatePolicy(key, e.target.value)} /></label>)}</div>{policyDraft.kind === "tax" && <><TaxBracketInputs value={policyDraft.values.brackets} error={bracketsError} onChange={value => updatePolicy("brackets", value)} /><div className="grid gap-4 md:grid-cols-2"><label className="block text-sm font-medium">Miễn thuế OT<select className="input mt-1 w-full" value={policyDraft.values.ot_exemption_2026} onChange={e => updatePolicy("ot_exemption_2026", e.target.value)}><option value="true">Có</option><option value="false">Không</option></select></label><label className="block text-sm font-medium">Miễn toàn bộ tiền làm đêm<select className="input mt-1 w-full" value={policyDraft.values.full_night_exemption} onChange={e => updatePolicy("full_night_exemption", e.target.value)}><option value="true">Có</option><option value="false">Không</option></select></label></div></>}<label className="block text-sm font-medium">Ghi chú<textarea className="input mt-1 min-h-20 w-full" value={policyDraft.values.note ?? ""} onChange={e => updatePolicy("note", e.target.value)} /></label><State error={savePolicy.error} /><div className="flex justify-end gap-2"><button type="button" className="btn-outline" onClick={() => setPolicyDraft(null)}>Hủy</button><button type="submit" className="btn-primary" disabled={savePolicy.isPending}>{savePolicy.isPending ? "Đang lưu..." : "Lưu cấu hình"}</button></div></form></div>}
  </div>;
}
