import assert from 'node:assert/strict'
import test from 'node:test'
import { createSearch, PAGE_SIZE, searchSamples } from '../src/recipes.js'
import { sampleRecipes } from '../src/sample-recipes.js'

const API = 'https://recipes.example/api'
const reply = (data, ok = true) => async () => ({ ok, status: ok ? 200 : 503, json: async () => data })

test('every sample recipe is complete', () => {
  for (const recipe of sampleRecipes) {
    assert.ok(recipe.label && recipe.calories > 0 && recipe.yield > 0 && recipe.picture.emoji, recipe.label)
    assert.ok(recipe.ingredientLines.length && recipe.steps.length && recipe.healthLabels.length, recipe.label)
  }
})

test('sample search matches titles, labels, ingredients and simple plurals', () => {
  assert.equal(searchSamples('CARROT cake').recipes[0].label, 'Carrot Cake')
  assert.equal(searchSamples('carrots').count, searchSamples('carrot').count)
  assert.ok(searchSamples('vegan').count > 0)
  assert.ok(searchSamples('spaghetti').count > 0)
  assert.equal(searchSamples('zzzz').count, 0)
})

test('paging shows every recipe once', async () => {
  const search = createSearch('')
  const seen = []
  let next = null
  do {
    const page = await search('', next)
    assert.ok(page.recipes.length <= PAGE_SIZE)
    seen.push(...page.recipes)
    next = page.next
  } while (next !== null)
  assert.deepEqual(seen, sampleRecipes)
})

test('with no API address nothing is requested', async () => {
  const search = createSearch(undefined, () => assert.fail('requested'))
  const result = await search('carrot')
  assert.equal(result.source, 'sample')
  assert.equal(result.failed, undefined)
})

test('live results are used when the API answers', async () => {
  const hits = [{ recipe: { label: 'Live' } }]
  const result = await createSearch(API, reply({ count: 30, hits, _links: { next: { href: `${API}?cont=2` } } }))('x')
  assert.deepEqual(result, { source: 'live', count: 30, recipes: [{ label: 'Live' }], next: `${API}?cont=2` })
})

test('a next link to another address is not followed', async () => {
  const result = await createSearch(API, reply({ count: 1, hits: [], _links: { next: { href: 'https://other.example/' } } }))('x')
  assert.equal(result.next, null)
})

test('samples are shown when the API fails, answers an error or sends something unexpected', async (t) => {
  t.mock.method(console, 'warn', () => {})
  const broken = [async () => { throw new Error('offline') }, reply({}, false), reply({ message: 'hi' })]
  for (const fetchFn of broken) {
    const result = await createSearch(API, fetchFn)('carrot')
    assert.equal(result.source, 'sample')
    assert.equal(result.failed, true)
    assert.ok(result.count > 0)
  }
})
