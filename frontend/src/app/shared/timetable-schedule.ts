export const DAYS = [
  { number: 1, name: 'Poniedziałek' },
  { number: 2, name: 'Wtorek' },
  { number: 3, name: 'Środa' },
  { number: 4, name: 'Czwartek' },
  { number: 5, name: 'Piątek' },
] as const;

export const LESSON_TIMES: Readonly<Partial<Record<number, { start: string; end: string }>>> = {
  1: { start: '07:05', end: '07:50' },
  2: { start: '08:00', end: '08:45' },
  3: { start: '08:55', end: '09:40' },
  4: { start: '09:55', end: '10:40' },
  5: { start: '10:50', end: '11:35' },
  6: { start: '11:55', end: '12:40' },
  7: { start: '12:50', end: '13:35' },
  8: { start: '13:45', end: '14:30' },
  9: { start: '14:40', end: '15:25' },
  10: { start: '15:35', end: '16:20' },
  11: { start: '16:30', end: '17:15' },
  12: { start: '17:25', end: '18:10' },
};
