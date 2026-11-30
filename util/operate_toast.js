const DEFAULT_SUCCESS_TITLE = '操作成功'
const SUCCESS_ICON_MAX_CHARS = 7
const TOAST_DURATION_MS = 1500

function successToastOptions(msg) {
  const title = String(msg || '').trim() || DEFAULT_SUCCESS_TITLE
  return {
    title,
    icon: title.length <= SUCCESS_ICON_MAX_CHARS ? 'success' : 'none',
    duration: TOAST_DURATION_MS,
  }
}

module.exports = {
  DEFAULT_SUCCESS_TITLE,
  SUCCESS_ICON_MAX_CHARS,
  TOAST_DURATION_MS,
  successToastOptions,
}
