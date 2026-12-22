// A "study day" starts at 04:00 local time (as in Anki), so a session done
// after midnight still counts for the previous day.

export const DAY_START_HOUR = 4

/** Start of the study day containing `now`. */
export function studyDayStart(now: Date): Date {
  const start = new Date(now)
  start.setHours(DAY_START_HOUR, 0, 0, 0)
  if (now < start) start.setDate(start.getDate() - 1)
  return start
}

/** End of the study day containing `now` (exclusive). */
export function studyDayEnd(now: Date): Date {
  const end = studyDayStart(now)
  end.setDate(end.getDate() + 1)
  return end
}

/** "YYYY-MM-DD" key of the study day containing `date`, in local time. */
export function studyDayKey(date: Date): string {
  const start = studyDayStart(date)
  const month = String(start.getMonth() + 1).padStart(2, '0')
  const day = String(start.getDate()).padStart(2, '0')
  return `${start.getFullYear()}-${month}-${day}`
}
