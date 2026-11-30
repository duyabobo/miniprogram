const config = require('../../config.js')
const enumerate = require("../../util/enumerate");
const request = require("../../util/request");
const phoneGate = require("../../util/phone_gate");
const voiceGesture = require("../../util/voice_gesture");
const tapDebounce = require("../../util/tap_debounce");
const operateToast = require("../../util/operate_toast");

const RECORD_STATE_IDLE = 'idle'
const RECORD_STATE_RECORDING = 'recording'
const RECORD_STATE_PROCESSING = 'processing'

const RECORD_FORMAT = 'mp3'
const RECORD_SAMPLE_RATE = 16000
// 16k 采样率合法码率是 24000~96000；单声道更适合语音识别。
const RECORD_ENCODE_BIT_RATE = 48000
const RECORD_CHANNELS = 1
const UPLOAD_TIMEOUT_MS = 60000

Page({

  data: {
    copy: {},
    rows: [],
    recordState: RECORD_STATE_IDLE,
    recordCancel: false,
    voiceStatusText: '',
    showPrivacy: false,
    voiceEnabled: true,
    voiceBlockText: '',
    phoneGate: false,
    phoneRequired: true,
  },

  _recorderManager: null,
  _fingerDown: false,
  _touchStartY: 0,
  _recordStartedAt: 0,
  _discardOnStop: false,
  _pendingStop: false,

  onLoad: function () {
    this._recorderManager = wx.getRecorderManager()
    this._initRecorderEvents()
    this._loadConfig()
  },

  _loadConfig: function () {
    const that = this
    request.myRequest({
      url: config.matchConfigUrl,
      data: {},
      success(res) {
        if (request.requestIsSuccess(res)) {
          that._applyPayload(res.data.data || {}, true)
        }
      }
    })
  },

  _voiceStatusText: function (state, cancel) {
    const voiceStatus = (this.data.copy && this.data.copy.voiceStatus) || {}
    if (state === RECORD_STATE_RECORDING && cancel) {
      return voiceStatus.recordingCancel || ''
    }
    return voiceStatus[state] || ''
  },

  _setRecordState: function (state) {
    console.log('语音状态', state)
    this.setData({
      recordState: state,
      recordCancel: false,
      voiceStatusText: this._voiceStatusText(state, false),
    })
  },

  _setRecordCancel: function (cancel) {
    if (this.data.recordCancel === cancel) return
    this.setData({
      recordCancel: cancel,
      voiceStatusText: this._voiceStatusText(RECORD_STATE_RECORDING, cancel),
    })
  },

  _applyPayload: function (payload, resetIdle) {
    const voiceEnabled = payload.voiceEnabled !== false
    const voiceBlockText = payload.voiceBlockText || ''
    const copy = payload.copy || this.data.copy
    const voiceStatus = (copy && copy.voiceStatus) || {}
    const next = {
      copy: copy,
      rows: payload.rows || [],
      voiceEnabled: voiceEnabled,
      voiceBlockText: voiceBlockText,
      recordCancel: false,
    }
    if (typeof payload.phoneBound !== 'undefined') {
      next.phoneBound = !!payload.phoneBound
      phoneGate.rememberBound(payload.phoneBound)
    }
    if (typeof payload.phoneRequired !== 'undefined') {
      next.phoneRequired = !!payload.phoneRequired
    }
    if (!voiceEnabled) {
      next.recordState = 'blocked'
      next.voiceStatusText = ''
    } else if (resetIdle) {
      next.recordState = RECORD_STATE_IDLE
      next.voiceStatusText = voiceStatus.idle || ''
    }
    console.log('资料页', voiceEnabled, (next.rows || []).length)
    this.setData(next)
  },

  _showNotice: function (title, content) {
    wx.showModal({
      title: title || '',
      content: content || '',
      showCancel: false,
    })
  },

  _initRecorderEvents: function () {
    const that = this
    const rm = this._recorderManager

    rm.onStart(() => {
      console.log('录音开始')
      if (!that._fingerDown || that._pendingStop) {
        console.log('手指已松开，丢弃本次录音')
        that._pendingStop = false
        that._discardOnStop = true
        that._recorderManager.stop()
        return
      }
      that._recordStartedAt = Date.now()
      that._setRecordState(RECORD_STATE_RECORDING)
    })

    rm.onError((err) => {
      console.log('录音失败', err)
      that._discardOnStop = false
      that._pendingStop = false
      wx.showToast({ title: '录音失败，请重试', icon: 'none' })
      that._setRecordState(RECORD_STATE_IDLE)
    })

    rm.onStop((res) => {
      console.log('录音结束', res.tempFilePath)
      if (that._discardOnStop) {
        that._discardOnStop = false
        that._setRecordState(RECORD_STATE_IDLE)
        return
      }
      that._setRecordState(RECORD_STATE_PROCESSING)
      that._uploadAndRecognize(res.tempFilePath)
    })
  },

  onVoiceTouchStart: function (e) {
    if (this.data.voiceEnabled === false) {
      this._showNotice(this.data.copy.voiceBlockTitle, this.data.voiceBlockText)
      return
    }
    const state = this.data.recordState
    if (state === RECORD_STATE_PROCESSING || state === RECORD_STATE_RECORDING) {
      return
    }
    const touch = (e.touches && e.touches[0]) || {}
    this._fingerDown = true
    this._pendingStop = false
    this._discardOnStop = false
    this._touchStartY = touch.clientY || 0
    this._recordStartedAt = 0

    const that = this
    phoneGate.requireBound(this, function () {
      if (!that._fingerDown) return
      that._startRecord()
    })
  },

  onVoiceTouchMove: function (e) {
    if (!this._fingerDown || this.data.recordState !== RECORD_STATE_RECORDING) {
      return
    }
    const touch = (e.touches && e.touches[0]) || {}
    this._setRecordCancel(voiceGesture.shouldCancelBySlide(
      this._touchStartY,
      touch.clientY || 0
    ))
  },

  onVoiceTouchEnd: function () {
    this._finishVoiceGesture(false)
  },

  onVoiceTouchCancel: function () {
    this._finishVoiceGesture(true)
  },

  _finishVoiceGesture: function (forceCancel) {
    const heldMs = Date.now() - (this._recordStartedAt || 0)
    const action = voiceGesture.resolveReleaseAction({
      fingerWasDown: this._fingerDown,
      recording: this.data.recordState === RECORD_STATE_RECORDING,
      willCancel: forceCancel || this.data.recordCancel,
      heldMs: heldMs,
    })
    if (action === voiceGesture.ACTION_IGNORE) return
    this._fingerDown = false

    if (action === voiceGesture.ACTION_PENDING_STOP) {
      this._pendingStop = true
      return
    }
    if (action === voiceGesture.ACTION_CANCEL) {
      console.log('取消录音')
      this._discardOnStop = true
      this._stopRecord()
      return
    }
    if (action === voiceGesture.ACTION_TOO_SHORT) {
      console.log('录音过短', heldMs)
      this._discardOnStop = true
      this._stopRecord()
      const tooShort = ((this.data.copy && this.data.copy.voiceStatus) || {}).tooShort
      wx.showToast({ title: tooShort || '说话时间太短', icon: 'none' })
      return
    }
    if (action === voiceGesture.ACTION_SEND) {
      this._stopRecord()
      return
    }
    console.log('未知松手动作', action)
  },

  _startRecord: function () {
    const that = this
    wx.authorize({
      scope: 'scope.record',
      success() {
        if (!that._fingerDown) {
          console.log('授权后手指已松开，不开始录音')
          return
        }
        console.log('麦克风已允许')
        that._recorderManager.start({
          format: RECORD_FORMAT,
          sampleRate: RECORD_SAMPLE_RATE,
          numberOfChannels: RECORD_CHANNELS,
          encodeBitRate: RECORD_ENCODE_BIT_RATE,
        })
      },
      fail() {
        that._fingerDown = false
        console.log('麦克风未允许')
        const copy = that.data.copy || {}
        wx.showModal({
          title: copy.micDeniedTitle || '',
          content: copy.micDeniedContent || '',
          confirmText: copy.micDeniedConfirm || '',
          success(res) {
            if (res.confirm) wx.openSetting()
          }
        })
      }
    })
  },

  _stopRecord: function () {
    this._recorderManager.stop()
  },

  _uploadAndRecognize: function (filePath) {
    const that = this
    const signed = request.signedForm(config.voiceTextUrl, 'POST', {})
    wx.uploadFile({
      url: config.HTTP_HOST + config.voiceTextUrl,
      filePath: filePath,
      name: 'audio',
      header: signed.header,
      formData: signed.formData,
      timeout: UPLOAD_TIMEOUT_MS,
      success(res) {
        that._handleVoiceUploadResponse(res)
      },
      fail() {
        wx.showToast({ title: '上传失败，请重试', icon: 'none' })
        that._setRecordState(RECORD_STATE_IDLE)
      }
    })
  },

  _handleVoiceUploadResponse: function (res) {
    let data = {}
    try {
      data = JSON.parse(res.data)
    } catch (err) {
      console.log('语音识别响应无法解析', err)
    }
    const payload = data.data || {}
    if (data.code === enumerate.PHONE_REQUIRED_CODE) {
      console.log('语音提交前手机号未验证')
      this._setRecordState(RECORD_STATE_IDLE)
      phoneGate.markUnbound(this)
      return
    }
    const accepted = data.code === enumerate.SUCCESS_CODE
      || data.code > enumerate.GUAN_SUCCESS_WITH_NOTI_MIN_CODE
    if (!accepted) {
      this._setRecordState(RECORD_STATE_IDLE)
      this._showNotice((this.data.copy && this.data.copy.voiceRejectTitle) || '', data.errMsg || '')
      return
    }
    console.log('语音识别完成', (payload.text || '').length)
    this._applyPayload(payload, true)
    if (data.code > enumerate.GUAN_SUCCESS_WITH_NOTI_MIN_CODE) {
      this._showNotice(
        (this.data.copy && this.data.copy.voiceRejectTitle) || '',
        data.errMsg || ''
      )
      return
    }
    if (!payload.text) {
      wx.showToast({ title: '没有识别到内容', icon: 'none' })
      return
    }
    wx.showToast(operateToast.successToastOptions('更新成功'))
  },

  closePhoneGate: function () {
    phoneGate.closePhoneGate(this)
  },

  onPhoneBound: function () {
    phoneGate.onPhoneBound(this)
  },

  openPrivacy: tapDebounce.wrap(function () {
    console.log('打开说明')
    this.setData({ showPrivacy: true })
  }),

  closePrivacy: tapDebounce.wrap(function () {
    this.setData({ showPrivacy: false })
  }),

  holdSheet: function () {},

  onUnload: function () {
    this._fingerDown = false
    if (this.data.recordState === RECORD_STATE_RECORDING) {
      this._discardOnStop = true
      this._recorderManager.stop()
    }
  },

})
