/** 单行基准字号（rpx），与 profile-board 样式一致。 */
const BASE_FONT_RPX = 28
/** 两行仍放不下时，字号下限（rpx）。 */
const MIN_FONT_RPX = 20
const MAX_LINES = 2
/** 与 .pair-value-text 的 line-height 一致。 */
const LINE_HEIGHT_RATIO = 1.4
/** 填满布局下行的最小高度，保证能量到两行。 */
const ROW_MIN_HEIGHT_RPX = Math.ceil(MAX_LINES * BASE_FONT_RPX * LINE_HEIGHT_RATIO)

/**
 * 在已定行数下，按裁剪高度算出还需要压多少字号。
 * 无效高度视为不限制。
 */
function heightScaleFor(lines, clipHeight, lineHeightPx) {
  if (
    typeof clipHeight !== 'number' ||
    typeof lineHeightPx !== 'number' ||
    clipHeight <= 0 ||
    lineHeightPx <= 0 ||
    lines <= 0
  ) {
    return 1
  }
  return clipHeight / (lines * lineHeightPx)
}

/**
 * 按单行测得的内容宽与裁剪区，决定展示行数与字号缩放。
 * 宽度：一行够 → 一行；不够 → 直接折到最大行数并按需缩字号；
 * 缩到下限仍不够 → 由样式省略尾部，保留开头。
 * 高度只参与缩字号，不再把「只能一行」强加给超宽文案（否则会直接单行省略）。
 */
function fitValueLayout(contentWidth, clipWidth, options) {
  const maxLinesCap = (options && options.maxLines) || MAX_LINES
  const minScale = (options && options.minScale) || (MIN_FONT_RPX / BASE_FONT_RPX)
  if (typeof contentWidth !== 'number' || typeof clipWidth !== 'number') {
    return { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX }
  }
  if (contentWidth <= 0 || clipWidth <= 0) {
    return { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX }
  }

  let lines = 1
  let widthScale = 1
  if (contentWidth > clipWidth) {
    lines = maxLinesCap
    widthScale = (clipWidth * lines) / contentWidth
  }

  const heightScale = heightScaleFor(
    lines,
    options && options.clipHeight,
    options && options.lineHeightPx,
  )
  const scale = Math.max(minScale, Math.min(heightScale, widthScale, 1))
  return {
    lines: lines,
    scale: scale,
    fontRpx: Math.round(BASE_FONT_RPX * scale),
  }
}

module.exports = {
  BASE_FONT_RPX,
  MIN_FONT_RPX,
  MAX_LINES,
  LINE_HEIGHT_RATIO,
  ROW_MIN_HEIGHT_RPX,
  fitValueLayout,
}
