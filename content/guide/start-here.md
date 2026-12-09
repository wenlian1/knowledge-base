---
title: 开始使用：如何新增一个章节
section: 入门指南
order: 1
tags: [使用说明, Markdown, GitHub]
description: 三步把一篇新的 Markdown 笔记变成站点里的章节。
updated: 2026-12-09
---

# 开始使用

这个知识库没有数据库、没有后端，**所有内容就是仓库里的 Markdown 文件**。新增一章 = 新增一个 `.md` 文件。

## 三步新增章节

1. 在 `content/` 下新建一个文件夹（即"分卷"，例如 `content/notes/`）。
2. 在里面新建 `任意名字.md`，开头写上元信息（见下）。
3. 提交并推送，GitHub Actions 会自动重新生成目录并部署。

> 分卷名会显示在左侧栏，同一个 `section` 的文件会归到一组。

## 文件的开头：元信息

每篇笔记顶部用三条横线包裹一段信息，站点据此显示标题、分组与摘要：

```markdown
---
title: 我的第一篇笔记
section: 读书笔记
order: 1
tags: [心理学, 摘要]
description: 一句话说明这篇笔记讲什么。
updated: 2026-12-09
---

正文从这里开始……
```

| 字段 | 是否必填 | 作用 |
| --- | --- | --- |
| `title` | 否 | 章节标题；不写则取正文第一个一级标题 |
| `section` | 否 | 左侧栏的分卷名；不写则取文件夹名 |
| `order` | 否 | 同分卷内的排序，数字小的在前 |
| `tags` | 否 | 卡片上显示的标签，写成 `[a, b]` |
| `description` | 否 | 卡片与搜索结果的摘要 |
| `updated` | 否 | 更新时间，用于首页"最近更新" |

## 已经做好的互动功能

- **全文搜索**：按 `Ctrl + K`（macOS 为 `⌘ K`）或直接按 `/`，标题与正文一起搜。
- **目录导航**：右侧自动生成本篇的二级、三级标题目录，滚动时高亮当前小节。
- **代码复制**：鼠标移到代码块上，右上角出现"复制"按钮。
- **深浅色主题**：右上角切换，选择会被记住。
- **上一篇 / 下一篇**：按目录顺序自动串联。
- **锚点分享**：点击标题右侧的 `#` 可复制该小节的直链。

## 内容放在哪里

```text
content/
├── guide/
│   ├── start-here.md
│   └── markdown-cheatsheet.md
├── basics/
│   ├── git-commands.md
│   └── linux-commands.md
└── notes/
    └── reading-notes.md
```

文件夹可以随意增加，层级不限；层级越深，`slug` 越长，但访问方式不变。

## 本地预览

如果你想把仓库拉到本地改，先启动一个静态服务再打开页面（直接双击 `index.html` 会因为浏览器限制读不到目录文件）：

```bash
node scripts/build-manifest.mjs
npx serve .
```

改完 Markdown 记得重新运行一次生成脚本，或者直接推送让 Actions 处理。
