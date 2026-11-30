const assert = require('assert')
const heartStatus = require('./heart_status')
const enumerate = require('./enumerate')

function testResolvePrefersExplicitHeartKind() {
  assert.strictEqual(
    heartStatus.resolveHeartKind({ heartKind: heartStatus.HEART_KIND_SOLID, progressStatus: 0 }),
    heartStatus.HEART_KIND_SOLID
  )
}

function testProgressMapsToHeartKind() {
  assert.strictEqual(
    heartStatus.resolveHeartKind({ progressStatus: enumerate.PROGRESS_DISAGREE }),
    heartStatus.HEART_KIND_BROKEN
  )
  assert.strictEqual(
    heartStatus.resolveHeartKind({ progressStatus: enumerate.PROGRESS_AGREE }),
    heartStatus.HEART_KIND_SOLID
  )
  assert.strictEqual(
    heartStatus.resolveHeartKind({ progressStatus: enumerate.PROGRESS_NOT_SELECTED, hasMatch: true }),
    heartStatus.HEART_KIND_MATCH
  )
  assert.strictEqual(
    heartStatus.resolveHeartKind({ progressStatus: enumerate.PROGRESS_NOT_SELECTED }),
    heartStatus.HEART_KIND_EMPTY
  )
}

testResolvePrefersExplicitHeartKind()
testProgressMapsToHeartKind()
console.log('heart_status.test.js ok')
