// Step "bar_clock" of the SERV graph "laydays-claim": the time bar, as dates, in code. No model reads a date.
// All times are whole minutes since the Unix epoch. A claim is barred when today is past the deadline.

export default function barClock(input) {
  const deadline = input.completion_minutes + input.bar_days * 1440;
  const minutesLeft = deadline - input.now_minutes;
  const daysLeft = Math.floor(minutesLeft / 1440);
  // Both outcomes go on to read_bar_clause, so this step does not route and returns the plain object.
  return { deadline_minutes: deadline, minutes_left: minutesLeft, days_left: daysLeft, barred: minutesLeft < 0 };
}
