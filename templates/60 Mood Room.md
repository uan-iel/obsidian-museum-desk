---
cssclasses:
  - museum-desk-page
---

````museum-dashboard
layout: mood
title: Mood Room
cards:
  - area: hero
    kind: hero
    title: 情绪管理
    subtitle: Observe · Name · Recover
    imageSlot: study
    body: |
      这里不追求“永远状态好”，只帮助你更快觉察和恢复。

  - area: stats
    kind: metric
    title: 一周概况
    subtitle: Weekly Mood
    module: mood
    metrics:
      - label: 平稳日
        value: 4
      - label: 低能量
        value: 2
      - label: 高投入
        value: 3
      - label: 恢复动作
        value: 5

  - area: focus
    kind: panel
    title: 今日状态
    subtitle: Check-in
    body: |
      - 当前情绪：平静但略疲惫
      - 主要触发：任务密集
      - 恢复动作：散步 + 提前结束输入

  - area: nav
    kind: nav
    title: 记录入口
    subtitle: Spaces
    items:
      - label: 每日记录
        link: "[[Mood Daily Log]]"
        icon: "🌙"
      - label: 触发因素
        link: "[[Mood Triggers]]"
        icon: "⚡"
      - label: 恢复动作
        link: "[[Recovery Menu]]"
        icon: "🫖"
      - label: 周复盘
        link: "[[Mood Weekly Review]]"
        icon: "📈"

  - area: main
    kind: panel
    title: 周趋势
    subtitle: Trend
    body: |
      - 周一：紧绷
      - 周二：恢复
      - 周三：专注
      - 周四：稳定
      - 周五：轻松

      > [!quote] 记录不是为了评判自己，而是为了更早看见变化。

  - area: side
    kind: panel
    title: 恢复动作清单
    subtitle: Recovery
    body: |
      - 走 15 分钟
      - 洗澡
      - 关掉输入源
      - 写 5 行感受
      - 只保留 1 个任务
````
