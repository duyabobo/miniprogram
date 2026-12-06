const request = require("./request");

const LOGIN_AUTO_RETRY = 1

let loginInFlight = false
let loginGeneration = 0

function endLogin(next) {
  loginInFlight = false
  wx.hideLoading()
  if (typeof next === 'function') next()
}

function finishFail(generation, res, onFail) {
  if (generation !== loginGeneration) {
    console.log('忽略过期的登录失败')
    return
  }
  request.loginFailed(res, function () { endLogin(onFail) })
}

function startWxLogin(onSuccess, onFail) {
  if (loginInFlight) {
    console.log('微信登录进行中，忽略重复触发')
    return
  }
  loginInFlight = true
  const generation = ++loginGeneration
  runLoginAttempt(generation, 0, onSuccess, onFail)
}

function runLoginAttempt(generation, attempt, onSuccess, onFail) {
  if (generation !== loginGeneration) {
    return
  }
  console.log('开始微信登录 attempt=%s', attempt)
  wx.login({
    success(res) {
      if (generation !== loginGeneration) {
        return
      }
      if (!res.code) {
        console.log('微信没有返回 code')
        finishFail(generation, res, onFail)
        return
      }
      if (attempt === 0) {
        wx.showLoading({ title: '登录中', mask: true })
      }
      request.loginRequest(
        res.code,
        function () {
          if (generation !== loginGeneration) {
            console.log('忽略过期的登录成功')
            return
          }
          endLogin(onSuccess)
        },
        function (failRes) {
          if (generation !== loginGeneration) {
            console.log('忽略过期的登录失败')
            return
          }
          if (attempt < LOGIN_AUTO_RETRY && request.shouldRetryLogin(failRes)) {
            const nextGeneration = ++loginGeneration
            console.log('登录自动重试，换新 code')
            runLoginAttempt(nextGeneration, attempt + 1, onSuccess, onFail)
            return
          }
          finishFail(generation, failRes, onFail)
        },
      )
    },
    fail(err) {
      console.log('微信登录失败', err && err.errMsg)
      finishFail(generation, err, onFail)
    },
  })
}

module.exports = {
  startWxLogin,
}
