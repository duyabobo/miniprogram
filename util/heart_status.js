const enumerate = require('./enumerate')

const HEART_KIND_EMPTY = 'empty'
const HEART_KIND_MATCH = 'match'
const HEART_KIND_SINGLE = 'single'
const HEART_KIND_DOUBLE = 'double'
const HEART_KIND_HALF = 'half'
const HEART_KIND_SOLID = 'solid'
const HEART_KIND_BROKEN = 'broken'

function heartKindOf(progressStatus, hasMatch) {
  if (progressStatus === enumerate.PROGRESS_DISAGREE) return HEART_KIND_BROKEN
  if (progressStatus === enumerate.PROGRESS_AGREE) return HEART_KIND_SOLID
  if (progressStatus === enumerate.PROGRESS_MET) return HEART_KIND_HALF
  if (progressStatus === enumerate.PROGRESS_WAIT_MEET) return HEART_KIND_DOUBLE
  if (progressStatus === enumerate.PROGRESS_SELECTED) return HEART_KIND_SINGLE
  if (progressStatus === enumerate.PROGRESS_NOT_SELECTED) {
    return hasMatch ? HEART_KIND_MATCH : HEART_KIND_EMPTY
  }
  return HEART_KIND_EMPTY
}

function resolveHeartKind(item) {
  if (item.heartKind) return item.heartKind
  return heartKindOf(item.progressStatus, !!item.hasMatch)
}

module.exports = {
  HEART_KIND_EMPTY,
  HEART_KIND_MATCH,
  HEART_KIND_SINGLE,
  HEART_KIND_DOUBLE,
  HEART_KIND_HALF,
  HEART_KIND_SOLID,
  HEART_KIND_BROKEN,
  resolveHeartKind,
}
