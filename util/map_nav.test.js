const assert = require('assert')
const mapNav = require('./map_nav')

function testHasValidCoordinate() {
  assert.strictEqual(mapNav.hasValidCoordinate(39.9, 116.4), true)
  assert.strictEqual(mapNav.hasValidCoordinate(0, 0), false)
  assert.strictEqual(mapNav.hasValidCoordinate('', ''), false)
  assert.strictEqual(mapNav.hasValidCoordinate(undefined, 116.4), false)
  assert.strictEqual(mapNav.hasValidCoordinate('39.1', '117.2'), true)
}

function testBuildMapPageUrlOmitsAddress() {
  const url = mapNav.buildMapPageUrl('/page/map/map', {
    latitude: 39.128,
    longitude: 117.195,
    address: '天津 · 滨江道',
  })
  assert.ok(url.indexOf('latitude=39.128') >= 0)
  assert.ok(url.indexOf('longitude=117.195') >= 0)
  assert.ok(url.indexOf('address=') === -1)
}

function testDecodeQueryAddress() {
  assert.strictEqual(mapNav.decodeQueryAddress('肯德基五道口店'), '肯德基五道口店')
  assert.strictEqual(
    mapNav.decodeQueryAddress(encodeURIComponent('肯德基五道口店')),
    '肯德基五道口店'
  )
  assert.strictEqual(mapNav.decodeQueryAddress('100%好评店'), '100%好评店')
  assert.strictEqual(mapNav.decodeQueryAddress(''), '')
}

function testParsePrefersStoredAddress() {
  const parsed = mapNav.parseMapPageOptions(
    {
      latitude: '39.128',
      longitude: '117.195',
      address: encodeURIComponent('旧编码名'),
    },
    { address: '肯德基五道口店', placeFallbackName: '见面地点' }
  )
  assert.strictEqual(parsed.valid, true)
  assert.strictEqual(parsed.address, '肯德基五道口店')
  assert.strictEqual(parsed.placeFallbackName, '见面地点')
}

function testParseDecodesQueryAddressFallback() {
  const parsed = mapNav.parseMapPageOptions({
    latitude: '39.128',
    longitude: '117.195',
    address: encodeURIComponent('肯德基五道口店'),
  })
  assert.strictEqual(parsed.address, '肯德基五道口店')
  assert.strictEqual(parsed.placeFallbackName, '')
}

function testParseMapPageOptionsInvalid() {
  const parsed = mapNav.parseMapPageOptions({
    latitude: '0',
    longitude: '0',
    address: '无坐标',
  })
  assert.strictEqual(parsed.valid, false)
  assert.strictEqual(parsed.address, '无坐标')
  assert.strictEqual(parsed.placeFallbackName, '')
}

function testBuildActivityMarkers() {
  const markers = mapNav.buildActivityMarkers(39.1, 117.2)
  assert.strictEqual(markers.length, 1)
  assert.strictEqual(markers[0].latitude, 39.1)
  assert.strictEqual(markers[0].longitude, 117.2)
  assert.strictEqual(markers[0].callout, undefined)
}

testHasValidCoordinate()
testBuildMapPageUrlOmitsAddress()
testDecodeQueryAddress()
testParsePrefersStoredAddress()
testParseDecodesQueryAddressFallback()
testParseMapPageOptionsInvalid()
testBuildActivityMarkers()
console.log('map_nav.test.js ok')
