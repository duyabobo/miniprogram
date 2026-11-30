const assert = require('assert')
const listScroll = require('./list_scroll')

assert.strictEqual(
  listScroll.nextListScrollTop(listScroll.LIST_SCROLL_TOP_A),
  listScroll.LIST_SCROLL_TOP_B,
)
assert.strictEqual(
  listScroll.nextListScrollTop(listScroll.LIST_SCROLL_TOP_B),
  listScroll.LIST_SCROLL_TOP_A,
)
assert.strictEqual(
  listScroll.nextListScrollTop(listScroll.nextListScrollTop(listScroll.LIST_SCROLL_TOP_A)),
  listScroll.LIST_SCROLL_TOP_A,
)
assert.notStrictEqual(
  listScroll.nextListScrollTop(100),
  100,
)

console.log('list_scroll.test.js ok')
