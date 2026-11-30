const request = require("./request");

let loginInFlight = false

function endLogin(next) {
  loginInFlight = false
  wx.hideLoading()
  if (typeof next === 'function') next()
}

function startWxLogin(onSuccess, onFail) {
  if (loginInFlight) {
    console.log('微信登录进行中，忽略重复触发')
    return
  }
  loginInFlight = true
  console.log('开始微信登录')
  wx.login({
    success(res) {
      if (!res.code) {
        console.log('微信没有返回 code')
        request.loginFailed(res, function () { endLogin(onFail) })
        return
      }
      wx.showLoading({ title: '登录中', mask: true })
      request.loginRequest(
        res.code,
        function () { endLogin(onSuccess) },
        function () { endLogin(onFail) },
      )
    },
    fail(err) {
      console.log('微信登录失败', err && err.errMsg)
      request.loginFailed(err, function () { endLogin(onFail) })
    },
  })
}

module.exports = {
  startWxLogin,
}
