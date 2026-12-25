import { test } from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { defaults, search, options, remaining, pairing, eligible, total } from '../src/menu/engine.js'
import { byId, menu } from '../src/data/menu.js'
import { restaurant } from '../src/data/restaurant.js'
const visit = { filters: defaults, budget: 300, bag: {}, extra: {}, history: [], dismissed: [] }
test('Catalogue integrity', () => {
  assert.equal(Object.keys(byId).length, 30)
  for (const d of menu) for (const id of d.recommendedPairings) assert.ok(byId[id] && d.id !== id)
})
test('Menu photos have local files and descriptions, with distinct images per dish', () => {
  const dishes = menu.filter((d) => d.images.length)
  const photos = dishes.map((d) => ({ src: d.images[0], alt: d.photoAlt }))
  assert.equal(new Set(photos.map((photo) => photo.src)).size, dishes.length)
  for (const { src, alt } of [...photos, ...Object.values(restaurant.categoryImages)]) {
    assert.ok(alt?.trim(), src)
    assert.match(src, /^\/assets\//)
    assert.ok(statSync(new URL('../public' + src, import.meta.url)).size > 0, src)
  }
})
test('Partial and fuzzy search respect food preferences', () => {
  for (const q of ['WHITE pasta', 'patsa', 'alfredo', 'cheese'])
    assert.ok(search(q, defaults).some((d) => d.id === 'white'))
  assert.equal(search('chicken', { diet: 'Veg' }).length, 0)
})
test('Recommendations count previous and pending items', () => {
  const next = { ...visit, history: [{ white: 1, red: 1 }] }
  assert.equal(remaining(next), 40)
  assert.ok(restaurant.specials.ids.every((id) => !eligible(next, byId[id])))
  assert.equal(options(next, '').length, 0)
  assert.equal(pairing(visit, ['white'], 130).id, 'garlic')
  assert.equal(pairing({ ...visit, dismissed: ['garlic'] }, ['white']), undefined)
  assert.equal(pairing({ ...visit, bag: { garlic: 1 } }, ['white']), undefined)
  assert.equal(pairing({ ...visit, filters: { diet: 'Non-veg' } }, ['ice']), undefined)
  assert.equal(total({ white: 2, garlic: 1 }), 330)
})
test('Affordable, unique, available combinations and singles', () => {
  const choices = options({ ...visit, filters: { diet: 'Veg' } }, '')
  assert.deepEqual(
    choices[0].map((d) => d.id),
    ['white', 'red'],
  )
  assert.equal(
    new Set(
      choices.map((c) =>
        c
          .map((d) => d.id)
          .sort()
          .join(),
      ),
    ).size,
    choices.length,
  )
  assert.ok(
    choices.every(
      (c) => c.every((d) => d.dietaryType === 'Veg') && c.reduce((s, d) => s + d.price, 0) <= 300,
    ),
  )
  assert.ok(options({ ...visit, budget: 80 }, '').every((c) => c.length === 1))
  assert.ok(!eligible(visit, { ...byId.coffee, available: false }))
})
