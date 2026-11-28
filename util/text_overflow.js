/** 单行基准字号（rpx），与 profile-board 样式一致。 */
const BASE_FONT_RPX = 28
/** 两行仍放不下时，字号下限（rpx）。 */
const MIN_FONT_RPX = 20
const MAX_LINES = 2

/**
 * 按单行测得的内容宽度，决定展示行数与字号缩放。
 * 一行够 → 一行；一行不够两行够 → 两行；两行仍不够 → 两行并缩小字号。
 */
function fitValueLayout(contentWidth, clipWidth, options) {
  const maxLines = (options && options.maxLines) || MAX_LINES
  const minScale = (options && options.minScale) || (MIN_FONT_RPX / BASE_FONT_RPX)
  if (typeof contentWidth !== 'number' || typeof clipWidth !== 'number') {
    return { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX }
  }
  if (contentWidth <= 0 || clipWidth <= 0 || contentWidth <= clipWidth) {
    return { lines: 1, scale: 1, fontRpx: BASE_FONT_RPX }
  }
  if (contentWidth <= clipWidth * maxLines) {
    return { lines: maxLines, scale: 1, fontRpx: BASE_FONT_RPX }
  }
  const scale = Math.max(minScale, (clipWidth * maxLines) / contentWidth)
  return {
    lines: maxLines,
    scale: scale,
    fontRpx: Math.round(BASE_FONT_RPX * scale),
  }
}

module.exports = {
  BASE_FONT_RPX,
  MIN_FONT_RPX,
  MAX_LINES,
  fitValueLayout,
}
