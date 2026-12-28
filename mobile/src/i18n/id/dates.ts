export const dates = {
  dayMonth: '%{day} %{shortMonth}',
  dayMonthYear: '%{day} %{shortMonth} %{year}',
  dayLongMonth: '%{day} %{month}',
  dayLongMonthYear: '%{day} %{month} %{year}',
  shortWeekday: '%{shortWeekday}, %{day} %{shortMonth}',
  shortWeekdayYear: '%{shortWeekday}, %{day} %{shortMonth} %{year}',
  weekday: '%{weekday}, %{day} %{month}',
  weekdayYear: '%{weekday}, %{day} %{shortMonth} %{year}',
  month: '%{month}',
  monthYear: '%{month} %{year}',
  range: '%{start} – %{end}',
  rangeInMonth: '%{startDay}–%{end}',
} as const;

export const dateNames = {
  months: [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ],
  shortMonths: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
  weekdays: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'],
  shortWeekdays: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'],
};
