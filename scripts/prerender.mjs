/**
 * After `vite build`, writes a real HTML file for every page of the site (/, /art, /development,
 * /design and each project) so search engines and AI tools that do not run JavaScript can read
 * the titles, descriptions and project text straight away.
 *
 * Nothing visible changes: the text sits inside #root, visually hidden, and React replaces it the
 * moment the app mounts, exactly as it replaced the empty #root before. Each page also gets its
 * own <title>, description, canonical link and link-preview tags, plus sitemap.xml, robots.txt
 * and llms.txt.
 *
 * Pages are written as /art.html, /expertise/art-toybox.html and so on; vercel.json's cleanUrls
 * serves them at /art and /expertise/art-toybox, and any other address still falls back to the app.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
const SITE = 'https://www.mirve.dev'

const load = async (file) => (await runnerImport(path.join(ROOT, file))).module
const { PORTFOLIO_PROJECTS, getCategoryGridProjects, getDevSuiteShowcaseProjects, getArtSuiteProjects, isProjectOpenable } =
  await load('src/data/portfolioProjects.ts')
const { routeToPath, EXPERTISE_TAB_ORDER } = await load('src/lib/pageNavigation.ts')
const { CONTACT_EMAIL, SOCIAL_LINKS } = await load('src/components/Footer/constants.ts')

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// titles stay as the site shows them
const tidy = (s) => s

const PERSON = 'Mirvé Blvck'
const ROLE = 'Product Engineer & Illustrator'
const INTRO = [
  'Part engineer, part illustrator, entirely curious.',
  'Somewhere between art and engineering.',
  'Making the internet a little less boring. Design, code, and whatever comes next.',
]

const CATEGORY = {
  art: {
    name: 'Art',
    title: 'Art & Illustration',
    blurb: 'Narrative illustrations, portraits, character concepts, children’s book illustrations and animations by MIRVÉ.',
  },
  development: {
    name: 'Development',
    title: 'Development',
    blurb: 'Products, websites and apps designed and built end to end by MIRVÉ.',
  },
  'ui-ux': {
    name: 'Design',
    title: 'UI/UX Design',
    blurb: 'Website and product design work by MIRVÉ: e-commerce, fashion and product interfaces.',
  },
}

const url = (p) => SITE + (p === '/' ? '/' : p)

function projectLink(p) {
  if (p.externalUrl) return p.externalUrl
  if (isProjectOpenable(p)) return routeToPath({ type: 'project', projectId: p.id })
  return null
}

function projectItem(p, heading = 'h3') {
  const link = projectLink(p)
  const name = esc(tidy(p.title))
  const title = link ? `<a href="${esc(link)}">${name}</a>` : name
  return [
    `<li><${heading}>${title}</${heading}>`,
    `<p>${esc(tidy(p.subtitle))}</p>`,
    p.titleMark ? `<p>${esc(p.titleMark)}</p>` : '',
    p.description ? `<p>${esc(p.description)}</p>` : '',
    p.techStack?.length ? `<p>Built with: ${esc(p.techStack.join(', '))}</p>` : '',
    `</li>`,
  ].join('')
}

function childrenOf(p) {
  if (p.detailType === 'dev-suite') return getDevSuiteShowcaseProjects(p.id)
  if (p.detailType === 'art-suite') return getArtSuiteProjects(p.id)
  return []
}

function categorySection(cat, heading = 'h2') {
  const c = CATEGORY[cat]
  const sub = heading === 'h1' ? 'h2' : 'h3'
  const items = getCategoryGridProjects(cat).map((p) => projectItem(p, sub)).join('')
  return `<section><${heading}><a href="${routeToPath({ type: 'expertise', category: cat })}">${esc(c.title)}</a></${heading}><p>${esc(c.blurb)}</p><ul>${items}</ul></section>`
}

const nav = () =>
  `<nav><a href="/">MIRVÉ</a> · ${EXPERTISE_TAB_ORDER.map(
    (cat) => `<a href="${routeToPath({ type: 'expertise', category: cat })}">${CATEGORY[cat].name}</a>`,
  ).join(' · ')}</nav>`

const contact = () =>
  `<footer><h2>Contact</h2><p><a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></p><ul>${SOCIAL_LINKS.map(
    (l) => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`,
  ).join('')}</ul></footer>`

const founder = () =>
  `<section><h2>Founder of <a href="https://mable.cc">MABLE Studio</a></h2><p>Design x code studio. Now booking Q1/Q2 projects.</p></section>`

/** Every page: path, title, description, body. */
const pages = []

pages.push({
  path: '/',
  title: 'MIRVÉ — Product Engineer & Illustrator',
  description: `MIRVÉ (${PERSON}). ${ROLE}. Portfolio of digital products, UI/UX design, and illustration.`,
  body: `<header>${nav()}<h1>MIRVÉ Portfolio</h1><p>${ROLE}</p>${INTRO.map((t) => `<p>${esc(t)}</p>`).join('')}</header><main>${EXPERTISE_TAB_ORDER.map((c) => categorySection(c)).join('')}${founder()}</main>${contact()}`,
})

for (const cat of EXPERTISE_TAB_ORDER) {
  const c = CATEGORY[cat]
  pages.push({
    path: routeToPath({ type: 'expertise', category: cat }),
    title: `${c.title} — MIRVÉ`,
    description: c.blurb,
    body: `<header>${nav()}</header><main>${categorySection(cat, 'h1')}</main>${contact()}`,
  })
}

for (const p of PORTFOLIO_PROJECTS) {
  if (!isProjectOpenable(p)) continue
  const c = CATEGORY[p.category]
  const name = tidy(p.title)
  const parent = p.parentSuiteId ? PORTFOLIO_PROJECTS.find((x) => x.id === p.parentSuiteId) : null
  const kids = childrenOf(p)
  const description =
    p.description ?? `${name}: ${tidy(p.subtitle)}. ${c.title} project by MIRVÉ (${PERSON}), ${ROLE}.`
  pages.push({
    path: routeToPath({ type: 'project', projectId: p.id }),
    title: `${name} — ${tidy(p.subtitle)} — MIRVÉ`,
    description,
    body: [
      `<header>${nav()}</header><main><article>`,
      `<p><a href="${routeToPath({ type: 'expertise', category: p.category })}">${esc(c.title)}</a>`,
      parent ? ` / <a href="${esc(projectLink(parent) ?? '/')}">${esc(tidy(parent.title))}</a>` : '',
      `</p><h1>${esc(name)}</h1><p>${esc(tidy(p.subtitle))}</p>`,
      p.titleMark ? `<p>${esc(p.titleMark)}</p>` : '',
      `<p>${esc(description)}</p>`,
      p.techStack?.length ? `<p>Built with: ${esc(p.techStack.join(', '))}</p>` : '',
      kids.length ? `<h2>Inside ${esc(name)}</h2><ul>${kids.map((k) => projectItem(k)).join('')}</ul>` : '',
      `</article></main>${contact()}`,
    ].join(''),
  })
}

// ---------------------------------------------------------------- write the files

const template = await readFile(path.join(DIST, 'index.html'), 'utf8')

// one stays the same on every page; a missing match means the template changed, so stop loudly
function swap(html, pattern, value, label) {
  const found = typeof pattern === 'string' ? html.includes(pattern) : pattern.test(html)
  if (!found) throw new Error(`prerender: could not find ${label} in dist/index.html`)
  // a function keeps any "$" in the text from being read as a replacement pattern
  return html.replace(pattern, (_, a = '', b = '') =>
    typeof pattern === 'string' || !/\$1/.test(value) ? value : value.replace('$1', a).replace('$2', b),
  )
}

const HIDDEN =
  'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0'

const sameAs = SOCIAL_LINKS.map((l) => l.href)
const personLd = {
  '@type': 'Person',
  name: PERSON,
  alternateName: 'MIRVÉ',
  jobTitle: ROLE,
  url: SITE + '/',
  email: `mailto:${CONTACT_EMAIL}`,
  sameAs,
}

for (const page of pages) {
  const full = url(page.path)
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      personLd,
      { '@type': 'WebPage', name: page.title, description: page.description, url: full },
    ],
  }
  let html = template
  html = swap(html, /<title>[^<]*<\/title>/, `<title>${esc(page.title)}</title>`, '<title>')
  html = swap(html, /(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${esc(page.description)}$2`, 'description')
  html = swap(html, /(<link rel="canonical" href=")[^"]*(")/, `$1${full}$2`, 'canonical')
  html = swap(html, /(<meta property="og:title" content=")[^"]*(")/, `$1${esc(page.title)}$2`, 'og:title')
  html = swap(html, /(<meta\s+property="og:description"\s+content=")[^"]*(")/, `$1${esc(page.description)}$2`, 'og:description')
  html = swap(html, /(<meta property="og:url" content=")[^"]*(")/, `$1${full}$2`, 'og:url')
  html = swap(html, /(<meta name="twitter:title" content=")[^"]*(")/, `$1${esc(page.title)}$2`, 'twitter:title')
  html = swap(html, /(<meta\s+name="twitter:description"\s+content=")[^"]*(")/, `$1${esc(page.description)}$2`, 'twitter:description')
  html = swap(
    html,
    '</head>',
    `  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n  </head>`,
    '</head>',
  )
  html = swap(html, /<div id="root"><\/div>/, `<div id="root"><div data-prerender style="${HIDDEN}">${page.body}</div></div>`, '#root')

  const out = page.path === '/' ? path.join(DIST, 'index.html') : path.join(DIST, `${page.path.slice(1)}.html`)
  await mkdir(path.dirname(out), { recursive: true })
  await writeFile(out, html)
}

// ---------------------------------------------------------------- sitemap, robots, llms.txt

const today = new Date().toISOString().slice(0, 10)
await writeFile(
  path.join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
    .map((p) => `  <url><loc>${url(p.path)}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`,
)

await writeFile(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)

const llmsProject = (p) => {
  const l = projectLink(p)
  const name = l ? `[${p.title}](${l.startsWith('http') ? l : SITE + l})` : p.title
  return `- ${name}: ${p.subtitle}${p.description ? `. ${p.description}` : ''}`
}

await writeFile(
  path.join(DIST, 'llms.txt'),
  [
    `# MIRVÉ`,
    ``,
    `> Portfolio of ${PERSON} (MIRVÉ), ${ROLE}. ${INTRO.join(' ')}`,
    ``,
    ...EXPERTISE_TAB_ORDER.flatMap((cat) => [
      `## ${CATEGORY[cat].title}`,
      ``,
      `${CATEGORY[cat].blurb} Page: ${SITE}${routeToPath({ type: 'expertise', category: cat })}`,
      ``,
      ...getCategoryGridProjects(cat).flatMap((p) => [
        llmsProject(p),
        ...childrenOf(p).map((k) => `  ${llmsProject(k)}`),
      ]),
      ``,
    ]),
    `## Studio`,
    ``,
    `- [MABLE Studio](https://mable.cc): founder. A design x code studio, now booking Q1/Q2 projects.`,
    ``,
    `## Contact`,
    ``,
    `- Email: ${CONTACT_EMAIL}`,
    ...SOCIAL_LINKS.map((l) => `- [${l.label}](${l.href})`),
    ``,
  ].join('\n'),
)

console.log(`prerender: wrote ${pages.length} pages, sitemap.xml, robots.txt, llms.txt`)
