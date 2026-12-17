import test from 'node:test';
import assert from 'node:assert/strict';
import { startMockApi } from './lib/mock-api.mjs';

const api = await startMockApi({ history: false });
test.after(() => api.cleanup());

test('production team is trimmed, persisted, and can be cleared', async () => {
  const token = await api.login('hr1');
  const employees = await api.db.all('employees');
  const worker = employees.find(employee => employee.block === 'production');
  const office = employees.find(employee => employee.block === 'office');
  const update = (employee, production_team) => api.call(`/employees/${employee.id}/production-team`, {
    method: 'PUT', token, body: { production_team },
  });
  assert.equal((await update(office, 'Tổ A')).status, 422);
  assert.equal((await update(worker, 'x'.repeat(81))).status, 422);
  assert.equal((await update(worker, '  Tổ A  ')).status, 200);
  assert.equal((await api.db.all('employees')).find(employee => employee.id === worker.id).production_team, 'Tổ A');
  assert.equal((await update(worker, '  ')).status, 200);
  assert.equal((await api.db.all('employees')).find(employee => employee.id === worker.id).production_team, null);
});

test('attendance page retains whole-month demo grace after filtering and pagination', async () => {
  const token = await api.login('hr1');
  const employees = await api.db.all('employees');
  const department = employees.find(employee => employee.block === 'office').department_id;
  const created = await api.call('/employees', {
    method: 'POST', token, body: { department_id: department, code: 'QA-RC8-01', full_name: 'QA Attendance',
      hired_on: '2026-07-01', work_type: 'full_time', base_salary: 10_000_000 },
  });
  assert.equal(created.status, 200);
  const office = created.data;
  for (const work_date of ['2026-10-01', '2026-10-02', '2026-10-05', '2026-10-06', '2026-11-02']) {
    const values = {
      employee_id: office.id, work_date, shift: 'HC', check_in: '08:03', check_out: '17:00',
      late_minutes: 3, early_minutes: 0, standard_minutes: 480, status: 'late', work_day: 1, rest_day_type: null,
    };
    await api.db.insert('attendance', values);
  }
  const query = `/attendance?q=${office.code}&status=late&page_size=1&start=2026-10-01&end=2026-11-02`;
  const november = await api.call(query, { token });
  const october = await api.call(`${query}&page=2`, { token });
  const filtered = await api.call(`${query}&day=2026-10-06`, { token });
  assert.equal(november.status, 200);
  assert.equal(november.data.total, 5);
  assert.deepEqual([november.data.items[0].work_date, november.data.items[0].late_penalty], ['2026-11-02', 0]);
  assert.deepEqual([october.data.items[0].work_date, october.data.items[0].late_penalty], ['2026-10-06', 30_000]);
  assert.equal(filtered.data.total, 1);
  assert.deepEqual(filtered.data.items, october.data.items);
});
