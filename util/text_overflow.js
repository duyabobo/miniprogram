/** 单行基准字号（rpx），与 profile-board 样式一致。 */
const BASE_FONT_RPX = 28
/** 两行仍放不下时，字号下限（rpx）。 */
const MIN_FONT_RPX = 20
const MAX_LINES = 2

/**
 * 按行高约束决定最多几行、是否要因高度先缩字号。
 * clipHeight / lineHeightPx 来自首次单行测量（px），无效则不限制高度。
 */
function resolveHeightLimit(clipHeight, lineHeightPx, maxLinesCap, minScale) {
  if (
    typeof clipHeight !== 'number' ||
    typeof lineHeightPx !== 'number' ||
    clipHeight <= 0 ||
    lineHeightPx <= 0
  ) {
    return { maxLines: maxLinesCap, scale: 1 }
  }
  if (clipHeight < lineHeightPx) {
    return {
      maxLines: 1,
      scale: Math.max(minScale, clipHeight / lineHeightPx),
    }
  }
  return {
    maxLines: Math.min(maxLinesCap, Math.max(1, Math.floor(clipHeight / lineHeightPx))),
    scale: 1,
  }
}

/**
 * 按单行测得的内容宽与裁剪区，决定展示行数与字号缩放。
 * 宽度：一行够 → 一行；不够先缩字号仍一行；缩到下限仍一行放不下 → 再折行并继续缩；
 * 仍不够由样式省略尾部，保留开头。
 * 高度：行高装不下两行 → 强制一行；连一行都矮 → 再压字号。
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

  const heightLimit = resolveHeightLimit(
    options && options.clipHeight,
    options && options.lineHeightPx,
    maxLinesCap,
    minScale,
  )
  const maxLines = heightLimit.maxLines

  let lines = 1
  let widthScale = 1
  if (contentWidth > clipWidth) {
    const singleScale = clipWidth / contentWidth
    if (singleScale >= minScale) {
      widthScale = singleScale
    } else if (maxLines > 1) {
      lines = maxLines
      widthScale = (clipWidth * maxLines) / contentWidth
    } else {
      widthScale = singleScale
    }
  }

  const scale = Math.max(minScale, Math.min(heightLimit.scale, widthScale, 1))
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
  fitValueLayout,
}
