// Thưởng chuyên cần 500.000đ: đủ công chuẩn VÀ không đi muộn trong kỳ; các khoản thưởng khác cộng thêm.
// Đi muộn = trễ > 5 phút, hoặc trễ 1–5 phút quá 3 lần ân hạn trong tháng (BR-04).
import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateEmployeePayroll } from '../03_BACKEND_API/lib/payroll.mjs';

const days = (n, late = {}) => Array.from({ length: n }, (_, i) => ({ work_day: 1, work_date: `2026-11-${String(i + 1).padStart(2, '0')}`, late_minutes: late[i] ?? 0 }));
const run = (attendance, extra = {}) => calculateEmployeePayroll({
  employee: { id: 1, base_salary: 26_000_000, insurance_salary: 10_000_000, dependents: 0 },
  period: { year: 2026, month: 11, end: '2026-11-25' }, attendance, contracts: [],
  config: { standard_days: 26 }, insurancePolicy: { emp_bhxh: 8, emp_bhyt: 1.5, emp_bhtn: 1 },
  taxPolicy: { personal_deduction: 15_500_000, dependent_deduction: 6_200_000, brackets: [[null, 5]] }, ...extra });

test('đủ 26 công, không đi muộn → 500.000đ', () => { const r = run(days(26)); assert.equal(r.bonus, 500_000); assert.equal(r.snapshot.attendance_bonus, 500_000); });
test('đủ công nhưng 1 ngày trễ 6 phút → không có thưởng chuyên cần', () => { const r = run(days(26, { 3: 6 })); assert.equal(r.bonus, 0); assert.equal(r.snapshot.late_days, 1); });
test('trễ 1–5 phút trong 3 lần ân hạn → vẫn được thưởng', () => { assert.equal(run(days(26, { 1: 3, 5: 5, 9: 2 })).bonus, 500_000); });
test('lần ân hạn thứ 4 trong tháng tính là đi muộn → mất thưởng', () => { assert.equal(run(days(26, { 1: 3, 5: 5, 9: 2, 12: 1 })).bonus, 0); });
test('thiếu công (25/26) → không có thưởng chuyên cần', () => { assert.equal(run(days(25)).bonus, 0); });
test('thưởng khác do HR/Kế toán nhập được cộng thêm', () => {
  const r = run(days(26), { adjustments: [{ employee_id: 1, year: 2026, month: 11, kind: 'bonus', amount: 1_000_000 }, { employee_id: 1, year: 2026, month: 11, kind: 'reward', amount: 200_000 }] });
  assert.equal(r.bonus, 1_700_000);
  const missed = run(days(25), { adjustments: [{ employee_id: 1, year: 2026, month: 11, kind: 'bonus', amount: 1_000_000 }] });
  assert.equal(missed.bonus, 1_000_000, 'mất chuyên cần nhưng vẫn giữ thưởng đã nhập');
});
test('mức thưởng chỉnh được bằng cấu hình attendance_bonus_amount', () => { assert.equal(run(days(26), { config: { standard_days: 26, attendance_bonus_amount: 700_000 } }).bonus, 700_000); });
test('phiếu lương tách dòng: thưởng chuyên cần và thưởng khác (đối soát chỉ so khoản nhập tay)', () => {
  const r = run(days(26), { adjustments: [{ employee_id: 1, year: 2026, month: 11, kind: 'bonus', amount: 1_000_000 }] });
  assert.equal(r.snapshot.income.attendance_bonus, 500_000);
  assert.equal(r.snapshot.income.bonus, 1_000_000);
  assert.equal(Object.values(r.snapshot.income).reduce((a, b) => a + b, 0), r.gross, 'các dòng thu nhập cộng đúng tổng thu nhập');
});

test('Thưởng theo tổng phút cả kỳ và từng lần độc lập với số ngày muộn',()=>{
 const calc=(rule,late,n=26)=>run(days(n,late),{config:{standard_days:26,attendance_bonus_rule:rule}}).bonus;
 assert.equal(calc('period20',{0:10,1:10}),500000);
 assert.equal(calc('period20',{0:10,1:11}),0);
 assert.equal(calc('each20',{0:20,1:20}),500000);
 assert.equal(calc('each20',{0:21}),0);
 assert.equal(calc('period20',{},25),0);
});

test('Kỳ 26–25: ân hạn theo tháng, tổng 20 phút tính trên cả kỳ', () => {
  const attendance = days(26).map((row, index) => ({
    ...row,
    work_date: new Date(Date.UTC(2026, 9, 26 + index)).toISOString().slice(0, 10),
    late_minutes: [0, 1, 2, 6, 7].includes(index) ? 5 : 0,
  }));
  const bonus = rule => run(attendance, {
    config: { standard_days: 26, attendance_bonus_rule: rule },
  }).snapshot.attendance_bonus;
  assert.equal(bonus('grace'), 500_000);
  assert.equal(bonus('period20'), 0);
  assert.equal(bonus('each20'), 500_000);
});

test('Tắt thưởng chuyên cần bằng số 0 vẫn giữ thưởng nhập tay', () => {
  const result = run(days(26), {
    config: { standard_days: 26, attendance_bonus_amount: 0 },
    adjustments: [{ employee_id: 1, year: 2026, month: 11, kind: 'bonus', amount: 120_000 }],
  });
  assert.equal(result.snapshot.attendance_bonus, 0);
  assert.equal(result.bonus, 120_000);
});
