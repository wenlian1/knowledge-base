# 学习笔记

一个纯静态的 Markdown 知识库，部署在 GitHub Pages 上，无需数据库、无需构建工具。

- 站点地址：https://wenlian1.github.io/knowledge-base/
- 技术栈：原生 HTML / CSS / JavaScript + 一份自动生成的目录文件

## 新增一个章节

1. 在 `content/` 下新建 `.md` 文件（可以放在任意子目录，目录名即"分卷"）。
2. 文件开头写好元信息：

```markdown
---
title: 章节标题
section: 分卷名
order: 1
tags: [标签一, 标签二]
description: 一句话摘要
---

正文……
```

3. 提交并推送。GitHub Actions 会自动运行 `node scripts/build-manifest.mjs`，重新生成 `content/manifest.json` 并部署上线。

> 也可以手动在 GitHub 网页端新建文件，效果一样。

## 目录结构

```text
.
├── index.html                  # 页面骨架
├── site.json                   # 站点标题、描述、仓库地址
├── assets/
│   ├── css/style.css
│   └── js/{markdown.js, app.js}
├── content/                    # 所有笔记（Markdown）
│   ├── manifest.json           # 自动生成，勿手动编辑
│   ├── guide/
│   ├── basics/
│   └── notes/
├── scripts/build-manifest.mjs  # 扫描 md → 生成目录
└── .github/workflows/pages.yml # 自动部署
```

## 本地预览

```bash
node scripts/build-manifest.mjs
npx serve .
```

## 首次部署

仓库 Settings → Pages → Build and deployment → Source 选择 **GitHub Actions**。
之后每次推送 `main` 分支都会自动发布。
