const assert = require('assert')
const operateToast = require('./operate_toast')

function testDefaultTitleWhenEmpty() {
  const expected = {
    title: operateToast.DEFAULT_SUCCESS_TITLE,
    icon: 'success',
    duration: operateToast.TOAST_DURATION_MS,
  }
  assert.deepStrictEqual(operateToast.successToastOptions(''), expected)
  assert.deepStrictEqual(operateToast.successToastOptions(null), expected)
  assert.deepStrictEqual(operateToast.successToastOptions('   '), expected)
}

function testShortMessageUsesSuccessIcon() {
  assert.deepStrictEqual(operateToast.successToastOptions('已取消'), {
    title: '已取消',
    icon: 'success',
    duration: operateToast.TOAST_DURATION_MS,
  })
}

function testLongMessageUsesNoneIcon() {
  const title = '字'.repeat(operateToast.SUCCESS_ICON_MAX_CHARS + 1)
  assert.deepStrictEqual(operateToast.successToastOptions(title), {
    title: title,
    icon: 'none',
    duration: operateToast.TOAST_DURATION_MS,
  })
}

function testBoundaryLengthStillUsesSuccessIcon() {
  const title = '字'.repeat(operateToast.SUCCESS_ICON_MAX_CHARS)
  assert.deepStrictEqual(operateToast.successToastOptions(title), {
    title: title,
    icon: 'success',
    duration: operateToast.TOAST_DURATION_MS,
  })
}

testDefaultTitleWhenEmpty()
testShortMessageUsesSuccessIcon()
testLongMessageUsesNoneIcon()
testBoundaryLengthStillUsesSuccessIcon()
console.log('operate_toast.test.js ok')
