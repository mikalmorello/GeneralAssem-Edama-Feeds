import './styles/main.scss'
import { createSearch } from './recipes.js'

const search = createSearch(import.meta.env.VITE_RECIPES_API_URL)

const byId = (id) => document.getElementById(id)
const header = byId('header')
const main = byId('main')
const notice = byId('notice')
const searchInput = byId('searchInput')
const loadMoreButton = byId('loadMoreButton')
const resultContainer = byId('edamam')
const resultCount = byId('edamam-results')
const recipeWindow = byId('recipe')

let query = ''
let next = null
let shown = 0
let source = null
let latestSearch = 0

// Text is always set as text, never as HTML, because live recipes come from other sites.
function element(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function isWebLink(value) {
  return /^https?:\/\//i.test(value ?? '')
}

function calories(recipe) {
  const servings = recipe.yield || 1
  return `About ${Math.round(recipe.calories / servings)} calories per serving`
}

function list(tag, items) {
  const node = element(tag)
  node.append(...items.map((item) => element('li', '', item)))
  return node
}

function openRecipe(recipe) {
  const title = element('h2', 'recipe__title', recipe.label)
  title.id = 'recipeTitle'
  const close = element('button', 'recipe__close', 'Close')
  close.type = 'button'
  close.addEventListener('click', () => recipeWindow.close())
  recipeWindow.replaceChildren(
    title,
    element('p', '', `Sample recipe. Serves ${recipe.yield}. ${calories(recipe)}.`),
    element('h3', '', 'Ingredients'),
    list('ul', recipe.ingredientLines),
    element('h3', '', 'Method'),
    list('ol', recipe.steps),
    close,
  )
  recipeWindow.showModal()
  recipeWindow.scrollTop = 0
}

function card(recipe) {
  const media = element('div', 'edamam-card__media')
  if (recipe.picture) {
    const picture = element('div', 'edamam-card__picture', recipe.picture.emoji)
    picture.style.background = recipe.picture.color
    picture.setAttribute('aria-hidden', 'true')
    media.append(picture)
  } else if (isWebLink(recipe.image)) {
    const image = element('img')
    image.src = recipe.image
    image.alt = ''
    image.loading = 'lazy'
    media.append(image)
  }

  const labels = element('div', 'edamam-card__labels')
  labels.append(...(recipe.healthLabels ?? []).flatMap((label) => [element('span', 'edamam-card__label', label), ' ']))

  const content = element('div', 'edamam-card__content')
  content.append(
    element('h2', 'edamam-card__title', recipe.label),
    element('div', 'edamam-card__calories', calories(recipe)),
    labels,
  )
  if (recipe.steps) {
    const open = element('button', 'edamam-card__url', 'Recipe')
    open.type = 'button'
    open.setAttribute('aria-label', `Recipe: ${recipe.label}`)
    open.addEventListener('click', () => openRecipe(recipe))
    content.append(open)
  } else if (isWebLink(recipe.url)) {
    const link = element('a', 'edamam-card__url', 'Recipe')
    link.href = recipe.url
    link.setAttribute('aria-label', `Recipe: ${recipe.label}`)
    content.append(link)
  }

  const article = element('article', 'edamam-card')
  article.append(media, content)
  return article
}

function showNotice(result) {
  notice.hidden = result.source !== 'sample'
  if (notice.hidden) return
  notice.textContent = result.failed
    ? 'Sample data: the live recipe service is not answering, so these are sample recipes.'
    : 'Sample data: these are made-up sample recipes, not results from Edamam.'
}

function show(result, isNewSearch) {
  // If live data stops partway through a list, start again so the two are never mixed.
  if (isNewSearch || result.source !== source) {
    resultContainer.replaceChildren()
    shown = 0
  }
  source = result.source
  next = result.next
  shown += result.recipes.length

  header.classList.remove('header--full-screen')
  main.hidden = false
  showNotice(result)

  const empty = shown === 0
  resultCount.classList.toggle('edamam-results--show', !empty)
  resultCount.textContent = empty ? '' : `Showing ${shown} of ${result.count} recipes`
  loadMoreButton.classList.toggle('load-more--show', next !== null)
  if (empty) {
    const hint = result.source === 'sample' ? ' Try "carrot", "chicken" or "vegetarian".' : ''
    resultContainer.append(element('p', 'message', `Sorry, no results.${hint}`))
  } else {
    resultContainer.append(...result.recipes.map(card))
  }
}

async function run(page) {
  const thisSearch = ++latestSearch
  loadMoreButton.disabled = true
  const result = await search(query, page)
  if (thisSearch !== latestSearch) return
  loadMoreButton.disabled = false
  show(result, page === null)
}

byId('searchForm').addEventListener('submit', (event) => {
  event.preventDefault()
  query = searchInput.value.trim()
  run(null)
})

loadMoreButton.addEventListener('click', () => run(next))
