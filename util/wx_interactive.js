const TOAST_DURATION_MS = 1500

function wxCheckToast(msg) {
  if (msg !== undefined && msg !== '' && msg !== 'undefined') {
    wx.showToast({
      title: msg,
      icon: 'none',
      duration: TOAST_DURATION_MS,
      mask: true,
    })
  }
}

module.exports = {
  wxCheckToast,
}
