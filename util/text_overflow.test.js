const assert = require('assert')
const {
  fitValueLayout,
  BASE_FONT_RPX,
  MIN_FONT_RPX,
  MAX_LINES,
  LINE_HEIGHT_RATIO,
  ROW_MIN_HEIGHT_RPX,
} = require('./text_overflow')

const MIN_SCALE = MIN_FONT_RPX / BASE_FONT_RPX
const LINE_HEIGHT_PX = 20

assert.strictEqual(
  ROW_MIN_HEIGHT_RPX,
  Math.ceil(MAX_LINES * BASE_FONT_RPX * LINE_HEIGHT_RATIO),
)

assert.deepStrictEqual(fitValueLayout(80, 100), { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX })
assert.deepStrictEqual(fitValueLayout(100, 100), { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX })

// 一行放不下：直接两行；两行宽度够则不必缩字号
assert.deepStrictEqual(fitValueLayout(120, 100), { lines: 2, scale: 1, fontRpx: BASE_FONT_RPX })
assert.deepStrictEqual(fitValueLayout(160, 100), { lines: 2, scale: 1, fontRpx: BASE_FONT_RPX })
assert.deepStrictEqual(fitValueLayout(200, 100), { lines: 2, scale: 1, fontRpx: BASE_FONT_RPX })

// 两行全宽仍不够：缩到下限，后续靠省略号
const tight = fitValueLayout(300, 100)
assert.strictEqual(tight.lines, MAX_LINES)
assert.strictEqual(tight.scale, MIN_SCALE)
assert.strictEqual(tight.fontRpx, MIN_FONT_RPX)

const extreme = fitValueLayout(1000, 100)
assert.strictEqual(extreme.lines, MAX_LINES)
assert.strictEqual(extreme.scale, MIN_SCALE)
assert.strictEqual(extreme.fontRpx, MIN_FONT_RPX)

// 两行预算略紧但未触底：按两行宽度缩字号
const twoLineShrink = fitValueLayout(250, 100)
const twoLineScale = (100 * MAX_LINES) / 250
assert.strictEqual(twoLineShrink.lines, MAX_LINES)
assert.strictEqual(twoLineShrink.scale, twoLineScale)
assert.strictEqual(twoLineShrink.fontRpx, Math.round(BASE_FONT_RPX * twoLineScale))

assert.deepStrictEqual(fitValueLayout(undefined, 100), { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX })
assert.deepStrictEqual(fitValueLayout(100, null), { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX })
assert.deepStrictEqual(fitValueLayout(0, 100), { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX })
assert.deepStrictEqual(fitValueLayout(100, 0), { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX })

const custom = fitValueLayout(500, 100, { maxLines: 3, minScale: 0.5 })
assert.strictEqual(custom.lines, 3)
assert.strictEqual(custom.scale, 0.6)
assert.strictEqual(custom.fontRpx, Math.round(BASE_FONT_RPX * 0.6))

// 高度无效时不影响「超宽 → 两行」
assert.deepStrictEqual(
  fitValueLayout(160, 100, { clipHeight: 0, lineHeightPx: LINE_HEIGHT_PX }),
  { lines: 2, scale: 1, fontRpx: BASE_FONT_RPX },
)
assert.deepStrictEqual(
  fitValueLayout(160, 100, { clipHeight: MAX_LINES * LINE_HEIGHT_PX, lineHeightPx: 0 }),
  { lines: 2, scale: 1, fontRpx: BASE_FONT_RPX },
)

// 高度够两行：超宽仍两行
assert.deepStrictEqual(
  fitValueLayout(160, 100, {
    clipHeight: MAX_LINES * LINE_HEIGHT_PX,
    lineHeightPx: LINE_HEIGHT_PX,
  }),
  { lines: 2, scale: 1, fontRpx: BASE_FONT_RPX },
)

// 裁剪高度只够一行时：超宽仍改两行，再按高度压字号（可触底）
const shortRow = fitValueLayout(120, 100, {
  clipHeight: LINE_HEIGHT_PX,
  lineHeightPx: LINE_HEIGHT_PX,
})
assert.strictEqual(shortRow.lines, MAX_LINES)
assert.strictEqual(shortRow.scale, MIN_SCALE)
assert.strictEqual(shortRow.fontRpx, MIN_FONT_RPX)

// 高度介于 1～2 行：超宽仍两行，按两行所需高度缩字号
const almostClipHeight = MAX_LINES * LINE_HEIGHT_PX - 1
const almostTwo = fitValueLayout(120, 100, {
  clipHeight: almostClipHeight,
  lineHeightPx: LINE_HEIGHT_PX,
})
const almostScale = almostClipHeight / (MAX_LINES * LINE_HEIGHT_PX)
assert.strictEqual(almostTwo.lines, MAX_LINES)
assert.strictEqual(almostTwo.scale, almostScale)
assert.strictEqual(almostTwo.fontRpx, Math.round(BASE_FONT_RPX * almostScale))

// 宽度够、高度不够一行：保持一行并按高度压字号
assert.deepStrictEqual(
  fitValueLayout(80, 100, { clipHeight: 16, lineHeightPx: LINE_HEIGHT_PX }),
  { lines: 1, scale: 16 / LINE_HEIGHT_PX, fontRpx: Math.round(BASE_FONT_RPX * (16 / LINE_HEIGHT_PX)) },
)

// 高度与宽度同时吃紧：两行 + 触底字号
assert.deepStrictEqual(
  fitValueLayout(300, 100, { clipHeight: 10, lineHeightPx: LINE_HEIGHT_PX }),
  { lines: 2, scale: MIN_SCALE, fontRpx: MIN_FONT_RPX },
)

console.log('text_overflow.test.js ok')
