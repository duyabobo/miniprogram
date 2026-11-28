const assert = require('assert')
const { shouldContinueAutoFill, contentNeedsMore } = require('./list_fill')

assert.strictEqual(shouldContinueAutoFill(true, 3), true)
assert.strictEqual(shouldContinueAutoFill(true, 0), false)
assert.strictEqual(shouldContinueAutoFill(false, 5), false)
assert.strictEqual(shouldContinueAutoFill(true, -1), false)

assert.strictEqual(contentNeedsMore(100, 200, 120), true)
assert.strictEqual(contentNeedsMore(320, 200, 120), true)
assert.strictEqual(contentNeedsMore(321, 200, 120), false)
assert.strictEqual(contentNeedsMore(null, 200, 120), false)

console.log('list_fill.test.js ok')
