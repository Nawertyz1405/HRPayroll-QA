import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Wallet, Users, Banknote, Timer, Gift, MinusCircle } from "lucide-react";
import { downloadCsv } from "../lib/downloadCsv";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { bil, dmy, vnd } from "../lib/format";
import { Badge, Card, Kpi, PageHeader, Pagination, State, Table } from "../components/ui";

const EMPLOYMENT_CONTRACT_LABELS: Record<string,string> = {
  indefinite: "Không xác định thời hạn", fixed_term: "Xác định thời hạn"
};
const OTHER_RECORD_LABELS: Record<string,string> = { probation: "Hợp đồng thử việc riêng", unknown: "Chưa xác định" };
const contractLabel = (kind?: string) => kind === "short_term" ? EMPLOYMENT_CONTRACT_LABELS.fixed_term
  : EMPLOYMENT_CONTRACT_LABELS[kind ?? ""] ?? OTHER_RECORD_LABELS[kind ?? ""] ?? OTHER_RECORD_LABELS.unknown;
const WORK_TYPE_LABELS: Record<string,string> = { full_time:"Trọn thời gian", part_time:"Không trọn thời gian", unknown:"Chưa xác định" };
const PAY_UNIT_LABELS: Record<string,string> = { month:"tháng", day:"ngày", hour:"giờ" };
const moneyLabel = (value?: number) => value != null && Number.isFinite(Number(value)) ? `${vnd(Number(value))} đ` : "Chưa lưu";
const ATTENDANCE_LABELS: Record<string, string> = {
  outside_employment: "Ngoài thời gian làm việc", holiday: "Nghỉ lễ", missing_out: "Thiếu giờ ra", overtime_only: "Tăng ca ngày nghỉ"
};
const dayCount = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
const formatDays = (value: number | null | undefined) => value == null ? "—" : dayCount.format(value);

type DailyAttendance = {
  date: string; worked: number; shift: string | null;
  check_in: string | null; check_out: string | null; status: string;
};
type AttendanceMetrics = {
  worked_days: number; status: string; inferred_days: number; overtime_only_days: number; presence_days: number; days?: DailyAttendance[];
};
type PayrollAttendance = {
  start: string; end: string; metrics: Record<number, AttendanceMetrics>;
  overtime: { approved_hours: number; pending_hours: number };
};

function PayrollAttendanceDays({ runId, person }: { runId: number; person: { employee_id: number; code: string } }) {
  const daily = useQuery({
    queryKey: ["payroll-attendance-days", runId, person.employee_id],
    queryFn: () => api<PayrollAttendance>(`/payroll/runs/${runId}/attendance?employee_id=${person.employee_id}`),
  });
  const days = daily.data?.metrics[person.employee_id]?.days?.filter(day => day.worked > 0 || (day.check_in && day.check_out)) ?? [];
  return <Card title={`Chấm công từng ngày · ${person.code}`} className="mt-4">
    <State loading={daily.isLoading} error={daily.error} empty={!daily.isLoading && !days.length} />
    {days.length > 0 && <Table head={["Ngày", "Ca", "Giờ vào", "Giờ ra", "Công đi làm", "Trạng thái"]}>
      {days.map(day => <tr key={day.date}>
        <td className="whitespace-nowrap">{dmy(day.date)}</td><td>{day.shift ?? "—"}</td>
        <td>{day.check_in?.slice(0,5) ?? "—"}</td><td>{day.check_out?.slice(0,5) ?? "—"}</td>
        <td>{formatDays(day.worked)}</td><td><Badge s={day.status} label={ATTENDANCE_LABELS[day.status]} /></td>
      </tr>)}
    </Table>}
  </Card>;
}

function Payslip({ i, title }: { i: any; title: string }) {
  const sn = i.snapshot ?? {}, t = sn.tax_calculation ?? {}, d = sn.tax_details ?? {};
  const period = i.month && i.year ? `${String(i.month).padStart(2,"0")}/${i.year}` : title;
  const rates = (t.brackets ?? []).filter((b:any)=>Number(b.base)>0).map((b:any)=>b.rate);
  const taxRate = Number(i.tax) === 0 ? "không phát sinh" : t.rate != null ? `${t.rate}%` : rates.length ? rates.map((r:number)=>`${r}%`).join(", ") : "chưa lưu";
  const insuranceLabel = (key:string) => { const x=sn.insurance_types?.[key]; return `${key.toUpperCase()} (${x?.due === false ? "0%" : x?.employee_rate != null ? `${x.employee_rate}%` : "chưa lưu"})`; };
  const insurance = Number(i.bhxh)+Number(i.bhyt)+Number(i.bhtn);
  const section = (heading:string, rows:[string,any][]) => <section className="mb-3"><h3 className="mb-1 font-semibold">{heading}</h3><dl className="text-sm">{rows.map(([k,v])=><div key={k} className="flex justify-between gap-3 border-b border-slate-100 py-1"><dt>{k}</dt><dd className="text-right tabular-nums">{moneyLabel(v)}</dd></div>)}</dl></section>;
  const ref=useRef<HTMLDivElement>(null);
  const printPDF=()=>{
    const w=window.open("","_blank","width=800,height=900"); if(!w){window.alert("Vui lòng cho phép cửa sổ bật lên để lưu PDF.");return;}
    w.document.title=`PhieuLuong_${i.code}_${period.replace(/\//g,"-")}`;
    const style=w.document.createElement("style");style.textContent="@page{size:A4;margin:12mm}body{font:12px Arial,sans-serif;color:#1c1f1d}h2{text-align:center;font-size:18px}h3{font-size:13px;margin:12px 0 4px}dl{margin:0}dl>div{display:flex;justify-content:space-between;border-bottom:1px solid #ddd;padding:3px 0;gap:12px}dd{margin:0;text-align:right}section{break-inside:avoid}p{margin:4px 0}";w.document.head.append(style);
    if(ref.current)w.document.body.append(ref.current.cloneNode(true));w.opener=null;w.focus();w.print();
  };
  return <Card title={title}><div className="mb-3 flex justify-end"><button className="btn-outline" onClick={printPDF}>Tải PDF / In</button></div><div ref={ref}>
    <h2 className="mb-2 text-center text-lg font-bold">PHIẾU LƯƠNG {period}</h2>
    <div className="mb-3 rounded-lg bg-slate-50 p-3 text-sm"><p><b>{i.code} · {i.name}</b></p><p>Phòng ban: {i.department ?? "—"}</p><p>Chức vụ: {sn.position || (i.profile_position ? `${i.profile_position} (hồ sơ hiện tại)` : "Chưa có dữ liệu")}</p><p>Hợp đồng: {contractLabel(i.contract_info?.kind ?? sn.contract_kind)}</p><p>Người phụ thuộc: {d.dependents ?? (i.profile_dependents != null ? `${i.profile_dependents} (hồ sơ hiện tại)` : "Chưa có dữ liệu")}</p><p>Công hưởng lương / Công chuẩn: {i.work_days} / {sn.standard_days ?? "—"}</p><p>Lương cơ bản: {moneyLabel(sn.base_salary)}</p></div>
    {section("I. Thu nhập", [["Lương theo công",i.work_pay],["Tăng ca",i.ot_pay],["Phụ cấp và làm đêm",Number(i.allowance)-Number(sn.termination_settlement?.total??0)],...(sn.termination_settlement ? [["Phép năm chưa sử dụng",sn.termination_settlement.annual_leave?.payout],["Trợ cấp thôi việc",sn.termination_settlement.severance?.amount]] as [string,any][] : []),...(sn.income?.attendance_bonus ? [["Thưởng chuyên cần",sn.income.attendance_bonus] as [string,any]] : []),["Thưởng khác",sn.income?.bonus ?? (sn.income?.back_pay == null ? i.bonus : undefined)],...(sn.income?.back_pay ? [["Truy lĩnh",sn.income.back_pay] as [string,any]] : []),["Tổng thu nhập",i.gross]])}
    {section("II. Bảo hiểm", [[insuranceLabel("bhxh"),i.bhxh],[insuranceLabel("bhyt"),i.bhyt],[insuranceLabel("bhtn"),i.bhtn],["Tổng bảo hiểm",insurance]])}
    {section("III. Thuế thu nhập cá nhân", [["Thu nhập chịu thuế",d.assessable_income ?? (sn.ot_tax_exempt != null ? Number(i.gross)-Number(sn.ot_tax_exempt):undefined)],["Giảm trừ bảo hiểm",d.insurance_deduction],["Giảm trừ bản thân",d.personal_deduction],["Giảm trừ người phụ thuộc",d.dependent_deduction],["Thu nhập tính thuế",sn.taxable_income],[`Thuế TNCN (${taxRate})`,i.tax]])}
    {section("IV. Tổng kết", [["Tổng thu nhập",i.gross],["Bảo hiểm",insurance],["Thuế TNCN",i.tax],["Khấu trừ khác",i.other_deduction],["Tổng khấu trừ",i.total_deduction]])}
    <p className="rounded bg-brand-50 p-3 text-lg font-bold">LƯƠNG THỰC LĨNH: {moneyLabel(i.net)}</p>
    {i.errors?.length > 0 && <p className="text-red-600">{i.errors.join("; ")}</p>}
  </div></Card>;
}

export default function Payroll({ selfOnly = false }: { selfOnly?: boolean }) {
  const { user, can } = useAuth(); const qc = useQueryClient();
  // Kế toán và Ban Giám đốc cũng là người lao động: mục "Phiếu lương của tôi" mở chế độ cá nhân (PIN) cho cả họ.
  const staff = can("payroll.view") && !selfOnly;
  const [rid, setRid] = useState<number | null>(null); const [page, setPage] = useState(1); const [sel, setSel] = useState<any>(null); const [msg, setMsg] = useState("");
  const detailPanel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (sel && window.matchMedia("(max-width: 767px)").matches) {
      detailPanel.current?.scrollIntoView({ block: "start" });
    }
  }, [sel]);
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [kind, setKind] = useState("");
  const [workType, setWorkType] = useState("");
  const [onlyOvertime, setOnlyOvertime] = useState(false);
  const [myMonth, setMyMonth] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [confirmedDate, setConfirmedDate] = useState("");
  const [payDate, setPayDate] = useState("");
  const runs = useQuery({ queryKey: ["runs"], enabled: staff, queryFn: () => api<any[]>("/payroll/runs") });
  const periods = useQuery({ queryKey: ["periods"], enabled: can("payroll.calc"), queryFn: () => api<any[]>("/attendance/periods") });
  const cur = rid ?? runs.data?.[0]?.id;
  const detail = useQuery({ queryKey: ["run", cur, page, q, dept, kind, workType, onlyOvertime], enabled: !!cur, queryFn: () => api<any>(`/payroll/runs/${cur}?${new URLSearchParams({page: String(page), q, department_name: dept, kind, work_type: workType, with_overtime: onlyOvertime ? "1" : ""})}`) });
  const attendance = useQuery({
    queryKey: ["payroll-attendance", cur], enabled: !!cur && staff,
    queryFn: () => api<PayrollAttendance>(`/payroll/runs/${cur}/attendance`),
  });
  const otReview = useQuery({ queryKey: ["ot-review", cur], enabled: !!cur && can("payroll.view"), queryFn: () => api<any[]>(`/payroll/runs/${cur}/ot-review`) });
  // so dòng lương với dữ liệu hiện tại; dòng lệch phải tính lại trước khi trình duyệt.
  const drift = useQuery({ queryKey: ["run-check", cur], enabled: !!cur && can("payroll.view"), queryFn: () => api<any>(`/payroll/runs/${cur}/check`) });
  const decideOT = useMutation({ mutationFn: (p: { kind: string; overtime_id?: number; attendance_id?: number; decision: string; basis: string }) => api<any>(`/payroll/runs/${cur}/ot-review`, { method: "POST", body: p }),
    onSuccess: () => { setMsg("Đã lưu kết quả rà soát miễn thuế (người xác nhận, thời điểm, căn cứ) và tính lại dòng lương"); qc.invalidateQueries(); }, onError: (e: Error) => setMsg(e.message) });
  const decideLine = (l: any, decision: "exempt" | "taxable") => { const basis = window.prompt(decision === "exempt" ? "Căn cứ xác minh miễn thuế (văn bản phê duyệt, lý do vượt giới hạn, bằng chứng giờ vào/ra…):" : "Lý do tính chịu thuế:") ?? ""; if (!basis) return;
    decideOT.mutate(l.kind === "night" ? { kind: "night", attendance_id: l.attendance_id, decision, basis } : { kind: "ot", overtime_id: l.overtime_id, decision, basis }); };
  const [pin, setPin] = useState("");
  const [pwd, setPwd] = useState("");
  const [unlocked, setUnlocked] = useState<string | null>(null);
  const [pinMsg, setPinMsg] = useState("");
  const [resetPin, setResetPin] = useState(false);
  const [pinBusy, setPinBusy] = useState(false);
  // Ask the authenticated API whether this account already has a salary PIN.
  // Do not make employees discover PIN setup by first clicking a failing "View" request.
  const pinStatus = useQuery({ queryKey: ["payslip-pin-status", user?.id], enabled: !staff,
    queryFn: () => api<{ has_pin: boolean; employee_linked: boolean }>("/payroll/pin/status") });
  const needNew = resetPin || pinStatus.data?.has_pin === false;
  // Never put the actual secret PIN into a React Query cache key.
  const mine = useQuery({ queryKey: ["my-payslips", user?.id, !!unlocked], enabled: !staff && !!unlocked,
    queryFn: () => api<any[]>("/payroll/my-payslips", { headers: { "X-Payslip-PIN": unlocked! } }) });
  const tryPin = async (setNew: boolean) => {
    if (!/^\d{6}$/.test(pin)) { setPinMsg("Vui lòng nhập đúng 6 chữ số PIN."); return; }
    if (setNew && !pwd) { setPinMsg("Cần nhập mật khẩu đăng nhập để đặt hoặc đặt lại mã PIN."); return; }
    setPinBusy(true);
    setPinMsg("");
    try {
      if (setNew) {
        await api("/payroll/pin", { body: { pin, password: pwd } });
        await qc.invalidateQueries({ queryKey: ["payslip-pin-status", user?.id] });
      }
      await api("/payroll/my-payslips", { headers: { "X-Payslip-PIN": pin } });
      setUnlocked(pin);
      setPwd("");
      setPin("");
      setResetPin(false);
    } catch (e: any) {
      if (e.status === 428) {
        setPinMsg("Bạn chưa đặt mã PIN. Hãy đặt PIN 6 chữ số và nhập mật khẩu đăng nhập ở biểu mẫu bên dưới.");
        await qc.invalidateQueries({ queryKey: ["payslip-pin-status", user?.id] });
      } else setPinMsg(e.message || "Không mở được phiếu lương. Vui lòng thử lại.");
    } finally {
      setPinBusy(false);
    }
  };
  const act = useMutation({ mutationFn: (p: { path: string; body?: any }) => api<any>(p.path, { method: "POST", body: p.body }), onSuccess: (d: any) => { setMsg(d?.added != null ? (d.added ? `Đã bổ sung ${d.added} nhân viên: ${d.employees.join(", ")}` : "Không có nhân viên nào còn thiếu trong bảng lương nháp") : d?.recalculated != null ? (d.employees.length ? `Đã tính lại ${d.employees.length} dòng: ${d.employees.join(", ")}` : "Không có dòng nào lệch dữ liệu") : "Thành công"); qc.invalidateQueries(); }, onError: (e: Error) => setMsg(e.message) });

  if (!staff && !unlocked) return <div>
    <PageHeader icon={<Wallet />} title="Phiếu lương của tôi" sub="Chỉ nhân viên sở hữu tài khoản mới được xem phiếu lương đã phát hành" />
    <Card className="max-w-lg">
      <State loading={pinStatus.isLoading} error={pinStatus.error} />
      {pinStatus.data && !pinStatus.data.employee_linked && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Tài khoản chưa liên kết với hồ sơ nhân viên. Vui lòng liên hệ quản trị để liên kết mã nhân viên trước khi xem phiếu lương.</p>}
      {pinStatus.data?.employee_linked && <div className="space-y-3">
        <p className="text-sm text-slate-600">{needNew ? "Lần đầu xem phiếu lương hoặc cần đặt lại mã PIN: hãy tạo PIN 6 chữ số và xác nhận bằng mật khẩu đăng nhập." : "Nhập mã PIN 6 chữ số bạn đã thiết lập để mở phiếu lương cá nhân."}</p>
        <label className="block text-sm font-medium">Mã PIN 6 chữ số
          <input className="input mt-2 w-full" type="password" inputMode="numeric" autoComplete="off" maxLength={6} placeholder="Nhập 6 chữ số" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))} />
        </label>
        {needNew && <label className="block text-sm font-medium">Mật khẩu đăng nhập HRPayroll
          <input className="input mt-2 w-full" type="password" autoComplete="current-password" placeholder="Mật khẩu đăng nhập hiện tại" value={pwd} onChange={(e) => setPwd(e.target.value)} />
        </label>}
        <button className="btn-primary" disabled={pinBusy || pin.length !== 6 || (needNew && !pwd)} onClick={() => tryPin(needNew)}>
          {pinBusy ? "Đang kiểm tra..." : needNew ? "Đặt PIN và xem phiếu lương" : "Xem phiếu lương"}
        </button>
        {pinStatus.data.has_pin && <button className="btn-outline ml-2" onClick={() => { setResetPin(!resetPin); setPinMsg(""); setPwd(""); }}>
          {resetPin ? "Dùng PIN cũ" : "Quên PIN? Đặt lại bằng mật khẩu"}
        </button>}
        {pinMsg && <p className="text-sm text-red-600" role="alert">{pinMsg}</p>}
      </div>}
    </Card>
  </div>;
  if (!staff) return <div>
    <PageHeader icon={<Wallet />} title="Phiếu lương của tôi" sub="Chỉ hiển thị phiếu lương cá nhân đã được phát hành" actions={<button className="btn-outline" onClick={() => { setUnlocked(null); setPin(""); qc.removeQueries({ queryKey: ["my-payslips", user?.id] }); }}>Khóa phiếu lương</button>} />
    <label className="mb-3 block">Lọc kỳ lương <input className="input" type="month" value={myMonth} onChange={e => setMyMonth(e.target.value)} /></label>
    <State loading={mine.isLoading} error={mine.error} />
    {!mine.isLoading && !mine.error && mine.data?.length === 0 && <Card><p className="text-sm text-amber-800">Chưa có phiếu lương được phát hành cho tài khoản này. Hãy kiểm tra kỳ lương đã phát hành và nhân viên đã được liên kết với tài khoản.</p></Card>}
    <div className="grid gap-4 md:grid-cols-2">{mine.data?.filter(i => !myMonth || myMonth === `${i.year}-${String(i.month).padStart(2, "0")}`).map((i) => <Payslip key={i.id} i={i} title={`Kỳ lương ${String(i.month).padStart(2, "0")}/${i.year}`} />)}</div>
  </div>;

  const filters = detail.data?.filters;
  const s = detail.data?.summary; const lockedNoRun = periods.data?.filter((p) => p.status === "locked" && !runs.data?.some((r) => r.month === p.month && r.year === p.year && (r.run_kind ?? "regular") === "regular" && r.status !== "rejected")) ?? [];
  return (
    <div>
      <PageHeader icon={<Wallet />} title="Tính lương" sub="Tính lương từ bảng công đã khóa, duyệt và phát hành phiếu lương"
        actions={<>{can("payroll.calc") && lockedNoRun.map((p) => <button key={p.id} className="btn-primary" onClick={() => act.mutate({ path: "/payroll/runs", body: { year: p.year, month: p.month, payment_date: payDate || p.end } })}>Tính lương {String(p.month).padStart(2, "0")}/{p.year}</button>)}
          {can("payroll.calc") && s?.status === "calculated" && <button className="btn-outline" title="Thêm dòng cho nhân viên có công/OT/điều chỉnh trong kỳ nhưng chưa có trong bảng lương nháp" onClick={() => act.mutate({ path: `/payroll/runs/${cur}/add-missing` })}>Bổ sung nhân viên còn thiếu</button>}
          {can("payroll.calc") && s?.status === "rejected" && (s.run_kind ?? "regular") === "regular" && <button className="btn-outline" title="Chuyển bảng lương bị từ chối về nháp để đối soát; lý do từ chối và lịch sử được giữ lại" onClick={() => act.mutate({ path: `/payroll/runs/${cur}/reopen`, body: { note: window.prompt("Ghi chú khi mở lại (không bắt buộc):") ?? "" } })}>Mở lại để đối soát</button>}
          {can("payroll.submit") && s?.status === "calculated" && <button className="btn-outline" onClick={() => act.mutate({ path: `/payroll/runs/${cur}/submit` })}>Gửi duyệt</button>}
          {can("payroll.publish") && s?.status === "approved" && <button className="btn-ok" onClick={() => act.mutate({ path: `/payroll/runs/${cur}/publish` })}>Phát hành phiếu lương</button>}
          {can("payroll.approve") && s?.status === "pending_approval" && <><button className="btn-ok" onClick={() => act.mutate({ path: `/payroll/runs/${cur}/decision`, body: { approve: true } })}>Duyệt bảng lương</button>
            <button className="btn-danger" onClick={() => act.mutate({ path: `/payroll/runs/${cur}/decision`, body: { approve: false, note: window.prompt("Lý do từ chối:") ?? "" } })}>Từ chối</button></>}</>} />
      {msg && <div className="mb-3 rounded-lg bg-blue-50 p-2 text-sm text-blue-700">{msg}</div>}
      {s?.status === "published" && <div className="mb-3 text-sm">
        {s.payment_confirmation ? <p>Đã chi trả ngày {s.payment_confirmation.paid_on} · Chứng từ {s.payment_confirmation.reference}{s.payment_confirmation.tax_review_required && <strong> · Cần đối soát thuế do khác ngày dự kiến</strong>}</p> :
          <><p>Đã phát hành · Chờ xác nhận chi trả</p>{can("payroll.publish") && <form className="flex flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); act.mutate({path: `/payroll/runs/${cur}/payment`, body: {paid_on: confirmedDate, reference: paymentReference}}); }}>
            <label>Ngày thực trả <input className="input" type="date" value={confirmedDate} onChange={e => setConfirmedDate(e.target.value)} required /></label>
            <label>Mã chứng từ <input className="input" value={paymentReference} onChange={e => setPaymentReference(e.target.value)} maxLength={200} required /></label>
            <button className="btn-ok" disabled={act.isPending}>Xác nhận chi trả</button>
          </form>}</>}
      </div>}
      {can("payroll.calc") && lockedNoRun.length>0 && <label className="mb-3 block">Ngày dự kiến chi trả <input type="date" className="input" value={payDate} onChange={e => setPayDate(e.target.value)} /></label>}
      <div className="mb-4 flex flex-wrap gap-2">{runs.data?.map((r) => <button key={r.id} onClick={() => { setRid(r.id); setPage(1); setSel(null); setDept(""); setKind(""); setWorkType(""); setOnlyOvertime(false); }} className={`btn border ${cur === r.id ? "bg-brand text-white" : "bg-white"}`}>Kỳ {String(r.month).padStart(2, "0")}/{r.year}{r.run_kind === "supplement" ? " · Bổ sung (lịch sử)" : ""} <Badge s={r.status} /></button>)}</div>
      <State loading={runs.isLoading} error={runs.error} empty={runs.data?.length === 0} />
      {s && <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-5"><Kpi icon={<Users />} label="Nhân viên" value={s.employees} /><Kpi icon={<Banknote />} label="Tổng thu nhập" value={bil(s.gross)} tone="green" />
        <Kpi icon={<Timer />} label="Tiền OT" value={bil(s.ot_pay)} tone="amber" /><Kpi icon={<Gift />} label="Phụ cấp & thưởng" value={bil(s.allowance_bonus)} tone="purple" /><Kpi icon={<MinusCircle />} label="Bảo hiểm doanh nghiệp" value={bil(s.company_insurance)} tone="red" /></div>}
      {s?.budget != null && <div className={`mb-3 rounded-lg p-2 text-sm ${s.over_budget ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-700"}`}>Ngân sách kỳ: {vnd(s.budget)} đ – {s.over_budget ? "VƯỢT ngân sách" : "trong ngân sách"}</div>}
      {s?.error_count > 0 && <div className="mb-3 rounded-lg bg-red-50 p-2 text-sm text-red-600">Có {s.error_count} dòng lỗi (lương âm) – không thể chốt.</div>}
      {s?.decision_note && s.status === "rejected" && <div className="mb-3 rounded-lg bg-amber-50 p-2 text-sm text-amber-800" data-testid="rejection-note">Lý do Ban Giám đốc từ chối: {s.decision_note}</div>}
      {drift.data?.checked && ((drift.data.stale?.length ?? 0) > 0 || (drift.data.missing?.length ?? 0) > 0) && <Card title={`Bảng lương nháp: ${drift.data.stale.length} dòng cần tính lại${drift.data.missing.length ? `, ${drift.data.missing.length} nhân viên chưa có dòng` : ""}`}>
        <p className="mb-2 text-xs text-red-700" data-testid="needs-recalc">Số tiền đang hiển thị lấy từ bản tính đã lưu. Kế toán cần tính lại và đối soát trước khi trình duyệt.</p>
        <details className="mb-2"><summary className="cursor-pointer py-2 text-sm font-medium">Xem các dòng chênh lệch</summary>
        <Table head={["Mã NV", "Họ tên", "Thay đổi (trước → sau)"]}>
          {drift.data.stale.map((x: any) => <tr key={x.employee_id}><td>{x.code}</td><td>{x.name}</td><td className="text-xs">{x.changes.map((c: any) => c.field === "no_basis" ? "Không còn căn cứ tính lương" : c.field.startsWith("policy_") ? `Phiên bản chính sách ${({ policy_config: "cấu hình lương", policy_tax: "thuế", policy_insurance: "bảo hiểm" } as any)[c.field]}: #${c.before ?? "—"} → #${c.after ?? "—"}` : `${({ work_days: "Công", ot_hours: "Giờ OT", work_pay: "Lương theo công", ot_pay: "Tiền OT", allowance: "Phụ cấp", bonus: "Thưởng", gross: "Tổng thu nhập", bhxh: "BHXH", bhyt: "BHYT", bhtn: "BHTN", tax: "Thuế TNCN", total_deduction: "Khấu trừ", net: "Thực nhận", ot_exempt: "OT miễn thuế", ot_pending: "OT chờ rà soát", night_exempt: "Đêm miễn thuế", night_pending: "Đêm chờ rà soát", company_bhxh: "BHXH doanh nghiệp", company_bhyt: "BHYT doanh nghiệp", company_bhtn: "BHTN doanh nghiệp", company_tnld: "TNLĐ-BNN doanh nghiệp", company_insurance: "Tổng BH doanh nghiệp" } as any)[c.field] ?? c.field}: ${vnd(c.before)} → ${vnd(c.after)}`).join("; ")}</td></tr>)}
        </Table></details>
        {drift.data.missing.length > 0 && <p className="mt-2 text-xs">Chưa có dòng: {drift.data.missing.join(", ")}</p>}
        {can("payroll.calc") && s?.status === "calculated" && drift.data.stale.length > 0 && <button className="btn-primary mt-2" onClick={() => act.mutate({ path: `/payroll/runs/${cur}/recalculate` })}>Tính lại các dòng thay đổi</button>}
      </Card>}
      {(s?.edit_history?.length ?? 0) > 0 && <Card title="Lịch sử chỉnh sửa bảng lương"><ul className="space-y-1 text-xs" data-testid="edit-history">{s.edit_history.map((h: any, i: number) => <li key={i}>{new Date(h.at).toLocaleString("vi-VN")} · {h.by_name ?? `#${h.by}`} · {({ reopen: "Mở lại để đối soát", add_missing: "Bổ sung dòng còn thiếu", ot_review: "Rà soát miễn thuế OT", night_review: "Rà soát miễn thuế làm đêm", recalculate: "Tính lại dòng thay đổi" } as any)[h.action] ?? h.action}{h.needs_recalculation?.length ? ` · cần tính lại: ${h.needs_recalculation.join(", ")}` : ""}{h.employee ? ` · ${h.employee}` : ""}{h.employees ? ` · ${h.employees.join(", ")}` : ""}{h.rejection_note ? ` · lý do từ chối: ${h.rejection_note}` : ""}{h.basis ? ` · căn cứ: ${h.basis}` : ""}{h.note ? ` · ${h.note}` : ""}</li>)}</ul></Card>}
      {(otReview.data?.length ?? 0) > 0 && <Card title={`Rà soát miễn thuế OT và làm đêm (${s?.ot_review_pending ?? 0} dòng chờ quyết định)`}>
        <p className="mb-2 text-xs text-slate-500">Tiền OT/làm đêm phải trả luôn được tính đủ. Phần OT trong giới hạn và đủ chứng từ được xét miễn; phần vượt chịu thuế. Khi thiếu căn cứ hoặc chưa tách được giờ ngày/đêm, phần đủ điều kiện chờ xác minh; trong lúc chờ được tạm tính chịu thuế và bảng lương không trình duyệt được.</p>
        <Table head={["Loại", "Mã NV", "Ngày", "Giờ", "Lý do rà soát", "Số tiền", "Phần xét miễn", "Trạng thái", ""]}>
          {otReview.data!.map((l: any) => <tr key={`${l.kind}-${l.overtime_id ?? l.attendance_id}-${l.work_date}`}><td>{l.kind === "night" ? "Làm đêm" : "OT"}</td><td>{l.code}</td><td>{l.work_date}</td><td>{l.kind === "night" ? l.night_hours : l.hours}{l.excess_hours > 0 && <div className="text-xs">Trong trần {l.eligible_hours} giờ · Vượt {l.excess_hours} giờ</div>}</td><td className="text-xs">{(l.reasons ?? []).join("; ") || "—"}{l.review && <div className="text-slate-500">{l.review.stale ? "Có cảnh báo mới sau lần xác nhận · " : ""}Căn cứ: {l.review.basis}{l.review.decided_by_name ? ` · ${l.review.decided_by_name}` : ""}{l.review.decided_at ? ` · ${new Date(l.review.decided_at).toLocaleString("vi-VN")}` : ""}</div>}</td><td>{vnd(l.kind === "night" ? l.allowance_pay : l.pay)}</td><td>{vnd(l.kind === "night" ? l.exempt_amount : l.statutory_amount)}</td>
            <td>{({ pending_review: "Chờ rà soát", exempt: l.excess_hours > 0 ? "Miễn phần trong giới hạn" : "Miễn thuế", taxable: "Chịu thuế", not_applicable: "Không áp dụng" } as any)[l.status] ?? l.status}</td>
            <td>{can("payroll.calc") && s?.status === "calculated" && (l.overtime_id != null || l.attendance_id != null) && <span className="flex gap-1">
              <button className="btn-outline text-xs" onClick={() => decideLine(l, "exempt")}>Miễn thuế</button>
              <button className="btn-outline text-xs" onClick={() => decideLine(l, "taxable")}>Chịu thuế</button></span>}</td></tr>)}
        </Table></Card>}
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1fr)_340px]"><Card title="Bảng lương" className="min-w-0" right={<button className="btn-outline" disabled={!cur || !detail.data?.total || !attendance.data} onClick={() => {
        downloadCsv(`/payroll/runs/${cur}`, new URLSearchParams({q, department_name: dept, kind, work_type: workType, with_overtime: onlyOvertime ? "1" : ""}), `bang-luong-${s?.year}-${s?.month}.csv`,
          ["Mã NV","Họ tên","Phòng ban","Công đi làm","OT (giờ)","Tổng thu nhập","BHXH","BHYT","BHTN","Thuế TNCN","Thực nhận"],
          ["code","name","department","worked_days","ot_hours","gross","bhxh","bhyt","bhtn","tax","net"],
          row => ({ ...row, worked_days: attendance.data?.metrics[Number(row.employee_id)]?.worked_days })).catch((error: Error) => setMsg(error.message));
      }}>Xuất CSV</button>}>
        <div className="mb-3 grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
          <input className="input min-w-0" aria-label="Mã hoặc tên nhân viên" placeholder="Mã hoặc tên nhân viên" value={q} onChange={e => { setQ(e.target.value); setPage(1); setSel(null); }} />
          <select className="input min-w-0" aria-label="Phòng ban" value={dept} onChange={e => { setDept(e.target.value); setPage(1); setSel(null); }}>
            <option value="">Tất cả phòng ban</option>
            {Object.keys(filters?.departments ?? {}).sort((a,b)=>a.localeCompare(b,"vi")).map(name=><option key={name} value={name}>{name}</option>)}
            {dept && !filters && <option value={dept}>{dept}</option>}
          </select>
          <select className="input min-w-0" aria-label="Loại hợp đồng" value={EMPLOYMENT_CONTRACT_LABELS[kind] ? kind : ""} onChange={e => { setKind(e.target.value); setPage(1); setSel(null); }}>
            <option value="">Tất cả hợp đồng lao động</option>
            {Object.entries(EMPLOYMENT_CONTRACT_LABELS).map(([key,label]) => <option key={key} value={key} disabled={!!filters && !filters.contract_kinds[key]}>{label}{filters ? ` (${filters.contract_kinds[key] ?? 0})` : ""}</option>)}
          </select>
          {(filters?.contract_kinds.probation > 0 || filters?.contract_kinds.unknown > 0 || OTHER_RECORD_LABELS[kind]) &&
            <select className="input min-w-0" aria-label="Hồ sơ khác" value={OTHER_RECORD_LABELS[kind] ? kind : ""} onChange={e => { setKind(e.target.value); setPage(1); setSel(null); }}>
              <option value="">Hồ sơ khác</option>
              {Object.entries(OTHER_RECORD_LABELS).filter(([key]) => filters?.contract_kinds[key] > 0 || key === kind)
                .map(([key,label]) => <option key={key} value={key}>{label}{filters ? ` (${filters.contract_kinds[key] ?? 0})` : ""}</option>)}
            </select>}
          <select className="input min-w-0" aria-label="Hình thức làm việc" value={workType} onChange={e => { setWorkType(e.target.value); setPage(1); setSel(null); }}>
            <option value="">Tất cả hình thức làm việc</option>
            {Object.entries(WORK_TYPE_LABELS).map(([key,label])=><option key={key} value={key} disabled={!!filters && !filters.work_types[key]}>{label}{filters ? ` (${filters.work_types[key] ?? 0})` : ""}</option>)}
          </select>
        </div>
        <label className="mb-3 flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={onlyOvertime} onChange={e => { setOnlyOvertime(e.target.checked); setPage(1); setSel(null); }} />
          Chỉ xem người có OT đã tính lương
        </label>
        <State loading={detail.isLoading && !!cur} error={detail.error} empty={detail.data?.total === 0} />
        {attendance.isError && <p role="alert" className="mb-2 text-sm text-red-700">
          Chưa tải được công theo kỳ. <button type="button" className="underline" onClick={() => attendance.refetch()}>Thử lại</button>
        </p>}
        {attendance.data && <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-700">
          <span className="font-medium">Kỳ công {dmy(attendance.data.start)} – {dmy(attendance.data.end)}</span>
          <span>{Object.values(attendance.data.metrics).filter(row => row.status === "full" && row.inferred_days === 0).length} người đủ công theo lịch đã ghi nhận</span>
          <span>{attendance.data.overtime.approved_hours || attendance.data.overtime.pending_hours
            ? `OT đã duyệt ${formatDays(attendance.data.overtime.approved_hours)} giờ · Chờ duyệt ${formatDays(attendance.data.overtime.pending_hours)} giờ`
            : "Kỳ này chưa ghi nhận OT"}</span>
        </div>}
        {detail.data?.total > 0 && <><Table head={["Mã NV", "Họ và tên", "Công đi làm", "Phòng ban", "Loại hợp đồng", "OT (giờ)", "Tổng thu nhập", "Khấu trừ", "Thực nhận"]}>
          {detail.data.items.map((i: any) => {
            const metrics = attendance.data?.metrics[i.employee_id];
            return <tr key={i.id} onClick={() => setSel(i)} className="cursor-pointer hover:bg-brand-50">
              <td><button type="button" className="font-semibold text-brand underline-offset-2 hover:underline" aria-label={`Xem chi tiết lương ${i.code}`} onClick={event => { event.stopPropagation(); setSel(i); }}>{i.code}</button></td>
              <td>{i.name}</td>
              <td>{attendance.isLoading ? "Đang tải" : formatDays(metrics?.worked_days)}
                {!!metrics?.overtime_only_days && <span className="ml-2 whitespace-nowrap text-xs text-slate-600">{metrics.presence_days} ngày có mặt</span>}
                {metrics?.status === "full" && metrics.inferred_days === 0 && <span className="ml-2 whitespace-nowrap text-xs font-medium text-emerald-700" title="Đủ công theo lịch đã ghi nhận">Đủ công</span>}
              </td><td>{i.department}</td><td>{contractLabel(i.contract_info?.kind)}</td>
              <td>{i.ot_hours}</td><td>{vnd(i.gross)}</td><td>{vnd(i.total_deduction)}</td><td className="font-semibold">{vnd(i.net)}</td>
            </tr>;
          })}</Table>
          <Pagination page={page} total={detail.data.total} size={10} onPage={next => { setPage(next); setSel(null); }} /></>}</Card>
        <div ref={detailPanel} className="min-w-0 scroll-mt-24">{sel ? <Payslip i={sel} title={`Kỳ lương ${String(detail.data?.run?.month ?? "").padStart(2,"0")}/${detail.data?.run?.year ?? ""}`} /> : <Card title="Chi tiết lương"><p className="text-sm text-slate-400">Chọn mã nhân viên để xem chi tiết</p></Card>}</div></div>
      {sel && cur && <PayrollAttendanceDays runId={cur} person={sel} />}
    </div>
  );
}
