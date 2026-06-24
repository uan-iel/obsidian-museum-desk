---
cssclasses:
  - museum-desk-page
---

````museum-dashboard
layout: knowledge
title: Knowledge Atlas
cards:
  - area: hero
    kind: hero
    title: 知识库总览
    subtitle: Maps · Projects · Notes
    imageSlot: hero
    body: |
      这里是你的知识导航中心，适合放长期主题、项目入口与最近更新。

  - area: stats
    kind: metric
    title: 库存快照
    subtitle: Snapshot
    module: knowledge
    metrics:
      - label: MOC
        value: 12
      - label: 项目
        value: 7
      - label: 最近更新
        value: 18
      - label: 待整理
        value: 24

  - area: focus
    kind: panel
    title: 当前研究焦点
    subtitle: Focus
    body: |
      - 英语学习系统化
      - 个人知识库结构
      - 写作工作流优化

  - area: nav
    kind: nav
    title: 索引入口
    subtitle: MOCs
    items:
      - label: 主题地图
        link: "[[Theme Map]]"
        icon: "🧭"
      - label: 项目索引
        link: "[[Project Hub]]"
        icon: "🗂"
      - label: 资料归档
        link: "[[Archive Shelf]]"
        icon: "🏷"
      - label: 近期笔记
        link: "[[Recent Notes]]"
        icon: "📝"

  - area: main
    kind: panel
    title: 知识库工作区
    subtitle: Main Workspace
    body: |
      ## 本周整理方向

      - [ ] 给英语学习主题做 MOC
      - [ ] 把写作资料按主题归档
      - [ ] 清理未命名笔记

      ## 最近想扩写的笔记

      - 学习闭环
      - 卡片盒结构
      - 写作素材回收

  - area: side
    kind: panel
    title: 使用建议
    subtitle: Workflow
    body: |
      > [!quote] 原则
      > 先能找到，再谈优雅。  
      > 先有结构，再追求复杂自动化。
````
