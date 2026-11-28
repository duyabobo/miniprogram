const assert = require('assert')
const voiceGesture = require('./voice_gesture')

function testSlideCancelThreshold() {
  assert.strictEqual(voiceGesture.shouldCancelBySlide(200, 120), true)
  assert.strictEqual(voiceGesture.shouldCancelBySlide(200, 121), false)
  assert.strictEqual(voiceGesture.shouldCancelBySlide(200, 200), false)
  assert.strictEqual(voiceGesture.shouldCancelBySlide(200, 250), false)
}

function testReleaseSend() {
  assert.strictEqual(voiceGesture.resolveReleaseAction({
    fingerWasDown: true,
    recording: true,
    willCancel: false,
    heldMs: 1500,
  }), voiceGesture.ACTION_SEND)
}

function testReleaseCancel() {
  assert.strictEqual(voiceGesture.resolveReleaseAction({
    fingerWasDown: true,
    recording: true,
    willCancel: true,
    heldMs: 3000,
  }), voiceGesture.ACTION_CANCEL)
}

function testReleaseTooShort() {
  assert.strictEqual(voiceGesture.resolveReleaseAction({
    fingerWasDown: true,
    recording: true,
    willCancel: false,
    heldMs: 400,
  }), voiceGesture.ACTION_TOO_SHORT)
}

function testReleaseMinDurationBoundary() {
  assert.strictEqual(voiceGesture.resolveReleaseAction({
    fingerWasDown: true,
    recording: true,
    willCancel: false,
    heldMs: voiceGesture.RECORD_MIN_DURATION_MS - 1,
  }), voiceGesture.ACTION_TOO_SHORT)
  assert.strictEqual(voiceGesture.resolveReleaseAction({
    fingerWasDown: true,
    recording: true,
    willCancel: false,
    heldMs: voiceGesture.RECORD_MIN_DURATION_MS,
  }), voiceGesture.ACTION_SEND)
}

function testCancelBeatsTooShort() {
  assert.strictEqual(voiceGesture.resolveReleaseAction({
    fingerWasDown: true,
    recording: true,
    willCancel: true,
    heldMs: 200,
  }), voiceGesture.ACTION_CANCEL)
}

function testReleaseBeforeRecordStarts() {
  assert.strictEqual(voiceGesture.resolveReleaseAction({
    fingerWasDown: true,
    recording: false,
    willCancel: false,
    heldMs: 0,
  }), voiceGesture.ACTION_PENDING_STOP)
}

function testReleaseWithoutPress() {
  assert.strictEqual(voiceGesture.resolveReleaseAction({
    fingerWasDown: false,
    recording: true,
    willCancel: false,
    heldMs: 2000,
  }), voiceGesture.ACTION_IGNORE)
}

testSlideCancelThreshold()
testReleaseSend()
testReleaseCancel()
testReleaseTooShort()
testReleaseMinDurationBoundary()
testCancelBeatsTooShort()
testReleaseBeforeRecordStarts()
testReleaseWithoutPress()
console.log('voice_gesture.test.js ok')
