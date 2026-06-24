---
cssclasses:
  - museum-desk-page
---

````museum-dashboard
layout: english
title: English Studio
cards:
  - area: hero
    kind: hero
    title: 英语学习工作台
    subtitle: Input · Output · Review
    imageSlot: study
    body: |
      把英语学习拆成输入、输出、复盘和词汇系统，首页只看重点，详细内容都在这里推进。

  - area: stats
    kind: metric
    title: 学习指标
    subtitle: Weekly Snapshot
    module: english
    metrics:
      - label: 输入时长
        value: 4.5h
      - label: 输出时长
        value: 1.2h
      - label: 新词
        value: 62
      - label: 复盘
        value: 3次

  - area: focus
    kind: panel
    title: 今日主线
    subtitle: Focus
    body: |
      - 阅读 1 篇英文文章
      - 精听 15 分钟
      - 输出 1 段自己的总结

  - area: nav
    kind: nav
    title: 学习区域
    subtitle: Maps
    items:
      - label: 单词库
        link: "[[Vocabulary Deck]]"
        icon: "🗃"
      - label: 阅读材料
        link: "[[Reading Shelf]]"
        icon: "📚"
      - label: 听力材料
        link: "[[Listening Shelf]]"
        icon: "🎧"
      - label: 复盘笔记
        link: "[[Review Log]]"
        icon: "🔁"

  - area: main
    kind: panel
    title: 词汇与任务
    subtitle: Active Work
    body: |
      ## 今日主动词汇

      - infer
      - nuance
      - sustain
      - align

      ## 今日任务

      ```tasks
      not done
      path includes English
      sort by due
      ```

  - area: side
    kind: panel
    title: 学习复盘
    subtitle: Notes
    body: |
      > [!tip] 复盘模板
      > 今天输入了什么？  
      > 哪个表达最想带走？  
      > 明天继续什么？
````
