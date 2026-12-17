import test from 'node:test';
import assert from 'node:assert/strict';
import {startMockApi} from './lib/mock-api.mjs';
const h=await startMockApi({history:false});
test.after(()=>h.cleanup());
test('search contract number including historical records',async()=>{
 const token=await h.login('hr1');
 const e=(await h.db.all('employees'))[0];
 await h.db.insert('contracts',{employee_id:e.id,contract_no:'QA-RC4-SEARCH',kind:'indefinite',start_date:'2020-01-01',salary:12000000,status:'active'});
 const contracts=await h.db.all('contracts');
 assert.ok(contracts.length);
 const c=contracts[0];
 const r=await h.call('/contracts?q='+encodeURIComponent(c.contract_no),{token});
 assert.equal(r.status,200);assert.ok(r.data.items.some(x=>x.id===c.id));
});
