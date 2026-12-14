export const pad = (n: number) => String(n).padStart(2, '0')
export const monthKey = (d: Date) => d.getFullYear() + '-' + pad(d.getMonth() + 1)
export const currentMonth = () => monthKey(new Date())
