import {all,insert,update,withTransaction,lockRow,audit} from './db.mjs';
import {today} from './auth.mjs';
import {canDecide} from './approval.mjs';
import {OT_LIMITS,otDayLimitReasons,selectEffectivePolicy} from './payroll.mjs';
import {minutes,nightMinutes} from './calculations/work-time.mjs';
const clock=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
export async function preparePendingDemoOT(){
 if(process.env.HRPAYROLL_ENVIRONMENT!=='demo'||new URL(process.env.SUPABASE_DATABASE_URL).hostname!=='127.0.0.1')throw Error('Local demo only');
 return withTransaction(async()=>{
 const [emps,users,contracts,attendance,periods,runs,ot,plans,shifts,holidays,policies]=await Promise.all(['employees','users','contracts','attendance','periods','payroll_runs','overtime','ot_assignments','shifts','holidays','policies'].map(all));
 if(!contracts.length||contracts.some(c=>!String(c.contract_no).startsWith('DEMO-')))throw Error('Not a demo database');
 const key=r=>`${r.employee_id}:${r.work_date}`;
 const used=new Set([...ot,...plans].map(key));
 const eligiblePeriod=d=>periods.find(p=>p.status==='open'&&d>=p.start&&d<=p.end&&!runs.some(r=>+r.year===+p.year&&+r.month===+p.month&&r.status!=='rejected'));
 for(const o of ot.filter(o=>o.status==='pending'&&o.work_date==='2026-11-26'&&String(o.reason).startsWith('DEMO-PENDING-OT-')&&o.assignment_id)){
 const plan=plans.find(p=>p.id===o.assignment_id&&p.reason===o.reason);
 if(!plan||!eligiblePeriod(o.work_date))continue;
 await update('overtime',o.id,{assignment_id:null});
 await update('ot_assignments',plan.id,{status:'cancelled'});
 o.assignment_id=null;
 }
 const durationFor=(a,e,start,index,exclude)=>{
 const cfg=selectEffectivePolicy(policies,'config',a.work_date)??{};
 const history=ot.filter(o=>o.employee_id===e.id&&o.id!==exclude&&['pending','approved'].includes(o.status)&&o.work_date.slice(0,4)===a.work_date.slice(0,4));
 const sum=rows=>rows.reduce((v,o)=>v+Number(o.minutes||0),0);
 const choices=[30,90,120,60,150];
 const preferred=choices[index%choices.length];
 return [preferred,...choices.filter(v=>v!==preferred)].find(d=>start+d<1440&&sum(history)+d<=60*Math.min(OT_LIMITS.year_hours,Number(cfg.ot_limit_year_hours??OT_LIMITS.year_hours))&&sum(history.filter(o=>o.work_date.slice(0,7)===a.work_date.slice(0,7)))+d<=60*Math.min(OT_LIMITS.month_hours,Number(cfg.ot_limit_month_hours??OT_LIMITS.month_hours))&&!otDayLimitReasons({regime:e.work_time_regime??'daily',normalHours:Number(a.standard_minutes||480)/60,regularHours:Number(a.regular_minutes||0)/60,otHours:(sum(history.filter(o=>o.work_date===a.work_date))+d)/60}).length)??0;
 };
 // Upgrade only untouched, marked demo requests, once; never modify decided OT.
 for(const username of ['head1','head3','head4','fm1','fm2']){
 const rows=ot.filter(o=>o.reason===`DEMO-PENDING-OT-${username}`&&o.status==='pending'&&o.work_date==='2026-11-26'&&!o.assignment_id).sort((a,b)=>a.id-b.id);
 for(const [index,o] of rows.entries()){
 const a=attendance.find(a=>key(a)===key(o)),e=emps.find(e=>e.id===o.employee_id),p=eligiblePeriod(o.work_date);
 if(!a||!e||!p||a.locked||!a.check_out||a.rest_day_type||o.day_type!=='weekday')continue;
 const s=shifts.find(s=>s.code===a.shift);if(!s||!['HC','CA1','CA2'].includes(s.code))continue;
 const start=minutes(s.end);if(minutes(a.check_out.slice(0,5))!==start+Number(o.minutes))continue;
 const d=durationFor(a,e,start,index,o.id);if(!d||d===Number(o.minutes))continue;
 if((await lockRow('periods',p.id))?.status!=='open')continue;
 const fresh=await lockRow('overtime',o.id),att=await lockRow('attendance',a.id);if(fresh?.status!=='pending'||!att||att.locked||att.check_out!==a.check_out)continue;
 await update('attendance',a.id,{check_out:clock(start+d),worked_hours:Math.round((Number(a.regular_minutes)+d)/60*100)/100});
 await update('overtime',o.id,{minutes:d,night_minutes:nightMinutes(start,start+d)});o.minutes=d;o.night_minutes=nightMinutes(start,start+d);
 }
 }
 const result=[];
 for(const username of ['head1','head3','head4','fm1','fm2']){
 const manager=users.find(u=>u.username===username);if(!manager)continue;
 const eligible=e=>e&&e.status==='active'&&canDecide({approver:manager,employee:e,users,emps,date:today()}).ok;
 const marker=`DEMO-PENDING-OT-${username}`;
 // Do not replenish requests already decided during a demonstration.
 let count=ot.filter(o=>o.reason===marker).length;
 let pending=ot.filter(o=>o.status==='pending'&&eligible(emps.find(e=>e.id===o.employee_id))).length;
 let added=0;const seen=new Set(ot.filter(o=>o.reason===marker).map(o=>o.employee_id));
 for(const a of [...attendance].sort((a,b)=>b.work_date.localeCompare(a.work_date))){
 if(count>=5||pending>=5)break;
 if(a.work_date!=='2026-11-26'||a.work_date>=today()||a.locked||a.status!=='present'||!a.check_in||!a.check_out||used.has(key(a))||seen.has(a.employee_id)||holidays.some(h=>h.day===a.work_date)||new Date(a.work_date+'T00:00:00Z').getUTCDay()===0)continue;
 const e=emps.find(e=>e.id===a.employee_id);if(!eligible(e)||e.work_type==='part_time')continue;
 if(!contracts.some(c=>c.employee_id===e.id&&['fixed_term','indefinite','short_term'].includes(c.kind)&&c.start_date<=a.work_date&&(!c.end_date||c.end_date>=a.work_date)&&(!c.terminated_on||c.terminated_on>=a.work_date)))continue;
 const p=eligiblePeriod(a.work_date);if(!p)continue;
 const s=shifts.find(s=>s.code===a.shift);if(!s||!['HC','CA1','CA2'].includes(s.code)||minutes(a.check_out)!==minutes(s.end))continue;
 const start=minutes(s.end),duration=durationFor(a,e,start,count),end=start+duration;if(!duration)continue;
 const currentPeriod=await lockRow('periods',p.id);if(currentPeriod?.status!=='open')continue;
 const current=await lockRow('attendance',a.id);if(!current||current.locked||current.check_out!==a.check_out)continue;
 const assignment_id=null;
 await update('attendance',a.id,{check_out:clock(end),worked_hours:Math.round(((Number(a.regular_minutes)+duration)/60)*100)/100});
 const row=await insert('overtime',{employee_id:e.id,work_date:a.work_date,minutes:duration,night_minutes:nightMinutes(start,end),day_type:'weekday',multiplier:1.5,status:'pending',assignment_id,reason:marker});
 ot.push(row);used.add(key(a));seen.add(e.id);count++;pending++;added++;
 }
 result.push({username,added,pending,created_total:count});
 }
 await audit(null,'demo.pending_ot','Local demo only',null,result);return result;
 });
}
