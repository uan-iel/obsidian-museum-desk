---
cssclasses:
  - museum-desk-page
---

````museum-dashboard
layout: health
title: Health Ledger
cards:
  - area: hero
    kind: hero
    title: 健康管理
    subtitle: Sleep · Food · Movement
    imageSlot: focus
    body: |
      用更轻的方式记录身体状态，让健康和学习、写作节奏连接起来。

  - area: stats
    kind: metric
    title: 今日快照
    subtitle: Health Snapshot
    module: health
    metrics:
      - label: 睡眠
        value: 7.4h
      - label: 步数
        value: 8.2k
      - label: 喝水
        value: 6杯
      - label: 运动
        value: 25m

  - area: focus
    kind: panel
    title: 今日提醒
    subtitle: Focus
    body: |
      - 晚饭后走一走
      - 晚上少看刺激内容
      - 记录一下今天精力高低变化

  - area: nav
    kind: nav
    title: 追踪入口
    subtitle: Trackers
    items:
      - label: 睡眠
        link: "[[Sleep Log]]"
        icon: "🌙"
      - label: 饮食
        link: "[[Food Log]]"
        icon: "🥣"
      - label: 运动
        link: "[[Movement Log]]"
        icon: "🏃"
      - label: 体感
        link: "[[Body Notes]]"
        icon: "🫀"

  - area: main
    kind: panel
    title: 本周记录
    subtitle: Weekly Log
    body: |
      - 周一：睡眠一般，但输出状态不错
      - 周二：疲惫，晚上提早休息
      - 周三：运动后精力恢复明显

      ## 健康任务

      ```tasks
      not done
      tags include #health
      sort by due
      ```

  - area: side
    kind: panel
    title: 身体观察
    subtitle: Notes
    body: |
      你的健康页不一定要很“量化”，也可以只是帮助你看见：

      - 什么作息最稳
      - 什么输入会耗能
      - 什么运动对专注最有帮助
````
