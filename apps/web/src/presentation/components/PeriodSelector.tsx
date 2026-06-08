import { Select, Space } from 'antd';

export interface Period {
  month: number;
  year: number;
}

const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export function PeriodSelector({
  value,
  onChange,
}: {
  value: Period;
  onChange: (period: Period) => void;
}): JSX.Element {
  const years = Array.from({ length: 7 }, (_, i) => value.year - 3 + i);
  return (
    <Space wrap>
      <Select
        value={value.month}
        style={{ width: 140 }}
        onChange={(month) => onChange({ ...value, month })}
        options={MONTHS.map((label, idx) => ({ label, value: idx + 1 }))}
      />
      <Select
        value={value.year}
        style={{ width: 100 }}
        onChange={(year) => onChange({ ...value, year })}
        options={years.map((y) => ({ label: String(y), value: y }))}
      />
    </Space>
  );
}
