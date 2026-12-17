import { all, one, insert, bulk, update, withTransaction, select, lockRow } from '../db.mjs';
import { requireRole, fail } from '../auth.mjs';
import { page, match, str, visible, blockedRange, makeAudit, addDays } from '../http-helpers.mjs';
import { isCalendarDate } from '../validation/date.mjs';
import { officeWorkDays, weekday, DEFAULT_PRODUCTION_WORK_DAYS } from '../calculations/work-calendar.mjs';
import { selectEffectivePolicy } from '../payroll.mjs';
import { canDecide, delegationProblem, activeDelegation, primaryApprovers } from '../approval.mjs';
import { annualLeaveEntitlement, annualLeaveDetail } from '../periods.mjs';
import { today } from '../auth.mjs';

// one calendar for leave and payroll. Office/part-time staff follow the configured working week
// (default Monday-Friday, policy config.office_work_days); production uses assigned roster days.
// Holidays are not charged as annual leave.
async function workingDates(employee,start,end){
 const [assignments,shifts,holidays,policies]=await Promise.all([select('assignments',{employeeIds:[employee.id],range:{field:'work_date',from:start,to:end}}),all('shifts'),all('holidays'),all('policies')]);
 const week=officeWorkDays(selectEffectivePolicy(policies,'config',start)??{});
 const days=[];
 for(let d=start;d<=end;d=addDays(d,1)){
  if(holidays.some(h=>h.day===d))continue;
  const a=assignments.find(r=>r.employee_id===employee.id&&r.work_date===d);
  const shift=a?shifts.find(s=>s.id===a.shift_id):employee.block!=='production'&&week.has(weekday(d))?shifts.find(s=>s.code==='HC'):null;
  if(shift&&shift.code!=='OFF')days.push({date:d,shift:shift.code});
  else if(!a&&employee.block==='production'&&DEFAULT_PRODUCTION_WORK_DAYS.includes(weekday(d)))fail(422,'Quản đốc chưa xếp lịch ca ngày '+d);
 }
 return days;
}
// Effects of an approved leave (inside the caller's transaction): attendance rows for the leave days (paid/unpaid),
// annual leave balance. Payroll reads attendance, the schedule views read the approved leave itself.
async function applyApprovedLeave(l,employee,workingDates){
  if(['annual','unpaid','sick'].includes(l.kind)){
   const days=await workingDates(employee,l.start_date,l.end_date);
   if(days.length!==Number(l.days))fail(409,'Lịch làm việc đã đổi; cần gửi lại đơn');
   const b0=(await all('leave_balance')).find(b=>b.employee_id===l.employee_id&&b.year===Number(l.start_date.slice(0,4)));const b=b0?await lockRow('leave_balance',b0.id):null;
   if(l.kind==='annual'&&(!b||b.remaining<l.days))fail(409,'Không đủ quỹ phép');
   const atts=await select('attendance',{employeeIds:[l.employee_id],range:{field:'work_date',from:l.start_date,to:l.end_date}});
   for(const d of days){const old=atts.find(a=>a.employee_id===l.employee_id&&a.work_date===d.date);if(old&&(old.locked||old.check_in||old.check_out))fail(409,'Ngày nghỉ có dữ liệu công thực tế hoặc đã khóa; cần đối soát trước khi duyệt');}
   for(const d of days){
     const old=atts.find(a=>a.employee_id===l.employee_id&&a.work_date===d.date);
     const row={employee_id:l.employee_id,work_date:d.date,shift:d.shift??'CA1',check_in:null,check_out:null,work_day:l.kind==='annual'?1:0,deduction_day:0,worked_hours:0,regular_minutes:0,night_minutes:0,late_minutes:0,early_minutes:0,late_level:0,status:'leave',leave_kind:l.kind,source:l.kind+'-leave',unpaid:l.kind==='unpaid',leave_id:l.id,locked:false};
     if(old)await update('attendance',old.id,row);else await insert('attendance',row);
   }
   if(l.kind==='annual')await update('leave_balance',b.id,{used:Number(b.used)+Number(l.days),remaining:Number(b.remaining)-Number(l.days)});
  }
}

export default async function handle(ctx) {
 const { path, method, params, body, user, emps, scope, emap }=ctx;
 // Leave and overtime workflows.
 if(path.startsWith('/leave')&&user.role==='admin')fail(403,'Admin không truy cập nghiệp vụ nghỉ phép');
 if(path==='/leave-balance'&&method==='GET')return (await all('leave_balance')).filter(x=>scope.some(e=>e.id===x.employee_id))
    .map(x=>({...x,code:emap.get(x.employee_id)?.code,name:emap.get(x.employee_id)?.full_name}));
 if(path==='/leave-balance/init'&&method==='POST'){
  requireRole(user,'leave.balance_manage');const b=await all('leave_balance');const y=Number(body.year||new Date().getFullYear());
  const records=emps.filter(e=>e.status==='active'&&!b.some(v=>v.employee_id===e.id&&v.year===y));
  // mặc định theo luật (12/14/16 ngày + thâm niên, tỷ lệ theo tháng làm việc); chỉ dùng total_days khi HR ghi rõ (thỏa ước có lợi hơn)
  const fixedDays=body.total_days!=null?Number(body.total_days):null;
  if(fixedDays!=null&&(!Number.isFinite(fixedDays)||fixedDays<0||fixedDays>60))fail(422,'Số ngày phép không hợp lệ');
  await bulk('leave_balance',records.map(e=>{const total=fixedDays??annualLeaveEntitlement(e,y);return {employee_id:e.id,year:y,total,used:0,remaining:total};}));
  await makeAudit(user,'leave.balance_init',y);return {created:records.length};
 }
 // Tính lại số ngày phép năm theo luật (vào/nghỉ giữa năm, thâm niên, nhóm công việc); giữ nguyên số đã nghỉ.
 if(path==='/leave-balance/recalculate'&&method==='POST'){
  requireRole(user,'leave.balance_manage');const y=Number(body.year||today().slice(0,4));if(!Number.isInteger(y)||y<2000||y>2100)fail(422,'Năm không hợp lệ');
  const rows=(await all('leave_balance')).filter(b=>Number(b.year)===y);const changed=[];const over=[];
  for(const b of rows){const e=emap.get(b.employee_id);if(!e)continue;const d=annualLeaveDetail(e,y);
   if(Number(b.total)!==d.total){await update('leave_balance',b.id,{total:d.total,remaining:d.total-Number(b.used||0),entitlement:d});changed.push({code:e.code,from:Number(b.total),to:d.total,months:d.months});}
   if(Number(b.used||0)>d.total)over.push({code:e.code,used:Number(b.used),total:d.total});}
  await makeAudit(user,'leave.balance_recalculate',String(y),null,{changed:changed.length,over:over.length});
  return {year:y,checked:rows.length,changed,over_used:over};
 }
 if(path==='/leave'&&method==='GET'){
  const users=await all('users');
  const decision=l=>l.status==='pending'&&emap.get(l.employee_id)?canDecide({approver:user,employee:emap.get(l.employee_id),users,emps,date:today()}):{ok:false};
  // a valid delegate also sees the pending requests delegated to them
  const leaves=(await all('leave')).filter(l=>visible(user,emps,l.employee_id)||decision(l).ok).reverse();const filtered=leaves.filter(l=>(!params.get('status')||l.status===params.get('status'))&&(!params.get('kind')||l.kind===params.get('kind')));
  const stats={};for(const l of leaves)stats[l.status]=(stats[l.status]||0)+1;
  const byId=new Map(users.map(u=>[String(u.id),u]));
  return {...page(filtered.map(l=>{const d=decision(l);return {...l,employee:emap.get(l.employee_id)?.full_name,employee_code:emap.get(l.employee_id)?.code,department:emap.get(l.employee_id)?.department,
    can_decide:d.ok===true,decision_via:l.decision_via??(d.ok?d.via:undefined),
    no_approver:l.status==='pending'&&!!emap.get(l.employee_id)&&!primaryApprovers({employee:emap.get(l.employee_id),requester:users.find(u=>String(u.employee_id)===String(l.employee_id))??null,users,emps}).length,approver_role:canDecide({approver:{id:null},employee:emap.get(l.employee_id)??{},users,emps,date:today()}).approver_role,
    approver:l.approver_id?byId.get(String(l.approver_id))?.full_name??null:null};}),params),stats};
 }
 if(path==='/leave/preview'&&method==='GET'){
  requireRole(user,'leave.create');const employee=emap.get(user.employee_id);
  const start=params.get('start_date'),end=params.get('end_date');
  if(!employee||!isCalendarDate(start)||!isCalendarDate(end)||end<start||Date.parse(end)-Date.parse(start)>366*86400000)fail(422,'Khoảng ngày không hợp lệ');
  const days=(await workingDates(employee,start,end)).length;
  const b=(await all('leave_balance')).find(x=>x.employee_id===employee.id&&Number(x.year)===Number(start.slice(0,4)));
  const pending=(await all('leave')).filter(x=>x.employee_id===employee.id&&x.kind==='annual'&&x.status==='pending'&&x.start_date.slice(0,4)===start.slice(0,4)).reduce((n,x)=>n+Number(x.days),0);
  return {days,remaining:b?Math.max(0,Number(b.remaining)-pending):null};
 }
 if(path==='/leave'&&method==='POST'){
  requireRole(user,'leave.create');if(!user.employee_id)fail(403,'Tài khoản không có hồ sơ nhân viên');
  if(!['annual','sick','personal','unpaid','explanation','other'].includes(body.kind)||!isCalendarDate(body.start_date)||!isCalendarDate(body.end_date)||body.end_date<body.start_date||!str(body.reason))fail(422,'Thông tin đơn không hợp lệ');
  if(str(body.reason).length>1000)fail(422,'Lý do nghỉ tối đa 1.000 ký tự');
  const periods=await all('periods');if(blockedRange(periods,body.start_date,body.end_date))fail(409,'Không gửi vào kỳ công đã khóa');
  if(body.kind==='annual'&&body.start_date.slice(0,4)!==body.end_date.slice(0,4))fail(422,'Tách đơn nghỉ phép năm theo năm để trừ đúng quỹ phép');
  if(Date.parse(body.end_date)-Date.parse(body.start_date)>366*86400000)fail(422,'Khoảng ngày nghỉ quá dài');
  const employee=emap.get(user.employee_id);if(!employee||employee.status!=='active')fail(403,'Nhân viên không hoạt động');
  const days=['annual','unpaid','sick'].includes(body.kind)?(await workingDates(employee,body.start_date,body.end_date)).length:1+Math.round((Date.parse(body.end_date)-Date.parse(body.start_date))/86400000);
  if(!days)fail(422,'Không có ngày làm việc trong khoảng ngày đã chọn');
  const balances=await all('leave_balance');const b=balances.find(x=>x.employee_id===user.employee_id&&x.year===Number(body.start_date.slice(0,4)));
  if(body.kind==='annual'&&!b)fail(409,`Chưa mở quỹ phép năm ${body.start_date.slice(0,4)}; HR cần mở quỹ phép trước`);
  if(body.kind==='annual'&&b.remaining<days)fail(409,`Số ngày phép năm còn lại không đủ (còn ${b.remaining}, cần ${days})`);
  const leaves=await all('leave');if(body.kind!=='explanation'&&leaves.some(x=>x.employee_id===user.employee_id&&x.kind!=='explanation'&&['pending','approved'].includes(x.status)&&x.start_date<=body.end_date&&x.end_date>=body.start_date))fail(409,'Đơn trùng khoảng ngày nghỉ');
  return withTransaction(async()=>{
   // khóa hồ sơ của người gửi rồi kiểm tra lại trùng ngày trong giao dịch: hai đơn trùng gửi cùng lúc chỉ một đơn được tạo
   await lockRow('employees',user.employee_id);
   if(body.kind!=='explanation'&&(await all('leave')).some(x=>x.employee_id===user.employee_id&&x.kind!=='explanation'&&['pending','approved'].includes(x.status)&&x.start_date<=body.end_date&&x.end_date>=body.start_date))fail(409,'Đơn trùng khoảng ngày nghỉ');
   if(body.kind==='annual'){
    const current=b?await lockRow('leave_balance',b.id):null;
    const pending=(await all('leave')).filter(x=>x.employee_id===user.employee_id&&x.kind==='annual'&&x.status==='pending'&&x.start_date.slice(0,4)===body.start_date.slice(0,4)).reduce((n,x)=>n+Number(x.days),0);
    const available=Math.max(0,Number(current?.remaining??0)-pending);
    if(days>available)fail(409,`Bạn chỉ còn ${available} ngày phép khả dụng, đang xin ${days} ngày. Vui lòng chọn lại thời gian nghỉ.`);
   }
   const draft=await insert('leave',{code:`DN-${crypto.randomUUID()}`,employee_id:user.employee_id,
     kind:body.kind,reason_type:body.reason_type||null,start_date:body.start_date,end_date:body.end_date,days,reason:str(body.reason),status:'pending'});
   // mã đơn theo id (không theo số lượng bản ghi: hai người gửi cùng lúc sẽ trùng mã)
   const created={...draft,code:`DN${String(draft.id).padStart(6,'0')}`};await update('leave',draft.id,{code:created.code});
   await makeAudit(user,'leave.create',created.code);
   return {id:created.id,code:created.code,status:'pending'};
  });
 }
 // Approval delegation while the approver is absent: recorded on the delegator, audited, revocable.
 if(path==='/leave/delegations'&&method==='GET'){
  const users=await all('users');const out=[];
  for(const u of users)for(const d of u.approval_delegations??[])
   if(user.role==='hr'||user.role==='director'||String(u.id)===String(user.id)||String(d.to_user_id)===String(user.id))
    out.push({...d,from_user_id:u.id,from:u.full_name,from_role:u.role,to:users.find(x=>String(x.id)===String(d.to_user_id))?.full_name??null,active:activeDelegation(d,today())});
  return out.sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));
 }
 if(path==='/leave/delegations'&&method==='POST'){
  requireRole(user,'leave.delegate');const users=await all('users');const me=users.find(u=>String(u.id)===String(user.id));
  const delegate=users.find(u=>String(u.id)===String(body.to_user_id)||u.username===body.to_username);
  const problem=delegationProblem({delegator:me,delegate,start_date:body.start_date,end_date:body.end_date,reason:body.reason,emps});if(problem)fail(422,problem);
  const list=me.approval_delegations??[];
  if(list.some(d=>!d.revoked_at&&d.start_date<=body.end_date&&d.end_date>=body.start_date))fail(409,'Đã có ủy quyền trùng thời gian; hãy thu hồi trước');
  const d={id:`UQ${Date.now().toString(36)}${crypto.randomUUID().slice(0,8)}`,to_user_id:delegate.id,start_date:body.start_date,end_date:body.end_date,reason:str(body.reason),created_at:new Date().toISOString()};
  await update('users',me.id,{approval_delegations:[...list,d]});await makeAudit(user,'approval.delegate',delegate.username,null,d);return d;
 }
 const revokeMatch=path.match(/^\/leave\/delegations\/([A-Za-z0-9_-]+)\/revoke$/);
 if(revokeMatch&&method==='POST'){
  requireRole(user,'leave.delegate');const me=(await all('users')).find(u=>String(u.id)===String(user.id));const list=me.approval_delegations??[];
  const d=list.find(x=>x.id===revokeMatch[1]);if(!d)fail(404,'Không tìm thấy ủy quyền');if(d.revoked_at)fail(409,'Ủy quyền đã thu hồi');
  const next=list.map(x=>x.id===d.id?{...x,revoked_at:new Date().toISOString()}:x);await update('users',me.id,{approval_delegations:next});
  await makeAudit(user,'approval.delegate.revoke',d.id,d,{...d,revoked_at:true});return {revoked:d.id};
 }
 const leaveMatch=path.match(/^\/leave\/(\d+)\/decision$/);
 if(leaveMatch&&method==='POST'){
  requireRole(user,'leave.approve');const users=await all('users');return withTransaction(async()=>{const l=await lockRow('leave',leaveMatch[1]);if(!l||!emap.get(l.employee_id))fail(403,'Ngoài phạm vi quản lý');
  const right=canDecide({approver:user,employee:emap.get(l.employee_id),users,emps,date:today()});if(!right.ok)fail(403,right.reason);
  if(l.status!=='pending')fail(409,'Đơn đã được xử lý');if(typeof body.approve!=='boolean')fail(422,'Quyết định phải là true hoặc false');
  if(blockedRange(await all('periods'),l.start_date,l.end_date))fail(409,'Không xử lý đơn thuộc kỳ công đã khóa');
  if(!body.approve&&!str(body.note))fail(422,'Cần nhập lý do từ chối');
  if(body.approve)await applyApprovedLeave(l,emap.get(l.employee_id),workingDates);
  const status=body.approve?'approved':'rejected';const patch={status,approver_id:user.id,decided_at:new Date().toISOString(),decision_note:str(body.note),
    decision_via:right.via,...(right.delegator?{delegated_by:right.delegator.id}:{})};
  await update('leave',l.id,patch);await makeAudit(user,'leave.decision',l.code,l,{...l,...patch});return {status,skipped_locked_days:[],staffing_warnings:[]};
  });
 }
}
