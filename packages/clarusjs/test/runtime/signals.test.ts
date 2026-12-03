import { expect, test } from 'vitest'
import { derived, effect, state } from '../../src/runtime/signals.ts'

test('effect re-runs once per set', () => {
  const s = state(1)
  let runs = 0
  effect(() => { s.get(); runs++ })
  s.set(2)
  expect(runs).toBe(2)
})

test('setting an equal value notifies nobody', () => {
  const s = state(1)
  let runs = 0
  effect(() => { s.get(); runs++ })
  s.set(2)
  s.set(2)
  expect(runs).toBe(2)
})

test('derived follows its source', () => {
  const s = state(1)
  const d = derived(() => s.get() * 2)
  s.set(5)
  expect(d.get()).toBe(10)
})

test('effect reading a derived re-runs when the base changes', () => {
  const s = state(1)
  const d = derived(() => s.get() * 2)
  const seen: number[] = []
  effect(() => { seen.push(d.get()) })
  s.set(3)
  expect(seen).toEqual([2, 6])
})

test('disposed effect stops re-running', () => {
  const s = state(1)
  let runs = 0
  const stop = effect(() => { s.get(); runs++ })
  stop()
  s.set(9)
  expect(runs).toBe(1)
})

test('dependencies are dynamic', () => {
  const flag = state(true)
  const a = state(0)
  let runs = 0
  effect(() => { runs++; if (flag.get()) a.get() })
  flag.set(false)
  const before = runs
  a.set(1)
  expect(runs).toBe(before)
})

test('scope() disposes every effect and cleanup created inside it', async () => {
  const { scope, onDispose } = await import('../../src/runtime/signals.ts')
  const s = state(0)
  let runs = 0
  let cleaned = 0
  const dispose = scope(() => {
    effect(() => { s.get(); runs++ })
    onDispose(() => cleaned++)
  })
  s.set(1)
  expect(runs).toBe(2)
  dispose()
  s.set(2)
  expect(runs).toBe(2)
  expect(cleaned).toBe(1)
})

test('nested scopes are disposed with their parent', async () => {
  const { scope } = await import('../../src/runtime/signals.ts')
  const s = state(0)
  let inner = 0
  const dispose = scope(() => { scope(() => { effect(() => { s.get(); inner++ }) }) })
  dispose()
  s.set(1)
  expect(inner).toBe(1)
})

test('untrack() reads without subscribing', async () => {
  const { untrack } = await import('../../src/runtime/signals.ts')
  const a = state(0)
  const b = state(0)
  let runs = 0
  effect(() => { a.get(); untrack(() => b.get()); runs++ })
  b.set(1)
  expect(runs).toBe(1)
  a.set(1)
  expect(runs).toBe(2)
})

test('#720: an effect\'s returned cleanup runs before each re-run and when it stops, untracked', () => {
  const n = state(1)
  const other = state(0)
  const log: string[] = []
  const stop = effect(() => {
    const v = n.get()
    log.push(`run ${v}`)
    return () => { log.push(`clean ${v}`); other.get() } // reads in a cleanup don't subscribe the effect
  })
  n.set(2)
  expect(log).toEqual(['run 1', 'clean 1', 'run 2'])
  other.set(1) // not a dependency: nothing happens
  expect(log).toEqual(['run 1', 'clean 1', 'run 2'])
  stop()
  expect(log).toEqual(['run 1', 'clean 1', 'run 2', 'clean 2'])
  n.set(3) // stopped
  expect(log).toHaveLength(4)
})

test('#720: an effect that returns nothing (or a non-function) is as before', () => {
  const n = state(1)
  const seen: number[] = []
  const stop = effect(() => { seen.push(n.get()) })
  n.set(2)
  stop()
  expect(seen).toEqual([1, 2])
})
