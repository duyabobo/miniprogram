const TAP_DEBOUNCE_MS = 1000

/** 每个按钮各自 1s 防抖，互不影响。 */
function wrap(handler) {
  let ready = true
  let unlockTimer = null
  return function () {
    if (!ready) {
      console.log('重复点击或触发')
      return
    }
    ready = false
    if (unlockTimer) clearTimeout(unlockTimer)
    unlockTimer = setTimeout(function () {
      ready = true
      unlockTimer = null
    }, TAP_DEBOUNCE_MS)
    return handler.apply(this, arguments)
  }
}

module.exports = {
  TAP_DEBOUNCE_MS,
  wrap,
}
