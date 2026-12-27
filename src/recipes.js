import { sampleRecipes } from './sample-recipes.js'

export const PAGE_SIZE = 9
const TIMEOUT_MS = 8000

/** Search the sample recipes. Every word must match the title, a label or an ingredient. */
export function searchSamples(query, from = 0) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const found = sampleRecipes.filter((recipe) => {
    const text = [recipe.label, ...recipe.healthLabels, ...recipe.ingredientLines].join(' ').toLowerCase()
    return words.every((word) => text.includes(word) || (word.length > 3 && word.endsWith('s') && text.includes(word.slice(0, -1))))
  })
  const end = from + PAGE_SIZE
  return {
    source: 'sample',
    count: found.length,
    recipes: found.slice(from, end),
    next: end < found.length ? end : null,
  }
}

// A page link from the API is followed only if it stays on the API's own address.
function nextLink(data, apiUrl) {
  const href = data._links?.next?.href
  if (!href) return null
  const url = new URL(href, apiUrl)
  return url.origin === apiUrl.origin ? url.href : null
}

async function searchLive(query, next, apiAddress, fetchFn) {
  const apiUrl = new URL(apiAddress)
  const url = new URL(next ?? apiUrl)
  if (!next) url.searchParams.set('q', query)
  const response = await fetchFn(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!response.ok) throw new Error(`Recipe API answered ${response.status}`)
  const data = await response.json()
  return {
    source: 'live',
    count: data.count,
    recipes: data.hits.map((hit) => hit.recipe),
    next: nextLink(data, apiUrl),
  }
}

/**
 * Create a search. With no API address it uses the sample recipes. With one, it uses live data
 * and switches to the samples, with `failed` set, when the API cannot be used.
 */
export function createSearch(apiAddress, fetchFn = (...args) => fetch(...args)) {
  return async function search(query, next = null) {
    if (!apiAddress || typeof next === 'number') return searchSamples(query, next ?? 0)
    try {
      return await searchLive(query, next, apiAddress, fetchFn)
    } catch (error) {
      console.warn('Using sample recipes:', error)
      return { ...searchSamples(query), failed: true }
    }
  }
}
