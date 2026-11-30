const SIDE_INFO = 'info'
const SIDE_NEED = 'need'

/**
 * 点某一侧取值时，拼出弹层标题和全文。缺值或未知侧返回 null。
 */
function pickDetail(row, side) {
  if (!row) return null
  if (side === SIDE_INFO) {
    if (row.infoMissing) return null
    return { title: row.label || '', body: row.infoValue || '' }
  }
  if (side === SIDE_NEED) {
    if (row.requirementMissing) return null
    return { title: row.label || '', body: row.requirementValue || '' }
  }
  return null
}

function closedDetailState() {
  return { detailOpen: false, detailTitle: '', detailBody: '' }
}

function openDetailState(detail) {
  return {
    detailOpen: true,
    detailTitle: detail.title,
    detailBody: detail.body,
  }
}

module.exports = {
  SIDE_INFO,
  SIDE_NEED,
  pickDetail,
  closedDetailState,
  openDetailState,
}
