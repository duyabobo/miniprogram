/** enhanced scroll-view 用节点 scrollTo 回顶，避免绑定 scroll-top / into-view 吞点击。 */
const LIST_CONTAINER_SELECTOR = '.list-container'
const LIST_SCROLL_TOP = 0

function applyListScrollToTop(node) {
  if (!node || typeof node.scrollTo !== 'function') return false
  node.scrollTo({ top: LIST_SCROLL_TOP, animated: false })
  return true
}

module.exports = {
  LIST_CONTAINER_SELECTOR,
  LIST_SCROLL_TOP,
  applyListScrollToTop,
}
