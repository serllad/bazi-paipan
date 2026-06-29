import { generateAIPrompt } from '../../utils/bazi'

var ELEMENT_CLASS: Record<string, string> = {
  '木': 'element-wood', '火': 'element-fire', '土': 'element-earth', '金': 'element-metal', '水': 'element-water',
}

function stemClass(stem: string): string {
  var map: Record<string, string> = { '甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土', '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水' }
  return ELEMENT_CLASS[map[stem]] || ''
}

function branchClass(branch: string): string {
  var map: Record<string, string> = { '子': '水', '丑': '土', '寅': '木', '卯': '木', '辰': '土', '巳': '火', '午': '火', '未': '土', '申': '金', '酉': '金', '戌': '土', '亥': '水' }
  return ELEMENT_CLASS[map[branch]] || ''
}

Component({
  data: {
    result: null,
    hourStr: '',
    minStr: '',
    aiPrompt: '',
    yearStemClass: '',
    yearBranchClass: '',
    monthStemClass: '',
    monthBranchClass: '',
    dayStemClass: '',
    dayBranchClass: '',
    hourStemClass: '',
    hourBranchClass: '',
  },
  lifetimes: {
    attached: function () {
      var app = getApp()
      var result = (app as any).baziResult

      if (result) {
        var r: any = result
        this.setData({
          result: r,
          hourStr: (r.hour < 10 ? '0' : '') + r.hour,
          minStr: (r.minute < 10 ? '0' : '') + r.minute,
          aiPrompt: generateAIPrompt(r),
          yearStemClass: stemClass(r.yearStemName),
          yearBranchClass: branchClass(r.yearBranchName),
          monthStemClass: stemClass(r.monthStemName),
          monthBranchClass: branchClass(r.monthBranchName),
          dayStemClass: stemClass(r.dayStemName),
          dayBranchClass: branchClass(r.dayBranchName),
          hourStemClass: stemClass(r.hourStemName),
          hourBranchClass: branchClass(r.hourBranchName),
        })
      }
    },
  },
  methods: {
    onOpenChat: function () {
      wx.navigateTo({ url: '/pages/chat/chat' })
    },
    onCopyPrompt: function () {
      wx.setClipboardData({
        data: this.data.aiPrompt,
        success: function () { wx.showToast({ title: '已复制提示词', icon: 'success' }) },
      })
    },
    onSave: function () {
      var result: any = this.data.result
      if (!result) return
      var key = 'bazi_' + Date.now()
      wx.setStorageSync(key, result)
      var list = wx.getStorageSync('bazi_saved_list') || []
      list.unshift({ key: key, name: result.name || '未命名', time: new Date().toISOString() })
      wx.setStorageSync('bazi_saved_list', list)
      wx.showToast({ title: '已保存', icon: 'success' })
    },
    onBack: function () {
      wx.navigateBack()
    },
    onShareAppMessage: function () {
      var result: any = this.data.result
      var name = (result && result.name) || '未填写'
      return {
        title: name + '的八字排盘',
        path: '/pages/index/index',
      }
    },
  },
})
