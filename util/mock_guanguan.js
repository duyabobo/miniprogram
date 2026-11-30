const meetLabel = require('./meet_label')
const heartStatus = require('./heart_status')
const geo = require('./geo')

const TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}:\d{2})/

function parseMeetDate(item) {
  const matched = TIME_PATTERN.exec(item.startTime || item.time || '')
  if (!matched) return null
  return new Date(
    Number(matched[1]),
    Number(matched[2]) - 1,
    Number(matched[3]),
    Number(matched[4].slice(0, 2)),
    Number(matched[4].slice(3, 5))
  )
}

function decorateGuanguanItem(item, now, userLocation) {
  const meetDate = parseMeetDate(item)
  const heartKind = heartStatus.resolveHeartKind(item)
  const km = geo.distanceKm(userLocation, item.latitude, item.longitude)
  const monthLabel = meetDate ? (meetDate.getMonth() + 1) + '月' : ''
  const dayLabel = meetDate ? String(meetDate.getDate()) : ''
  return Object.assign({}, item, {
    monthLabel: monthLabel,
    dayLabel: dayLabel,
    friendlyTime: meetDate
      ? meetLabel.friendlyMeetTime(meetDate, now, { allowBeyondWindow: true })
      : (item.time || ''),
    distanceText: meetLabel.distanceText(userLocation, item.latitude, item.longitude),
    heartKind: heartKind,
    distanceKm: km,
  })
}

function isLoginPlaceholder(item) {
  return !!item && Number(item.id) < 0
}

function presentLoginPlaceholder(item, loginHint) {
  return Object.assign({}, item, {
    monthLabel: '',
    dayLabel: '',
    friendlyTime: loginHint || '',
    distanceText: '',
    needLogin: true,
  })
}

function fillGuanguanList(realList, userLocation, now, loginHint) {
  const current = now || new Date()
  return (realList || []).map(function (item) {
    if (isLoginPlaceholder(item)) {
      return presentLoginPlaceholder(item, loginHint)
    }
    return decorateGuanguanItem(item, current, userLocation)
  })
}

module.exports = {
  fillGuanguanList,
}
