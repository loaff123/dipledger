// Independent oracle. Tag each observation by its nearest cycle, drop all
// samples from one or two visits, and refit the constant and two levels from scratch.
import assert from 'node:assert/strict'
import { trial } from '../engine.mjs'

const tolerance = 1e-7
const seed = 0xd170ac1e
let state = seed
function uniform() {
  state = (1664525 * state + 1013904223) >>> 0
  return state / 4294967296
}

function mean(y) {
  return y.reduce((s, v) => s + v, 0) / y.length
}
function residuals(y, level) {
  return y.reduce((s, v) => s + (v - level) ** 2, 0)
}
function refit(inside, outside) {
  if (!inside.length || !outside.length) return 0
  const low = mean(inside), high = mean(outside)
  if (low >= high) return 0
  const all = inside.concat(outside)
  const constant = residuals(all, mean(all))
  const fitted = residuals(inside, low) + residuals(outside, high)
  return Math.sqrt(Math.max(0, constant - fitted))
}
function reference(rows, period, epoch, duration) {
  const visits = new Map(), outside = []
  for (const [time, value] of rows) {
    const center = epoch + Math.round((time - epoch) / period) * period
    if (time >= center - duration / 2 && time < center + duration / 2) {
      if (!visits.has(center)) visits.set(center, [])
      visits.get(center).push(value)
    } else outside.push(value)
  }
  const groups = [...visits.values()]
  const events = [...visits].map(([center, values], i) => ({
    center, n: values.length,
    after: refit(groups.filter((_, j) => j !== i).flat(), outside)
  }))
  const ordinary = refit(groups.flat(), outside)
  const robust = events.length < 3 ? 0 : Math.min(...events.map(e => e.after))
  let pair = groups.length < 4 ? 0 : Infinity
  let pairCount = 0
  if (groups.length >= 4) {
    for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        const keep = groups.filter((_, k) => k !== i && k !== j).flat()
        pair = Math.min(pair, refit(keep, outside))
        pairCount++
      }
    }
  }
  return { ordinary, robust, pair, pairCount, events }
}

let maxError = 0, removals = 0, pairCount = 0
function check(actual, expected) {
  function close(x, y, name) {
    const delta = Math.abs(x - y)
    assert.ok(Number.isFinite(x) && delta <= tolerance, name + ': ' + x + ' vs ' + y)
    maxError = Math.max(maxError, delta)
  }
  close(actual.ordinary, expected.ordinary, 'ordinary')
  close(actual.robust, expected.robust, 'robust')
  close(actual.pair, expected.pair, 'pair')
  assert.equal(actual.events.length, expected.events.length, 'observed visits')
  expected.events.forEach(({ center, n, after }, i) => {
    const visit = actual.events[i]
    assert.equal(visit.n, n, 'visit count')
    close(visit.center, center, 'center')
    close(visit.after, after, 'after')
  })
}

// Left edges count, right edges do not. There are no observations at day 5.
// The two samples around day 3 must disappear together in the deletion refit.
const box = [2, 3, 1 / 8]
const repeated = [[0, 0], [15 / 16, -4], [17 / 16, 0], [2, 0],
  [3, -4], [3 + 1 / 32, -4], [4, 0], [7, -4], [8, 0]]
const strong = reference(repeated, ...box)
check(strong, {
  ordinary: 4 * Math.sqrt(20 / 9), robust: 4 * Math.sqrt(10 / 7), pair: 0,
  events: [1, 3, 7].map(center => ({
    center, n: center === 3 ? 2 : 1,
    after: center === 3 ? 4 * Math.sqrt(10 / 7) : 4 * Math.sqrt(15 / 8)
  }))
})
const artifact = repeated.map(([t, y]) => [t, Math.abs(t - 3) < 1 / 16 ? y * 20 : 0])
const isolated = reference(artifact, ...box)
assert.ok(isolated.ordinary > 0)
assert.equal(isolated.robust, 0)
// A fabricated result that removes one sample instead of the full visit
// incorrectly preserves the isolated signal. The oracle must reject it.
const broken = structuredClone(isolated)
broken.events[1].after = refit([-80, 0, 0], [0, 0, 0, 0, 0])
assert.throws(() => check(broken, isolated), /after/)
assert.throws(() => check({ ...isolated, robust: isolated.ordinary }, isolated), /robust/)

// Two bad visits survive single deletion. Removing both leaves only flat data.
const four = [...repeated, [9, -4]]
const double = four.map(([t, y]) => [t, (Math.abs(t - 3) < 1 / 16 || t === 9) ? y * 20 : 0])
const contaminated = reference(double, ...box)
assert.ok(contaminated.robust > 0)
assert.equal(contaminated.pair, 0)
assert.throws(() => check({ ...contaminated, pair: contaminated.robust }, contaminated), /pair/)
const clean = reference(four, ...box)
assert.equal(clean.pairCount, 6)
assert.ok(Math.abs(clean.pair - 4 * Math.sqrt(10 / 7)) < tolerance)
assert.throws(() => check({ ...clean, pair: 0 }, clean), /pair/)

const cases = [
  repeated, artifact, four, double,
  repeated.map(([x, y]) => [x, -y]), // brightening
  repeated.map(([x]) => [x, 0]), // flat
  repeated.filter(([, y]) => y === 0), // empty box
  repeated.filter(([, y]) => y < 0), // empty background
  repeated.filter(([x]) => x < 2.5), // one visit
  repeated.filter(([x]) => x < 6), // two visits
  repeated.map(([x, y]) => [x, y + 17]) // offset invariance
]
for (const rows of cases) check(trial(rows, ...box), reference(rows, ...box))

const random = 800
let eligible = 0
for (let i = 0; i < random; i++) {
  const period = 1.5 + 4 * uniform()
  const duration = (1 + 4 * uniform()) / 24
  const epoch = 0.5 + 18 * uniform()
  const rows = Array.from({ length: 24 + Math.floor(92 * uniform()) }, () => {
    const x = 20 * uniform()
    return [x, 10 * uniform() - 5]
  })
  // Inject off-centre visits, varying the number of cadences per visit.
  if (i % 2 === 0) {
    for (let k = -13; k <= 13; k++) {
      const center = epoch + k * period
      if (center <= 0.2 || center >= 19.8 || uniform() < 0.1) continue
      const n = 1 + Math.floor(5 * uniform())
      for (let j = 0; j < n; j++) {
        rows.push([center + (uniform() - 0.5) * duration, -1 - 10 * uniform()])
      }
    }
  }
  rows.sort((a, b) => a[0] - b[0])
  const args = [rows, period, epoch, duration]
  const expected = reference(...args)
  if (expected.robust > 0) eligible++
  removals += expected.events.length
  pairCount += expected.pairCount
  try {
    check(trial(...args), expected)
  } catch (e) {
    console.error(JSON.stringify({ seed, i, args }))
    throw e
  }
}
assert.ok(eligible > 300, 'too few nonzero deletion scores')
console.log(JSON.stringify({ seed, random, eligible, removals, pairCount, fixtures: cases.length,
  rejectedMutants: 4, maxError, tolerance }))
