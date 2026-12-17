import postgres from 'postgres';
import {readFile} from 'node:fs/promises';
const port=Number(process.env.HRP_LOCAL_PG_PORT || 54329);
const db=postgres(`postgres://postgres:local-demo-only@127.0.0.1:${port}/hrpayroll`,{max:1});
try { const sql=await readFile(new URL('../02_CO_SO_DU_LIEU/Dong_bo_ly_do_nghi_phep.sql',import.meta.url),'utf8'); const result=await db.unsafe(sql).simple(); console.log(JSON.stringify(result,null,2)); } finally {await db.end();}
