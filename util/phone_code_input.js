/** 绑定手机号弹框：手机号就绪判断、验证码方格拆分。 */

const CODE_CURSOR_HIDDEN = -1

function phoneReady(phone, digitCount) {
  const text = String(phone || '')
  const need = Number(digitCount) || 0
  return need > 0 && text.length === need && /^\d+$/.test(text)
}

function onlyDigits(text, maxLen) {
  const digits = String(text || '').replace(/\D/g, '')
  const limit = Number(maxLen) || 0
  if (limit <= 0) return digits
  return digits.slice(0, limit)
}

function codeCells(code, length) {
  const limit = Number(length) || 0
  const digits = onlyDigits(code, limit)
  const cells = []
  for (let i = 0; i < limit; i++) {
    cells.push(digits.charAt(i) || '')
  }
  return cells
}

function codeComplete(code, length) {
  const limit = Number(length) || 0
  if (limit <= 0) return false
  return onlyDigits(code, limit).length === limit
}

/** 聚焦时当前光标落在第几格；未聚焦返回 CODE_CURSOR_HIDDEN。 */
function codeCursorIndex(code, length, focused) {
  if (!focused) return CODE_CURSOR_HIDDEN
  const limit = Number(length) || 0
  if (limit <= 0) return CODE_CURSOR_HIDDEN
  const filled = onlyDigits(code, limit).length
  if (filled >= limit) return limit - 1
  return filled
}

module.exports = {
  CODE_CURSOR_HIDDEN,
  phoneReady,
  onlyDigits,
  codeCells,
  codeComplete,
  codeCursorIndex,
}
