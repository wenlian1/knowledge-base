---
title: Linux 命令速查
section: 编程基础
order: 2
tags: [Linux, Shell]
description: 文件、进程、网络、权限四类高频命令，遇到再查。
updated: 2026-12-09
---

# Linux 命令速查

## 文件与目录

```bash
ls -lah              # 列出文件（含隐藏文件、人类可读大小）
cd /var/log          # 切换目录
pwd                  # 当前路径
cp -r src dest       # 递归复制
mv old.txt new.txt   # 移动 / 重命名
rm -rf build         # 递归删除（谨慎）
find . -name "*.log" # 按名字查找
du -sh *             # 查看各目录占用
```

## 文本处理

```bash
cat access.log                  # 输出文件内容
tail -f app.log                 # 实时跟踪日志
grep -rn "timeout" .            # 递归搜索并显示行号
sed -i 's/old/new/g' config.yml # 批量替换
awk '{print $1}' access.log     # 取第一列
wc -l file.txt                  # 统计行数
```

## 进程与端口

```bash
ps aux | grep node     # 查找进程
top                    # 资源占用
kill -9 <pid>          # 强制结束进程
lsof -i :8080          # 谁占用了 8080 端口
```

## 权限

| 数字 | 含义 |
| --- | --- |
| 7 | 读 + 写 + 执行 |
| 6 | 读 + 写 |
| 5 | 读 + 执行 |
| 4 | 只读 |

```bash
chmod 755 deploy.sh    # 所有者可读写执行，其他人可读可执行
chown -R www:www site  # 修改属主
```

## 网络

```bash
curl -I https://example.com     # 只看响应头
ping -c 4 github.com            # 连通性
ssh user@1.2.3.4                # 远程登录
scp file.txt user@host:/tmp/    # 远程复制
```

## 磁盘与系统

```bash
df -h            # 磁盘剩余空间
free -h          # 内存占用
uname -a         # 系统信息
uptime           # 运行时长与负载
```
