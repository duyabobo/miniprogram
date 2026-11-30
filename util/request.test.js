const assert = require('assert')

const storage = {}
global.wx = {
  getStorageSync(key) { return storage[key] || '' },
  setStorageSync(key, value) { storage[key] = value },
  request() {},
  showModal() {},
  showToast() {},
}

const request = require('./request')
const enumerate = require('./enumerate')

function testResponseHelpers() {
  assert.strictEqual(request.requestIsSuccess({ statusCode: 200, data: { code: 0 } }), true)
  assert.strictEqual(request.requestIsSuccess({ statusCode: 200, data: { code: 1003 } }), false)
  assert.strictEqual(request.requestIsSuccess({ statusCode: 500 }), false)
  assert.strictEqual(request.requestIsSuccess(null), false)
  assert.strictEqual(
    request.requestFinishWithCode({ statusCode: 200, data: { code: enumerate.RESP_SIGN_INVALID } }, enumerate.RESP_SIGN_INVALID),
    true
  )
  assert.strictEqual(request.responseErrMsg({ data: { errMsg: 'x' } }), 'x')
  assert.strictEqual(request.responseErrMsg({ errMsg: 'request:fail timeout' }), 'request:fail timeout')
  assert.strictEqual(request.responseErrMsg(null), '')
}

function testResponseErrMsgIgnoresWxRequestOk() {
  assert.strictEqual(
    request.responseErrMsg({ statusCode: 200, data: { code: 0 }, errMsg: 'request:ok' }),
    ''
  )
  assert.strictEqual(
    request.responseErrMsg({ data: { code: 1005, errMsg: '' }, errMsg: 'request:ok' }),
    ''
  )
}

function testSignedFormDoesNotMutateInput() {
  storage.accessToken = 'tok'
  storage.secret = 'sec'
  const raw = { a: 1 }
  const signed = request.signedForm('/voice_text', 'POST', raw)
  assert.deepStrictEqual(raw, { a: 1 })
  assert.strictEqual(signed.formData.a, 1)
  assert.ok(signed.formData.requestSeq)
  assert.strictEqual(signed.formData.accessToken, 'tok')
  assert.ok(signed.header.sign)
}

testResponseHelpers()
testResponseErrMsgIgnoresWxRequestOk()
testSignedFormDoesNotMutateInput()
console.log('request.test.js ok')
