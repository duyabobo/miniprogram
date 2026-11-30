/** 详情页相对进入时有净变化才打标；首页 onShow 消费后再决定是否重拉。 */
let homeListDirty = false

function progressKey(data) {
  if (!data || data.progressStatus == null) return ''
  return String(data.progressStatus)
}

function syncHomeListDirty(entryKey, data) {
  const changed = progressKey(data) !== entryKey
  homeListDirty = changed
  console.log(changed ? '首页列表待刷新' : '详情状态未变，首页不刷新')
  return changed
}

/** 未加载过，或已有脏标记时需要重拉；消费脏标记避免重复刷新。 */
function takeHomeListReload(hasLoaded) {
  if (!hasLoaded) return true
  if (!homeListDirty) return false
  homeListDirty = false
  return true
}

function resetHomeListDirty() {
  homeListDirty = false
}

module.exports = {
  progressKey,
  syncHomeListDirty,
  takeHomeListReload,
  resetHomeListDirty,
}
