const assert = require('assert')
const {
  fitValueLayout,
  BASE_FONT_RPX,
  MIN_FONT_RPX,
  MAX_LINES,
} = require('./text_overflow')

const MIN_SCALE = MIN_FONT_RPX / BASE_FONT_RPX

assert.deepStrictEqual(fitValueLayout(80, 100), { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX })
assert.deepStrictEqual(fitValueLayout(100, 100), { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX })

// 略超一行：先缩字号，仍保持一行
const mild = fitValueLayout(120, 100)
assert.deepStrictEqual(mild, {
  lines: 1,
  scale: 100 / 120,
  fontRpx: Math.round(BASE_FONT_RPX * (100 / 120)),
})

// 单行缩到下限仍放不下：改两行；两行宽度够则不必再缩
assert.deepStrictEqual(fitValueLayout(160, 100), { lines: 2, scale: 1, fontRpx: BASE_FONT_RPX })
assert.deepStrictEqual(fitValueLayout(200, 100), { lines: 2, scale: 1, fontRpx: BASE_FONT_RPX })

// 两行也偏紧：继续缩到下限，后续靠省略号
const tight = fitValueLayout(300, 100)
assert.strictEqual(tight.lines, MAX_LINES)
assert.strictEqual(tight.scale, MIN_SCALE)
assert.strictEqual(tight.fontRpx, MIN_FONT_RPX)

const extreme = fitValueLayout(1000, 100)
assert.strictEqual(extreme.lines, MAX_LINES)
assert.strictEqual(extreme.scale, MIN_SCALE)
assert.strictEqual(extreme.fontRpx, MIN_FONT_RPX)

assert.deepStrictEqual(fitValueLayout(undefined, 100), { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX })
assert.deepStrictEqual(fitValueLayout(100, null), { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX })
assert.deepStrictEqual(fitValueLayout(0, 100), { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX })
assert.deepStrictEqual(fitValueLayout(100, 0), { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX })

const custom = fitValueLayout(500, 100, { maxLines: 3, minScale: 0.5 })
assert.strictEqual(custom.lines, 3)
assert.strictEqual(custom.scale, 0.6)
assert.strictEqual(custom.fontRpx, Math.round(BASE_FONT_RPX * 0.6))

// 高度无效时退回纯宽度策略
assert.deepStrictEqual(
  fitValueLayout(160, 100, { clipHeight: 0, lineHeightPx: 20 }),
  { lines: 2, scale: 1, fontRpx: BASE_FONT_RPX },
)
assert.deepStrictEqual(
  fitValueLayout(160, 100, { clipHeight: 40, lineHeightPx: 0 }),
  { lines: 2, scale: 1, fontRpx: BASE_FONT_RPX },
)

// 高度够两行：单行触底后改两行
assert.deepStrictEqual(
  fitValueLayout(160, 100, { clipHeight: 40, lineHeightPx: 20 }),
  { lines: 2, scale: 1, fontRpx: BASE_FONT_RPX },
)

// 高度只够一行：只能单行缩字号（未触底）
const shortRow = fitValueLayout(120, 100, { clipHeight: 20, lineHeightPx: 20 })
assert.deepStrictEqual(shortRow, {
  lines: 1,
  scale: 100 / 120,
  fontRpx: Math.round(BASE_FONT_RPX * (100 / 120)),
})

// 高度只够一行且极宽：触达字号下限，靠省略号
const shortRowFloor = fitValueLayout(160, 100, { clipHeight: 20, lineHeightPx: 20 })
assert.deepStrictEqual(shortRowFloor, {
  lines: 1,
  scale: MIN_SCALE,
  fontRpx: MIN_FONT_RPX,
})

// 高度介于 1～2 行之间：floor 后只能一行，再按宽度缩
const almostTwo = fitValueLayout(120, 100, { clipHeight: 39, lineHeightPx: 20 })
assert.deepStrictEqual(almostTwo, {
  lines: 1,
  scale: 100 / 120,
  fontRpx: Math.round(BASE_FONT_RPX * (100 / 120)),
})

// 连一行高度都不够：强制一行并按高度压字号（未触底）
assert.deepStrictEqual(
  fitValueLayout(80, 100, { clipHeight: 16, lineHeightPx: 20 }),
  { lines: 1, scale: 16 / 20, fontRpx: Math.round(BASE_FONT_RPX * (16 / 20)) },
)

// 高度与宽度同时吃紧：取更严的缩放并触底
assert.deepStrictEqual(
  fitValueLayout(300, 100, { clipHeight: 10, lineHeightPx: 20 }),
  { lines: 1, scale: MIN_SCALE, fontRpx: MIN_FONT_RPX },
)

console.log('text_overflow.test.js ok')
