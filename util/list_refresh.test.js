const assert = require('assert')
const listRefresh = require('./list_refresh')

assert.strictEqual(listRefresh.progressKey(null), '')
assert.strictEqual(listRefresh.progressKey({}), '')
assert.strictEqual(listRefresh.progressKey({ progressStatus: 0 }), '0')
assert.strictEqual(listRefresh.progressKey({ progressStatus: 2 }), '2')

listRefresh.resetHomeListDirty()
assert.strictEqual(listRefresh.takeHomeListReload(false), true)
assert.strictEqual(listRefresh.takeHomeListReload(true), false)

listRefresh.markHomeListReload()
assert.strictEqual(listRefresh.takeHomeListReload(true), true)
assert.strictEqual(listRefresh.takeHomeListReload(true), false)

const entry = listRefresh.progressKey({ progressStatus: 0 })
assert.strictEqual(listRefresh.syncHomeListDirty(entry, { progressStatus: 1 }), true)
assert.strictEqual(listRefresh.takeHomeListReload(true), true)

listRefresh.syncHomeListDirty(entry, { progressStatus: 1 })
assert.strictEqual(listRefresh.syncHomeListDirty(entry, { progressStatus: 0 }), false)
assert.strictEqual(listRefresh.takeHomeListReload(true), false)

listRefresh.syncHomeListDirty(entry, { progressStatus: 2 })
listRefresh.syncHomeListDirty(entry, { progressStatus: 2 })
assert.strictEqual(listRefresh.takeHomeListReload(true), true)

listRefresh.resetHomeListDirty()
assert.strictEqual(listRefresh.syncHomeListDirty(null, { progressStatus: 0 }), true)
assert.strictEqual(listRefresh.takeHomeListReload(true), true)

listRefresh.resetHomeListDirty()
assert.strictEqual(listRefresh.takeHomeListReload(false), true)

console.log('list_refresh.test.js ok')
