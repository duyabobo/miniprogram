const config = require("../config");
const util = require("./util")
const md5 = require("./md5")
const base64 = require("./base64")
const {RESP_SIGN_INVALID, SUCCESS_CODE} = require("./enumerate");

// 需略大于服务端 CODE_TO_SESSION_TIMEOUT，给响应收尾留余量
const LOGIN_REQUEST_TIMEOUT_MS = 5500
const SIGN_FIELD_SEP = '|'

function getContentFromQuery(data, sep) {
  if (typeof (data) == "string") {
    return base64.Base64.encode(data)
  }
  if (typeof (data) == "number") {
    return base64.Base64.encode(data.toString())
  }
  if (typeof (data) == "object") {
    let sortedKeys = Object.keys(data).sort()
    let contentList = []
    for (var i = 0; i < sortedKeys.length; i++) {
      let k = sortedKeys[i]
      contentList[i] = getContentFromQuery(k, sep) + sep + getContentFromQuery(data[k], sep)
    }
    return contentList.join(sep)
  }
  return ""
}

function buildSignHeader(path, method, fields) {
  const contentDict = Object.assign({}, fields, {
    path: path,
    method: method,
    secret: wx.getStorageSync('secret') || '',
  })
  return {
    sign: md5.hex_md5(getContentFromQuery(contentDict, SIGN_FIELD_SEP)),
  }
}

function rememberPhoneBound(bound) {
  require('./phone_gate').rememberBound(bound)
}

function clearSession() {
  wx.setStorageSync('hasLogin', false)
  wx.setStorageSync('accessToken', '')
  wx.setStorageSync('secret', '')
  wx.setStorageSync('openid', '')
  wx.setStorageSync('passportId', '')
  rememberPhoneBound(false)
}

const myRequest = function (requestConfig = {}) {
  const path = requestConfig.url || ''
  const method = (requestConfig.method || 'GET').toUpperCase()
  const data = Object.assign({}, requestConfig.data || {})
  data.requestSeq = util.randomString()
  data.accessToken = wx.getStorageSync('accessToken') || ''

  const header = Object.assign({}, requestConfig.header || {}, buildSignHeader(path, method, data))
  const localSuccess = requestConfig.success
  const localFail = requestConfig.fail
  const localComplete = requestConfig.complete

  wx.request(Object.assign({}, requestConfig, {
    url: config.HTTP_HOST + path,
    method: method,
    data: data,
    header: header,
    success(res) {
      if (typeof localSuccess === 'function') localSuccess(res)
      if (requestFinishWithCode(res, RESP_SIGN_INVALID)) {
        clearSession()
      }
    },
    fail(res) {
      if (typeof localFail === 'function') localFail(res)
      logRequestErr((config.HTTP_HOST + path) + ' err:', res)
    },
    complete(res) {
      if (typeof localComplete === 'function') localComplete(res)
    },
  }))
}

function simplePostRequest(url, data) {
  myRequest({
    url: url,
    method: 'POST',
    data: data || {},
  })
}

function loginFailed(res, onFail) {
  const detail = responseErrMsg(res)
  console.log('登录没有完成', detail)
  if (typeof onFail === 'function') onFail(res)
  wx.showModal({
    title: '登录没有完成',
    content: detail || '请再试一次',
    showCancel: false,
    confirmText: '知道了',
  })
}

function shouldRetryLogin(res) {
  if (!res) {
    return true
  }
  if (typeof res.statusCode !== 'number') {
    const detail = String(res.errMsg || '')
    return detail.indexOf('timeout') >= 0 || detail.indexOf('fail') >= 0
  }
  const detail = responseErrMsg(res)
  return (
    detail.indexOf('已使用') >= 0
    || detail.indexOf('无效') >= 0
    || detail.indexOf('超时') >= 0
  )
}

function loginRequest(code, sucJumpFunc, onFail) {
  const sharePassportId = wx.getStorageSync('sharePassportId')
  console.log('提交微信登录 codeLen=%s', code ? String(code).length : 0)
  myRequest({
    url: config.loginUrl,
    method: 'POST',
    timeout: LOGIN_REQUEST_TIMEOUT_MS,
    header: {
      'content-type': 'application/json',
    },
    data: {
      code: code,
      sharePassportId: sharePassportId || '',
    },
    success(res) {
      if (requestIsSuccess(res)) {
        const payload = (res.data && res.data.data) || {}
        wx.setStorageSync('accessToken', payload.accessToken)
        wx.setStorageSync('secret', payload.secret)
        wx.setStorageSync('openid', payload.openid)
        wx.setStorageSync('passportId', payload.passportId)
        wx.setStorageSync('hasLogin', true)
        rememberPhoneBound(!!payload.phoneBound)
        if (typeof sucJumpFunc === 'function') sucJumpFunc()
        return
      }
      if (typeof onFail === 'function') onFail(res)
      else loginFailed(res)
    },
    fail(res) {
      if (typeof onFail === 'function') onFail(res)
      else loginFailed(res)
    }
  })
}

function sendPhoneCodeRequest(phone, done) {
  myRequest({
    url: config.phoneCodeUrl,
    method: 'POST',
    data: {
      phone: phone,
    },
    success(res) {
      if (requestIsSuccess(res)) {
        const payload = (res.data && res.data.data) || {}
        if (typeof done === 'function') done(payload.retryAfter || 0)
        return
      }
      wx.showToast({
        title: responseErrMsg(res) || '验证码没有发出',
        icon: 'none',
      })
    }
  })
}

function bindPhoneRequest(phone, code, done, onFail) {
  myRequest({
    url: config.phoneUrl,
    method: 'POST',
    data: {
      phone: phone,
      code: code,
    },
    success(res) {
      if (requestIsSuccess(res)) {
        rememberPhoneBound(true)
        if (typeof done === 'function') done()
        return
      }
      wx.showToast({
        title: responseErrMsg(res) || '验证码不正确',
        icon: 'none',
      })
      if (typeof onFail === 'function') onFail()
    },
    fail() {
      wx.showToast({
        title: '网络异常，请重试',
        icon: 'none',
      })
      if (typeof onFail === 'function') onFail()
    },
  })
}

function getGuanguanRequest(that, requestData, stamp, append, fetchId) {
  that._listFetchSucceeded = false
  myRequest({
    url: config.guanguanUrl,
    data: requestData,
    success(res) {
      if (stamp !== that._listStamp) return
      if (fetchId != null && fetchId !== that._listFetchId) return
      if (!requestIsSuccess(res)) {
        console.log('列表请求失败', responseErrMsg(res))
        return
      }
      that._listFetchSucceeded = true
      if (typeof that.applyGuanguanData === 'function') {
        that.applyGuanguanData((res.data && res.data.data) || {}, !!append)
      }
    },
    complete() {
      if (typeof that.onGuanguanLoadMoreDone !== 'function') return
      if (stamp !== that._listStamp) return
      if (fetchId != null && fetchId !== that._listFetchId) return
      if (!append && !that._listFetchSucceeded && typeof that._restoreListReloadSnapshot === 'function') {
        that._restoreListReloadSnapshot()
      }
      that.onGuanguanLoadMoreDone()
    }
  })
}

function signedForm(url, method, formData) {
  const data = Object.assign({}, formData || {})
  data.requestSeq = util.randomString()
  data.accessToken = wx.getStorageSync('accessToken') || ''
  return {
    header: buildSignHeader(url, method, data),
    formData: data,
  }
}

function logRequestErr(msg, res) {
  console.log(msg + JSON.stringify(res))
}

function responseCode(res) {
  if (!res || res.statusCode !== 200 || !res.data) return undefined
  return res.data.code
}

function responseErrMsg(res) {
  if (!res) return ''
  if (res.data && typeof res.data === 'object') {
    return res.data.errMsg || ''
  }
  return res.errMsg || ''
}

function requestFinishWithCode(res, code) {
  return responseCode(res) === code
}

function requestFinishBiggerThanCode(res, code) {
  const value = responseCode(res)
  return typeof value === 'number' && value > code
}

function requestIsSuccess(res) {
  return requestFinishWithCode(res, SUCCESS_CODE)
}

module.exports = {
  myRequest,
  signedForm,
  loginRequest,
  loginFailed,
  shouldRetryLogin,
  sendPhoneCodeRequest,
  bindPhoneRequest,
  getGuanguanRequest,
  simplePostRequest,
  logRequestErr,
  responseErrMsg,
  requestFinishWithCode,
  requestIsSuccess,
  requestFinishBiggerThanCode,
}
