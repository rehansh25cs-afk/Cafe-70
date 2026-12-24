import { byId, menu } from '../data/menu.js'
import { restaurant } from '../data/restaurant.js'
export const defaults = { diet: '', category: '', max: '', available: false, sort: '' }
export const count = (bag) => Object.values(bag).reduce((n, q) => n + q, 0)
export const total = (bag) => Object.entries(bag).reduce((n, [id, q]) => n + byId[id].price * q, 0)
export const money = (n) => '₹' + Number(n.toFixed(2))
export const spent = (v) => v.history.reduce((s, b) => s + total(b), 0) + total(v.bag) + total(v.extra)
export const remaining = (v) => (v.budget === null ? Infinity : v.budget - spent(v))
export const fits = (d, f) =>
  (!f.diet || d.dietaryType === f.diet) &&
  (!f.max || d.price <= +f.max) &&
  (!f.available || d.available) &&
  (!f.category || d.category === f.category)
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
function near(a, b) {
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length !== b.length)
    return a.slice(i + Number(a.length > b.length)) === b.slice(i + Number(b.length > a.length))
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  )
}
const words = new Map(
  menu.map((d) => [
    d.id,
    normalize([d.name, d.category, ...d.ingredients, ...d.searchKeywords].join(' ')).split(/\s+/),
  ]),
)
export function search(query, f) {
  const tokens = normalize(query).split(/\s+/)
  const hits = menu.filter(
    (d) => fits(d, f) && tokens.every((t) => words.get(d.id).some((w) => w.includes(t) || near(t, w))),
  )
  return f.sort ? hits.sort((a, b) => (a.price - b.price) * (f.sort === 'low' ? 1 : -1)) : hits
}
// Only configured associations can be ranked. A selected dish consumes budget once.
export function eligible(v, d, limit = remaining(v)) {
  return (
    d?.available &&
    !v.dismissed.includes(d.id) &&
    !v.bag[d.id] &&
    !v.extra[d.id] &&
    !v.history.some((b) => b[d.id]) &&
    d.price <= limit &&
    fits(d, { diet: v.filters.diet, max: v.filters.max })
  )
}
export function pairing(v, ids, cost = 0) {
  if (!restaurant.recommendations) return
  return ids
    .flatMap((id) => byId[id].recommendedPairings)
    .map((id) => byId[id])
    .filter((d) => eligible(v, d, remaining(v) - cost))
    .sort((a, b) => b.ownerPriority - a.ownerPriority)[0]
}
export function options(v, mood) {
  const allowed = menu.filter((d) => eligible(v, d)),
    choices = [],
    seen = new Set()
  function include(items) {
    if (items.some((d) => !allowed.includes(d)) || items.reduce((s, d) => s + d.price, 0) > remaining(v))
      return
    if (mood && !items.some((d) => restaurant.moods[mood].includes(d.id))) return
    const key = items
      .map((d) => d.id)
      .sort()
      .join(',')
    if (!seen.has(key)) {
      choices.push(items)
      seen.add(key)
    }
  }
  restaurant.combos.forEach((pair) => include(pair.map((id) => byId[id])))
  allowed.forEach((d) => d.recommendedPairings.forEach((id) => include([d, byId[id]])))
  allowed.forEach((d) => include([d]))
  return choices
}
// Only anonymous local events. A waiter acknowledgement is never a paid order.
export function track(name, data = {}) {
  if (restaurant.analytics)
    window.dispatchEvent(new CustomEvent('cafe-event', { detail: { name, ...data } }))
}
