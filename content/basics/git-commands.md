---
title: Git 常用命令
section: 编程基础
order: 1
tags: [Git, 版本控制]
description: 从初始化到推送，日常最常用的一组命令与场景。
updated: 2026-12-09
---

# Git 常用命令

## 仓库初始化

```bash
git init                      # 在当前目录初始化仓库
git remote add origin <url>   # 关联远程仓库
git clone <url>               # 或者直接克隆已有仓库
```

## 日常提交

```bash
git status            # 看改动了什么
git add .             # 暂存全部改动
git add src/app.js    # 只暂存指定文件
git commit -m "feat: 新增搜索功能"
git push
```

## 分支

```bash
git switch -c feature/search   # 新建并切换到新分支
git switch main                # 切回主干
git branch -d feature/search   # 删除已合并分支
git merge feature/search       # 合并分支
```

## 查看历史

```bash
git log --oneline --graph --all
git diff                 # 未暂存的改动
git diff --staged        # 已暂存的改动
git show <commit>        # 查看某次提交
```

## 回退与修复

| 场景 | 命令 |
| --- | --- |
| 撤销工作区某个文件的修改 | `git restore <file>` |
| 取消暂存 | `git restore --staged <file>` |
| 修改上一条提交信息 | `git commit --amend` |
| 回退到某次提交（保留改动） | `git reset --soft <commit>` |

> `git reset --hard`、`git push --force` 会丢失数据，动手前先确认没有别人的提交。

## 提交信息约定

一个清晰的提交信息大致长这样：

```text
feat: 新增 Markdown 目录自动生成
fix: 修复移动端侧边栏遮挡内容
docs: 补充新增章节的说明
refactor: 抽离高亮逻辑
```

前缀用 `feat` / `fix` / `docs` / `style` / `refactor` / `chore`，一眼就能看懂这次改动的性质。

## 常见问题

**推不上去，提示 non-fast-forward？**

说明远程有你本地没有的提交，先拉取再合并：

```bash
git pull --rebase
git push
```

**改错了文件想整体丢弃？**

用 `git restore .` 只影响工作区，不会动提交历史，比硬回退安全。
