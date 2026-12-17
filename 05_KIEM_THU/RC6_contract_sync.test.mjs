import test from 'node:test';
import assert from 'node:assert/strict';
import {effectiveContractPatch} from '../03_BACKEND_API/lib/contract-sync.mjs';
const e={id:1,status:'active',effective_contract_id:1,base_salary:8500000};
const contracts=[{id:1,employee_id:1,kind:'probation',start_date:'2026-12-06',end_date:'2026-12-18',salary:8500000},{id:2,employee_id:1,kind:'indefinite',start_date:'2026-12-19',salary:10000000}];
test('successor only effective after old expiry; idempotent',()=>{assert.equal(effectiveContractPatch(e,contracts,'2026-12-18'),null);const p=effectiveContractPatch(e,contracts,'2026-12-19');assert.equal(p.base_salary,10000000);assert.equal(p.contract_kind,'indefinite');assert.equal(effectiveContractPatch({...e,...p},contracts,'2026-12-20'),null);});
test('cancelled successor and resigned profile never activate',()=>{assert.equal(effectiveContractPatch(e,[contracts[0],{...contracts[1],status:'terminated'}],'2026-12-19'),null);assert.equal(effectiveContractPatch({...e,status:'resigned'},contracts,'2026-12-19'),null);});
import {calculatePeriodPayroll} from '../03_BACKEND_API/lib/calculations/period-payroll.mjs';
test('termination settlement enters gross and net once in regular period',()=>{
 const employee={id:1,status:'resigned',block:'office',hired_on:'2026-01-01',resigned_on:'2026-12-15',base_salary:10000000};
 const period={year:2026,month:12,start:'2026-11-26',end:'2026-12-25'};
 const policies=[{kind:'config',effective_from:'2026-01-01'},{kind:'tax',effective_from:'2026-01-01',brackets:[[null,0]]},{kind:'insurance',effective_from:'2026-01-01',emp_bhxh:0,emp_bhyt:0,emp_bhtn:0}];
 const args={employees:[employee],contracts:[{id:1,employee_id:1,kind:'indefinite',start_date:'2026-01-01',terminated_on:'2026-12-15',status:'terminated',salary:10000000}],attendance:[],overtime:[],adjustments:[],policies,period};
 const [r]=calculatePeriodPayroll(args);assert.ok(r.snapshot.termination_settlement.total>0);assert.equal(r.gross,r.snapshot.termination_settlement.total);assert.equal(r.net,r.gross);assert.equal(r.tax,0);
 const rows=calculatePeriodPayroll({...args,period:{year:2027,month:1,start:'2026-12-26',end:'2027-01-25'},priorItems:[r]});assert.ok(rows.every(x=>!x.snapshot.termination_settlement));
});
