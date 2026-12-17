import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateEmployeePayroll } from '../03_BACKEND_API/lib/payroll.mjs';

test('independent 2026 fixture reconciles gross, insurance, withholding and take-home pay', () => {
  const result = calculateEmployeePayroll({
    employee: { id: 1, base_salary: 26_000_000, insurance_salary: 10_000_000, dependents: 0 },
    period: { year: 2026, month: 11, end: '2026-11-25' },
    attendance: Array.from({ length: 26 }, () => ({ work_day: 1, late_level: 0 })),
    overtime: [{ status: 'approved', minutes: 60, day_type: 'weekday' }],
    adjustments: [{ employee_id: 1, year: 2026, month: 11, kind: 'bonus', amount: 1_000_000 }],
    contracts: [],
    config: { standard_days: 26, attendance_bonus_amount: 0 }, // thưởng chuyên cần kiểm tra riêng ở 53_thuong_chuyen_can
    insurancePolicy: { emp_bhxh: 8, emp_bhyt: 1.5, emp_bhtn: 1 },
    taxPolicy: {
      personal_deduction: 15_500_000,
      dependent_deduction: 6_200_000,
      brackets: [[10_000_000, 5], [30_000_000, 10], [60_000_000, 20], [100_000_000, 30], [null, 35]],
      ot_exemption_2026: false,
    },
  });

  // Synthetic taxable OT scenario. Hourly wage is 125,000 and the OT premium is 1.5.
  // Taxable income is 27,187,500 - 1,050,000 - 15,500,000 = 10,637,500.
  // PIT is 500,000 + 63,750. Take-home is 27,187,500 - 1,050,000 - 563,750.
  assert.equal(result.work_pay, 26_000_000);
  assert.equal(result.ot_pay, 187_500);
  assert.equal(result.bonus, 1_000_000);
  assert.equal(result.gross, 27_187_500);
  assert.deepEqual([result.bhxh, result.bhyt, result.bhtn], [800_000, 150_000, 100_000]);
  assert.equal(result.tax, 563_750);
  assert.equal(result.total_deduction, 1_613_750);
  assert.equal(result.net, 25_573_750);
});
