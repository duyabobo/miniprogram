/** 本页有新增且服务端还有更多时，才继续自动续载。 */
function shouldContinueAutoFill(hasMore, addedCount) {
  return !!hasMore && addedCount > 0
}

/** 内容高度不足以产生触底时，需要主动续载。 */
function contentNeedsMore(scrollHeight, viewHeight, thresholdPx) {
  if (typeof scrollHeight !== 'number' || typeof viewHeight !== 'number') return false
  return scrollHeight <= viewHeight + thresholdPx
}

module.exports = {
  shouldContinueAutoFill,
  contentNeedsMore,
}
