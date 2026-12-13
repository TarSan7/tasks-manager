const pad = (n: number) => String(n).padStart(2, '0')

/** Local YYYY-MM-DD */
export const toDateInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** Local YYYY-MM-DDTHH:mm, for <input type="datetime-local"> */
export const toDateTimeInput = (d: Date) => `${toDateInput(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`

export const monthRange = (month: string) => {
  // month: YYYY-MM
  const [y, m] = month.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  return { start: `${month}-01`, end: `${month}-${pad(last)}` }
}

export const formatMoney = (amount: number, currency: string) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount)
