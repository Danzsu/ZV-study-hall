import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'
import react from '@astrojs/react'
import remarkMath from 'remark-math'
import remarkGfm from 'remark-gfm'
import rehypeKatex from 'rehype-katex'
import rehypeTerms from './src/lib/rehype-terms.mjs'
import rehypeNoteLayout from './src/lib/rehype-note-layout.mjs'

// SITE_BASE is "/ZV-study-hall/" on GitHub Pages and "/" on Vercel or locally.
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://danzsu.github.io',
  base: process.env.SITE_BASE ?? '/',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [react(), mdx()],
  markdown: {
    remarkPlugins: [remarkGfm, remarkMath],
    rehypePlugins: [rehypeKatex, rehypeTerms, rehypeNoteLayout],
    syntaxHighlight: 'shiki',
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } },
  },
})
