const assert = require('assert')
const tapDebounce = require('./tap_debounce')

const AFTER_UNLOCK_SLACK_MS = 20

function testFirstTapRuns() {
  let hits = 0
  const wrapped = tapDebounce.wrap(function () { hits += 1 })
  wrapped()
  assert.strictEqual(hits, 1)
}

function testSecondTapBlockedWithinWindow() {
  let hits = 0
  const wrapped = tapDebounce.wrap(function () { hits += 1 })
  wrapped()
  wrapped()
  assert.strictEqual(hits, 1)
}

function testWrapKeepsThisAndArgs() {
  const ctx = { value: 7 }
  let seen = null
  const wrapped = tapDebounce.wrap(function (event) {
    seen = { self: this, event: event }
  })
  wrapped.call(ctx, { id: 3 })
  assert.strictEqual(seen.self, ctx)
  assert.deepStrictEqual(seen.event, { id: 3 })
  wrapped.call(ctx, { id: 4 })
  assert.deepStrictEqual(seen.event, { id: 3 })
}

function testDifferentWrapsDoNotBlockEachOther() {
  let aHits = 0
  let bHits = 0
  const wrapA = tapDebounce.wrap(function () { aHits += 1 })
  const wrapB = tapDebounce.wrap(function () { bHits += 1 })
  wrapA()
  wrapB()
  assert.strictEqual(aHits, 1)
  assert.strictEqual(bHits, 1)
}

function testWindowIsOneSecond() {
  assert.strictEqual(tapDebounce.TAP_DEBOUNCE_MS, 1000)
}

function testUnlockAfterWindow(done) {
  let hits = 0
  const wrapped = tapDebounce.wrap(function () { hits += 1 })
  wrapped()
  setTimeout(function () {
    wrapped()
    assert.strictEqual(hits, 2)
    done()
  }, tapDebounce.TAP_DEBOUNCE_MS + AFTER_UNLOCK_SLACK_MS)
}

testFirstTapRuns()
testSecondTapBlockedWithinWindow()
testWrapKeepsThisAndArgs()
testDifferentWrapsDoNotBlockEachOther()
testWindowIsOneSecond()
testUnlockAfterWindow(function () {
  console.log('tap_debounce.test.js ok')
})
