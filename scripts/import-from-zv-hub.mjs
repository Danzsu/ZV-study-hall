// One-time import of the ZV Hub notes into this static site.
// After the import, src/content, src/data, src/zv and public/media are edited here, not in zv-hub.
// Usage: node scripts/import-from-zv-hub.mjs [path-to-zv-hub]
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { parse } from 'yaml'
import { termId } from '../src/lib/term-id.mjs'

const hub = resolve(process.argv[2] ?? 'C:/Users/Felhasználó/Desktop/ZV oldal/study-hall/zv-hub')
const content = join(hub, 'content')
const out = resolve('.')

// Subject pages of this site, each built from one or more zv-hub subjects.
// `topics` lists [zvChapterSlug | [slugs to merge], title override] in reading order;
// `intro` chapters render on the subject's intro page, `glossaryAppendix` below the generated glossary.
const SUBJECTS = [
  {
    slug: 'adatbazisok', title: 'Adatbázisok', art: 'db',
    blurb: 'Adatmodell, relációk, normálformák, SQL és tranzakciók – a ZV-témák kidolgozva.',
    sources: [{ root: 'local-notes', id: 'adatbazisok' }],
  },
  {
    slug: 'szoftvertechnikak', title: 'Szoftvertechnikák', art: 'tech',
    blurb: '.NET, C#, többszálúság, architektúrák és a vizsgázó tervezési minták.',
    sources: [{ root: 'local-notes', id: 'szoftvertechnikak' }],
  },
  {
    slug: 'szoftvertechnologia', title: 'Szoftvertechnológia', art: 'st',
    blurb: 'Folyamatmodellek, követelmények, UML, tesztelés és menedzsment, megoldott feladatokkal.',
    sources: [{ root: 'local-notes', id: 'szoftvertechnologia' }],
  },
  {
    slug: 'algoritmuselmelet', title: 'Algel + BSZ2', art: 'alg',
    blurb: 'Matematikai alapoktól a gráfalgoritmusokon át a bonyolultságelméletig, léptethető példákkal.',
    sources: [{ root: 'subjects', id: 'bsz2' }, { root: 'local-notes', id: 'algel-jegyzet' }],
    intro: ['attekintes'],
    topics: [
      ['algel-alapok', 'Matematikai alapok (BSZ2)'],
      ['grafok', 'Gráfelmélet (BSZ2)'],
      ['nagysagrendek', 'Függvények nagyságrendje'],
      ['kereses', 'Keresés és rendezés'],
      ['adatszerkezetek', 'Adatszerkezetek'],
      ['grafalgoritmusok', 'Gráfalgoritmusok'],
      ['dinamikus-programozas', 'Dinamikus programozás'],
      ['bonyolultsagelmelet', 'Bonyolultságelmélet'],
      [['osszehasonlitas', 'keplettar'], 'Összehasonlító táblázatok és képlettár'],
    ],
    glossaryAppendix: ['definiciotar'],
  },
]

// Lab components: MDX tag → module under src/zv/components (from zv-hub's lesson-labs.tsx).
const labModules = Object.fromEntries([...readFileSync(join(hub, 'components/lesson-labs.tsx'), 'utf8')
  .matchAll(/export const (\w+) = .*?import\('\.\/([\w-]+)'\)\.then\(module => withLabReadiness\(module\.(\w+)\)\)/g)]
  .map(([, tag, file, exported]) => [tag, { file, exported }]))
labModules.DatabasePractice = { file: 'database-practice', exported: 'DatabasePractice' }
labModules.DijkstraLab = { file: 'graph-algorithm-lab', exported: 'GraphAlgorithmLab', props: 'algorithm="dijkstra"' }
const usedLabFiles = new Set()

const readYaml = path => parse(readFileSync(path, 'utf8'))
const manifestPath = ({ root, id }) => root === 'local-notes'
  ? join(content, 'local-notes/subjects', id, 'subject.yaml')
  : join(content, 'subjects', id, 'subject.yaml')

const assetRegistry = [
  ...readYaml(join(content, 'assets.yaml')).assets.map(a => ({ ...a, file: a.demoFile && join(hub, 'fixtures/media', a.demoFile) })),
  ...readYaml(join(content, 'local-notes/assets.yaml')).assets.map(a => ({ ...a, file: a.localPreviewFile && join(content, 'local-notes/media', a.localPreviewFile) })),
]
const interactives = Object.fromEntries(readdirSync(join(content, 'interactives'))
  .map(f => JSON.parse(readFileSync(join(content, 'interactives', f), 'utf8'))).map(c => [c.id, c]))

function splitFrontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text)
  return match ? { data: parse(match[1]) ?? {}, body: text.slice(match[0].length) } : { data: {}, body: text }
}

// Outside fenced code blocks only.
function mapOutsideFences(body, fn) {
  return body.split(/(^```[\s\S]*?^```[ \t]*$)/m).map((part, i) => (i % 2 ? part : fn(part))).join('')
}

const demoteHeadings = body => mapOutsideFences(body, text => text.replace(/^(#{2,5}) /gm, '#$1 '))

function transformBody(body, usedAssets, usedLabs) {
  body = body.replace(/^[ \t]*<Quiz\b[^>]*\/>[ \t]*\r?\n?/gm, '')
  // Diagram's fenced mermaid child becomes a string prop: Astro would syntax-highlight it otherwise.
  body = body.replace(/<Diagram\b([^>]*)>\s*```mermaid\r?\n([\s\S]*?)```\s*<\/Diagram>/g,
    (_, attrs, code) => `<Diagram${attrs.replace(/\s+$/, '')} code={${JSON.stringify(code.replace(/\r\n/g, '\n').trimEnd())}} />`)
  body = body.replace(/<CriticalPathLab\s+specification="(\d+)"\s+rules="(\d+)"\s+adapter="(\d+)"\s+integration="(\d+)"\s*\/>/g,
    (_, specification, rules, adapter, integration) =>
      `<CriticalPathLab durations={${JSON.stringify({ specification: +specification, rules: +rules, adapter: +adapter, integration: +integration })}} />`)
  body = body.replace(/<Interactive\b[^>]*\bconfigId="([^"]+)"[^>]*\/>/g, (_, id) => {
    const c = interactives[id]
    usedLabs.add('BinarySearch')
    return c ? `<BinarySearch client:visible values={${JSON.stringify(c.values)}} target={${c.target}} allowTargetChange={${Boolean(c.allowTargetChange)}} />` : ''
  })
  for (const tag of Object.keys(labModules)) {
    body = body.replace(new RegExp(`<${tag}\\b(?![^>]*client:)`, 'g'), () => {
      usedLabs.add(tag)
      const lab = labModules[tag]
      return lab.props ? `<${tag} client:visible ${lab.props}` : `<${tag} client:visible`
    })
  }
  for (const [, ids] of body.matchAll(/assetIds?="([^"]+)"/g)) ids.split(',').forEach(id => usedAssets.add(id.trim()))
  return body
}

function labImports(usedLabs) {
  return [...usedLabs].map(tag => {
    const lab = tag === 'BinarySearch' ? { file: 'sequence-labs', exported: 'BinarySearch' } : labModules[tag]
    usedLabFiles.add(lab.file)
    const name = lab.exported === tag ? tag : `${lab.exported} as ${tag}`
    return `import { ${name} } from '@/components/${lab.file}'`
  }).join('\n')
}

const lessonIndex = {}
const subjectIndex = []
const allAssets = new Set()

for (const target of [`src/content`, `src/data`]) rmSync(join(out, target), { recursive: true, force: true })

for (const subject of SUBJECTS) {
  const chapters = new Map()
  const sources = []
  for (const source of subject.sources) {
    const manifest = readYaml(manifestPath(source))
    for (const chapter of manifest.chapters) chapters.set(chapter.slug, { ...chapter, subjectSlug: manifest.slug })
    const sourceFile = join(content, source.root === 'local-notes' ? 'local-notes/sources' : 'sources', `${source.id}.yaml`)
    if (existsSync(sourceFile)) sources.push(...readYaml(sourceFile).sources.map(({ id, title, author, url }) => ({ id, title, author, url })))
  }

  const plan = subject.topics ?? [...chapters.keys()].map(slug => [slug])
  const topics = []
  const glossary = []
  const dir = join(out, 'src/content', subject.slug)
  mkdirSync(dir, { recursive: true })

  function renderChapters(slugs, slugForLinks) {
    const parts = []
    const objectives = []
    const usedLabs = new Set()
    const lessons = slugs.flatMap(slug => chapters.get(slug).lessons.map(lesson => ({ ...lesson, chapter: slug })))
    for (const lesson of lessons) {
      const { data, body } = splitFrontmatter(readFileSync(join(content, lesson.path), 'utf8'))
      objectives.push(...(data.objectives ?? []))
      const usedAssets = new Set()
      let text = transformBody(body, usedAssets, usedLabs)
      usedAssets.forEach(id => allAssets.add(id))
      if (lessons.length > 1) text = `## ${data.title ?? lesson.slug}\n\n${demoteHeadings(text)}`
      parts.push(text.trim())
      lessonIndex[lesson.id] = { subject: subject.slug, topic: slugForLinks }
    }
    return { body: parts.join('\n\n'), objectives: [...new Set(objectives)].slice(0, 5), usedLabs }
  }

  function writeMdx(file, frontmatter, rendered) {
    const imports = labImports(rendered.usedLabs)
    const fm = Object.entries(frontmatter).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n')
    writeFileSync(join(dir, file), `---\n${fm}\n---\n${imports ? `\n${imports}\n` : ''}\n${rendered.body}\n`)
  }

  if (subject.intro) {
    const rendered = renderChapters(subject.intro, 'index')
    writeMdx('_intro.mdx', { title: 'Bevezető', objectives: rendered.objectives }, rendered)
  }

  plan.forEach(([slugOrSlugs, titleOverride], index) => {
    const slugs = [slugOrSlugs].flat()
    const first = chapters.get(slugs[0])
    const slug = slugs.join('-')
    const n = String(index + 1).padStart(2, '0')
    const minutes = slugs.reduce((sum, s) => sum + (chapters.get(s).estimatedMinutes ?? 0), 0)
    const title = titleOverride ?? first.title.replace(/^\d+\.\s*/, '')
    const rendered = renderChapters(slugs, slug)
    writeMdx(`${slug}.mdx`, { title, n, order: index + 1, minutes, objectives: rendered.objectives }, rendered)
    topics.push({ n, slug, title, minutes, labs: rendered.usedLabs.size })
    for (const s of slugs) {
      for (const entry of chapters.get(s).glossary ?? []) {
        glossary.push({ id: termId(entry.term), term: entry.term, definition: entry.definition.trim(),
          topic: slug, n, topicTitle: title, anchor: entry.section?.anchor ?? null })
      }
    }
  })

  if (subject.glossaryAppendix) {
    const rendered = renderChapters(subject.glossaryAppendix, 'fogalomtar')
    writeMdx('_glossary-appendix.mdx', { title: 'Definíciótár' }, rendered)
  }

  // Same term in several chapters: keep the first, remember the others as occurrences.
  const merged = new Map()
  for (const entry of glossary) {
    const known = merged.get(entry.id)
    if (known) known.also.push({ topic: entry.topic, n: entry.n, topicTitle: entry.topicTitle, anchor: entry.anchor })
    else merged.set(entry.id, { ...entry, also: [] })
  }

  const dataDir = join(out, 'src/data', subject.slug)
  mkdirSync(dataDir, { recursive: true })
  writeFileSync(join(dataDir, 'glossary.json'), JSON.stringify([...merged.values()].sort((a, b) => a.term.localeCompare(b.term, 'hu')), null, 1))
  writeFileSync(join(dataDir, 'sources.json'), JSON.stringify(sources, null, 1))
  subjectIndex.push({ slug: subject.slug, title: subject.title, art: subject.art, blurb: subject.blurb,
    hasIntro: Boolean(subject.intro), hasGlossaryAppendix: Boolean(subject.glossaryAppendix), topics })
}

// Media: only what the notes reference.
const mediaDir = join(out, 'public/media')
rmSync(mediaDir, { recursive: true, force: true })
mkdirSync(mediaDir, { recursive: true })
const assets = {}
const missing = []
for (const id of allAssets) {
  const asset = assetRegistry.find(a => a.id === id)
  if (!asset?.file || !existsSync(asset.file)) { missing.push(id); continue }
  const name = asset.file.split(/[\\/]/).pop()
  cpSync(asset.file, join(mediaDir, name))
  assets[id] = { src: `media/${name}`, alt: asset.alt ?? '', mime: asset.mime, width: asset.dimensions?.width, height: asset.dimensions?.height }
}
writeFileSync(join(out, 'src/data/assets.json'), JSON.stringify(assets, null, 1))
writeFileSync(join(out, 'src/data/lessons.json'), JSON.stringify(lessonIndex, null, 1))
writeFileSync(join(out, 'src/data/subjects.json'), JSON.stringify(subjectIndex, null, 1))

// Labs and their transitive local imports (components/ and lib/), keeping zv-hub's folder layout.
const zvOut = join(out, 'src/zv')
rmSync(zvOut, { recursive: true, force: true })
const copied = new Set()
const external = new Set()
function resolveImport(fromFile, spec) {
  const base = spec.startsWith('@/') ? join(hub, spec.slice(2)) : resolve(dirname(fromFile), spec)
  for (const ext of ['', '.tsx', '.ts', '.mjs', '.js', '/index.ts', '/index.tsx']) {
    if (existsSync(base + ext) && !base.endsWith('/') && (ext || /\.\w+$/.test(base))) return base + ext
  }
  return null
}
function copyWithDeps(file) {
  if (copied.has(file)) return
  copied.add(file)
  let text = readFileSync(file, 'utf8')
  text = text.replace(/^import 'server-only'\r?\n/m, '')
  if (file.endsWith('database-practice.tsx')) text = text.replace(`from './lesson-labs'`, `from './database-exercise'`)
  const target = join(zvOut, relative(hub, file))
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, text)
  for (const [, spec] of text.matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)) {
    if (spec.startsWith('.') || spec.startsWith('@/')) {
      const dep = resolveImport(file, spec)
      if (dep) copyWithDeps(dep)
      else external.add(`${spec} (in ${relative(hub, file)})`)
    } else external.add(spec)
  }
}
for (const name of usedLabFiles) copyWithDeps(join(hub, 'components', `${name}.tsx`))

console.log(`subjects: ${subjectIndex.map(s => `${s.slug}(${s.topics.length})`).join(', ')}`)
console.log(`media: ${Object.keys(assets).length} copied, missing: ${missing.join(', ') || 'none'}`)
console.log(`labs: ${usedLabFiles.size} modules, ${copied.size} files copied`)
console.log(`external imports: ${[...external].sort().join(', ')}`)
