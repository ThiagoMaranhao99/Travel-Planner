export const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
export const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

export const DAY_START = 7 * 60
export const DAY_END = 24 * 60

export const toMin = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export const toHHMM = (min) => {
  const m = Math.max(0, Math.min(Math.round(min), DAY_END - 1))
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

export const fmtDuration = (min) => {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (!h) return `${m} min`
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`
}

export const parseDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const toISO = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export const addDays = (iso, n) => {
  const d = parseDate(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

export const fmtDate = (iso, opts = { day: '2-digit', month: 'short' }) =>
  parseDate(iso).toLocaleDateString('pt-BR', opts).replace('.', '')

export const weekday = (iso) => parseDate(iso).getDay()

export const MAX_TRIP_DAYS = 21

export const tripDays = (start, end) => {
  if (!start || !end || end < start) return []
  const days = []
  for (let d = start; d <= end && days.length < MAX_TRIP_DAYS; d = addDays(d, 1)) days.push(d)
  return days
}

const RAD = Math.PI / 180

const localMinutes = (date, timeZone) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const get = (t) => Number(parts.find((p) => p.type === t).value)
  return get('hour') * 60 + get('minute')
}

export function sunTimes(iso, lat, lon, timeZone) {
  const [y, m, d] = iso.split('-').map(Number)
  const jd = Date.UTC(y, m - 1, d, 12) / 86400000 + 2440587.5
  const n = Math.round(jd - 2451545 + 0.0008)
  const jStar = n - lon / 360
  const M = (357.5291 + 0.98560028 * jStar) % 360
  const C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD)
  const L = (M + C + 180 + 102.9372) % 360
  const jTransit = 2451545 + jStar + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * L * RAD)
  const decl = Math.asin(Math.sin(L * RAD) * Math.sin(23.4397 * RAD))
  const cosW =
    (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(decl)) / (Math.cos(lat * RAD) * Math.cos(decl))
  if (cosW < -1 || cosW > 1) return null
  const w = Math.acos(cosW) / RAD
  const toDate = (j) => new Date((j - 2440587.5) * 86400000)
  try {
    return {
      sunrise: localMinutes(toDate(jTransit - w / 360), timeZone),
      sunset: localMinutes(toDate(jTransit + w / 360), timeZone),
    }
  } catch {
    return null
  }
}
