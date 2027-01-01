# Edamam recipe search

A General Assembly project: a recipe search page, first built on the Edamam recipe API. It now runs on sample
recipes, because Edamam's recipe API no longer has a free plan.

```bash
npm ci
npm run dev
npm test
npm run build     # static site in dist/
```

## Deploying
Pushing to `master` runs `.github/workflows/deploy.yml`, which tests, builds and publishes to GitHub Pages at
https://mikalmorello.github.io/GeneralAssem-Edama-Feeds/. The repo's Pages source must be set to **GitHub Actions**.

## Sample or live data
One switch chooses: `LIVE_DATA_URL` in `public/data-mode.js`.

- **Empty (now):** the 21 recipes in `src/sample-recipes.js`, with the Beta tag and a "Beta mode: mock data" banner.
- **An address:** recipes come from there, and the Beta tag and banner go away. If it fails or takes over 8 seconds, the page switches to the samples and says so.

### What live data would take
Checked December 2026.

1. **A paid Edamam plan.** [Enterprise Basic](https://developer.edamam.com/edamam-recipe-api) is $9 a month with a 10-day
   trial. The API version this project first used is retired.
2. **A small backend to hold the key.** Anything built into a Pages site is public, so the page must not call Edamam
   directly. The backend takes `?q=`, adds the id and key, calls Edamam's Recipe Search API v2, and returns its answer. It must:
   - allow requests from the site's address (CORS)
   - rewrite `_links.next.href` to its own address, without the key; the page ignores links to anywhere else
   - limit how often it can be called, so nobody can run up usage
3. **Edamam's rules.** Their attribution image and link must be shown on the page, and caching is restricted. The page has
   no attribution yet; add it before turning live data on.

The live path has been tested with a stand-in API, not with Edamam.

## Going back
The branch `pre-ai` holds the original version. Leave it untouched.

## Outside services
Google Fonts supplies the title font; without it the page uses a system font. Nothing else is called with sample data.
