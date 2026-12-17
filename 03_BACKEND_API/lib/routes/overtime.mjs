import { all, one, select, update, withTransaction, lockRow } from '../db.mjs';
import { requireRole, fail, today } from '../auth.mjs';
import { page, match, visible, blockedDay, makeAudit } from '../http-helpers.mjs';
import { OT_LIMITS, otDayLimitReasons, selectEffectivePolicy } from '../payroll.mjs';
import { minutes, nightMinutes } from '../calculations/work-time.mjs';
import { canDecide } from '../approval.mjs';

export default async function handle(ctx) {
 const { path, method, params, body, user, emps, emap }=ctx;
 if(path.startsWith('/overtime')&&user.role==='admin')fail(403,'Admin không truy cập nghiệp vụ làm thêm giờ');
 if(path==='/overtime'&&method==='GET'){
  const users=await all('users');
  const decision=o=>o.status==='pending'&&emap.get(o.employee_id)?canDecide({approver:user,employee:emap.get(o.employee_id),users,emps,date:today()}):{ok:false};
  const records=(await all('overtime')).filter(x=>(visible(user,emps,x.employee_id)||decision(x).ok)&&(!params.get('status')||x.status===params.get('status'))).reverse();
  const [attendance,policies]=await Promise.all([all('attendance'),all('policies')]);
  const clock=m=>`${String(Math.floor(m/60)%24).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
  const details=o=>{
   const a=attendance.find(a=>a.employee_id===o.employee_id&&a.work_date===(o.shift_work_date??o.work_date));
   let start=null,end=null;
   // A contiguous final OT segment can be recovered from the recorded checkout.
   if(a?.check_out&&o.minutes>0){try{
    const out=minutes(a.check_out.slice(0,5));
    const offset=(Date.parse(o.work_date)-Date.parse(a.work_date))/86400000;
    const totalEnd=out+(a.check_in&&out<minutes(a.check_in.slice(0,5))?1440:0);
    const finish=Math.min(totalEnd,(offset+1)*1440),begin=finish-Number(o.minutes);
    if(begin>=offset*1440&&finish>begin&&nightMinutes(begin,finish)===Number(o.night_minutes??0)&&(!a.rest_day_type||Number(o.minutes)===finish-begin&&Number(o.minutes)===totalEnd-minutes(a.check_in.slice(0,5)))){start=clock(begin);end=clock(finish)+(finish===(offset+1)*1440?' (+1 ngày)':'');}
   }catch{}}
   const cfg=selectEffectivePolicy(policies,'config',o.work_date)??{};
   const minimum=o.day_type==='holiday'?3:o.day_type==='weekly_off'?2:1.5;
   const configured=o.day_type==='holiday'?cfg.ot_mult_holiday:o.day_type==='weekly_off'?cfg.ot_mult_weekly_off:cfg.ot_mult_weekday;
   const day=Math.max(minimum,Number(o.multiplier)||0,Number(configured)||0);
   const ref=o.day_type==='weekday'&&!o.prior_day_overtime&&Number(o.minutes)<=Number(o.night_minutes)?1:day;
   const night=day+Math.max(.3,(Number(cfg.night_allowance_rate??30)||0)/100)+.2*ref;
   return {ot_start:start,ot_end:end,day_multiplier:day,night_multiplier:Math.round(night*100)/100};
  };
  return page(records.map(o=>({...o,...details(o),can_decide:decision(o).ok===true,employee:emap.get(o.employee_id)?.full_name,code:emap.get(o.employee_id)?.code,
    date:o.work_date,hours:Math.round((o.minutes||0)/60*100)/100,night_hours:Math.round((o.night_minutes||0)/60*100)/100,
    planned:!!o.assignment_id,has_order:!!o.production_order_id})),params);
 }
 const otMatch=path.match(/^\/overtime\/(\d+)\/decision$/);
 if(otMatch&&method==='POST'){
  requireRole(user,'ot.approve');
  const entry=await one('overtime',otMatch[1]);
  if(!entry)fail(403,'Ngoài phạm vi quản lý');
  return withTransaction(async()=>{
  const employee=await lockRow('employees',entry.employee_id);
  const o=await lockRow('overtime',entry.id);
  if(!o||!employee)fail(403,'Ngoài phạm vi quản lý');
  const users=await all('users');
  if(o.employee_id===user.employee_id)fail(403,'Không tự duyệt OT');
  const right=canDecide({approver:user,employee,users,emps,date:today()});if(!right.ok)fail(403,right.reason);
  if(o.status!=='pending')fail(409,'OT đã được xử lý');
  if(typeof body.approve!=='boolean')fail(422,'Quyết định phải là true hoặc false');
  if(blockedDay(await all('periods'),o.work_date))fail(409,'Kỳ công đã khóa');
  // Rows come from clocked work, so a plan violation must not erase wages owed.
  const status=body.approve?'approved':'rejected';
  const warnings=[];
  if(body.approve){
    const year=o.work_date.slice(0,4),month=o.work_date.slice(0,7);
    const history=await select('overtime',{employeeIds:[employee.id],status:'approved',range:{field:'work_date',from:year+'-01-01',to:year+'-12-31'}});
    const hours=rows=>rows.reduce((sum,row)=>sum+Number(row.minutes||0)/60,0)+Number(o.minutes||0)/60;
    const config=selectEffectivePolicy(await all('policies'),'config',o.work_date)??{};
    const yearLimit=Math.min(Number(config.ot_limit_year_hours??OT_LIMITS.year_hours),OT_LIMITS.year_hours);
    const monthLimit=Math.min(Number(config.ot_limit_month_hours??OT_LIMITS.month_hours),OT_LIMITS.month_hours);
    if(hours(history)>yearLimit)warnings.push(`Giờ thực làm vượt ${yearLimit} giờ/năm`);
    if(hours(history.filter(x=>x.work_date.startsWith(month)))>monthLimit)warnings.push(`Giờ thực làm vượt ${monthLimit} giờ/tháng`);
    const [attendance]=await select('attendance',{employeeIds:[employee.id],range:{field:'work_date',from:o.work_date,to:o.work_date}});
    const dayRows=[...history.filter(x=>x.work_date===o.work_date),o];
    const normalHours=Number(attendance?.standard_minutes||480)/60;
    warnings.push(...otDayLimitReasons({regime:employee.ot_regime,partTime:employee.work_type==='part_time',restDay:dayRows.every(x=>['holiday','weekly_off'].includes(x.day_type)),
      normalHours,regularHours:Number(attendance?.regular_minutes??normalHours*60)/60,otHours:hours(dayRows.slice(0,-1))}));
  }
  await update('overtime',o.id,{status,approved_by:user.id,decided_at:new Date().toISOString(),decision_via:right.via,compliance_warnings:warnings});
  await makeAudit(user,'ot.decision',o.id,{status:o.status},{status,warnings});return {status,warnings};});
 }
}
