const meetLabel = require('./meet_label')

const HEART_KIND_EMPTY = 'empty'
const HEART_KIND_MATCH = 'match'
const HEART_KIND_SINGLE = 'single'
const HEART_KIND_DOUBLE = 'double'
const HEART_KIND_HALF = 'half'
const HEART_KIND_SOLID = 'solid'
const HEART_KIND_BROKEN = 'broken'

// 实心 > 半实心 > 双心 > 心碎 > 单心 > 匹配 > 空闲；同级再按距离、开始时间
const HEART_SORT_PRIORITY = [
  HEART_KIND_SOLID,
  HEART_KIND_HALF,
  HEART_KIND_DOUBLE,
  HEART_KIND_BROKEN,
  HEART_KIND_SINGLE,
  HEART_KIND_MATCH,
  HEART_KIND_EMPTY,
]
const HEART_SORT_ORDER = {}
HEART_SORT_PRIORITY.forEach(function (kind, index) {
  HEART_SORT_ORDER[kind] = index
})

const PERMANENT_HEART_KINDS = {}
PERMANENT_HEART_KINDS[HEART_KIND_BROKEN] = true
PERMANENT_HEART_KINDS[HEART_KIND_SOLID] = true
PERMANENT_HEART_KINDS[HEART_KIND_HALF] = true
PERMANENT_HEART_KINDS[HEART_KIND_DOUBLE] = true

const TRANSIENT_HEART_KINDS = {}
TRANSIENT_HEART_KINDS[HEART_KIND_EMPTY] = true
TRANSIENT_HEART_KINDS[HEART_KIND_MATCH] = true
TRANSIENT_HEART_KINDS[HEART_KIND_SINGLE] = true

const DISTANCE_BUCKET_KM = 10
const MAX_LIST_DISTANCE_KM = 100
const MINUTES_PER_HOUR = 60
const LEAD_HOURS_PER_DISTANCE_BUCKET = 1
const LEAD_MINUTES_PER_DISTANCE_BUCKET = LEAD_HOURS_PER_DISTANCE_BUCKET * MINUTES_PER_HOUR
const MISSING_SORT_ORDER = 999999

function distanceKm(userLocation, latitude, longitude) {
  if (!userLocation || !latitude || !longitude) return null
  const lat1 = userLocation.latitude * Math.PI / 180
  const lat2 = latitude * Math.PI / 180
  const dLat = (latitude - userLocation.latitude) * Math.PI / 180
  const dLng = (longitude - userLocation.longitude) * Math.PI / 180
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function distanceBucket(distanceKm) {
  if (distanceKm === null) return 999
  if (distanceKm <= DISTANCE_BUCKET_KM) return 1
  return Math.ceil(distanceKm / DISTANCE_BUCKET_KM)
}

function minLeadMinutesForTransient(distanceKm) {
  return distanceBucket(distanceKm) * LEAD_MINUTES_PER_DISTANCE_BUCKET
}

function heartKindOf(progressStatus, hasMatch) {
  if (progressStatus === 5) return HEART_KIND_BROKEN
  if (progressStatus === 4) return HEART_KIND_SOLID
  if (progressStatus === 3) return HEART_KIND_HALF
  if (progressStatus === 2) return HEART_KIND_DOUBLE
  if (progressStatus === 1) return HEART_KIND_SINGLE
  if (progressStatus === 0) return hasMatch ? HEART_KIND_MATCH : HEART_KIND_EMPTY
  return HEART_KIND_EMPTY
}

function resolveHeartKind(item) {
  if (item.heartKind) return item.heartKind
  return heartKindOf(item.progressStatus, !!item.hasMatch)
}

function shouldShowItem(heartKind, distanceKm, minutesUntil) {
  if (PERMANENT_HEART_KINDS[heartKind]) return true
  if (distanceKm === null || distanceKm > MAX_LIST_DISTANCE_KM) return false
  if (minutesUntil === null || minutesUntil < 0) return false
  if (minutesUntil > meetLabel.LIST_WINDOW_MINUTES) return false
  if (TRANSIENT_HEART_KINDS[heartKind]) {
    return minutesUntil >= minLeadMinutesForTransient(distanceKm)
  }
  return false
}

function sortKey(heartKind, distanceKm, meetDate, now) {
  const heartOrder = HEART_SORT_ORDER[heartKind]
  const minutesUntil = meetDate ? (meetDate - now) / 60000 : MISSING_SORT_ORDER
  return [
    heartOrder === undefined ? MISSING_SORT_ORDER : heartOrder,
    distanceKm === null ? MISSING_SORT_ORDER : distanceKm,
    minutesUntil,
  ]
}

function compareSortKey(a, b) {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] - b[i]
  }
  return 0
}

function shouldIncludeForMatch(item, heartKind) {
  if (heartKind === HEART_KIND_EMPTY) return true
  if (heartKind === HEART_KIND_MATCH) return !!item.matched || !!item.hasMatch
  return true
}

function filterAndSortList(list, now, userLocation, parseMeetDate) {
  const current = now || new Date()
  const ranked = []
  ;(list || []).forEach(function (item) {
    const meetDate = parseMeetDate(item)
    const heartKind = resolveHeartKind(item)
    if (!shouldIncludeForMatch(item, heartKind)) return
    const km = distanceKm(userLocation, item.latitude, item.longitude)
    const minutesUntil = meetDate ? (meetDate - current) / 60000 : null
    if (!shouldShowItem(heartKind, km, minutesUntil)) return
    ranked.push({
      item: item,
      key: sortKey(heartKind, km, meetDate, current),
    })
  })
  ranked.sort(function (a, b) { return compareSortKey(a.key, b.key) })
  let solidSeen = false
  const limited = []
  ranked.forEach(function (entry) {
    const heartKind = resolveHeartKind(entry.item)
    if (heartKind === HEART_KIND_SOLID) {
      if (solidSeen) return
      solidSeen = true
    }
    limited.push(entry)
  })
  return limited.map(function (entry) { return entry.item })
}

module.exports = {
  HEART_KIND_EMPTY,
  HEART_KIND_MATCH,
  HEART_KIND_SINGLE,
  HEART_KIND_DOUBLE,
  HEART_KIND_HALF,
  HEART_KIND_SOLID,
  HEART_KIND_BROKEN,
  HEART_SORT_ORDER,
  distanceKm,
  distanceBucket,
  sortKey,
  resolveHeartKind,
  filterAndSortList,
}
