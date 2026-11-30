const EARTH_RADIUS_KM = 6371
const DEG_TO_RAD = Math.PI / 180

function hasCoord(value) {
  if (value === '' || value == null) return false
  return Number.isFinite(Number(value))
}

function distanceKm(from, latitude, longitude) {
  if (!from || !hasCoord(from.latitude) || !hasCoord(from.longitude)) return null
  if (!hasCoord(latitude) || !hasCoord(longitude)) return null
  const lat1 = Number(from.latitude) * DEG_TO_RAD
  const lat2 = Number(latitude) * DEG_TO_RAD
  const dLat = (Number(latitude) - Number(from.latitude)) * DEG_TO_RAD
  const dLng = (Number(longitude) - Number(from.longitude)) * DEG_TO_RAD
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

module.exports = {
  EARTH_RADIUS_KM,
  distanceKm,
}
