import { CATEGORIES } from '../data/categories.js'
import { addDays, toISO } from '../utils/time.js'

const DAY = 24 * 60 * 60 * 1000

const cache = {
  get(key) {
    try {
      const raw = localStorage.getItem(`tp:${key}`)
      if (!raw) return null
      const { exp, value } = JSON.parse(raw)
      if (Date.now() > exp) {
        localStorage.removeItem(`tp:${key}`)
        return null
      }
      return value
    } catch {
      return null
    }
  },
  set(key, value, ttl) {
    try {
      localStorage.setItem(`tp:${key}`, JSON.stringify({ exp: Date.now() + ttl, value }))
    } catch {
      return
    }
  },
}

async function cached(key, ttl, loader) {
  const hit = cache.get(key)
  if (hit !== null) return hit
  const value = await loader()
  if (value !== null && value !== undefined) cache.set(key, value, ttl)
  return value
}

async function fetchJSON(url, { signal, timeout = 30000, headers } = {}) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeout)
  const onAbort = () => ctrl.abort()
  signal?.addEventListener('abort', onAbort)
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

const distanceKm = (a, b) => {
  const r = Math.PI / 180
  const dLat = (b.lat - a.lat) * r
  const dLon = (b.lon - a.lon) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

const ALIASES = { 'nova york': 'Nova Iorque', 'new york': 'Nova Iorque', 'nyc': 'Nova Iorque' }

export async function searchCities(query, signal) {
  const q = query.trim()
  if (q.length < 2) return []
  const name = ALIASES[q.toLowerCase()] ?? q
  const url = `https://geocoding-api.open-meteo.com/v1/search?count=10&language=pt&format=json&name=${encodeURIComponent(name)}`
  const data = await fetchJSON(url, { signal, timeout: 10000 })
  return (data.results ?? [])
    .filter((r) => r.feature_code?.startsWith('PPL') ?? true)
    .map((r) => ({
      id: r.id,
      name: r.name,
      country: r.country ?? '',
      admin1: r.admin1 ?? '',
      lat: r.latitude,
      lon: r.longitude,
      tz: r.timezone ?? 'UTC',
      pop: r.population ?? 0,
    }))
    .sort((a, b) => b.pop - a.pop)
    .slice(0, 7)
}

async function wikiSummary(title, lang = 'pt') {
  try {
    return await fetchJSON(
      `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`,
      { timeout: 10000 },
    )
  } catch {
    return null
  }
}

const cleanExtract = (text) =>
  text
    ?.replace(/\(\s*[;,]?\s*\)/g, '')
    .replace(/^([^()]*?)\s+\)/, '$1')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;])/g, '$1')
    .trim() ?? null

const bestImage = (s) => {
  if (s?.originalimage && s.originalimage.width <= 1920) return s.originalimage.source
  if (s?.thumbnail) return s.thumbnail.source.replace(/\/\d+px-/, '/1920px-')
  return null
}

const matchesPlace = (s, place) => {
  if (s?.type !== 'standard') return false
  if (s.coordinates) return distanceKm(place, s.coordinates) <= 100
  const text = `${s.description ?? ''} ${s.extract ?? ''}`.toLowerCase()
  return !!place.country && text.includes(place.country.toLowerCase())
}

export async function getCityInfo(place) {
  const info = await cached(`city:v3:${place.id}`, 30 * DAY, async () => {
    const titles = [place.wiki, place.name, `${place.name} (${place.admin1})`, `${place.name} (${place.country})`].filter(Boolean)
    for (const t of [...new Set(titles)]) {
      const s = await wikiSummary(t)
      if (!matchesPlace(s, place)) continue
      return { image: bestImage(s), extract: cleanExtract(s.extract), url: s.content_urls?.desktop?.page }
    }
    return null
  })
  return info ?? { image: null, extract: null, url: null }
}

export function getFeaturedImages(list) {
  return cached(`featured:v1`, 30 * DAY, async () => {
    const titles = list.map((c) => c.wiki).join('|')
    const url = `https://pt.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=900&titles=${encodeURIComponent(titles)}`
    const data = await fetchJSON(url, { timeout: 12000 })
    const rename = {}
    for (const n of [...(data.query.normalized ?? []), ...(data.query.redirects ?? [])]) rename[n.to] = n.from
    const out = {}
    for (const p of Object.values(data.query.pages)) {
      let t = p.title
      while (rename[t]) t = rename[t]
      if (p.thumbnail) out[t] = p.thumbnail.source
    }
    return out
  })
}

const RULES = [
  ['lazer', /amusement park|theme park|water park/],
  ['praia', /\bbeach\b/],
  ['museu', /museum|art gallery|\bgallery\b|planetarium|science cent|arts? cent/],
  ['show', /theat|opera|concert hall|music venue|cabaret|performing arts|circus|auditorium/],
  ['mercado', /\bmarket\b|marketplace|food hall|bazaar/],
  ['estadio', /stadium|\barena\b/],
  ['mirante', /viewpoint|observation (deck|tower)|mountain|\bhill\b|\bpeak\b|cliff|volcano|lookout|\bcape\b/],
  ['natureza', /(?<!(car|industrial|business|science|technology|office|retail|research|wind) )\bpark\b|garden|\bzoo\b|aquarium|nature reserve|protected area|forest|\blake\b|lagoon|\bisland\b|botanical|national park|waterfall/],
  ['ponto', /church|cathedral|basilica|chapel|monastery|abbey|\bconvent\b|mosque|synagogue|temple|shrine|palace|castle|\bfort|citadel|\btower\b|monument|memorial|statue|bridge|square|plaza|fountain|\barch\b|obelisk|ruins|archaeological|tourist attraction|landmark|lighthouse|aqueduct|cemetery|mausoleum|historic (site|building|district|centre|center)|heritage|skyscraper|avenue|boulevard|pedestrian street|old town|cultural property/],
]
const DROP = /destroyed|demolished|former|defunct|historical country|\bcountry\b|sovereign state|empire|kingdom|\brepublic\b|conference|summit meeting|operation|battle|\bwar\b|massacre|riot|protest|election|treaty|season|tournament|award|ceremony|\bfilm\b|cinema|movie theat|multiplex|sculpture|painting|work of art|artefact|artifact|airport|aerodrome|stock exchange|regulated market|convention|disambiguation/
const WEAK = /skyscraper|tower block|avenue|boulevard|street|square|plaza|bridge|cemetery|statue|fountain|church|chapel|cultural property|heritage|historic|\bisland\b/
const COMMERCIAL = /\bstation\b|metro|railway|hotel|hospital|universit|school|office|embassy|ministry|company|business|organization|club/

function classify(classes) {
  const list = [...classes].map((c) => c.toLowerCase())
  if (list.some((c) => DROP.test(c))) return null
  for (const [cat, re] of RULES) {
    const hit = list.find((c) => re.test(c))
    if (hit) {
      const strong = list.some((c) => re.test(c) && !WEAK.test(c))
      return { cat, weak: !strong, commercial: !strong && list.some((c) => COMMERCIAL.test(c)) }
    }
  }
  return null
}

const sparql = (place, radius, minLinks) => `
SELECT ?item ?sitelinks ?coord ?image ?label ?labelEn ?desc ?cls WHERE {
  SERVICE wikibase:around {
    ?item wdt:P625 ?coord .
    bd:serviceParam wikibase:center "Point(${place.lon} ${place.lat})"^^geo:wktLiteral .
    bd:serviceParam wikibase:radius "${radius}" .
  }
  ?item wikibase:sitelinks ?sitelinks .
  FILTER(?sitelinks >= ${minLinks})
  ?item wdt:P31 ?c .
  ?c rdfs:label ?cls . FILTER(LANG(?cls) = "en")
  OPTIONAL { ?item wdt:P18 ?image }
  OPTIONAL { ?item rdfs:label ?label . FILTER(LANG(?label) = "pt") }
  OPTIONAL { ?item rdfs:label ?labelEn . FILTER(LANG(?labelEn) = "en") }
  OPTIONAL { ?item schema:description ?desc . FILTER(LANG(?desc) = "pt") }
}
LIMIT 6000`

async function queryWikidata(place, radius, minLinks) {
  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql(place, radius, minLinks))}`
  const data = await fetchJSON(url, { timeout: 45000, headers: { Accept: 'application/sparql-results+json' } })

  const items = new Map()
  for (const b of data.results.bindings) {
    const id = b.item.value.split('/').pop()
    let it = items.get(id)
    if (!it) {
      const [lon, lat] = b.coord.value.replace(/^Point\(|\)$/g, '').split(' ').map(Number)
      it = {
        id,
        name: b.label?.value ?? b.labelEn?.value,
        desc: b.desc?.value ?? '',
        image: null,
        lat,
        lon,
        popularity: Number(b.sitelinks.value),
        classes: new Set(),
      }
      items.set(id, it)
    }
    it.classes.add(b.cls.value)
    if (!it.image && b.image) {
      it.image = `${b.image.value.replace(/^http:/, 'https:')}?width=640`
    }
  }

  const caps = { estadio: 3, show: 6, mercado: 4, lazer: 4 }
  const perCat = {}
  const names = new Set()
  const result = []
  let weakCount = 0
  const sorted = [...items.values()].sort((a, b) => b.popularity - a.popularity)

  for (const it of sorted) {
    if (!it.name || /^Q\d+$/.test(it.name)) continue
    const c = classify(it.classes)
    if (!c) continue
    if (c.commercial && it.popularity < 60) continue
    if (c.weak && (it.popularity < minLinks * 3 || weakCount >= 10)) continue
    const key = it.name.toLowerCase()
    if (names.has(key)) continue
    if ((perCat[c.cat] ?? 0) >= (caps[c.cat] ?? 10)) continue
    perCat[c.cat] = (perCat[c.cat] ?? 0) + 1
    if (c.weak) weakCount++
    names.add(key)

    const meta = CATEGORIES[c.cat]
    const big = it.popularity >= 60
    result.push({
      id: it.id,
      name: it.name,
      desc: it.desc ? it.desc.charAt(0).toUpperCase() + it.desc.slice(1) : '',
      image: it.image,
      lat: it.lat,
      lon: it.lon,
      popularity: it.popularity,
      cat: c.cat,
      dur: c.cat === 'museu' && big ? 180 : meta.dur,
    })
    if (result.length >= 40) break
  }
  return result
}

export function getAttractions(place) {
  return cached(`attr:v2:${place.id}`, 7 * DAY, async () => {
    const pop = place.pop ?? 0
    const [radius, minLinks] =
      pop >= 5_000_000 ? [14, 8] : pop >= 1_000_000 ? [12, 6] : pop >= 200_000 ? [12, 4] : [20, 2]
    let list = await queryWikidata(place, radius, minLinks)
    if (list.length < 8) {
      const wider = await queryWikidata(place, Math.max(radius * 2, 30), 1)
      const seen = new Set(list.map((a) => a.id))
      list = [...list, ...wider.filter((a) => !seen.has(a.id))].slice(0, 40)
    }
    return list
  })
}

export function getAttractionDetail(qid) {
  return cached(`detail:v1:${qid}`, 30 * DAY, async () => {
    const data = await fetchJSON(
      `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=sitelinks&sitefilter=ptwiki|enwiki&ids=${qid}`,
      { timeout: 10000 },
    )
    const links = data.entities?.[qid]?.sitelinks ?? {}
    for (const [site, lang] of [['ptwiki', 'pt'], ['enwiki', 'en']]) {
      if (!links[site]) continue
      const s = await wikiSummary(links[site].title, lang)
      if (s?.extract) return { extract: s.extract, url: s.content_urls?.desktop?.page, lang }
    }
    return { extract: null, url: `https://www.wikidata.org/wiki/${qid}`, lang: null }
  })
}

export async function getWeather(place, start, end) {
  const today = toISO(new Date())
  const limit = addDays(today, 15)
  if (!start || start > limit || end < today) return {}
  const from = start < today ? today : start
  const to = end > limit ? limit : end
  const key = `weather:v1:${place.id}:${from}:${to}`
  return cached(key, 3 * 60 * 60 * 1000, async () => {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&start_date=${from}&end_date=${to}`
    const d = await fetchJSON(url, { timeout: 12000 })
    const out = {}
    d.daily.time.forEach((date, i) => {
      out[date] = {
        code: d.daily.weather_code[i],
        max: Math.round(d.daily.temperature_2m_max[i]),
        min: Math.round(d.daily.temperature_2m_min[i]),
        rain: d.daily.precipitation_probability_max[i] ?? 0,
      }
    })
    return out
  })
}
