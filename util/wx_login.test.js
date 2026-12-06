const assert = require('assert')

const storage = {}
const modals = []
let loginCall = null
let requestCall = null
let loading = false
const loginCalls = []
const requestCalls = []

global.wx = {
  login(options) {
    loginCall = options
    loginCalls.push(options)
  },
  request(options) {
    requestCall = options
    requestCalls.push(options)
  },
  getStorageSync(key) { return storage[key] || '' },
  setStorageSync(key, value) { storage[key] = value },
  showModal(options) { modals.push(options) },
  showLoading() { loading = true },
  hideLoading() { loading = false },
  navigateTo() {},
}

const wxLogin = require('./wx_login')
const request = require('./request')

function reset() {
  for (const key of Object.keys(storage)) delete storage[key]
  modals.length = 0
  loginCalls.length = 0
  requestCalls.length = 0
  loginCall = null
  requestCall = null
  loading = false
}

function loginPayload() {
  return {
    statusCode: 200,
    data: {
      code: 0,
      data: {
        accessToken: 'token',
        secret: 'secret',
        openid: 'openid',
        passportId: 9,
        phoneBound: false,
      },
    },
  }
}

function testLoginSuccess() {
  reset()
  let done = false
  wxLogin.startWxLogin(function () { done = true })
  assert.strictEqual(loading, false)
  assert.strictEqual(loginCall.timeout, undefined)
  loginCall.success({ code: 'code-1' })
  assert.strictEqual(loading, true)
  assert.strictEqual(requestCall.timeout, 5500)
  assert.strictEqual(requestCall.method, 'POST')
  assert.strictEqual(requestCall.data.code, 'code-1')
  assert.strictEqual(requestCall.data.sharePassportId, '')
  assert.strictEqual(requestCall.header['content-type'], 'application/json')
  assert.ok(requestCall.header.sign)
  assert.ok(requestCall.url.endsWith('/login'))
  assert.strictEqual(requestCall.url.includes('code='), false)
  requestCall.success(loginPayload())
  assert.strictEqual(done, true)
  assert.strictEqual(loading, false)
  assert.strictEqual(storage.hasLogin, true)
  assert.strictEqual(storage.accessToken, 'token')
  assert.strictEqual(storage.passportId, 9)
}

function testLoginWithoutCode() {
  reset()
  let failed = false
  wxLogin.startWxLogin(null, function () { failed = true })
  loginCall.success({})
  assert.strictEqual(requestCalls.length, 0)
  assert.strictEqual(failed, true)
  assert.strictEqual(loading, false)
  assert.strictEqual(modals[modals.length - 1].title, '登录没有完成')
  assert.strictEqual(modals[modals.length - 1].content, '请再试一次')
}

function testWxLoginFail() {
  reset()
  let failed = false
  let done = false
  wxLogin.startWxLogin(function () { done = true }, function () { failed = true })
  loginCall.fail({ errMsg: 'login:fail timeout' })
  assert.strictEqual(requestCalls.length, 0)
  assert.strictEqual(failed, true)
  assert.strictEqual(done, false)
  assert.strictEqual(loading, false)
  assert.strictEqual(modals[modals.length - 1].content, 'login:fail timeout')
}

function testLoginRequestFail() {
  reset()
  let failed = false
  let done = false
  wxLogin.startWxLogin(function () { done = true }, function () { failed = true })
  loginCall.success({ code: 'code-3' })
  assert.strictEqual(loading, true)
  // 第一次网络失败会自动换新 code 重试
  requestCall.fail({ errMsg: 'request:fail timeout' })
  assert.strictEqual(loginCalls.length, 2)
  loginCalls[1].success({ code: 'code-3b' })
  requestCalls[1].fail({ errMsg: 'request:fail timeout' })
  assert.strictEqual(done, false)
  assert.strictEqual(failed, true)
  assert.strictEqual(loading, false)
  assert.strictEqual(modals[modals.length - 1].content, 'request:fail timeout')
}

function testLoginRejected() {
  reset()
  let failed = false
  let done = false
  storage.hasLogin = false
  wxLogin.startWxLogin(function () { done = true }, function () { failed = true })
  loginCall.success({ code: 'code-2' })
  requestCall.success({ statusCode: 200, data: { code: 1002, errMsg: '需要登录' } })
  assert.strictEqual(failed, true)
  assert.strictEqual(done, false)
  assert.strictEqual(loading, false)
  assert.strictEqual(storage.hasLogin, false)
  assert.strictEqual(modals[modals.length - 1].content, '需要登录')
}

function testMissingCallback() {
  reset()
  wxLogin.startWxLogin()
  loginCall.fail({ errMsg: 'login:fail' })
  assert.strictEqual(loading, false)
}

function testIgnoresSecondStartWhileInFlight() {
  reset()
  let firstDone = false
  let secondCalled = false
  wxLogin.startWxLogin(function () { firstDone = true })
  const firstLogin = loginCall
  wxLogin.startWxLogin(function () { secondCalled = true })
  assert.strictEqual(loginCall, firstLogin)
  assert.strictEqual(secondCalled, false)
  firstLogin.success({ code: 'code-inflight' })
  requestCall.success(loginPayload())
  assert.strictEqual(firstDone, true)
  assert.strictEqual(secondCalled, false)
  assert.strictEqual(loading, false)
  wxLogin.startWxLogin(function () { secondCalled = true })
  assert.notStrictEqual(loginCall, firstLogin)
  loginCall.fail({ errMsg: 'login:fail' })
  assert.strictEqual(secondCalled, false)
  assert.strictEqual(loading, false)
}

function testRetriesWithFreshCodeOnCodeUsed() {
  reset()
  let done = false
  let failed = false
  wxLogin.startWxLogin(function () { done = true }, function () { failed = true })
  loginCalls[0].success({ code: 'code-old' })
  requestCalls[0].success({
    statusCode: 200,
    data: { code: 1002, errMsg: '登录凭证已使用，请重试' },
  })
  assert.strictEqual(modals.length, 0)
  assert.strictEqual(loginCalls.length, 2)
  loginCalls[1].success({ code: 'code-new' })
  requestCalls[1].success(loginPayload())
  assert.strictEqual(done, true)
  assert.strictEqual(failed, false)
  assert.strictEqual(storage.accessToken, 'token')
}

function testIgnoresStaleSuccessAfterRetryStarted() {
  reset()
  let doneCount = 0
  wxLogin.startWxLogin(function () { doneCount += 1 })
  loginCalls[0].success({ code: 'code-old' })
  const firstRequest = requestCalls[0]
  firstRequest.fail({ errMsg: 'request:fail timeout' })
  assert.strictEqual(loginCalls.length, 2)
  loginCalls[1].success({ code: 'code-new' })
  firstRequest.success(loginPayload())
  assert.strictEqual(doneCount, 0)
  requestCalls[1].success(loginPayload())
  assert.strictEqual(doneCount, 1)
}

function testShouldRetryLogin() {
  assert.strictEqual(request.shouldRetryLogin({ errMsg: 'request:fail timeout' }), true)
  assert.strictEqual(
    request.shouldRetryLogin({
      statusCode: 200,
      data: { code: 1002, errMsg: '登录凭证已使用，请重试' },
    }),
    true,
  )
  assert.strictEqual(
    request.shouldRetryLogin({
      statusCode: 200,
      data: { code: 1002, errMsg: '微信登录超时，请重试' },
    }),
    true,
  )
  assert.strictEqual(
    request.shouldRetryLogin({
      statusCode: 200,
      data: { code: 1002, errMsg: '当前账号暂不可登录' },
    }),
    false,
  )
}

testLoginSuccess()
testLoginWithoutCode()
testWxLoginFail()
testLoginRequestFail()
testLoginRejected()
testMissingCallback()
testIgnoresSecondStartWhileInFlight()
testRetriesWithFreshCodeOnCodeUsed()
testIgnoresStaleSuccessAfterRetryStarted()
testShouldRetryLogin()
console.log('wx_login tests ok')
