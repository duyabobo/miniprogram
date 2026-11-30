const assert = require('assert')
const {
  pickDetail,
  SIDE_INFO,
  SIDE_NEED,
  closedDetailState,
  openDetailState,
} = require('./profile_detail')

const row = {
  label: '兴趣爱好',
  infoValue: '徒步、读书、摄影',
  requirementValue: '户外运动',
  infoMissing: false,
  requirementMissing: false,
}

assert.deepStrictEqual(pickDetail(row, SIDE_INFO), {
  title: '兴趣爱好',
  body: '徒步、读书、摄影',
})
assert.deepStrictEqual(pickDetail(row, SIDE_NEED), {
  title: '兴趣爱好',
  body: '户外运动',
})
assert.strictEqual(pickDetail(null, SIDE_INFO), null)
assert.strictEqual(pickDetail(row, 'other'), null)
assert.strictEqual(
  pickDetail(Object.assign({}, row, { infoMissing: true }), SIDE_INFO),
  null,
)
assert.strictEqual(
  pickDetail(Object.assign({}, row, { requirementMissing: true }), SIDE_NEED),
  null,
)

assert.deepStrictEqual(closedDetailState(), {
  detailOpen: false,
  detailTitle: '',
  detailBody: '',
})
assert.deepStrictEqual(
  openDetailState({ title: '身高', body: '178cm' }),
  { detailOpen: true, detailTitle: '身高', detailBody: '178cm' },
)

console.log('profile_detail.test.js ok')
