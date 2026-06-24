---
cssclasses:
  - museum-desk-page
---

````museum-dashboard
layout: writing
title: Writing Desk
cards:
  - area: hero
    kind: hero
    title: 写作台
    subtitle: Draft · Research · Finish
    imageSlot: hero
    body: |
      为长文、博客、随笔和项目写作准备的一张总控台。

  - area: stats
    kind: metric
    title: 写作快照
    subtitle: Progress
    module: writing
    metrics:
      - label: 本周字数
        value: 3200
      - label: 草稿
        value: 6
      - label: 进行中
        value: 2
      - label: 已完成
        value: 11

  - area: focus
    kind: progress
    title: 当前项目推进
    subtitle: Project Progress
    value: 38
    max: 100
    body: |
      当前项目：英语学习方法手册

  - area: nav
    kind: nav
    title: 写作入口
    subtitle: Spaces
    items:
      - label: 当前项目
        link: "[[Current Draft]]"
        icon: "🪶"
      - label: 章节列表
        link: "[[Chapter Index]]"
        icon: "📚"
      - label: 素材库
        link: "[[Writing Sources]]"
        icon: "🗃"
      - label: 选题池
        link: "[[Idea Pool]]"
        icon: "💡"

  - area: main
    kind: panel
    title: 主写作区
    subtitle: Main Drafting
    body: |
      ## 当前章节

      - Chapter 1: 为什么学习总是断掉
      - Chapter 2: 如何做输入输出闭环

      ## 今日写作任务

      ```tasks
      not done
      tags include #writing
      sort by due
      ```

  - area: side
    kind: panel
    title: 写作提示
    subtitle: Notes
    body: |
      > [!tip] 提醒
      > 先写完整，再做精修。  
      > 写作面板重点是保持推进感，而不是一次写完。
````
