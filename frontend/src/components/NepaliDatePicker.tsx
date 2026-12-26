import { useEffect, useMemo, useState } from 'react';
import { ActionIcon, Button, Group, SimpleGrid, Stack, Text } from '@mantine/core';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import NepaliDate from 'nepali-date-converter';

type Props = {
  label: string;
  description?: string;
  required?: boolean;
  value: Date | string | null;
  minDate?: Date;
  onChange: (value: Date | null) => void;
};

const weekdays = ['आइत', 'सोम', 'मंगल', 'बुध', 'बिही', 'शुक्र', 'शनि'];

function toNepaliDate(value: Date) {
  return new NepaliDate(new Date(value.getFullYear(), value.getMonth(), value.getDate(), 12));
}

function daysInMonth(year: number, month: number) {
  const start = new NepaliDate(year, month, 1).toJsDate();
  const next = new NepaliDate(year, month + 1, 1).toJsDate();
  return Math.round((next.getTime() - start.getTime()) / 86_400_000);
}

export function NepaliDatePicker({ label, description, required, value, minDate, onChange }: Props) {
  const selected = value ? new Date(value) : null;
  const initial = selected && !Number.isNaN(selected.getTime()) ? toNepaliDate(selected) : new NepaliDate();
  const [viewYear, setViewYear] = useState(initial.getYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());
  useEffect(() => {
    if (!selected || Number.isNaN(selected.getTime())) return;
    const selectedMonth = toNepaliDate(selected);
    setViewYear(selectedMonth.getYear());
    setViewMonth(selectedMonth.getMonth());
  }, [value]);
  const monthStart = useMemo(() => new NepaliDate(viewYear, viewMonth, 1), [viewYear, viewMonth]);
  const dayCount = daysInMonth(viewYear, viewMonth);
  const firstWeekday = monthStart.toJsDate().getDay();
  const minKey = minDate ? toNepaliDate(minDate).format('YYYY-MM-DD') : null;
  const selectedNepali = selected && !Number.isNaN(selected.getTime()) ? toNepaliDate(selected) : null;
  const selectedKey = selectedNepali?.format('YYYY-MM-DD');
  const todayKey = new NepaliDate().format('YYYY-MM-DD');

  const moveMonth = (amount: number) => {
    const next = new NepaliDate(viewYear, viewMonth + amount, 1);
    setViewYear(next.getYear());
    setViewMonth(next.getMonth());
  };

  const chooseDay = (day: number) => {
    onChange(new NepaliDate(viewYear, viewMonth, day).toJsDate());
  };

  return (
    <Stack gap="xs">
      <div>
        <Text fw={600} size="sm">{label}{required ? ' *' : ''}</Text>
        {description && <Text size="xs" c="dimmed">{description}</Text>}
      </div>
      <Group justify="space-between" gap="xs">
        <ActionIcon variant="light" aria-label="अघिल्लो महिना" onClick={() => moveMonth(-1)}><IconChevronLeft size={16} /></ActionIcon>
        <Text fw={700}>{monthStart.format('MMMM YYYY', 'np')} वि.सं.</Text>
        <ActionIcon variant="light" aria-label="अर्को महिना" onClick={() => moveMonth(1)}><IconChevronRight size={16} /></ActionIcon>
      </Group>
      <SimpleGrid cols={7} spacing={4}>
        {weekdays.map((day) => <Text key={day} size="xs" ta="center" fw={700} c="dimmed">{day}</Text>)}
        {Array.from({ length: firstWeekday }, (_, index) => <div key={`blank-${index}`} />)}
        {Array.from({ length: dayCount }, (_, index) => {
          const day = index + 1;
          const bsDate = new NepaliDate(viewYear, viewMonth, day);
          const key = bsDate.format('YYYY-MM-DD');
          const disabled = Boolean(minKey && key < minKey);
          const active = key === selectedKey;
          const today = key === todayKey;
          return <Button
            key={key}
            size="compact-sm"
            variant={active ? 'filled' : today ? 'light' : 'subtle'}
            color={active ? 'indigo' : today ? 'teal' : 'gray'}
            disabled={disabled}
            onClick={() => chooseDay(day)}
            aria-label={today ? `आज, ${bsDate.format('D MMMM YYYY', 'np')}` : bsDate.format('D MMMM YYYY', 'np')}
            title={today ? 'आज / Today' : undefined}
          >{bsDate.format('D', 'np')}{today && !active ? ' •' : ''}</Button>;
        })}
      </SimpleGrid>
      <Group justify="space-between" align="center">
        <Text size="sm" fw={600}>{selectedNepali ? `${selectedNepali.format('YYYY MMMM D', 'np')} वि.सं.` : 'मिति छान्नुहोस्'}</Text>
        {selected && <Button size="xs" variant="subtle" color="gray" onClick={() => onChange(null)}>हटाउनुहोस्</Button>}
      </Group>
    </Stack>
  );
}
