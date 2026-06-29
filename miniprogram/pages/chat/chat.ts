var DEEPSEEK_URL = 'https://api.deepseek.com/chat/completions'
var KEY_STORAGE = 'deepseek_api_key'
var MODEL = 'deepseek-chat'

// Markdown → 富文本 HTML（自动过滤空章节）
function mdToHtml(text: string): string {
  // 先清理空章节（标题后紧跟另一个标题或结尾，中间无实质内容）
  var cleaned = text
    .replace(/^#{1,3}\s+.+\n+(?=#{1,3}\s)/gm, '')
    .replace(/\n+#{1,3}\s+.+\s*$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  var html = cleaned
    // 转义
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    // 粗体
    .replace(/\*\*(.+?)\*\*/g, '<strong style="color:#5d4037;">$1</strong>')
    // 标题
    .replace(/^### (.+)$/gm, '<h4 style="color:#6d4c41;margin:16rpx 0 8rpx;font-size:30rpx;">$1</h4>')
    .replace(/^## (.+)$/gm, '<h3 style="color:#5d4037;margin:20rpx 0 10rpx;font-size:32rpx;">$1</h3>')
    .replace(/^# (.+)$/gm, '<h2 style="color:#4e342e;margin:24rpx 0 12rpx;font-size:34rpx;">$1</h2>')
    // 列表
    .replace(/^- (.+)$/gm, '<view style="margin:4rpx 0;padding-left:16rpx;">• $1</view>')
    .replace(/^(\d+)\. (.+)$/gm, '<view style="margin:4rpx 0;padding-left:16rpx;">$1. $2</view>')
    // 分隔线
    .replace(/^---$/gm, '<view style="height:1rpx;background:#efebe9;margin:16rpx 0;"></view>')
    // 换行
    .replace(/\n\n/g, '<br/><br/>')
    .replace(/\n/g, '<br/>')
  return html
}

Component({
  data: {
    apiKey: '',
    hasKey: false,
    messages: [] as any[],
    inputText: '',
    loading: false,
    scrollToId: '',
    systemPrompt: '',
  },
  lifetimes: {
    attached: function () {
      var key = wx.getStorageSync(KEY_STORAGE) || ''
      var app = getApp()
      var result = (app as any).baziResult
      var prompt = ''
      if (result) {
        var p = result
        var els = p.fiveElements ? p.fiveElements.details : []
        prompt = ''
        prompt += '你是一位精通中国传统命理学的专家。请根据以下八字命盘信息，为用户提供专业、客观的传统文化解读。\n\n'
        prompt += '【重要】你必须严格按照以下结构输出，每个章节都必须有实质内容，不可留空。\n'
        prompt += '使用纯文本 markdown 格式：**粗体** 标重点，- 列要点，### 标小标题。控制在 500 字以内。\n\n'
        prompt += '## 命盘总览\n'
        prompt += '用 2-3 句话概括日主五行属性、八字整体格局特征。必须提及日主的天干和五行，以及命局的寒暖燥湿偏性。\n\n'
        prompt += '## 日主性格\n'
        prompt += '用 - 列出 3-4 条性格特征。结合日干的阴阳五行属性（如甲木参天、丙火炎上等）展开说明。\n\n'
        prompt += '## 事业方向\n'
        prompt += '用 - 列出 2-3 条适合的行业或职业方向。根据五行喜忌（用神）推导。如果无法确定用神，则根据日主五行属性推荐。\n\n'
        prompt += '## 财运发展\n'
        prompt += '用 2-3 句话分析财运特点和理财建议。结合十神中的财星情况（正财/偏财）来说明。\n\n'
        prompt += '## 人际与感情\n'
        prompt += '用 - 列出 2 条人际关系或感情方面的特点。结合十神中的官星/印星来说明。\n\n'
        prompt += '## 当前运势\n'
        prompt += '结合当前所处的大运，用 2-3 句话分析近期运势重点和注意事项。\n\n'
        prompt += '## 关键提醒\n'
        prompt += '用 - 列出 2 条实用的生活或健康建议。基于五行平衡角度给出。\n\n'
        prompt += '=== 命盘信息如下 ===\n\n'
        prompt += '【命盘信息】\n'
        prompt += '姓名：' + (p.name || '未填写') + '\n'
        prompt += '性别：' + (p.gender === 'male' ? '男' : '女') + '\n'
        prompt += '出生：' + p.year + '年' + p.month + '月' + p.day + '日 '
        prompt += (p.hour < 10 ? '0' + p.hour : p.hour) + ':' + (p.minute < 10 ? '0' + p.minute : p.minute) + '\n'
        prompt += '生肖：' + p.zodiac + '\n'
        prompt += '八字：' + p.yearStemName + p.yearBranchName + ' '
        prompt += p.monthStemName + p.monthBranchName + ' '
        prompt += p.dayStemName + p.dayBranchName + ' '
        prompt += p.hourStemName + p.hourBranchName + '\n'
        prompt += '日主：' + p.dayStemName + '\n'
        prompt += '纳音：' + p.naYin + '\n'
        prompt += '十神：年柱' + p.tenGods.year + ' 月柱' + p.tenGods.month + ' 时柱' + p.tenGods.hour + '\n'
        for (var i = 0; i < els.length; i++) {
          prompt += els[i].element + '：' + els[i].count + '个（' + els[i].status + '） '
        }
        prompt += '\n大运：'
        var cycles = p.majorCycles || []
        for (var j = 0; j < Math.min(cycles.length, 4); j++) {
          prompt += cycles[j].age + '岁起' + cycles[j].stemName + cycles[j].branchName + '运 '
        }
      }
      this.setData({ apiKey: key, hasKey: !!key, systemPrompt: prompt })
    },
  },
  methods: {
    onKeyInput: function (e: any) {
      this.setData({ apiKey: e.detail.value })
    },
    onSaveKey: function () {
      var key = this.data.apiKey.trim()
      if (!key) { wx.showToast({ title: '请输入 API Key', icon: 'none' }); return }
      wx.setStorageSync(KEY_STORAGE, key)
      this.setData({ hasKey: true, apiKey: key })
      wx.showToast({ title: 'API Key 已保存', icon: 'success' })
    },
    onInput: function (e: any) {
      this.setData({ inputText: e.detail.value })
    },
    onHintTap: function (e: any) {
      this.setData({ inputText: e.currentTarget.dataset.text })
      this.onSend()
    },
    onSend: function () {
      var that = this
      var text = this.data.inputText.trim()
      if (!text || this.data.loading) return
      if (!this.data.hasKey) {
        wx.showToast({ title: '请先设置 API Key', icon: 'none' })
        return
      }
      var msgs = this.data.messages.slice()
      var id = Date.now()
      msgs.push({ id: id, role: 'user', content: text })
      this.setData({ messages: msgs, inputText: '', loading: true, scrollToId: 'msg-' + id })

      // 构建 API 请求
      var apiMessages: any[] = [{ role: 'system', content: this.data.systemPrompt }]
      for (var i = 0; i < msgs.length; i++) {
        apiMessages.push({ role: msgs[i].role, content: msgs[i].content })
      }

      wx.request({
        url: DEEPSEEK_URL,
        method: 'POST',
        header: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + this.data.apiKey,
        },
        data: {
          model: MODEL,
          messages: apiMessages,
          temperature: 0.7,
          max_tokens: 1024,
          stream: false,
        },
        success: function (res: any) {
          if (res.statusCode === 200 && res.data && res.data.choices && res.data.choices[0]) {
            var reply = res.data.choices[0].message.content
            var html = mdToHtml(reply)
            var replyId = Date.now()
            var newMsgs = that.data.messages.slice()
            newMsgs.push({ id: replyId, role: 'assistant', content: reply, html: html })
            that.setData({ messages: newMsgs, loading: false, scrollToId: 'msg-' + replyId })
          } else {
            var errId = Date.now()
            var newMsgs2 = that.data.messages.slice()
            newMsgs2.push({ id: errId, role: 'assistant', content: '抱歉，API 返回异常（' + (res.statusCode || '未知') + '），请检查 API Key 是否正确。', html: '<text style="color:#c62828;">API 调用失败（' + (res.statusCode || '未知') + '），请检查 API Key。</text>' })
            that.setData({ messages: newMsgs2, loading: false })
          }
        },
        fail: function (err: any) {
          var failId = Date.now()
          var newMsgs3 = that.data.messages.slice()
          var errMsg = '网络请求失败'
          if (err && err.errMsg) errMsg = err.errMsg
          newMsgs3.push({ id: failId, role: 'assistant', content: errMsg, html: '<text style="color:#c62828;">网络请求失败，请检查网络连接。提示：请在小程序后台将 api.deepseek.com 加入 request 合法域名。</text>' })
          that.setData({ messages: newMsgs3, loading: false })
        },
      })
    },
  },
})
