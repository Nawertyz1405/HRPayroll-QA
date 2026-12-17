# RC8 policy configuration changes

## Implemented

The Policies screen now has two new versioned configuration actions for authorised Accounting/Director users:

- `Thêm cấu hình thuế TNCN`
- `Thêm cấu hình BHXH, BHYT, BHTN`

Both forms use the existing policy-version API pattern and require an effective date, legal document identifier, HTTPS source URL, and policy-specific parameters. Tax supports deductions, withholding, non-resident rate, meal cap, OT/night exemption flags and the existing bracket JSON structure. Insurance supports employee/company rates for BHXH, BHYT, BHTN, TNLĐ-BNN, reference salary and contribution cap.

The backend whitelists policy fields, rejects unsupported mass-assignment keys, validates dates, preserves the existing version/effective-date flow, and stores the new values in the existing `hrp_policies` row plus `extra` JSON fields. The schema now includes `effective_to` and legal verification fields required by the existing code path. The generated `install.sql` was regenerated from the schema.

## UI improvement

The salary configuration form now uses separated labels, larger grid gaps, full-width inputs, accessible labels, and responsive two-column layout so Vietnamese labels do not touch or overlap the controls. The new tax and insurance forms use the same card, button, spacing, validation and effective-date interaction style.

## Preservation rules

No payroll run, locked period, published payroll item or payslip is modified by creating a new policy version. Existing policy versions remain available for history and effective-date selection.

## Verification

PASS:

- SQL structural test: 13 schema files, 25 tables, required policy columns.
- Payroll arithmetic test.
- Existing policy HTTP/version/permission test.
- OT effective-limit test.
- Production-team regression.
- Attendance regression.
- Independent payroll reconciliation fixture.
- Backend syntax checks for policy route and schema.

BLOCKED:

- Frontend build/live browser check because frontend dependencies are not installed in the provided environment.
- PostgreSQL/Supabase live verification.

The ZIP is an RC8 patched build, not FINAL, because live frontend/database acceptance was not available.
