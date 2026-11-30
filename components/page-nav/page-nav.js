const config = require('../../config.js')
const navBar = require('../../util/nav_bar')
const tapDebounce = require('../../util/tap_debounce')

Component({
  properties: {
    title: {
      type: String,
      value: '',
    },
  },

  data: {
    statusBarHeight: 20,
    navContentHeight: 44,
    navBarHeight: 64,
  },

  lifetimes: {
    attached() {
      this.syncNavLayout()
    },
  },

  pageLifetimes: {
    show() {
      this.syncNavLayout()
    },
  },

  methods: {
    syncNavLayout() {
      this.setData(navBar.getNavBarLayout())
    },

    onBack: tapDebounce.wrap(function () {
      navBar.goBackHome(config.GUANGUAN_PAGE)
    }),
  },
})
