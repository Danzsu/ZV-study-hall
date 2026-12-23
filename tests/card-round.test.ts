import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answeredCount, cardKey, cardsIn, DEFAULT_CHOICE, forgetCards, knownCount, parseChoice, parseProgress, pickRound, ROUND_SIZES, type Progress } from '../src/lib/card-round.ts'

const deck = (count: number, freq: (i: number) => number = () => 5) =>
  Array.from({ length: count }, (_, i) => ({ id: `c${i}`, freq: freq(i) }))
const range = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => `c${from + i}`)

test('a round has the chosen size and never repeats a card', () => {
  for (const size of ROUND_SIZES) {
    const round = pickRound(deck(96), {}, size)
    assert.equal(round.length, size)
    assert.equal(new Set(round).size, size)
  }
})

test('a small deck is played whole', () => {
  assert.deepEqual(pickRound(deck(5), {}, 10).sort(), range(0, 5))
})

test('unseen cards come by exam frequency', () => {
  const round = pickRound(deck(30, i => (i < 15 ? 9 : 2)), {}, 15)
  assert.deepEqual(new Set(round), new Set(range(0, 15)))
})

test('not-yet-known cards precede unseen ones, even rare against frequent', () => {
  const progress: Progress = { c29: { known: false, at: 1 } }
  assert.ok(pickRound(deck(30, i => (i === 29 ? 0 : 9)), progress, 10).includes('c29'))
})

test('known cards fill up the round, longest unseen first', () => {
  const progress: Progress = Object.fromEntries(range(0, 20).map((id, i) => [id, { known: true, at: 100 - i }]))
  const round = new Set(pickRound(deck(30), progress, 15))
  for (const id of range(20, 30)) assert.ok(round.has(id), `unseen ${id}`)
  for (const id of range(15, 20)) assert.ok(round.has(id), `oldest ${id}`)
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

test('a reset forgets both known and not-yet-known answers, but only those of the given cards', () => {
  const kept = { 'b/x': { known: true, at: 3 }, 'a/method/x': { known: false, at: 4 } }
  const progress: Progress = { 'a/x': { known: true, at: 1 }, 'a/y': { known: false, at: 2 }, ...kept }
  const ids = ['a/x', 'a/y', 'a/never-seen']
  assert.equal(answeredCount(ids, progress), 2)
  assert.deepEqual(forgetCards(ids, progress), kept)
  assert.equal(answeredCount(ids, forgetCards(ids, progress)), 0)
})

test('theory and task cards never share a round, not even in the mixed deck', () => {
  const card = (deck: string, kind: 'theory' | 'method') => ({ deck, kind })
  const cards = [card('a', 'theory'), card('a', 'method'), card('b', 'theory'), card('b', 'method')]
  assert.deepEqual(cardsIn(cards, 'a', 'theory'), [cards[0]])
  assert.deepEqual(cardsIn(cards, 'mixed', 'method'), [cards[1], cards[3]])
})

test('theory cards keep the key they were saved under, task cards get their own', () => {
  assert.equal(cardKey('adatbazisok', 'theory', 'hash'), 'adatbazisok/hash')
  assert.notEqual(cardKey('adatbazisok', 'method', 'hash'), cardKey('adatbazisok', 'theory', 'hash'))
})

test('the last choice is remembered, a damaged one falls back to the default', () => {
  assert.deepEqual(parseChoice('{"kind":"method","size":20}'), { kind: 'method', size: 20 })
  for (const damaged of [null, '{oops', 'null', '[]', '{"kind":"other","size":20}', '{"kind":"method","size":18}']) {
    assert.deepEqual(parseChoice(damaged), DEFAULT_CHOICE)
  }
})
