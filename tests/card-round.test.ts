import assert from 'node:assert/strict'
import { test } from 'node:test'
import { knownCount, parseProgress, pickRound, ROUND_SIZE, type Progress } from '../src/lib/card-round.ts'

const deck = (count: number, freq: (i: number) => number = () => 5) =>
  Array.from({ length: count }, (_, i) => ({ id: `c${i}`, freq: freq(i) }))
const range = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => `c${from + i}`)

test('a round never exceeds its size and never repeats a card', () => {
  const round = pickRound(deck(96), {})
  assert.equal(round.length, ROUND_SIZE)
  assert.equal(new Set(round).size, ROUND_SIZE)
})

test('a small deck is played whole', () => {
  assert.deepEqual(pickRound(deck(5), {}).sort(), range(0, 5))
})

test('unseen cards come by exam frequency', () => {
  const round = pickRound(deck(30, i => (i < ROUND_SIZE ? 9 : 2)), {})
  assert.deepEqual(new Set(round), new Set(range(0, ROUND_SIZE)))
})

test('not-yet-known cards precede unseen ones, even rare against frequent', () => {
  const progress: Progress = { c29: { known: false, at: 1 } }
  assert.ok(pickRound(deck(30, i => (i === 29 ? 0 : 9)), progress).includes('c29'))
})

test('known cards fill up the round, longest unseen first', () => {
  const progress: Progress = Object.fromEntries(range(0, 20).map((id, i) => [id, { known: true, at: 100 - i }]))
  const round = new Set(pickRound(deck(30), progress))
  for (const id of range(20, 30)) assert.ok(round.has(id), `unseen ${id}`)
  for (const id of range(12, 20)) assert.ok(round.has(id), `oldest ${id}`)
})

test('damaged saves are ignored entry by entry', () => {
  assert.deepEqual(parseProgress(null), {})
  assert.deepEqual(parseProgress('{oops'), {})
  assert.deepEqual(parseProgress('[1]'), {})
  assert.deepEqual(parseProgress('{"a":{"known":true,"at":3},"b":null,"c":{"known":"yes","at":1},"d":{"known":true}}'), { a: { known: true, at: 3 } })
})

test('cards that no longer exist do not count as known', () => {
  assert.equal(knownCount(['c0', 'c1'], { c0: { known: true, at: 1 }, c1: { known: false, at: 1 }, gone: { known: true, at: 1 } }), 1)
})
