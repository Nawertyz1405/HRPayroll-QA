import {all,select,lockRow,update,withTransaction,audit} from './db.mjs';
import {contractLastDate} from './validation/contract.mjs';
export function effectiveContractPatch(e, contracts, date){
 if(e.status!=='active'||(e.resigned_on&&e.resigned_on<date))return null;
 const c=contracts.filter(c=>c.employee_id===e.id&&c.start_date<=date&&(c.status!=='terminated'||c.terminated_on)&&(!contractLastDate(c)||contractLastDate(c)>=date)).sort((a,b)=>b.start_date.localeCompare(a.start_date)||b.id-a.id)[0];
 if(!c||e.effective_contract_id===c.id)return null;
 // Existing legacy profiles are not rewritten merely because they lack a marker.
 if(e.effective_contract_id==null&&!contracts.some(x=>x.employee_id===e.id&&x.id!==c.id&&x.start_date<c.start_date)&&c.start_date<date)return null;
 const monthly=(c.pay_unit??'month')==='month';
 return {effective_contract_id:c.id,contract_kind:c.kind,contract_effective_from:c.start_date,base_salary:monthly?Number(c.salary):0,insurance_salary:['internship','probation'].includes(c.kind)?0:Number(c.insurance_salary??(monthly?c.salary:0)),work_type:c.work_type??e.work_type,minimum_wage_region:c.minimum_wage_region??e.minimum_wage_region,pay_unit:c.pay_unit??'month',contract_rate:Number(c.salary),...(e.position==='Thực tập sinh'&&!['internship','probation'].includes(c.kind)?{position:e.block==='production'?'Công nhân':'Nhân viên'}:{})};
}
export async function syncEffectiveContracts(date){
 const [emps,contracts]=await Promise.all([all('employees'),all('contracts')]);
 let applied=0;
 for(const e of emps){if(!effectiveContractPatch(e,contracts,date))continue;
 await withTransaction(async()=>{const fresh=await lockRow('employees',e.id);if(!fresh)return;const patch=effectiveContractPatch(fresh,await select('contracts',{employeeIds:[e.id]}),date);if(!patch)return;await update('employees',e.id,patch);await audit(null,'contract.effective_sync',e.code,{effective_contract_id:fresh.effective_contract_id??null},patch);applied++;});}
 return applied;
}
