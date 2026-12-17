BEGIN;
WITH candidates AS (
 SELECT l.id, (CASE WHEN l.kind='annual' THEN ARRAY['Giải quyết công việc gia đình','Đưa con đi khám bệnh','Về quê thăm gia đình','Tham dự đám cưới người thân','Khám sức khỏe định kỳ','Du lịch cùng gia đình'] ELSE ARRAY['Chăm sóc người thân bị ốm','Giải quyết việc cá nhân đột xuất','Gia đình có việc cần giải quyết','Đưa người thân đi điều trị','Giải quyết thủ tục hành chính','Chăm sóc con nhỏ'] END)[1 + (SELECT mod(sum(ascii(substr(l.code,n,1))::bigint*n),6)::int FROM generate_series(1,length(l.code)) n)] AS new_reason
 FROM public.hrp_leave l
 WHERE l.kind IN ('annual','unpaid') AND (l.code LIKE 'DEMO-PHEP-%' OR l.code LIKE 'DEMO-YC-%')

), changed AS (
 UPDATE public.hrp_leave l SET reason=c.new_reason FROM candidates c WHERE l.id=c.id AND l.reason IS DISTINCT FROM c.new_reason RETURNING l.id
) SELECT count(*) AS updated_demo_leave FROM changed;
COMMIT;
SELECT kind,reason,count(*) FROM public.hrp_leave WHERE kind IN ('annual','unpaid') AND (code LIKE 'DEMO-PHEP-%' OR code LIKE 'DEMO-YC-%') GROUP BY kind,reason ORDER BY kind,reason;
