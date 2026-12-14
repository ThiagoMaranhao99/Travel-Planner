import { categoryOf } from '../data/categories.js'
import { WEEKDAYS, sunTimes, toHHMM, toMin, weekday } from './time.js'

const BUFFER = 30
const MAX_PER_DAY = 9 * 60
const LUNCH = { start: 12 * 60 + 30, end: 13 * 60 + 30 }
const RAIN_CODES = new Set([61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99])

export function makeContext(place, days, weather = {}) {
  const sun = {}
  for (const d of days) sun[d] = sunTimes(d, place.lat, place.lon, place.tz)
  return { sun, weather }
}

export const isRainy = (date, ctx) => {
  const w = ctx.weather[date]
  return !!w && (w.rain >= 60 || RAIN_CODES.has(w.code))
}

export function windowFor(a, date, ctx) {
  const meta = categoryOf(a.cat)
  if (meta.sunset) {
    const s = ctx.sun[date]?.sunset ?? 18 * 60
    return [Math.max(s - 75, 8 * 60), Math.min(s - 75 + a.dur + 15, 23 * 60 + 30)]
  }
  const from = toMin(meta.win[0])
  return [from, Math.max(toMin(meta.win[1]), from + a.dur)]
}

export const bestTimeLabel = (a, date, ctx) => {
  const [f, t] = windowFor(a, date, ctx)
  return `${toHHMM(f)} – ${toHHMM(t)}`
}

export function warningsFor(a, date, start, ctx) {
  if (!a || !date || !start) return []
  const meta = categoryOf(a.cat)
  const out = []
  const [f, t] = windowFor(a, date, ctx)
  const s = toMin(start)
  if (s < f - 15 || s + a.dur > t + 30) out.push(`Fora do melhor horário (${toHHMM(f)} – ${toHHMM(t)}).`)
  if (meta.avoid?.includes(weekday(date)))
    out.push(`${WEEKDAYS[weekday(date)]} não é o dia ideal: ${meta.tip}`)
  if (meta.outdoor && isRainy(date, ctx)) out.push('Previsão de chuva neste dia para uma atividade ao ar livre.')
  return out
}

const distanceKm = (a, b) => {
  const r = Math.PI / 180
  const dLat = (b.lat - a.lat) * r
  const dLon = (b.lon - a.lon) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

const overlaps = (busy, start, end) => busy.some((b) => start < b.end + BUFFER && end + BUFFER > b.start)

function extendedWindow(a, date, ctx) {
  const meta = categoryOf(a.cat)
  const [from, to] = windowFor(a, date, ctx)
  if (meta.sunset) return [9 * 60, (ctx.sun[date]?.sunset ?? 18 * 60) + 15]
  if (a.cat === 'show') return [18 * 60 + 30, 23 * 60 + 30]
  const sunset = ctx.sun[date]?.sunset ?? 18 * 60
  return [Math.max(8 * 60, from - 60), Math.min(Math.max(to + 150, sunset + 30), 21 * 60)]
}

const PRIORITY = { estadio: 0.4, mercado: 0.8 }

export function generateSchedule(attractions, days, fixedEvents, ctx) {
  const busy = Object.fromEntries(days.map((d) => [d, []]))
  const load = Object.fromEntries(days.map((d) => [d, 0]))
  const placed = Object.fromEntries(days.map((d) => [d, []]))

  for (const ev of fixedEvents) {
    if (busy[ev.date]) busy[ev.date].push({ start: toMin(ev.start), end: toMin(ev.end) })
  }

  const events = []
  const unscheduled = []
  const weight = (a) => a.popularity * (PRIORITY[a.cat] ?? 1)
  const sorted = [...attractions].sort((a, b) => weight(b) - weight(a))

  const tryDay = (a, day, [from, to], keepLunch) => {
    if (load[day] + a.dur > MAX_PER_DAY) return null
    const blocks = keepLunch ? [...busy[day], LUNCH] : busy[day]
    for (let s = from; s + a.dur <= to; s += 15) {
      if (!overlaps(blocks, s, s + a.dur)) return s
    }
    return null
  }

  for (const a of sorted) {
    const meta = categoryOf(a.cat)
    const score = (day, i) => {
      let sc = load[day] + i
      if (meta.avoid?.includes(weekday(day))) sc += 400
      if (isRainy(day, ctx)) sc += meta.outdoor ? 600 : -90
      if (placed[day].length) sc += Math.min(...placed[day].map((p) => distanceKm(p, a))) * 15
      return sc
    }
    const ordered = days.map((d, i) => [d, score(d, i)]).sort((x, y) => x[1] - y[1]).map(([d]) => d)

    const passes = [
      [(d) => windowFor(a, d, ctx), true],
      [(d) => windowFor(a, d, ctx), false],
      [(d) => extendedWindow(a, d, ctx), true],
      [(d) => extendedWindow(a, d, ctx), false],
    ]
    let slot = null
    for (const [win, keepLunch] of passes) {
      for (const day of ordered) {
        const s = tryDay(a, day, win(day), keepLunch)
        if (s !== null) {
          slot = { day, start: s }
          break
        }
      }
      if (slot) break
    }
    if (!slot) {
      unscheduled.push({ id: a.id, name: a.name })
      continue
    }

    busy[slot.day].push({ start: slot.start, end: slot.start + a.dur })
    load[slot.day] += a.dur
    placed[slot.day].push(a)
    events.push({
      id: `${a.id}-${slot.day}`,
      attractionId: a.id,
      title: a.name,
      cat: a.cat,
      date: slot.day,
      start: toHHMM(slot.start),
      end: toHHMM(slot.start + a.dur),
      auto: true,
    })
  }

  return { events, unscheduled }
}

export function buildICS(events, place) {
  const stamp = (iso, hhmm) => `${iso.replace(/-/g, '')}T${hhmm.replace(':', '')}00`
  const esc = (s) => String(s).replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n')
  const now = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Roteiro//Planejador de Viagens//PT-BR', 'CALSCALE:GREGORIAN']
  for (const ev of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${ev.id}@roteiro`,
      `DTSTAMP:${now}`,
      `DTSTART;TZID=${place.tz}:${stamp(ev.date, ev.start)}`,
      `DTEND;TZID=${place.tz}:${stamp(ev.date, ev.end)}`,
      `SUMMARY:${esc(ev.title)}`,
      `LOCATION:${esc(`${place.name}, ${place.country}`)}`,
    )
    if (ev.note) lines.push(`DESCRIPTION:${esc(ev.note)}`)
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}
