import writeExcelFile from 'write-excel-file/node';
import { isCustomField } from '../../shared/registrationForm.js';

const identityColumns = [
  { key: 'fullName', label: 'Full Name', width: 25 },
  { key: 'email', label: 'Email Address', width: 32 },
  { key: 'registrationId', label: 'Registration ID', width: 38 },
  { key: 'registeredAt', label: 'Registered At (UTC)', width: 24 },
  { key: 'status', label: 'Status', width: 15 },
];

function columnsFor(fields, rows) {
  const custom = new Map();
  const addFields = (items) => {
    for (const field of items.filter(isCustomField)) {
      if (!custom.has(field.id)) custom.set(field.id, field);
    }
  };
  addFields(fields);
  rows.forEach(({ questions }) => addFields(questions));
  const labels = new Set(identityColumns.map(({ label }) => label.toLowerCase()));
  return [
    ...identityColumns,
    ...Array.from(custom.values(), (field) => {
      let label = field.label;
      for (let suffix = 2; labels.has(label.toLowerCase()); suffix++) label = `${field.label} (${suffix})`;
      labels.add(label.toLowerCase());
      return { key: field.id, label, width: Math.max(20, Math.min(42, label.length + 4)), custom: true };
    }),
  ];
}

export function csvValue(value) {
  if (value instanceof Date) value = value.toISOString();
  if (typeof value === 'string' && /^(?:[\s\u0000-\u001f]*[=+@-]|[\t\r\n])/.test(value.normalize('NFKC'))) {
    value = "'" + value;
  }
  return '"' + String(value ?? '').replaceAll('"', '""') + '"';
}

function excelValue(value) {
  if (value == null) return null;
  if (value instanceof Date) return { value, type: Date, format: 'yyyy-mm-dd hh:mm:ss' };
  if (typeof value === 'number') return { value, type: Number };
  if (typeof value === 'boolean') return { value, type: Boolean };
  return { value: String(value), type: String };
}

export async function sendRegistrationExport(res, format, slug, fields, rows) {
  const columns = columnsFor(fields, rows);
  const values = rows.map((row) => columns.map(({ key, custom }) => custom ? row.answers?.[key] : row[key]));
  const heading = columns.map(({ label }) => label);
  const filename = `${slug}-participants.${format}`;
  if (format === 'csv') {
    const text = [heading, ...values].map((row) => row.map(csvValue).join(',')).join('\r\n');
    return res.attachment(filename).type('text/csv; charset=utf-8').send('\ufeff' + text);
  }

  const workbook = writeExcelFile([
    heading.map((value) => ({ value, type: String, fontWeight: 'bold', backgroundColor: '#FAEDE7' })),
    ...values.map((row) => row.map(excelValue)),
  ], {
    sheet: 'Participants', columns: columns.map(({ width }) => ({ width })), stickyRowsCount: 1,
  });
  return res.attachment(filename)
    .type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    .send(await workbook.toBuffer());
}
