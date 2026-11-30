const assert = require('assert')
const listScroll = require('./list_scroll')

assert.strictEqual(listScroll.LIST_CONTAINER_SELECTOR, '.list-container')
assert.strictEqual(listScroll.LIST_SCROLL_TOP, 0)

assert.strictEqual(listScroll.applyListScrollToTop(null), false)
assert.strictEqual(listScroll.applyListScrollToTop({}), false)

let scrolled = null
assert.strictEqual(listScroll.applyListScrollToTop({
  scrollTo: function (opts) { scrolled = opts },
}), true)
assert.deepStrictEqual(scrolled, {
  top: listScroll.LIST_SCROLL_TOP,
  animated: false,
})

console.log('list_scroll.test.js ok')
