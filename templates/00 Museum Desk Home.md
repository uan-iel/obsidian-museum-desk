---
cssclasses:
  - museum-desk-page
---

````museum-dashboard
layout: home
title: Museum Desk Home
cards:
  - area: hero
    kind: hero
    title: 今日焦点
    subtitle: Home Dashboard
    imageSlot: hero
    useSettingTitle: true
    body: |
      **今天最重要的一件事**

      - 英语输入 45 分钟
      - 完成一段写作推进
      - 晚上做一次复盘
    footer: 可在插件设置中替换这张背景图

  - area: study
    kind: progress
    title: 学习追踪
    subtitle: Weekly Streak
    imageSlot: study
    useSettingTitle: true
    value: 4
    max: 7
    body: |
      本周英语、阅读与复盘的完成率会放在这里。

  - area: focus
    kind: hero
    title: 专注时刻
    subtitle: Focus Window
    imageSlot: focus
    useSettingTitle: true
    body: |
      **今日建议**

      20:00 - 21:30 做深度写作  
      22:00 前记录情绪与身体状态
    footer: 也支持自定义图片

  - area: nav
    kind: nav
    title: 工作台入口
    subtitle: Spaces
    items:
      - label: 英语学习
        link: "[[10 English Studio]]"
        icon: "📘"
        note: 词汇、阅读、听力、复盘
      - label: 知识库
        link: "[[20 Knowledge Atlas]]"
        icon: "🗂"
        note: MOC、索引、项目材料
      - label: 随手记
        link: "[[30 Quick Capture]]"
        icon: "✍️"
        note: 想法、灵感、未整理清单
      - label: 写作台
        link: "[[40 Writing Desk]]"
        icon: "🪶"
        note: 当前项目、章节、素材
      - label: 任务管理
        link: "[[50 Task Garden]]"
        icon: "☑️"
        note: 今日任务、项目推进
      - label: 情绪记录
        link: "[[60 Mood Room]]"
        icon: "🌿"
        note: 情绪、恢复动作、周趋势
      - label: 健康追踪
        link: "[[70 Health Ledger]]"
        icon: "🥣"
        note: 睡眠、运动、饮食、体感

  - area: today
    kind: panel
    title: 今日单词
    subtitle: English
    module: english
    body: |
      - resonance
      - infer
      - nuance
      - articulate

      > [!tip] 建议
      > 把今天最想主动输出的 3 个词放在这里。

  - area: tasks
    kind: panel
    title: 今日任务
    subtitle: Tasks
    module: tasks
    body: |
      ```tasks
      not done
      due on today
      sort by priority
      ```

  - area: capture
    kind: panel
    title: 快速捕捉
    subtitle: Inbox
    module: capture
    body: |
      - [ ] 写下今天看到的一个好句子
      - [ ] 记录一个突然冒出的选题
      - [ ] 补一条灵感来源

  - area: english
    kind: metric
    title: 英语学习快照
    subtitle: Snapshot
    module: english
    metrics:
      - label: 今日输入
        value: 45m
      - label: 今日输出
        value: 18m
      - label: 本周词汇
        value: 62
      - label: 复盘次数
        value: 3

  - area: mood
    kind: panel
    title: 本周情绪
    subtitle: Mood
    module: mood
    body: |
      - 周一：平稳
      - 周二：疲惫
      - 周三：投入
      - 周四：轻松

      > [!quote] 自我提醒
      > 不追求一天完美，追求持续回到状态。

  - area: health
    kind: metric
    title: 健康习惯
    subtitle: Health
    module: health
    metrics:
      - label: 睡眠
        value: 7.4h
      - label: 喝水
        value: 6杯
      - label: 步数
        value: 8.2k
      - label: 运动
        value: 25m

  - area: writing
    kind: panel
    title: 写作进度
    subtitle: Writing
    module: writing
    body: |
      - 当前项目：英语学习方法手册
      - 本周字数：3,200
      - 下一步：补写“输出闭环”一节
````
