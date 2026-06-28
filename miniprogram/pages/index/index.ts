import { calculateBazi } from '../../utils/bazi'

function pad(n: number): string {
  return n < 10 ? '0' + n : '' + n
}

var now = new Date()
var todayStr = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(pad).join('-')
var nowTime = [now.getHours(), now.getMinutes()].map(pad).join(':')

Component({
  data: {
    name: '',
    gender: 'male',
    calendarType: 'solar',
    date: todayStr,
    time: nowTime,
    showAdvanced: false,
    longitude: '',
    midnightType: '23',
    today: todayStr,
  },
  methods: {
    onNameInput: function (e: any) {
      this.setData({ name: e.detail.value })
    },
    onGenderTap: function (e: any) {
      this.setData({ gender: e.currentTarget.dataset.value })
    },
    onCalendarTypeTap: function (e: any) {
      this.setData({ calendarType: e.currentTarget.dataset.value })
    },
    onDateChange: function (e: any) {
      this.setData({ date: e.detail.value })
    },
    onTimeChange: function (e: any) {
      this.setData({ time: e.detail.value })
    },
    onToggleAdvanced: function () {
      this.setData({ showAdvanced: !this.data.showAdvanced })
    },
    onLongitudeInput: function (e: any) {
      this.setData({ longitude: e.detail.value })
    },
    onMidnightTap: function (e: any) {
      this.setData({ midnightType: e.currentTarget.dataset.value })
    },
    onStartTap: function () {
      var data = this.data
      var name = data.name
      var gender = data.gender
      var calendarType = data.calendarType
      var date = data.date
      var time = data.time
      var longitude = data.longitude
      var midnightType = data.midnightType

      if (!date || !time) {
        wx.showToast({ title: '请选择出生日期和时间', icon: 'none' })
        return
      }

      var dateParts = date.split('-').map(Number)
      var timeParts = time.split(':').map(Number)
      var y = dateParts[0]
      var m = dateParts[1]
      var d = dateParts[2]
      var h = timeParts[0]
      var min = timeParts[1]

      var finalY = y
      var finalM = m
      var finalD = d
      var finalH = h

      if (midnightType === '0' && h === 23) {
        var nextDay = new Date(y, m - 1, d + 1)
        finalY = nextDay.getFullYear()
        finalM = nextDay.getMonth() + 1
        finalD = nextDay.getDate()
      }

      var adjustedH = finalH
      var adjustedMin = min
      if (longitude && !isNaN(Number(longitude))) {
        var lng = Number(longitude)
        var offset = (lng - 120) * 4
        var totalMin = finalH * 60 + min + offset
        adjustedH = Math.floor(totalMin / 60) % 24
        adjustedMin = totalMin % 60
        if (adjustedH < 0) adjustedH += 24
      }

      var result = calculateBazi(name, gender, calendarType, finalY, finalM, finalD, adjustedH, adjustedMin)

      var app = getApp()
      ;(app as any).baziResult = result
      wx.navigateTo({ url: '/pages/result/result' })
    },
  },
})
