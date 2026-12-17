import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { dmy, vnd } from "../lib/format";
import { Badge, Card, PageHeader, Pagination, State, Table } from "../components/ui";

const HINT: Record<string, string> = {
  indefinite: "Hợp đồng lao động không xác định thời hạn không có ngày kết thúc.",
  fixed_term: "Hợp đồng lao động xác định thời hạn có thời hạn tối đa 36 tháng. Công việc ngắn hạn cũng được nhập tại đây.",
  probation: "Có thể thỏa thuận thử việc trong hợp đồng lao động hoặc lập hợp đồng thử việc riêng. Lương thử việc ít nhất bằng 85% lương của công việc.",
};

export default function Contracts() {
  const { can } = useAuth(); const qc = useQueryClient();
  const [page, setPage] = useState(1); const [q, setQ] = useState(""); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const list = useQuery({ queryKey: ["contracts", page, q], refetchInterval:60000, queryFn: () => api<any>(`/contracts?page=${page}&q=${encodeURIComponent(q)}`) });
  const types = useQuery({ queryKey: ["ctypes"], queryFn: () => api<any>("/contracts/types") });
  const [history,setHistory]=useState<any>(null);
  const hist=useQuery({queryKey:["contracts-history",history?.employee_id],enabled:!!history,queryFn:()=>api<any>(`/contracts?history_employee_id=${history.employee_id}&page_size=200`)});
  const [selected, setSelected] = useState<any>(null);
  const [f, setF] = useState<any>({ employee_code: "", work_type: "full_time", minimum_wage_region: "", normal_hours: "", insurance_salary: "", kind: "indefinite", pay_unit: "month", start_date: "", end_date: "", salary: "", official_salary: "", probation_grade: "degree", is_seasonal: false, contract_no: "" });
  const num = (v: string) => (v === "" ? undefined : Number(v));
  const create = useMutation({
    mutationFn: () => api("/contracts", { body: { ...f, predecessor_id:selected.id, minimum_wage_region: num(f.minimum_wage_region), normal_hours: num(f.normal_hours), insurance_salary: num(f.insurance_salary), end_date: f.end_date || null, salary: Number(f.salary), official_salary: num(f.official_salary), probation_grade: f.kind === "probation" ? f.probation_grade : null, is_seasonal: f.kind === "fixed_term" && f.is_seasonal } }),
    onSuccess: () => { setMsg({ ok: true, t: "Đã tạo hợp đồng hợp lệ" }); setSelected(null); qc.invalidateQueries(); }, onError: (e: Error) => setMsg({ ok: false, t: e.message }),
  });
  const alerts = useQuery({ queryKey: ["contract-alerts"], enabled: can("contract.alerts"), queryFn: () => api<any[]>("/employees/contracts/expiring?days=30") });
  const [tf, setTf] = useState<any>(null); // termination form
  // ước tính phép năm chưa nghỉ + trợ cấp thôi việc (Điều 113, 46, 48 BLLĐ) trước khi xác nhận chấm dứt
  const settleReason = (t: any) => ({ mutual: "mutual", expiry: "contract_expiry", employee: "resign_with_notice", employer: "employer_unilateral" } as Record<string, string>)[t?.initiated_by] ?? "mutual";
  const settle = useMutation({ mutationFn: () => api<any>(`/employees/${tf.employee_id}/settlement?date=${tf.effective_date || new Date().toISOString().slice(0, 10)}&reason=${settleReason(tf)}`) });
  const term = useMutation({ mutationFn: () => api<any>(`/contracts/${tf.id}/terminate`, { body: { reason: tf.reason, initiated_by: tf.initiated_by, effective_date: tf.effective_date || undefined, notice_date: tf.notice_date || undefined, no_notice_basis: tf.no_notice_basis || undefined, cancel_successors:tf.cancel_successors, successor_basis:tf.successor_basis } }),
    onSuccess: () => { setMsg({ ok: true, t: "Đã chấm dứt hợp đồng" }); setTf(null); qc.invalidateQueries(); }, onError: (e: Error) => setMsg({ ok: false, t: e.message }) });
  const renew = useMutation({ mutationFn: (v: { id: number; kind: string; end_date: string }) => api<any>(`/contracts/${v.id}/renew`, { body: { kind: v.kind, end_date: v.kind === "indefinite" ? null : v.end_date } }),
    onSuccess: () => { setMsg({ ok: true, t: "Đã lập hợp đồng kế tiếp" }); qc.invalidateQueries(); }, onError: (e: Error) => setMsg({ ok: false, t: e.message }) });
  const askRenew = (id: number) => { const kind = window.prompt("Loại hợp đồng kế tiếp: indefinite (không xác định thời hạn) hoặc fixed_term (xác định thời hạn)", "indefinite"); if (!kind) return; const end_date = kind === "fixed_term" ? window.prompt("Ngày kết thúc (YYYY-MM-DD)") || "" : ""; renew.mutate({ id, kind, end_date }); };
  const openNext = (c: any) => {
    setMsg(null); setTf(null); setSelected(c); window.scrollTo({top:0,behavior:"smooth"});
    setF({employee_code:c.employee_code, work_type:c.work_type ?? "full_time", minimum_wage_region:c.minimum_wage_region ?? "", normal_hours:c.normal_hours ?? "", insurance_salary:"", kind:"indefinite", pay_unit:c.pay_unit ?? "month", start_date:c.end_date ? new Date(Date.parse(c.end_date.slice(0,10)+"T00:00:00Z")+86400000).toISOString().slice(0,10):"", end_date:"", salary:["internship","probation"].includes(c.kind) ? "" : c.salary, official_salary:"", probation_grade:"degree", is_seasonal:false, contract_no:""});
  };
  const set = (k: string, v: any) => setF({ ...f, [k]: v });
  return (
    <div>
      <PageHeader icon={<FileText />} title="Hợp đồng lao động" sub="Quản lý hợp đồng lao động, thử việc và thực tập" />
      {can("contract.manage") && selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true"><div className="max-h-[94vh] w-full max-w-4xl overflow-y-auto"><Card title={`${["internship", "probation"].includes(selected.kind) ? "Chuyển chính thức" : "Lập hợp đồng kế tiếp"} · ${selected.employee_code} – ${selected.employee}`} className="mb-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="input">{selected.employee_code} – {selected.employee}</div>
          <div className="input">Lương hiện tại: {vnd(selected.salary)} đ</div>
          {<select aria-label="Loại hợp đồng lao động" className="input" value={f.kind} onChange={e => setF({ ...f, kind: e.target.value, end_date: e.target.value === "indefinite" ? "" : f.end_date })}>
            {types.data?.kinds.filter((k: any) => ["indefinite", "fixed_term"].includes(k.value)).map((k: any) => <option key={k.value} value={k.value}>{k.label}</option>)}
          </select>}
          <select className="input" value={f.pay_unit} onChange={(e) => set("pay_unit", e.target.value)}><option value="month">Trả lương theo THÁNG</option><option value="day">Trả lương theo NGÀY</option><option value="hour">Trả lương theo GIỜ (part-time)</option></select>
          <input className="input" placeholder="Số hợp đồng" value={f.contract_no} onChange={(e) => set("contract_no", e.target.value)} />
          <label className="text-xs text-slate-500">Từ ngày<input type="date" className="input mt-1 w-full" readOnly value={f.start_date} onChange={(e) => set("start_date", e.target.value)} /></label>
          <label className="text-xs text-slate-500">Đến ngày {f.kind === "indefinite" && "(để trống)"}<input type="date" disabled={f.kind === "indefinite"} className="input mt-1 w-full" value={f.end_date} onChange={(e) => set("end_date", e.target.value)} /></label>
          <label className="text-xs text-slate-500">{f.pay_unit === "day" ? "Đơn giá ngày (đ)" : f.pay_unit === "hour" ? "Đơn giá giờ (đ)" : "Lương tháng (đ)"}<input type="number" className="input mt-1 w-full" value={f.salary} onChange={(e) => set("salary", e.target.value)} /></label>
          <label className="text-xs text-slate-500">Hình thức làm việc<select className="input mt-1 w-full" value={f.work_type} onChange={e => set("work_type", e.target.value)}><option value="full_time">Trọn thời gian</option><option value="part_time">Không trọn thời gian</option></select></label>
          <label className="text-xs text-slate-500">Vùng lương tối thiểu<select className="input mt-1 w-full" value={f.minimum_wage_region} onChange={e => set("minimum_wage_region", e.target.value)}><option value="">Theo hồ sơ nhân viên</option>{[1, 2, 3, 4].map(region => <option key={region} value={region}>Vùng {region}</option>)}</select></label>
          {(f.pay_unit === "day" || (f.work_type === "part_time" && f.pay_unit === "month")) && <label className="text-xs text-slate-500">Số giờ bình thường theo đơn vị lương<input type="number" className="input mt-1 w-full" value={f.normal_hours} onChange={e => set("normal_hours", e.target.value)} /></label>}
          <p className="text-sm text-slate-500">Căn cứ bảo hiểm tự xác định theo chính sách.</p>
          {f.kind === "fixed_term" && <label className="flex items-center gap-2 pt-5 text-sm"><input type="checkbox" checked={f.is_seasonal} onChange={(e) => set("is_seasonal", e.target.checked)} />Công việc thời vụ</label>}
        </div>
        <p className="mt-3 rounded-lg bg-brand-50 p-2 text-sm text-navy-900">{HINT[f.kind]}</p>
        {msg && <pre className={`mt-2 whitespace-pre-wrap rounded-lg p-2 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>{msg.t}</pre>}
        <button className="btn-primary mt-3" disabled={!f.employee_code || !f.start_date || f.salary === "" || create.isPending} onClick={() => create.mutate()}>Kiểm tra & lưu hợp đồng</button> <button className="btn-outline mt-3" onClick={()=>setSelected(null)}>Hủy</button>
      </Card></div></div>}
      {history && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true"><div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto"><Card title={`Lịch sử hợp đồng · ${history.employee_code}`}><State loading={hist.isLoading} error={hist.error}/>{hist.data?.items.map((c:any,i:number)=><div key={c.id} className="border-b p-3"><b>{i+1}. {c.kind_label}</b><p>{dmy(c.start_date)} – {c.end_date?dmy(c.end_date):"Không thời hạn"}</p><p>{vnd(c.salary)} đ/{c.pay_unit==="day"?"ngày":c.pay_unit==="hour"?"giờ":"tháng"}</p><Badge s={c.status} label={c.status==="completed"?"Đã kết thúc":c.status==="scheduled"?"Chưa hiệu lực":c.status==="expired"?"Hết hạn":c.status==="pending_termination"?"Chờ chấm dứt":undefined}/>{c.terminated_on&&<p>Ngày kết thúc thực tế: {dmy(c.terminated_on)}</p>}{c.termination_reason&&<p>Lý do: {c.termination_reason}</p>}</div>)}<button className="btn-outline mt-3" onClick={()=>setHistory(null)}>Đóng</button></Card></div></div>}
      {msg && !selected && <p className={`mb-3 rounded-lg p-2 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>{msg.t}</p>}
      {can("contract.alerts") && <Card title={`Cảnh báo hợp đồng (${alerts.data?.length ?? 0})`} className="mb-4">
        <State loading={alerts.isLoading} error={alerts.error} empty={alerts.data?.length === 0} />
        {!!alerts.data?.length && <div data-testid="contract-alerts"><Table head={["Nhân viên", "Số HĐ", "Ngày hết hạn", "Tình trạng", "Việc cần làm", "Thao tác"]}>
          {alerts.data.map((a: any) => <tr key={a.contract_id} className="align-top"><td>{a.code} – {a.name}</td><td>{a.contract_no}</td><td>{dmy(a.end_date)}</td>
            <td>{a.category === "expiring" ? <span className={a.notice_overdue ? "font-semibold text-red-600" : "text-amber-700"}>Còn {a.days_left} ngày{a.notice_deadline ? ` · báo trước trước ${dmy(a.notice_deadline)}` : ""}</span>
              : <span className="font-semibold text-red-600">Đã hết hạn {a.days_since} ngày{a.converted_to_indefinite ? " · quá 30 ngày" : ` · hạn ký mới ${dmy(a.deadline)}`}</span>}</td>
            <td className="whitespace-normal text-xs" style={{minWidth:220}}>{a.action}</td><td><button className="btn-outline" onClick={()=>{setQ(a.contract_no||a.code);setPage(1);document.getElementById("contract-list")?.scrollIntoView({behavior:"smooth"});}}>Xử lý</button></td></tr>)}</Table></div>}
      </Card>}
      {tf && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true"><div className="max-h-[94vh] w-full max-w-4xl overflow-y-auto"><Card title={`Chấm dứt hợp đồng ${tf.contract_no ?? tf.id}`} className="mb-4"><div className="grid gap-3 md:grid-cols-3">
        <label className="text-xs text-slate-500">Hình thức<select className="input mt-1 w-full" value={tf.initiated_by} onChange={e => setTf({ ...tf, initiated_by: e.target.value })}>
          <option value="mutual">Hai bên thỏa thuận</option><option value="expiry">Hết hạn hợp đồng</option><option value="employee">Người lao động đơn phương</option><option value="employer">Công ty đơn phương</option></select></label>
        <label className="text-xs text-slate-500">Ngày chấm dứt<input type="date" className="input mt-1 w-full" value={tf.effective_date} onChange={e => setTf({ ...tf, effective_date: e.target.value })} /></label>
        {["employee", "employer"].includes(tf.initiated_by) && <label className="text-xs text-slate-500">Ngày báo trước<input type="date" className="input mt-1 w-full" value={tf.notice_date} onChange={e => setTf({ ...tf, notice_date: e.target.value })} /></label>}
        <input className="input md:col-span-2" placeholder="Lý do chấm dứt (bắt buộc)" value={tf.reason} onChange={e => setTf({ ...tf, reason: e.target.value })} />
        {["employee", "employer"].includes(tf.initiated_by) && <input className="input" placeholder="Căn cứ không cần báo trước (nếu có)" value={tf.no_notice_basis} onChange={e => setTf({ ...tf, no_notice_basis: e.target.value })} />}
      {tf.has_successor&&<><label><input type="checkbox" checked={!!tf.cancel_successors} onChange={e=>setTf({...tf,cancel_successors:e.target.checked})}/> Xác nhận đã xử lý hợp lệ hợp đồng kế tiếp</label><input className="input" placeholder="Căn cứ hủy hợp đồng kế tiếp" value={tf.successor_basis||""} onChange={e=>setTf({...tf,successor_basis:e.target.value})}/></>}</div><p className="mt-2 text-xs text-slate-500">Đơn phương chấm dứt phải báo trước: 45 ngày (không xác định thời hạn), 30 ngày (12–36 tháng), 3 ngày làm việc (dưới 12 tháng) – Điều 35, 36 BLLĐ 2019.</p>
        {settle.data && <div data-testid="settlement" className="mt-3 rounded-lg border border-slate-200 p-3 text-sm">
          <b>Ước tính quyết toán khi nghỉ việc ({dmy(settle.data.termination_date)})</b>
          <div>Phép năm chưa nghỉ: {settle.data.annual_leave.unused} ngày × {vnd(settle.data.annual_leave.daily_rate)} đ = <b>{vnd(settle.data.annual_leave.payout)} đ</b> (quỹ {settle.data.annual_leave.total} ngày, đã nghỉ {settle.data.annual_leave.used}; lương HĐ tháng {settle.data.annual_leave.previous_month} / {settle.data.annual_leave.normal_days} ngày) – {settle.data.annual_leave.tax}</div>
          <div>Trợ cấp thôi việc: {settle.data.severance.eligible ? <>{settle.data.severance.years} năm × ½ × {vnd(settle.data.severance.average_salary)} đ = <b>{vnd(settle.data.severance.amount)} đ</b> (chỉ tính {settle.data.severance.months_without_unemployment_insurance} tháng không đóng BHTN)</> : "không đủ điều kiện"} – {settle.data.severance.basis}</div>
          <div className="mt-1 font-semibold">Tổng ước tính: {vnd(settle.data.total)} đ</div><p className="text-xs text-slate-500">{settle.data.note}</p></div>}
        <div className="mt-2 flex gap-2"><button className="btn-outline" disabled={!tf.employee_id || settle.isPending} onClick={() => settle.mutate()}>Ước tính quyết toán</button><button className="btn-danger" disabled={!tf.reason || term.isPending} onClick={() => term.mutate()}>Xác nhận chấm dứt</button><button className="btn-outline" onClick={() => setTf(null)}>Hủy</button></div>{msg&&!msg.ok&&<p role="alert" className="text-red-600">{msg.t}</p>}</Card></div></div>}
      <div id="contract-list"><Card title="Danh sách hợp đồng" right={<input className="input w-80 max-w-full" placeholder="Tìm mã HĐ, mã NV, tên nhân viên..." value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />}>
        <State loading={list.isLoading} error={list.error} empty={list.data?.items.length === 0} />
        {list.data && <><Table head={["Số HĐ", "Nhân viên", "Loại hợp đồng", "Hiệu lực", "Lương", "BHXH", "Thuế TNCN", "Trạng thái", ""]}>
          {list.data.items.map((c: any) => <tr key={c.id}><td>{c.contract_no ?? c.id}</td><td>{c.employee_code} – {c.employee}</td><td>{c.kind_label}</td><td>{dmy(c.start_date)} → {c.end_date ? dmy(c.end_date) : "không thời hạn"}</td>
            <td>{vnd(c.salary)} đ/{c.pay_unit === "day" ? "ngày" : c.pay_unit === "hour" ? "giờ" : "tháng"}</td><td>{c.insured == null ? "Theo hồ sơ từng tháng" : c.insured ? "Có" : "Không"}</td><td>{c.tax_mode === "progressive" ? "Lũy tiến" : "Khấu trừ cố định"}</td><td><Badge s={c.status} label={c.status==="completed"?"Đã kết thúc":c.status==="scheduled"?"Chưa hiệu lực":c.status==="expired"?"Hết hạn":c.status==="pending_termination"?"Chờ chấm dứt":undefined} /></td>
            <td>{c.status==="terminated"?<span>{c.termination_reason||"Chưa ghi nhận lý do"}</span>:<span className="flex flex-wrap gap-1"><button className="btn-outline px-2 py-1 text-xs" onClick={()=>setHistory(c)}>Lịch sử</button>{can("contract.manage")&&c.status!=="scheduled"&&c.status!=="completed"&&<>{!c.next_contract&&(c.kind==="probation"||c.kind==="internship"||c.end_date)&&<button className="btn-outline px-2 py-1 text-xs" onClick={()=>openNext(c)}>{(c.kind==="probation"||c.kind==="internship")?"Chuyển chính thức":c.status==="expired"?"Ký hợp đồng mới":"Gia hạn"}</button>}{c.status==="active"&&<button className="btn-outline px-2 py-1 text-xs" onClick={()=>{setMsg(null);settle.reset();setTf({id:c.id,has_successor:!!c.next_contract,employee_id:c.employee_id,contract_no:c.contract_no,initiated_by:"mutual",effective_date:"",notice_date:"",reason:"",no_notice_basis:""});}}>Chấm dứt</button>}</>}</span>}</td></tr>)}</Table>
          <Pagination page={page} total={list.data.total} size={15} onPage={setPage} /></>}
      </Card></div>
    </div>
  );
}
