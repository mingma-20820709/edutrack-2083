import NepaliDate from 'nepali-date-converter';

export function formatDualCalendarDate(value?: string) {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not recorded';
  const englishDate = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC' }).format(date);
  try {
    const localCalendarDate = new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12);
    const nepaliDate = new NepaliDate(localCalendarDate).format('YYYY-MM-DD');
    return `${nepaliDate} BS · ${englishDate} AD`;
  } catch {
    return `Nepali date unavailable · ${englishDate} AD`;
  }
}

export function formatNepaliDateFromEnglish(value: string) {
  try {
    return new NepaliDate(new Date(`${value}T12:00:00`)).format('YYYY-MM-DD');
  } catch {
    return 'Outside supported Nepali date range';
  }
}
