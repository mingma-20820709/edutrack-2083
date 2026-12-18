import NepaliDate from 'nepali-date-converter';

export function formatNepaliDate(value?: string | Date) {
  if (!value) return 'मिति उपलब्ध छैन';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return 'अमान्य मिति';
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kathmandu',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);
    const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value || '';
    const nepalLocalDate = new Date(Number(part('year')), Number(part('month')) - 1, Number(part('day')), 12);
    return `${new NepaliDate(nepalLocalDate).format('YYYY MMMM D', 'np')} वि.सं.`;
  } catch {
    return 'नेपाली मिति उपलब्ध छैन';
  }
}

export function formatDualCalendarDate(value?: string) {
  return formatNepaliDate(value);
}

export function formatNepaliDateFromEnglish(value: string) {
  try {
    return new NepaliDate(new Date(`${value}T12:00:00`)).format('YYYY-MM-DD');
  } catch {
    return 'नेपाली मिति उपलब्ध छैन';
  }
}

export function toLocalDateInputValue(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function formatNepaliDateTime(value?: string) {
  if (!value) return 'मिति तोकिएको छैन';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'अमान्य मिति';
  const time = new Intl.DateTimeFormat('ne-NP', { timeZone: 'Asia/Kathmandu', hour: '2-digit', minute: '2-digit', hour12: true }).format(date);
  return `${formatNepaliDate(date)} · ${time}`;
}
