const textOverflow = require('../../util/text_overflow')
const tapDebounce = require('../../util/tap_debounce')
const {
  SIDE_INFO,
  SIDE_NEED,
  pickDetail,
  closedDetailState,
  openDetailState,
} = require('../../util/profile_detail')

const MEASURE_RETRY_MS = 50

function emptyFit() {
  return {
    infoLines: 1,
    infoFontRpx: textOverflow.BASE_FONT_RPX,
    needLines: 1,
    needFontRpx: textOverflow.BASE_FONT_RPX,
  }
}

function writeSideFit(row, side, layout) {
  if (side === SIDE_INFO) {
    if (row.infoLines === layout.lines && row.infoFontRpx === layout.fontRpx) return false
    row.infoLines = layout.lines
    row.infoFontRpx = layout.fontRpx
    return true
  }
  if (row.needLines === layout.lines && row.needFontRpx === layout.fontRpx) return false
  row.needLines = layout.lines
  row.needFontRpx = layout.fontRpx
  return true
}

Component({
  properties: {
    rows: {
      type: Array,
      value: [],
    },
    emptyText: {
      type: String,
      value: '',
    },
    infoTitle: {
      type: String,
      value: '',
    },
    requirementTitle: {
      type: String,
      value: '',
    },
    headOnly: {
      type: Boolean,
      value: false,
    },
    hideHead: {
      type: Boolean,
      value: false,
    },
  },

  data: {
    displayRows: [],
    fitted: false,
    rowMinHeightRpx: textOverflow.ROW_MIN_HEIGHT_RPX,
    sideInfo: SIDE_INFO,
    sideNeed: SIDE_NEED,
    detailOpen: false,
    detailTitle: '',
    detailBody: '',
  },

  observers: {
    'rows, headOnly': function (rows, headOnly) {
      this._applyRows(rows, headOnly)
    },
  },

  methods: {
    _applyRows: function (rows, headOnly) {
      const list = headOnly ? [] : (rows || []).map(function (row) {
        return Object.assign({}, row, emptyFit())
      })
      this.setData(Object.assign({
        displayRows: list,
        fitted: false,
      }, closedDetailState()), () => {
        this._measureFit()
      })
    },

    onOpenDetail: tapDebounce.wrap(function (event) {
      const dataset = event.currentTarget.dataset || {}
      const detail = pickDetail(this.data.displayRows[dataset.index], dataset.side)
      if (!detail) return
      console.log('打开资料详情', dataset.side, detail.title)
      this.setData(openDetailState(detail))
    }),

    onCloseDetail: tapDebounce.wrap(function () {
      this.setData(closedDetailState())
    }),

    _measureFit: function () {
      if (this.data.headOnly || !this.data.displayRows.length || this.data.fitted) return
      const query = this.createSelectorQuery()
      query.selectAll('.pair-value-clip').boundingClientRect()
      query.selectAll('.pair-value-text').boundingClientRect()
      query.exec((res) => {
        const clips = (res && res[0]) || []
        const texts = (res && res[1]) || []
        if (!clips.length || clips.length !== texts.length) {
          if (!this._measureRetried) {
            this._measureRetried = true
            setTimeout(() => this._measureFit(), MEASURE_RETRY_MS)
          }
          return
        }
        this._measureRetried = false
        this._applyFit(clips, texts)
      })
    },

    _applyFit: function (clips, texts) {
      const next = this.data.displayRows.map(function (row) {
        return Object.assign({}, row)
      })
      let changed = false
      for (let i = 0; i < clips.length; i++) {
        const clip = clips[i]
        const text = texts[i]
        const row = next[Math.floor(i / 2)]
        if (!row || !clip || !text) continue
        const side = i % 2 === 0 ? SIDE_INFO : SIDE_NEED
        const layout = textOverflow.fitValueLayout(text.width, clip.width, {
          clipHeight: clip.height,
          lineHeightPx: text.height,
        })
        if (writeSideFit(row, side, layout)) {
          changed = true
        }
      }
      if (changed) {
        this.setData({ displayRows: next, fitted: true })
      } else {
        this.setData({ fitted: true })
      }
    },
  },
})
