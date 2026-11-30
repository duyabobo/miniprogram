const assert = require('assert')
const geo = require('./geo')

function testMissingLocationReturnsNull() {
  assert.strictEqual(geo.distanceKm(null, 39.9, 116.4), null)
  assert.strictEqual(geo.distanceKm({ latitude: 39.9, longitude: 116.4 }, null, 116.4), null)
  assert.strictEqual(geo.distanceKm({ latitude: 39.9, longitude: 116.4 }, '', 116.4), null)
}

function testZeroCoordinateIsValid() {
  const km = geo.distanceKm({ latitude: 0, longitude: 0 }, 0, 1)
  assert.ok(km !== null)
  assert.ok(km > 100)
}

function testSamePointNearZero() {
  const km = geo.distanceKm({ latitude: 39.9, longitude: 116.4 }, 39.9, 116.4)
  assert.ok(km !== null)
  assert.ok(km < 0.001)
}

testMissingLocationReturnsNull()
testZeroCoordinateIsValid()
testSamePointNearZero()
console.log('geo.test.js ok')
