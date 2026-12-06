const request = require('../../util/request')
const tapDebounce = require('../../util/tap_debounce')
const phoneCodeInput = require('../../util/phone_code_input')

const CODE_TICK_MS = 1000
const FOCUS_DELAY_MS = 50
const KEYBOARD_SETTLE_MS = 120

Component({
  properties: {
    show: {
      type: Boolean,
      value: false,
    },
    copy: {
      type: Object,
      value: {},
    },
  },

  data: {
    phoneInput: '',
    codeInput: '',
    codeCells: [],
    cursorIndex: phoneCodeInput.CODE_CURSOR_HIDDEN,
    codeWait: 0,
    canSendCode: false,
    codeUnlocked: false,
    codeFocus: false,
    keyboardLift: 0,
  },

  observers: {
    copy() {
      this.setData({
        canSendCode: this._canSend(this.data.phoneInput, this.data.codeWait),
      })
      this._syncCodeCells(this.data.codeInput)
    },

    show(visible) {
      if (visible) {
        this._syncCodeCells(this.data.codeInput)
        return
      }
      wx.hideKeyboard()
      this._collapseKeyboardLift()
    },
  },

  lifetimes: {
    attached() {
      const that = this
      this._onKeyboardHeight = function (res) {
        that._applyKeyboardHeight(res && res.height)
      }
      wx.onKeyboardHeightChange(this._onKeyboardHeight)
    },

    detached() {
      if (this._onKeyboardHeight) {
        wx.offKeyboardHeightChange(this._onKeyboardHeight)
        this._onKeyboardHeight = null
      }
      this._clearKeyboardSettle()
      this._clearCodeWait()
    },
  },

  methods: {
    onMaskTap() {
      console.log('点击遮罩关闭手机号弹框')
      this.triggerEvent('close')
    },

    onPhoneFocus() {
      this._phoneFocus = true
      this._clearKeyboardSettle()
    },

    onPhoneBlur() {
      this._phoneFocus = false
      this._settleKeyboardLift()
    },

    onPhoneInput(event) {
      const phone = event.detail.value || ''
      this.setData({
        phoneInput: phone,
        canSendCode: this._canSend(phone, this.data.codeWait),
      })
    },

    onInputKeyboardHeight(event) {
      this._applyKeyboardHeight(event.detail && event.detail.height)
    },

    onCodeInput(event) {
      const length = this._codeLength()
      const code = phoneCodeInput.onlyDigits(event.detail.value, length)
      this._syncCodeCells(code)
      if (phoneCodeInput.codeComplete(code, length)) {
        this._submitBind(code)
      }
      return code
    },

    onCodeBlur() {
      this.setData({
        codeFocus: false,
        cursorIndex: phoneCodeInput.CODE_CURSOR_HIDDEN,
      })
      this._settleKeyboardLift()
    },

    sendPhoneCode: tapDebounce.wrap(function () {
      if (!this.data.canSendCode) return
      const phone = this.data.phoneInput || ''
      const that = this
      request.sendPhoneCodeRequest(phone, function (retryAfter) {
        that.setData({ codeUnlocked: true })
        that._startCodeWait(retryAfter)
        that._focusCode()
      })
    }),

    _applyKeyboardHeight(rawHeight) {
      if (!this.data.show) return
      const height = Number(rawHeight) || 0
      if (height === this.data.keyboardLift) return
      console.log('键盘高度变化 height=%s', height)
      if (height <= 0) {
        this._collapseKeyboardLift()
        return
      }
      this.setData({ keyboardLift: height })
    },

    _settleKeyboardLift() {
      const that = this
      this._clearKeyboardSettle()
      this._keyboardSettleTimer = setTimeout(function () {
        that._keyboardSettleTimer = null
        if (that._phoneFocus || that.data.codeFocus) return
        console.log('输入框均失焦，弹框落回原位')
        that._collapseKeyboardLift()
      }, KEYBOARD_SETTLE_MS)
    },

    _clearKeyboardSettle() {
      if (!this._keyboardSettleTimer) return
      clearTimeout(this._keyboardSettleTimer)
      this._keyboardSettleTimer = null
    },

    _collapseKeyboardLift() {
      this._clearKeyboardSettle()
      this._phoneFocus = false
      if (this.data.keyboardLift === 0 && !this.data.codeFocus) return
      this.setData({
        keyboardLift: 0,
        codeFocus: false,
        cursorIndex: phoneCodeInput.CODE_CURSOR_HIDDEN,
      })
    },

    _canSend(phone, codeWait) {
      if (Number(codeWait) > 0) return false
      return phoneCodeInput.phoneReady(phone, this._phoneDigitCount())
    },

    _phoneDigitCount() {
      return Number((this.data.copy && this.data.copy.phoneDigitCount) || 0)
    },

    _codeLength() {
      return Number((this.data.copy && this.data.copy.codeLength) || 0)
    },

    _syncCodeCells(code) {
      const length = this._codeLength()
      if (length <= 0) return
      const digits = phoneCodeInput.onlyDigits(code, length)
      this.setData({
        codeInput: digits,
        codeCells: phoneCodeInput.codeCells(digits, length),
        cursorIndex: phoneCodeInput.codeCursorIndex(
          digits,
          length,
          this.data.codeFocus,
        ),
      })
    },

    _focusCode() {
      if (!this.data.codeUnlocked) return
      const that = this
      this._clearKeyboardSettle()
      this.setData({
        codeFocus: false,
        cursorIndex: phoneCodeInput.CODE_CURSOR_HIDDEN,
      })
      setTimeout(function () {
        that.setData({ codeFocus: true })
        that._syncCodeCells(that.data.codeInput)
      }, FOCUS_DELAY_MS)
    },

    _clearForm() {
      this._clearCodeWait()
      this._clearKeyboardSettle()
      this._binding = false
      this._phoneFocus = false
      const length = this._codeLength()
      this.setData({
        phoneInput: '',
        codeInput: '',
        codeCells: phoneCodeInput.codeCells('', length),
        cursorIndex: phoneCodeInput.CODE_CURSOR_HIDDEN,
        codeWait: 0,
        canSendCode: false,
        codeUnlocked: false,
        codeFocus: false,
        keyboardLift: 0,
      })
    },

    _submitBind(code) {
      if (this._binding) {
        console.log('验证码校验进行中，跳过重复提交')
        return
      }
      this._binding = true
      const phone = this.data.phoneInput || ''
      const that = this
      request.bindPhoneRequest(
        phone,
        code,
        function () {
          that._clearForm()
          that.triggerEvent('done')
        },
        function () {
          that._binding = false
          that._focusCode()
        },
      )
    },

    _startCodeWait(retryAfter) {
      const wait = Number(retryAfter) || 0
      this._clearCodeWait()
      this.setData({
        codeWait: wait,
        canSendCode: this._canSend(this.data.phoneInput, wait),
      })
      if (wait <= 0) return
      const that = this
      this._codeTimer = setInterval(function () {
        const left = that.data.codeWait - 1
        if (left <= 0) {
          that._clearCodeWait()
          that.setData({
            codeWait: 0,
            canSendCode: that._canSend(that.data.phoneInput, 0),
          })
          return
        }
        that.setData({ codeWait: left })
      }, CODE_TICK_MS)
    },

    _clearCodeWait() {
      if (!this._codeTimer) return
      clearInterval(this._codeTimer)
      this._codeTimer = null
    },
  },
})
