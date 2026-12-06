const config = require('../../config.js')
const request = require("../../util/request");
const wxInteractive = require("../../util/wx_interactive");
const pageUrl = require("../../util/page_url");
const guanguanPreview = require("../../util/mock_guanguan");
const listFill = require("../../util/list_fill");
const listRefresh = require("../../util/list_refresh");
const listScroll = require("../../util/list_scroll");
const navBar = require("../../util/nav_bar");
const wxLogin = require("../../util/wx_login");
const tapDebounce = require("../../util/tap_debounce");
const phoneGate = require("../../util/phone_gate");

const LIST_SCROLL_LOWER_THRESHOLD_PX = 120
const LIST_REFRESH_THRESHOLD_PX = 80
const LIST_REFRESHER_STYLE = 'black'

Page({

  data: {
    guanguanList: guanguanPreview.fillGuanguanList([], null),
    copy: {},
    statusBarHeight: 20,
    navContentHeight: 44,
    navBarHeight: 64,
    loginSheet: false,
    hasMore: false,
    loadingMore: false,
    showNoMore: false,
    listRefreshing: false,
    listLowerThreshold: LIST_SCROLL_LOWER_THRESHOLD_PX,
    listRefreshThreshold: LIST_REFRESH_THRESHOLD_PX,
    listRefresherStyle: LIST_REFRESHER_STYLE,
  },

  _listForView: function (rawList, loginHint) {
    return guanguanPreview.fillGuanguanList(rawList || [], this.userLocation, null, loginHint)
  },

  _appendUnseen: function (existing, incoming) {
    const seen = {}
    ;(existing || []).forEach(function (item) { seen[item.id] = true })
    return (incoming || []).filter(function (item) { return !seen[item.id] })
  },

  /** 列表顺序和去留都按接口返回，这里只补展示文案。append 时接到现有列表后面。 */
  applyGuanguanData: function (payload, append) {
    const data = payload || {}
    const rawPage = data.guanguanList || []
    if (!append) this._listReloadSnapshot = null
    this._emptyOffset = data.nextEmptyOffset || 0
    const addRaw = append ? this._appendUnseen(this._rawList, rawPage) : rawPage
    this._rawList = append ? (this._rawList || []).concat(addRaw) : addRaw
    this.latestPayload = Object.assign({}, data, { guanguanList: this._rawList })

    const pageList = this._listForView(addRaw, data.copy && data.copy.loginHint)
    const loginOnly = !append && pageList.length === 1 && pageList[0].needLogin
    const next = {
      guanguanList: append ? (this.data.guanguanList || []).concat(pageList) : pageList,
      hasMore: !!data.hasMore,
      loadingMore: false,
      listRefreshing: false,
      showNoMore: !data.hasMore && !loginOnly && (append || rawPage.length > 0),
    }
    if (data.copy) {
      next.copy = data.copy
    }
    if (typeof data.phoneBound !== 'undefined') {
      phoneGate.rememberBound(data.phoneBound)
    }
    const that = this
    const canFillMore = listFill.shouldContinueAutoFill(!!data.hasMore, addRaw.length)
    this.setData(next, function () {
      that._openPending()
      if (canFillMore) that._fillListIfNeeded()
    })
  },

  /** 请求收尾：清掉加载中 / 下拉刷新态。 */
  onGuanguanLoadMoreDone: function () {
    this._loadingMore = false
    if (!this.data.loadingMore && !this.data.listRefreshing) return
    this.setData({ loadingMore: false, listRefreshing: false })
  },

  /** 内容还撑不满一屏时，触底事件不会来，主动续载下一页。 */
  _fillListIfNeeded: function () {
    if (!this.data.hasMore || this._loadingMore || this.data.listRefreshing) return
    const that = this
    wx.createSelectorQuery().in(this)
      .select(listScroll.LIST_CONTAINER_SELECTOR)
      .boundingClientRect()
      .select(listScroll.LIST_CONTAINER_SELECTOR)
      .scrollOffset()
      .exec(function (res) {
        const rect = res && res[0]
        const scroll = res && res[1]
        if (!rect || !scroll) return
        if (listFill.contentNeedsMore(
          scroll.scrollHeight, rect.height, LIST_SCROLL_LOWER_THRESHOLD_PX,
        )) {
          that.loadList({ append: true })
        }
      })
  },

  _nextListFetchId: function () {
    this._listFetchId = (this._listFetchId || 0) + 1
    return this._listFetchId
  },

  guideLogin: function (afterLogin) {
    if (this._loginBusy) {
      console.log('微信登录进行中')
      return false
    }
    console.log('打开微信登录')
    this._afterLogin = afterLogin
    this.setData({ loginSheet: true })
    return true
  },

  confirmLogin: tapDebounce.wrap(function () {
    if (this._loginBusy) return
    const afterLogin = this._afterLogin
    this._loginBusy = true
    this._afterLogin = null
    const that = this
    this.setData({ loginSheet: false })
    wxLogin.startWxLogin(function () {
      that._loginBusy = false
      if (typeof afterLogin === 'function') afterLogin()
    }, function () {
      that._loginBusy = false
      that._pendingOpen = null
    })
  }),

  cancelLogin: tapDebounce.wrap(function () {
    if (this._loginBusy) return
    console.log('取消微信登录')
    this._afterLogin = null
    this._pendingOpen = null
    this.setData({ loginSheet: false })
  }),

  holdLoginSheet: function () {},

  _openGuan: function (guanId, progressDesc) {
    if (!guanId || guanId <= 0) return
    const jumpUrl = config.GUANINFO_PAGE
      + "?guanId=" + guanId
      + "&state=" + (progressDesc || '')
    wx.navigateTo({ url: jumpUrl })
  },

  /** 登录成功并且列表已经写回之后，再打开刚才点的那场。 */
  _openPending: function () {
    const pending = this._pendingOpen
    if (!pending || !pending.armed || !wx.getStorageSync('hasLogin')) return
    this._pendingOpen = null
    this._openGuan(pending.guanId, pending.progressDesc)
  },

  /** 未登录时先登录。登录成功后刷新首页，并打开刚才点的那场。 */
  clickGuanInfo: tapDebounce.wrap(function (event) {
    const that = this
    const guanId = Number(event.currentTarget.dataset.guan_id)
    const progressDesc = event.currentTarget.dataset.progress_desc
    if (!wx.getStorageSync('hasLogin')) {
      const opened = this.guideLogin(function () {
        if (that._pendingOpen) that._pendingOpen.armed = true
        that.loadList()
      })
      if (opened) {
        this._pendingOpen = { guanId: guanId, progressDesc: progressDesc, armed: false }
      }
      return
    }
    this._openGuan(guanId, progressDesc)
  }),

  /** 底部入口。未登录先登录，成功后再进入语音页；回首页时重拉列表。 */
  goToMatchConfig: tapDebounce.wrap(function () {
    const open = function () {
      wx.navigateTo({ url: config.MATCH_CONFIG_PAGE })
    }
    if (!wx.getStorageSync('hasLogin')) {
      this.guideLogin(function () {
        listRefresh.markHomeListReload()
        open()
      })
      return
    }
    open()
  }),

  onLoad: function (options) {
    this.setData(navBar.getNavBarLayout())
    if (wx.getStorageSync('sharePassportId') === '' && options.sharePassportId) {
      wx.setStorageSync('sharePassportId', options.sharePassportId)
    }
    wxInteractive.wxCheckToast(options.errMsg)
  },

  loadList: function (options) {
    const append = !!(options && options.append)
    if (append) {
      if (!this.data.hasMore || this._loadingMore || this.data.listRefreshing) return
      this._loadingMore = true
      this.setData({ loadingMore: true })
      this._fetchList(true)
      return
    }
    const refreshing = !!(options && options.refreshing)
    this._listReloadSnapshot = {
      hasMore: this.data.hasMore,
      showNoMore: this.data.showNoMore,
      rawList: this._rawList || [],
      emptyOffset: this._emptyOffset || 0,
    }
    this._loadingMore = false
    this._emptyOffset = 0
    this._rawList = []
    this._listStamp = (this._listStamp || 0) + 1
    this.setData({
      loadingMore: false,
      listRefreshing: refreshing,
    })
    this._scrollListToTop()
    this._fetchList(false)
  },

  _restoreListReloadSnapshot: function () {
    const snapshot = this._listReloadSnapshot
    if (!snapshot) return
    this._rawList = snapshot.rawList
    this._emptyOffset = snapshot.emptyOffset
    this._listReloadSnapshot = null
    this.setData({
      hasMore: snapshot.hasMore,
      showNoMore: snapshot.showNoMore,
    })
    console.log('列表刷新失败，已恢复上一页状态')
  },

  /** 整表重拉时节点回顶，不绑 scroll-top / into-view，避免吞点击。 */
  _scrollListToTop: function () {
    console.log('列表回到顶部')
    wx.createSelectorQuery()
      .in(this)
      .select(listScroll.LIST_CONTAINER_SELECTOR)
      .node()
      .exec(function (res) {
        const node = res && res[0] && res[0].node
        if (listScroll.applyListScrollToTop(node)) return
        console.log('列表回顶跳过，节点不可用')
      })
  },

  _fetchList: function (append) {
    const that = this
    const stamp = this._listStamp
    const fetchId = this._nextListFetchId()
    const send = function () {
      // 已被更新的请求直接丢弃，不要清掉当前正在飞的加载态
      if (stamp !== that._listStamp || fetchId !== that._listFetchId) return
      const requestData = {
        offset: append ? (that._emptyOffset || 0) : 0,
      }
      if (wx.getStorageSync('hasLogin') && that.userLocation) {
        requestData.latitude = that.userLocation.latitude
        requestData.longitude = that.userLocation.longitude
      }
      if (!append && that.userLocation && that.latestPayload) {
        const hint = that.data.copy && that.data.copy.loginHint
        that.setData({
          guanguanList: that._listForView(that.latestPayload.guanguanList, hint),
        })
      }
      request.getGuanguanRequest(that, requestData, stamp, append, fetchId)
    }
    if (append && that.userLocation) {
      send()
      return
    }
    wx.getLocation({
      type: 'wgs84',
      complete(res) {
        if (typeof res.latitude === 'number' && typeof res.longitude === 'number') {
          that.userLocation = { latitude: res.latitude, longitude: res.longitude }
        }
        send()
      }
    })
  },

  onListReachBottom: function () {
    this.loadList({ append: true })
  },

  onListRefresh: function () {
    // loadList 里会把 refresher-triggered 置 true；重复进入会打断当前刷新
    if (this.data.listRefreshing) return
    this.loadList({ refreshing: true })
  },

  onShow: function () {
    if (!listRefresh.takeHomeListReload(this._hasLoadedList)) {
      console.log('首页保留列表位置')
      return
    }
    this._hasLoadedList = true
    this.loadList()
  },

  onShareAppMessage: function () {
    return {
      title: (this.data.copy && this.data.copy.shareTitle) || '',
      path: pageUrl.getSharePageWithOpenid(config.GUANGUAN_PAGE),
      success: function (res) { console.log("转发成功:" + JSON.stringify(res)) },
      fail: function (res) { console.log("转发失败:" + JSON.stringify(res)) }
    }
  },

})
