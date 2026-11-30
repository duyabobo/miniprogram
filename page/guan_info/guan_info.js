const config = require('../../config.js')
const enumerate = require("../../util/enumerate");
const request = require("../../util/request");
const pageUrl = require("../../util/page_url")
const phoneGate = require("../../util/phone_gate")
const mapNav = require("../../util/map_nav")
const listRefresh = require("../../util/list_refresh")
const operateToast = require("../../util/operate_toast")
const tapDebounce = require("../../util/tap_debounce")

Page({

  data: {
    guanId: null,
    viewer: false,
    progressStatus: null,
    progressDesc: '',
    copy: {},
    showOpposite: false,
    activity: {},
    placeImgHidden: false,
    opposite: { rows: [] },
    operate: { bottomButtons: [] },
    share: { enabled: false, label: '' },
    subscribe: { templateIds: [] },
    phoneGate: false,
    phoneRequired: true,
  },

  _templateIds: function () {
    const fromPage = (this.data.subscribe && this.data.subscribe.templateIds) || []
    if (fromPage.length) return fromPage
    if (config.SUBSCRIBE_OFFLINE_NOTI_TID) return [config.SUBSCRIBE_OFFLINE_NOTI_TID]
    return []
  },

  _requestSubscribe: function (done) {
    const ids = this._templateIds()
    if (this.data.viewer || !ids.length) {
      console.log('跳过订阅申请', this.data.viewer, ids.length)
      if (done) done()
      return
    }
    const guanId = this.data.guanId
    console.log('申请活动通知订阅', guanId, ids)
    wx.requestSubscribeMessage({
      tmplIds: ids,
      fail(err) {
        console.log('订阅申请失败', err)
      },
      complete(res) {
        console.log('订阅申请结束', res)
        const openid = wx.getStorageSync('openid')
        request.simplePostRequest(config.subscribeCBUrl, { openid, guanId, subscribeRes: res })
        if (done) done(res)
      }
    })
  },

  /** 没有可展示的对方资料时，不画两列标题，也不提示空状态。 */
  _hasOpposite: function (opposite) {
    return ((opposite && opposite.rows) || []).length > 0
  },

  /** 只记第一次进入时的 progress，被动刷新不改入口快照。 */
  _rememberEntryProgress: function (data) {
    if (this.data.viewer || this._entryProgressKey != null) return
    this._entryProgressKey = listRefresh.progressKey(data)
  },

  /** 底部按钮写回后对比入口；有净变化才让首页刷新。 */
  _noteOperateApplied: function (data) {
    if (this.data.viewer) return
    listRefresh.syncHomeListDirty(this._entryProgressKey, data)
  },

  _showOperateSuccess: function (msg) {
    console.log('操作成功提示', msg)
    wx.showToast(operateToast.successToastOptions(msg))
  },

  /** 将服务端返回的页面数据写入页面。 */
  _applyPageData: function (data) {
    const enriched = Object.assign({}, data);
    const opposite = enriched.opposite || { rows: [] }
    enriched.opposite = opposite
    enriched.showOpposite = this._hasOpposite(opposite)
    enriched.placeImgHidden = false
    if (this.data.viewer) {
      enriched.viewer = true
      enriched.opposite = { rows: [] }
      enriched.showOpposite = false
      enriched.operate = Object.assign({}, enriched.operate, { bottomButtons: [] })
      enriched.share = { enabled: false, label: '' }
    }
    if (typeof enriched.phoneBound !== 'undefined') {
      phoneGate.rememberBound(enriched.phoneBound)
    }
    console.log('详情页', enriched.progressStatus, enriched.viewer, enriched.showOpposite, !!(enriched.share && enriched.share.enabled))
    this.setData(enriched);
    this._rememberEntryProgress(enriched)
  },

  onPlaceImgError: function () {
    console.log('地点图片加载失败')
    this.setData({ placeImgHidden: true })
  },

  onOpenMap: tapDebounce.wrap(function () {
    mapNav.navigateToMapPage(
      config.MAP_PAGE,
      this.data.activity,
      (this.data.copy || {}).placeFallbackName
    )
  }),

  /** 底部操作：一律先申请订阅（须落在点击手势内），再绑手机、确认、执行。 */
  operate: tapDebounce.wrap(function (event) {
    if (this.data.viewer) return
    const btn = event.currentTarget.dataset.btn
    if (!btn) return
    const that = this
    this._requestSubscribe(function () {
      phoneGate.requireBound(that, function () {
        that._operateAfterPhone(btn)
      })
    })
  }),

  _operateAfterPhone: function (btn) {
    const that = this
    const needConfirm = btn.needConfirm || btn.needconfirm
    if (!needConfirm) {
      this._doOperate(btn)
      return
    }
    wx.showModal({
      title: '确认' + btn.label + '？',
      content: btn.hint || '',
      confirmText: btn.label,
      cancelText: '再想想',
      success(res) {
        if (res.confirm) {
          that._doOperate(btn)
        }
      }
    })
  },

  _doOperate: function (btn) {
    if (this.data.viewer) return
    const that = this
    const guanId = that.data.guanId

    if (btn.action === 'operate') {
      this._postOperate(btn, guanId)
      return
    }
    if (btn.action === 'meetResult') {
      request.myRequest({
        url: config.meetResultUrl,
        method: 'PUT',
        data: { guanId, value: btn.value },
        success(res) {
          if (request.requestIsSuccess(res)) {
            that._showOperateSuccess(request.responseErrMsg(res))
            that._reloadInfo({ afterOperate: true })
          } else {
            wx.showModal({
              title: request.responseErrMsg(res) || '操作失败',
              showCancel: false,
              confirmText: '确认',
            })
          }
        }
      })
      return
    }
    console.log('未知底部操作', btn.action)
  },

  _postOperate: function (btn, guanId) {
    const that = this
    request.myRequest({
      url: config.guaninfoUrl,
      method: 'PUT',
      data: { guanId, opType: btn.opType },
      success(res) {
        const errMsg = request.responseErrMsg(res)
        if (request.requestIsSuccess(res) || request.requestFinishBiggerThanCode(res, enumerate.GUAN_SUCCESS_WITH_NOTI_MIN_CODE)) {
          const payload = (res.data && res.data.data) || {}
          that._applyPageData(payload)
          that._noteOperateApplied(payload)
          that._showOperateSuccess(errMsg)
        } else if (request.requestFinishWithCode(res, enumerate.PHONE_REQUIRED_CODE)) {
          phoneGate.markUnbound(that)
        } else if (request.requestFinishWithCode(res, enumerate.NEED_FILL_INFORMATION_CODE)) {
          wx.showModal({
            title: errMsg || '请完善个人信息',
            showCancel: false,
            confirmText: '去完善',
            success(modalRes) {
              if (modalRes.confirm) {
                wx.navigateTo({ url: config.MATCH_CONFIG_PAGE })
              }
            }
          })
        } else {
          wx.showModal({ title: errMsg || '操作失败', showCancel: false, confirmText: '确认' })
        }
      }
    })
  },

  _reloadInfo: function (options) {
    const that = this
    const afterOperate = !!(options && options.afterOperate)
    const data = { guanId: that.data.guanId }
    if (that.data.viewer) {
      data.viewer = Number(pageUrl.MEET_VIEWER_FLAG)
      data.sharePassportId = that.meetSharePassportId || ''
    }
    request.myRequest({
      url: config.guaninfoUrl,
      data: data,
      success(res) {
        if (request.requestIsSuccess(res)) {
          that._applyPageData(res.data.data)
          if (afterOperate) that._noteOperateApplied(res.data.data)
        }
      }
    })
  },

  closePhoneGate: function () {
    phoneGate.closePhoneGate(this)
  },

  onPhoneBound: function () {
    phoneGate.onPhoneBound(this)
  },

  onLoad: function (options) {
    const viewer = options.viewer === pageUrl.MEET_VIEWER_FLAG
    this.meetSharePassportId = viewer ? (options.sharePassportId || '') : ''
    if (this.meetSharePassportId && wx.getStorageSync('sharePassportId') === '') {
      wx.setStorageSync('sharePassportId', this.meetSharePassportId)
    }
    this.setData({
      guanId: options.guanId,
      viewer: viewer,
      progressDesc: options.state || '',
    })
    console.log('打开详情', options.guanId, viewer)
    this._reloadInfo()
    this._skipNextShowReload = true
  },

  onShow: function () {
    const guanId = this.data.guanId
    if (!guanId) return
    if (this._skipNextShowReload) {
      this._skipNextShowReload = false
      return
    }
    this._reloadInfo()
  },

  onShareAppMessage: function () {
    const share = this.data.share || {}
    if (share.enabled && this.data.guanId) {
      console.log('分享详情', this.data.guanId)
      const copy = this.data.copy || {}
      const payload = pageUrl.meetSharePayload(this.data.activity, this.data.placeImgHidden, copy.shareCardTitle)
      payload.path = pageUrl.getMeetViewerPage(config.GUANINFO_PAGE, this.data.guanId)
      return payload
    }
    return {
      title: (this.data.copy && this.data.copy.shareTitle) || '',
      path: pageUrl.getSharePageWithOpenid(config.GUANGUAN_PAGE),
    }
  },

})
