---
cssclasses:
  - museum-desk-page
---

````museum-dashboard
layout: tasks
title: Task Garden
cards:
  - area: hero
    kind: hero
    title: 任务管理
    subtitle: Daily Flow
    imageSlot: focus
    body: |
      保持任务页面只是“看得清、选得准、推进稳”，不改 Tasks 原生能力。

  - area: stats
    kind: metric
    title: 今日概况
    subtitle: Snapshot
    module: tasks
    metrics:
      - label: 今日到期
        value: 4
      - label: 进行中
        value: 7
      - label: 已完成
        value: 3
      - label: 搁置
        value: 2

  - area: focus
    kind: panel
    title: 选择原则
    subtitle: Focus
    body: |
      - 先做最有后果的一件
      - 再做能形成势能的一件
      - 最后处理维护型小任务

  - area: nav
    kind: nav
    title: 任务视角
    subtitle: Queries
    items:
      - label: 今日
        link: "#today"
        icon: "📅"
      - label: 本周
        link: "#week"
        icon: "🗓"
      - label: 项目
        link: "#projects"
        icon: "🧩"
      - label: 复盘
        link: "#review"
        icon: "🔎"

  - area: main
    kind: panel
    title: 任务查询区
    subtitle: Tasks
    module: tasks
    body: |
      ## 今日

      ```tasks
      not done
      due on today
      sort by priority
      ```

      ## 本周

      ```tasks
      not done
      due before in 7 days
      sort by due
      ```

  - area: side
    kind: panel
    title: 项目与复盘
    subtitle: Review
    body: |
      - 哪个项目卡住了？
      - 哪个任务其实该删掉？
      - 哪个动作最能给明天减负？
````
