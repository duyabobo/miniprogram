const DEFAULT_MAP_SCALE = 16
const OPEN_LOCATION_SCALE = 18
const ACTIVITY_MARKER_ID = 1
const MARKER_WIDTH_PX = 28
const MARKER_HEIGHT_PX = 36
const MISSING_LOCATION_TOAST = '暂无位置信息'
const INVALID_COORD_BACK_MS = 1200
const MAP_PLACE_STORAGE_KEY = 'map_nav_place'

function hasValidCoordinate(latitude, longitude) {
  const lat = Number(latitude)
  const lng = Number(longitude)
  if (!lat && !lng) return false
  if (Number.isNaN(lat) || Number.isNaN(lng)) return false
  return true
}

function toastMissingLocation() {
  wx.showToast({ title: MISSING_LOCATION_TOAST, icon: 'none' })
}

function rememberMapPlace(place) {
  wx.setStorageSync(MAP_PLACE_STORAGE_KEY, {
    latitude: place.latitude,
    longitude: place.longitude,
    address: place.address || '',
    placeFallbackName: place.placeFallbackName || '',
  })
}

function takeMapPlace() {
  const place = wx.getStorageSync(MAP_PLACE_STORAGE_KEY) || null
  if (place) {
    wx.removeStorageSync(MAP_PLACE_STORAGE_KEY)
  }
  return place
}

function buildMapPageUrl(mapPage, activity) {
  const latitude = activity && activity.latitude
  const longitude = activity && activity.longitude
  return mapPage
    + '?latitude=' + encodeURIComponent(latitude)
    + '&longitude=' + encodeURIComponent(longitude)
}

function decodeQueryAddress(value) {
  const text = value == null ? '' : String(value)
  if (!/%[0-9A-Fa-f]{2}/.test(text)) return text
  return decodeURIComponent(text)
}

function parseMapPageOptions(options, storedPlace) {
  const query = options || {}
  const stored = storedPlace || {}
  const latitude = Number(query.latitude != null ? query.latitude : stored.latitude)
  const longitude = Number(query.longitude != null ? query.longitude : stored.longitude)
  const address = stored.address || decodeQueryAddress(query.address) || ''
  return {
    latitude: latitude,
    longitude: longitude,
    address: address,
    placeFallbackName: stored.placeFallbackName || '',
    valid: hasValidCoordinate(latitude, longitude),
  }
}

function buildActivityMarkers(latitude, longitude) {
  return [{
    id: ACTIVITY_MARKER_ID,
    latitude: latitude,
    longitude: longitude,
    width: MARKER_WIDTH_PX,
    height: MARKER_HEIGHT_PX,
  }]
}

function navigateToMapPage(mapPage, activity, placeFallbackName) {
  const place = activity || {}
  if (!hasValidCoordinate(place.latitude, place.longitude)) {
    console.log('无有效坐标', place.address)
    toastMissingLocation()
    return
  }
  console.log('跳转活动地图', place.latitude, place.longitude, place.address)
  rememberMapPlace({
    latitude: place.latitude,
    longitude: place.longitude,
    address: place.address || '',
    placeFallbackName: placeFallbackName || '',
  })
  wx.navigateTo({ url: buildMapPageUrl(mapPage, place) })
}

function openNavigateTo(activity) {
  const place = activity || {}
  const latitude = Number(place.latitude)
  const longitude = Number(place.longitude)
  if (!hasValidCoordinate(latitude, longitude)) {
    toastMissingLocation()
    return
  }
  const name = place.address || place.placeFallbackName || ''
  console.log('打开腾讯地图导航', latitude, longitude, name)
  wx.openLocation({
    latitude: latitude,
    longitude: longitude,
    name: name,
    address: name,
    scale: OPEN_LOCATION_SCALE,
  })
}

module.exports = {
  DEFAULT_MAP_SCALE,
  OPEN_LOCATION_SCALE,
  MISSING_LOCATION_TOAST,
  INVALID_COORD_BACK_MS,
  MAP_PLACE_STORAGE_KEY,
  hasValidCoordinate,
  toastMissingLocation,
  rememberMapPlace,
  takeMapPlace,
  buildMapPageUrl,
  decodeQueryAddress,
  parseMapPageOptions,
  buildActivityMarkers,
  navigateToMapPage,
  openNavigateTo,
}
