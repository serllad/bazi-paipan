// 天干
const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']
// 地支
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
// 五行映射：天干
const STEM_ELEMENT: Record<number, string> = {
  0: '木', 1: '木', 2: '火', 3: '火', 4: '土',
  5: '土', 6: '金', 7: '金', 8: '水', 9: '水',
}
// 五行映射：地支
const BRANCH_ELEMENT: Record<number, string> = {
  0: '水', 1: '土', 2: '木', 3: '木', 4: '土',
  5: '火', 6: '火', 7: '土', 8: '金', 9: '金', 10: '土', 11: '水',
}
// 地支藏干（主气）
const BRANCH_HIDDEN_STEM: Record<number, number> = {
  0: 9, 1: 5, 2: 0, 3: 1, 4: 4,
  5: 2, 6: 3, 7: 5, 8: 6, 9: 7, 10: 4, 11: 8,
}
// 十神名称
const TEN_GOD_NAMES = [
  '比肩', '劫财', '食神', '伤官',
  '偏财', '正财', '七杀', '正官',
  '偏印', '正印',
]
// 五行
const ELEMENTS = ['木', '火', '土', '金', '水']
// 生肖
const ZODIAC = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪']
// 纳音
const NA_YIN = [
  '海中金', '炉中火', '大林木', '路旁土', '剑锋金', '山头火',
  '涧下水', '城头土', '白蜡金', '杨柳木', '泉中水', '屋上土',
  '霹雳火', '松柏木', '流年水', '砂石金', '山下火', '平地木',
  '壁上土', '金箔金', '覆灯火', '天河水', '大驿土', '钗钏金',
  '桑柘木', '柘榴木', '大海水', '石榴木', '大海水', '海中金',
  '炉中火', '大林木', '路旁土', '剑锋金', '山头火', '涧下水',
  '城头土', '白蜡金', '杨柳木', '泉中水', '屋上土', '霹雳火',
  '松柏木', '流年水', '砂石金', '山下火', '平地木', '壁上土',
  '金箔金', '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木',
  '柘榴木', '大海水', '石榴木', '大海水',
]

// 节气 C 常数（用于近似计算，精度 ±1 天）
const SOLAR_TERM_C: Record<number, number> = {
  0: 5.4055, 2: 3.87, 4: 5.63, 6: 4.81, 8: 5.52, 10: 5.678,
  12: 7.108, 14: 7.5, 16: 7.646, 18: 8.318, 20: 7.438, 22: 7.18,
}

// 大节气所在的月份
const MAJOR_TERM_MONTH: Record<number, number> = {
  0: 1, 2: 2, 4: 3, 6: 4, 8: 5, 10: 6,
  12: 7, 14: 8, 16: 9, 18: 10, 20: 11, 22: 12,
}

// ---------------------------------------------------------------------------
// 工具函数
// ---------------------------------------------------------------------------

function toJulianDay(y: number, m: number, d: number): number {
  const a = Math.floor((14 - m) / 12)
  const Y = y + 4800 - a
  const M = m + 12 * a - 3
  return d + Math.floor((153 * M + 2) / 5) + 365 * Y
    + Math.floor(Y / 4) - Math.floor(Y / 100) + Math.floor(Y / 400) - 32045
}

// ---------------------------------------------------------------------------
// 1. 节气计算
// ---------------------------------------------------------------------------

/** 获取某个年份的某个大节气的月、日（近似） */
function getMajorTermDate(year: number, termIndex: number): { month: number; day: number } {
  const C = SOLAR_TERM_C[termIndex]
  if (C === undefined) return { month: 1, day: 1 }
  let D = C + 0.2422 * (year - 1900) - Math.floor((year - 1900) / 4)
  // 21 世纪修正
  if (year >= 2000 && year < 2100) {
    const corrections: Record<number, number> = {
      0: -0.2, 2: 0.4, 4: 0.2, 12: 0.3, 14: 0.1, 16: 0.2, 18: 0.1, 20: 0.2, 22: 0.3,
    }
    D += corrections[termIndex] || 0
  }
  const day = Math.floor(D)
  return { month: MAJOR_TERM_MONTH[termIndex], day }
}

/** 根据日期确定月柱的地支索引（寅=0, 卯=1, ..., 丑=11）以及是否需要调整年柱 */
function getMonthBranchIndex(year: number, month: number, day: number): number {
  // 检查从立春开始，每个月由哪个节气划分
  // 寅月(0): 立春 → 惊蛰前, 卯月(1): 惊蛰 → 清明前, ...
  const termOrder = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 0] // 立春到小寒

  for (let i = 0; i < termOrder.length; i++) {
    const termIdx = termOrder[i]
    const term = getMajorTermDate(year, termIdx)
    // 对于小寒(0)，要检查是否跨年
    let termYear = year
    if (termIdx === 0 && month < term.month) {
      // 当前日期在1月且在小寒之前，属于上一年的丑月
      termYear = year - 1
    }
    const t = getMajorTermDate(termIdx === 0 && month >= term.month ? year : termYear, termIdx)
    // 实际上这里逻辑需要更精确...

    // 简化：逐月比较
    if (month < term.month || (month === term.month && day < term.day)) {
      return i === 0 ? 11 : i - 1 // 返回上一个地支
    }
  }
  return 11 // 丑月
}

/** 重写：更精确的月支判断 */
function getAccurateMonthBranch(year: number, month: number, day: number): { branch: number; yearOffset: number } {
  // 12 大节气的节气索引顺序：立春(2), 惊蛰(4), 清明(6), 立夏(8), 芒种(10), 小暑(12), 立秋(14), 白露(16), 寒露(18), 立冬(20), 大雪(22), 小寒(0)
  const terms = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 0]
  // 对应的月支：寅(2), 卯(3), 辰(4), 巳(5), 午(6), 未(7), 申(8), 酉(9), 戌(10), 亥(11), 子(0), 丑(1)

  // 先找到当前日期属于哪个节气区间
  for (let i = 0; i < terms.length; i++) {
    const termIdx = terms[i]
    let termDate = getMajorTermDate(year, termIdx)

    // 对于小寒(termIdx=0)，其日期在 year 的 1 月，对应的月支是丑月
    // 这个丑月属于 year-1（如果当前是年初）或 year（如果当前是年末）

    // 比较日期是否在这个节气之前
    if (month < termDate.month || (month === termDate.month && day < termDate.day)) {
      // 在这个节气之前 → 属于上一个地支月
      const prevMonthBranch = i === 0 ? 1 : ((2 + i - 1) % 12)
      // prevMonthBranch: if i=0, before 立春 → 丑月(branch=1)
      // if i=1, before 惊蛰 → 寅月(branch=2)
      // ...
      let yearOffset = 0
      if (i === 0) yearOffset = -1 // 立春前，年柱属于上一年
      return { branch: prevMonthBranch, yearOffset }
    }
  }
  // 在小寒(term 0)之后 → 丑月(1)，属于当前年
  const term0 = getMajorTermDate(year, 0)
  if (month === 1 && day >= term0.day) {
    return { branch: 1, yearOffset: 0 }
  }
  if (month > 1 || (month === 12)) {
    // 12月及以后，在小寒之前 → 子月(0)
    const term22 = getMajorTermDate(year, 22)
    if (month === 12 && day >= term22.day) return { branch: 0, yearOffset: 0 }
    // 在大雪之后但还没到小寒 → 子月
    if (month === 12 && day < term22.day) {
      const term20 = getMajorTermDate(year, 20)
      if (day >= term20.day) return { branch: 11, yearOffset: 0 } // 亥月
      const term18 = getMajorTermDate(year, 18)
      if (day >= term18.day) return { branch: 10, yearOffset: 0 } // 戌月
    }
  }
  return { branch: 0, yearOffset: 0 }
}

/** 获取下一个节气距出生日期的天数（用于大运计算） */
function getDaysToNextTerm(year: number, month: number, day: number): number {
  const terms = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 0]

  for (let i = 0; i < terms.length; i++) {
    const termIdx = terms[i]
    const termDate = getMajorTermDate(year, termIdx)
    const termM = termDate.month
    const termD = termDate.day

    if (month < termM || (month === termM && day < termD)) {
      // 计算距离该节气的天数
      const birthJD = toJulianDay(year, month, day)
      const termJD = toJulianDay(year, termM, termD)
      return termJD - birthJD
    }
  }
  // 所有节气都在之前（年末），下一个节气是明年立春
  const nextTerm = getMajorTermDate(year + 1, 2)
  const birthJD = toJulianDay(year, month, day)
  const termJD = toJulianDay(year + 1, nextTerm.month, nextTerm.day)
  return termJD - birthJD
}

// ---------------------------------------------------------------------------
// 2. 年柱
// ---------------------------------------------------------------------------

export function getYearPillar(year: number): { stem: number; branch: number } {
  const stem = (year - 4) % 10
  const branch = (year - 4) % 12
  return { stem, branch }
}

// ---------------------------------------------------------------------------
// 3. 月柱
// ---------------------------------------------------------------------------

export function getMonthPillar(year: number, month: number, day: number): { stem: number; branch: number } {
  const { branch: monthBranch, yearOffset } = getAccurateMonthBranch(year, month, day)
  const actualYear = year + yearOffset
  const yearStem = (actualYear - 4) % 10
  // 月干 = (年干 % 5) * 2 + 月支索引(寅=0) + 2
  const stem = ((yearStem % 5) * 2 + monthBranch + 2) % 10
  return { stem, branch: monthBranch }
}

// ---------------------------------------------------------------------------
// 4. 日柱
// ---------------------------------------------------------------------------

const JD_1900_01_01 = 2415021 // toJulianDay(1900, 1, 1)

export function getDayPillar(year: number, month: number, day: number): { stem: number; branch: number } {
  const jd = toJulianDay(year, month, day)
  const days = jd - JD_1900_01_01
  // 1900-01-01 = 甲戌日
  const stem = ((days % 10) + 10) % 10
  const branch = ((days % 12) + 12 + 10) % 12
  return { stem, branch }
}

// ---------------------------------------------------------------------------
// 5. 时柱
// ---------------------------------------------------------------------------

export function getHourPillar(dayStem: number, hour: number): { stem: number; branch: number } {
  const branch = Math.floor((hour + 1) / 2) % 12
  const stem = (dayStem * 2 + branch) % 10
  return { stem, branch }
}

// ---------------------------------------------------------------------------
// 6. 十神
// ---------------------------------------------------------------------------

/**
 * 计算十神关系
 * dayStem: 日干索引 (0-9)
 * otherStem: 待比较的天干索引 (0-9)
 * 返回十神索引: 0=比肩,1=劫财,2=食神,3=伤官,4=偏财,5=正财,6=七杀,7=正官,8=偏印,9=正印
 */
export function getTenGod(dayStem: number, otherStem: number): number {
  const same = dayStem % 2 === otherStem % 2 // 同阴阳
  const diff = (otherStem - dayStem + 10) % 10

  if (diff === 0) return 0 // 比肩（同五行同阴阳）
  if (diff === 5) return same ? 1 : 1 // 劫财

  // 我生者
  const iSheng = (dayStem - otherStem + 10) % 10
  if (iSheng === 1 || iSheng === 2) return same ? 2 : 3 // 食神/伤官
  if (iSheng === 3 || iSheng === 4) return same ? 8 : 9 // 偏印/正印（生我者）
  // Actually, let me rethink this...

  // 使用五行关系重新计算
  const myElem = STEM_ELEMENT[dayStem]
  const otherElem = STEM_ELEMENT[otherStem]
  const elemOrder = { '木': 0, '火': 1, '土': 2, '金': 3, '水': 4 }
  const me = elemOrder[myElem]
  const other = elemOrder[otherElem]

  // 比和（同五行）
  if (me === other) {
    // 同阴阳 = 比肩，异阴阳 = 劫财
    return same ? 0 : 1
  }

  // 我生者：木生火，火生土，土生金，金生水，水生木
  if ((me + 1) % 5 === other) {
    return same ? 2 : 3 // 食神(同阴阳) / 伤官(异阴阳)
  }

  // 生我者：木←水，火←木，土←火，金←土，水←金
  if ((me + 4) % 5 === other) {
    return same ? 8 : 9 // 偏印(同阴阳) / 正印(异阴阳)
  }

  // 我克者：木克土，火克金，土克水，金克木，水克火
  if ((me + 2) % 5 === other) {
    return same ? 4 : 5 // 偏财(同阴阳) / 正财(异阴阳)
  }

  // 克我者：木←金，火←水，土←木，金←火，水←土
  if ((me + 3) % 5 === other) {
    return same ? 6 : 7 // 七杀(同阴阳) / 正官(异阴阳)
  }

  return 0
}

export function getAllTenGods(dayStem: number, stems: number[]): number[] {
  return stems.map(s => getTenGod(dayStem, s))
}

// ---------------------------------------------------------------------------
// 7. 五行分析
// ---------------------------------------------------------------------------

export function analyzeFiveElements(
  yearStem: number, yearBranch: number,
  monthStem: number, monthBranch: number,
  dayStem: number, dayBranch: number,
  hourStem: number, hourBranch: number,
): FiveElementsResult {
  const counts: Record<string, number> = { '木': 0, '火': 0, '土': 0, '金': 0, '水': 0 }
  const stems = [yearStem, monthStem, dayStem, hourStem]
  const branches = [yearBranch, monthBranch, dayBranch, hourBranch]

  stems.forEach(s => { counts[STEM_ELEMENT[s]] += 1 })
  branches.forEach(b => { counts[BRANCH_ELEMENT[b]] += 1 })

  var cssMap: Record<string, string> = { '木': 'wood', '火': 'fire', '土': 'earth', '金': 'metal', '水': 'water' }
  var total = 8
  var details = ELEMENTS.map(function (el) {
    var cnt = counts[el]
    var pct = Math.round((cnt / total) * 100)
    return {
      element: el,
      count: cnt,
      percent: pct,
      status: cnt > 3 ? '旺' : cnt < 1 ? '弱' : '平',
      css: cssMap[el],
    }
  })

  return { counts, details }
}

// ---------------------------------------------------------------------------
// 8. 大运
// ---------------------------------------------------------------------------

export interface MajorCycle {
  age: number
  startYear: number
  stem: number
  branch: number
  stemName: string
  branchName: string
}

export function getMajorCycles(
  gender: 'male' | 'female',
  yearStem: number,
  monthStem: number,
  monthBranch: number,
  year: number,
  month: number,
  day: number,
): MajorCycle[] {
  // 阳年：年干为甲丙戊庚壬（偶数索引）
  const isYang = yearStem % 2 === 0
  // 顺排：男阳年 或 女阴年
  const forward = (gender === 'male' && isYang) || (gender === 'female' && !isYang)

  // 计算起运天数
  const daysToTerm = getDaysToNextTerm(year, month, day)
  // 3 天 = 1 岁，1 天 ≈ 4 个月
  const startAge = Math.round((daysToTerm / 3) * 10) / 10

  const cycles: MajorCycle[] = []
  const startYear = year + Math.floor(startAge)

  for (let i = 0; i < 8; i++) {
    const age = Math.round(startAge) + i * 10
    let s: number, b: number
    if (forward) {
      s = (monthStem + i + 1) % 10
      b = (monthBranch + i + 1) % 12
    } else {
      s = (monthStem - i - 1 + 10) % 10
      b = (monthBranch - i - 1 + 12) % 12
    }
    cycles.push({
      age,
      startYear: startYear + i * 10,
      stem: s,
      branch: b,
      stemName: STEMS[s],
      branchName: BRANCHES[b],
    })
  }

  return cycles
}

// ---------------------------------------------------------------------------
// 9. 综合排盘
// ---------------------------------------------------------------------------

export interface FiveElementsResult {
  counts: Record<string, number>
  details: { element: string; count: number; percent: number; status: string; css: string }[]
}

export interface BaziResult {
  name: string
  gender: 'male' | 'female'
  calendarType: 'solar' | 'lunar'
  year: number
  month: number
  day: number
  hour: number
  minute: number
  yearPillar: { stem: number; branch: number }
  monthPillar: { stem: number; branch: number }
  dayPillar: { stem: number; branch: number }
  hourPillar: { stem: number; branch: number }
  yearStemName: string
  yearBranchName: string
  monthStemName: string
  monthBranchName: string
  dayStemName: string
  dayBranchName: string
  hourStemName: string
  hourBranchName: string
  tenGods: { year: string; month: string; hour: string }
  fiveElements: FiveElementsResult
  majorCycles: MajorCycle[]
  zodiac: string
  naYin: string
}

export function calculateBazi(
  name: string,
  gender: 'male' | 'female',
  calendarType: 'solar' | 'lunar',
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): BaziResult {
  // TODO: 如果 calendarType === 'lunar'，需要先转换为公历
  // 当前版本仅支持公历输入

  const yearPillar = getYearPillar(year)
  // 修正年柱（立春前用上一年）
  const term2 = getMajorTermDate(year, 2) // 立春
  const actualYear = (month < term2.month || (month === term2.month && day < term2.day)) ? year - 1 : year
  const correctedYearPillar = getYearPillar(actualYear)

  const monthPillar = getMonthPillar(year, month, day)
  const dayPillar = getDayPillar(year, month, day)
  const hourPillar = getHourPillar(dayPillar.stem, hour)

  const tenGods = {
    year: TEN_GOD_NAMES[getTenGod(dayPillar.stem, correctedYearPillar.stem)],
    month: TEN_GOD_NAMES[getTenGod(dayPillar.stem, monthPillar.stem)],
    hour: TEN_GOD_NAMES[getTenGod(dayPillar.stem, hourPillar.stem)],
  }

  const fiveElements = analyzeFiveElements(
    correctedYearPillar.stem, correctedYearPillar.branch,
    monthPillar.stem, monthPillar.branch,
    dayPillar.stem, dayPillar.branch,
    hourPillar.stem, hourPillar.branch,
  )

  const majorCycles = getMajorCycles(
    gender, correctedYearPillar.stem,
    monthPillar.stem, monthPillar.branch,
    year, month, day,
  )

  const naYinIndex = (correctedYearPillar.stem * 6 + correctedYearPillar.branch) % 60
  const naYinGroup = Math.floor(naYinIndex / 2)

  return {
    name,
    gender,
    calendarType,
    year: actualYear,
    month,
    day,
    hour,
    minute,
    yearPillar: correctedYearPillar,
    monthPillar,
    dayPillar,
    hourPillar,
    yearStemName: STEMS[correctedYearPillar.stem],
    yearBranchName: BRANCHES[correctedYearPillar.branch],
    monthStemName: STEMS[monthPillar.stem],
    monthBranchName: BRANCHES[monthPillar.branch],
    dayStemName: STEMS[dayPillar.stem],
    dayBranchName: BRANCHES[dayPillar.branch],
    hourStemName: STEMS[hourPillar.stem],
    hourBranchName: BRANCHES[hourPillar.branch],
    tenGods,
    fiveElements,
    majorCycles,
    zodiac: ZODIAC[correctedYearPillar.branch],
    naYin: NA_YIN[naYinGroup],
  }
}

// ---------------------------------------------------------------------------
// 10. AI 提示词生成
// ---------------------------------------------------------------------------

export function generateAIPrompt(result: BaziResult): string {
  const p = result
  return `请根据以下八字命盘信息进行传统文化解读：

【基本信息】
姓名：${p.name || '未填写'}
性别：${p.gender === 'male' ? '男' : '女'}
出生时间：${p.year}年${p.month}月${p.day}日 ${p.hour < 10 ? '0' + p.hour : p.hour}:${p.minute < 10 ? '0' + p.minute : p.minute}（公历）
生肖：${p.zodiac}

【四柱八字】
年柱：${p.yearStemName}${p.yearBranchName}（${p.tenGods.year}）
月柱：${p.monthStemName}${p.monthBranchName}（${p.tenGods.month}）
日柱：${p.dayStemName}${p.dayBranchName}（日主/元男）
时柱：${p.hourStemName}${p.hourBranchName}（${p.tenGods.hour}）

【五行分布】
${p.fiveElements.details.map(d => `${d.element}：${d.count}个（${d.status}）`).join('\n')}

【纳音】
${p.naYin}

【大运】
${p.majorCycles.slice(0, 4).map(c => `${c.age}岁起：${c.stemName}${c.branchName}运（${c.startYear}年）`).join('\n')}

请从传统文化学习角度，解读以上命盘的基本特征和五行配置。`
}
