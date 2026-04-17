export const formatLocalDate = (date: Date) => {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')

  return `${year}-${month}-${day}`
}

export const getTodayLocalDate = () => formatLocalDate(new Date())

export const getStartOfWeekLocalDate = (dateStr: string) => {
  const [year, month, day] = dateStr.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  const weekDay = date.getDay() || 7

  date.setDate(date.getDate() - weekDay + 1)

  return formatLocalDate(date)
}
