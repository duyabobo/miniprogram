const RECORD_MIN_DURATION_MS = 1000
const CANCEL_SLIDE_UP_PX = 80

const ACTION_IGNORE = 'ignore'
const ACTION_SEND = 'send'
const ACTION_CANCEL = 'cancel'
const ACTION_TOO_SHORT = 'too_short'
const ACTION_PENDING_STOP = 'pending_stop'

function shouldCancelBySlide(touchStartY, clientY, thresholdPx) {
  return touchStartY - clientY >= (thresholdPx == null ? CANCEL_SLIDE_UP_PX : thresholdPx)
}

function resolveReleaseAction(options) {
  if (!options.fingerWasDown) return ACTION_IGNORE
  if (!options.recording) return ACTION_PENDING_STOP
  if (options.willCancel) return ACTION_CANCEL
  const minDurationMs = options.minDurationMs == null
    ? RECORD_MIN_DURATION_MS
    : options.minDurationMs
  if ((options.heldMs || 0) < minDurationMs) return ACTION_TOO_SHORT
  return ACTION_SEND
}

module.exports = {
  RECORD_MIN_DURATION_MS,
  CANCEL_SLIDE_UP_PX,
  ACTION_IGNORE,
  ACTION_SEND,
  ACTION_CANCEL,
  ACTION_TOO_SHORT,
  ACTION_PENDING_STOP,
  shouldCancelBySlide,
  resolveReleaseAction,
}
