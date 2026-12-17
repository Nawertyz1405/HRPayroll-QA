// Explicit contracts for positive OT scenarios. Bootstrap without history has none.
export async function addOTContract(db, employee) {
  return db.insert('contracts', {
    employee_id: employee.id, contract_no: 'QA-OT-' + employee.code,
    kind: 'indefinite', start_date: employee.hired_on || '2026-01-01',
    status: 'active', pay_unit: 'month', salary: 12000000, minimum_wage_region: 1
  });
}
