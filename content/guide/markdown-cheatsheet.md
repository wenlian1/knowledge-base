---
title: Markdown 语法速查
section: 入门指南
order: 2
tags: [Markdown, 排版]
description: 写笔记时最常用的语法，复制即可用。
updated: 2026-12-09
---

# Markdown 语法速查

## 标题

用 `#` 表示层级，一级到六级。笔记正文建议从二级开始用，一级留给标题本身。

## 强调

- **加粗**：`**文字**`
- *斜体*：`*文字*`
- ~~删除线~~：`~~文字~~`
- 行内代码：`` `npm run build` ``

## 列表

无序列表用 `-`，有序列表用 `1.`，缩进两个空格即可嵌套：

- 第一章
  - 第一节
  - 第二节
- 第二章

需要待办清单时，写成 `- [ ]` 与 `- [x]`：

- [x] 搭建知识库站点
- [ ] 补充课程笔记
- [ ] 整理读书摘录

## 引用

> 好记性不如烂笔头。
>
> 引用块也支持嵌套列表与代码。

## 表格

| 命令 | 说明 |
| --- | --- |
| `git status` | 查看工作区状态 |
| `git log` | 查看提交历史 |

## 代码块

在三个反引号后写语言名，会自动着色并出现复制按钮：

```javascript
const chapters = manifest.chapters
  .filter((c) => c.section === '读书笔记')
  .sort((a, b) => a.order - b.order);

console.log(`共 ${chapters.length} 篇`);
```

```python
def summarize(text: str, limit: int = 120) -> str:
    """截取摘要"""
    return text[:limit] + ('…' if len(text) > limit else '')
```

```bash
#!/usr/bin/env bash
set -euo pipefail
node scripts/build-manifest.mjs
```

## 链接与图片

- 外部链接：`[GitHub](https://github.com)`
- 站内章节：`[开始使用](#/guide/start-here)`
- 图片：`![说明文字](assets/demo.png)`，把图片放进仓库任意目录，用相对路径引用即可

## 分隔线

---

`---` 单独一行就是上面这条线。
