const mapNav = require('../../util/map_nav')
const tapDebounce = require('../../util/tap_debounce')

Page({
  data: {
    ready: false,
    latitude: 0,
    longitude: 0,
    address: '',
    placeFallbackName: '',
    scale: mapNav.DEFAULT_MAP_SCALE,
    markers: [],
  },

  onLoad: function (options) {
    const stored = mapNav.takeMapPlace()
    const parsed = mapNav.parseMapPageOptions(options || {}, stored)
    if (!parsed.valid) {
      console.log('地图页缺少有效坐标', options, stored)
      mapNav.toastMissingLocation()
      setTimeout(function () {
        wx.navigateBack({
          fail: function (err) {
            console.log('地图页返回失败', err)
          },
        })
      }, mapNav.INVALID_COORD_BACK_MS)
      return
    }
    console.log('打开活动地图', parsed.latitude, parsed.longitude, parsed.address)
    this.setData({
      ready: true,
      latitude: parsed.latitude,
      longitude: parsed.longitude,
      address: parsed.address,
      placeFallbackName: parsed.placeFallbackName,
      markers: mapNav.buildActivityMarkers(parsed.latitude, parsed.longitude),
    })
  },

  onNavigate: tapDebounce.wrap(function () {
    mapNav.openNavigateTo({
      latitude: this.data.latitude,
      longitude: this.data.longitude,
      address: this.data.address,
      placeFallbackName: this.data.placeFallbackName,
    })
  }),
})
