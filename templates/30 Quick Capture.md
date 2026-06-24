---
cssclasses:
  - museum-desk-page
---

````museum-dashboard
layout: capture
title: Quick Capture
cards:
  - area: hero
    kind: hero
    title: 随手记与灵感箱
    subtitle: Inbox First
    imageSlot: focus
    body: |
      这是所有碎片想法的第一落点。先记住，再整理。

  - area: stats
    kind: metric
    title: 收件箱状态
    subtitle: Inbox State
    module: capture
    metrics:
      - label: 待整理
        value: 14
      - label: 新灵感
        value: 5
      - label: 草稿
        value: 3
      - label: 已归档
        value: 29

  - area: focus
    kind: panel
    title: 今日捕捉主题
    subtitle: Focus
    body: |
      - 句子
      - 问题
      - 选题
      - 突发感受

  - area: nav
    kind: nav
    title: 快速入口
    subtitle: Paths
    items:
      - label: 灵感
        link: "[[Inspiration Box]]"
        icon: "✨"
      - label: 问题清单
        link: "[[Question List]]"
        icon: "❓"
      - label: 素材摘录
        link: "[[Clip Notes]]"
        icon: "📎"
      - label: 待整理
        link: "[[Inbox Cleanup]]"
        icon: "🧺"

  - area: main
    kind: panel
    title: 收件箱
    subtitle: Inbox
    body: |
      - [ ] 今天听到的一句好表达
      - [ ] 一个关于学习节奏的观察
      - [ ] 写作项目可能的新结构
      - [ ] 需要回收进知识库的一条碎片

  - area: side
    kind: panel
    title: 整理规则
    subtitle: Rules
    body: |
      1. 有行动价值的进任务
      2. 有知识价值的进知识库
      3. 有表达价值的进写作素材
      4. 只有情绪价值的进情绪页
````
