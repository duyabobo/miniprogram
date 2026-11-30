/** scroll-top 相同值不会触发回顶，用两个近顶值轮换。 */
const LIST_SCROLL_TOP_A = 0
const LIST_SCROLL_TOP_B = 0.01

function nextListScrollTop(current) {
  return current === LIST_SCROLL_TOP_A ? LIST_SCROLL_TOP_B : LIST_SCROLL_TOP_A
}

module.exports = {
  LIST_SCROLL_TOP_A,
  LIST_SCROLL_TOP_B,
  nextListScrollTop,
}
