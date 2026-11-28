const assert = require('assert')
const {
  fitValueLayout,
  BASE_FONT_RPX,
  MIN_FONT_RPX,
  MAX_LINES,
} = require('./text_overflow')

assert.deepStrictEqual(fitValueLayout(80, 100), { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX })
assert.deepStrictEqual(fitValueLayout(100, 100), { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX })
assert.deepStrictEqual(fitValueLayout(160, 100), { lines: 2, scale: 1, fontRpx: BASE_FONT_RPX })
assert.deepStrictEqual(fitValueLayout(200, 100), { lines: 2, scale: 1, fontRpx: BASE_FONT_RPX })

const tight = fitValueLayout(300, 100)
assert.strictEqual(tight.lines, MAX_LINES)
assert.strictEqual(tight.scale, MIN_FONT_RPX / BASE_FONT_RPX)
assert.strictEqual(tight.fontRpx, MIN_FONT_RPX)

const extreme = fitValueLayout(1000, 100)
assert.strictEqual(extreme.lines, MAX_LINES)
assert.strictEqual(extreme.scale, MIN_FONT_RPX / BASE_FONT_RPX)
assert.strictEqual(extreme.fontRpx, MIN_FONT_RPX)

assert.deepStrictEqual(fitValueLayout(undefined, 100), { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX })
assert.deepStrictEqual(fitValueLayout(100, null), { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX })
assert.deepStrictEqual(fitValueLayout(0, 100), { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX })
assert.deepStrictEqual(fitValueLayout(100, 0), { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX })

const custom = fitValueLayout(500, 100, { maxLines: 3, minScale: 0.5 })
assert.strictEqual(custom.lines, 3)
assert.strictEqual(custom.scale, 0.6)
assert.strictEqual(custom.fontRpx, Math.round(BASE_FONT_RPX * 0.6))

console.log('text_overflow.test.js ok')
