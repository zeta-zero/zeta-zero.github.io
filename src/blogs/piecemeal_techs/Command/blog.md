---
layout: post
title: WSL、Docker 和 Linux 开发环境速查
series: techs
modtime: 2024/08/20
---

在 Windows 上调试一个容器里的网页，经常要同时开着 PowerShell、Ubuntu 和浏览器。网页打不开时，我按这个顺序查：发行版能否启动、Docker 能否连到引擎、容器里的进程是否正常、端口是否映射到预期地址。

这篇笔记用一个 Nginx 测试页把几步串起来。前两节在 **Windows PowerShell** 执行，后面的 Linux 命令在 **Ubuntu 终端** 执行。Docker 示例假设 Docker Desktop 已切换到 Linux 容器，或者已经有可用的本机 Docker Engine。

## WSL 版本和发行版

```powershell
wsl --version
wsl --status
wsl --list --verbose
wsl --list --online
```

`wsl --version` 显示 WSL 组件版本。`wsl -l -v` 是第三条的简写，列出已安装的发行版、运行状态，以及各自采用 WSL 1 还是 WSL 2。`wsl -l -o` 则列出可安装的发行版。两个列表用途不同。

第一次安装时，在管理员 PowerShell 中用 `wsl --install -d Ubuntu`，按照提示完成重启、用户名和密码设置。已经有发行版时，直接使用列表中的准确名称。例如装的是 `Ubuntu-24.04`，就把下面命令里的 `Ubuntu` 一并换掉。

| 想做什么 | PowerShell 命令 |
| --- | --- |
| 打开指定发行版 | `wsl -d Ubuntu` |
| 以已有 Linux 用户启动 | `wsl -d Ubuntu -u alice` |
| 把 Ubuntu 设为默认发行版 | `wsl --set-default Ubuntu` |
| 只查看运行中的发行版 | `wsl --list --running` |
| 查看发行版里的 IP 地址 | `wsl -d Ubuntu hostname -I` |
| 更新 WSL 组件 | `wsl --update` |
| 查看本机支持的参数 | `wsl --help` |

`wsl --terminate Ubuntu` 会结束指定发行版，`wsl --shutdown` 的影响范围更大，会停止所有运行中的发行版及 WSL 2 虚拟机。两者都会打断任务，先保存文件、结束编译，并确认没有数据库正在写入。

### 导出后，用另一个名字验证备份

这里假设 `D:\WSL` 已存在，备份文件、目标目录和新发行版名称都尚未使用。先停止写入数据的应用，再执行导出。逐条执行，若上一条失败不要继续。

```powershell
wsl --export Ubuntu D:\WSL\ubuntu-lab.tar
Get-Item -LiteralPath D:\WSL\ubuntu-lab.tar
wsl --import Ubuntu-Check D:\WSL\Ubuntu-Check D:\WSL\ubuntu-lab.tar --version 2
wsl -d Ubuntu-Check -- ls -la /home
```

- `--export` 把现有发行版写成归档，`--import` 用归档创建另一个发行版。还原验证保留原实例，便于比较。
- `--import-in-place` 用于符合要求的 ext4 虚拟硬盘文件，不能把 tar 文件直接拿来用。
- 打开副本后，再检查项目文件、登录用户和关键配置。`/mnt/c` 等外部挂载的数据要单独备份。
- `--unregister` 会删除发行版及其数据，不能当成普通的退出命令。若只是需要进入另一个环境，使用 `-d` 即可。

## Docker 本机启动一个测试页

先看客户端连接的是哪一个引擎。如果 `docker version` 只显示 Client，随后提示无法连接，先确认 Docker Desktop 或 Engine 已启动，并检查当前 context，暂时不用排查 Nginx。

```powershell
docker context show
docker version
docker ps -a
```

确认是本机引擎，且没有名为 `island-web` 的容器。首次运行时需要网络拉取镜像。下面将 Windows 本机回环地址上的 8080 端口映射到容器的 80 端口。

```powershell
docker pull nginx:alpine
docker run -d --name island-web -p 127.0.0.1:8080:80 nginx:alpine
docker port island-web
(Invoke-WebRequest -Uri http://127.0.0.1:8080 -UseBasicParsing).StatusCode
```

期待看到 `80/tcp -> 127.0.0.1:8080` 和 HTTP 状态码 `200`。用浏览器打开 `http://127.0.0.1:8080` 也应能看到欢迎页。这里显式写回环地址，避免默认向所有主机接口发布服务。旧版 Docker 的回环端口隔离有例外，涉及敏感服务时还要核对[端口发布说明](https://docs.docker.com/engine/network/port-publishing/)。

### 进程、配置和日志

```powershell
docker ps -a --filter name=island-web
docker logs --tail 30 island-web
docker exec island-web nginx -t
docker stats --no-stream island-web
```

| 现象 | 我会怎样查 |
| --- | --- |
| `name ... is already in use` | 用 `docker ps -a` 找到旧容器。若确实是自己的测试实例且已停止，用 `docker start island-web` |
| `port is already allocated` | 先查端口被谁占用。需要保留原服务时，另选未占用的主机端口和新容器名，访问地址也要同步修改 |
| 容器启动后立即变成 `Exited` | 用 `docker logs` 和 `docker inspect` 看启动错误、退出码及入口命令 |
| 容器运行但无法访问 | 核对 `docker port`，再看容器进程实际监听的地址和端口。`EXPOSE` 声明本身不会发布端口 |
| `docker exec` 提示找不到 `bash` | 精简镜像可能只有 `sh`，有些镜像连 shell 也不带。优先直接执行镜像已有的命令 |

用完测试页，可执行 `docker stop island-web`。下一次用 `docker start island-web` 复用已有配置。再次执行 `docker run` 会尝试新建容器。

### 容器、镜像和卷怎么区分

下面每组命令都以 `docker` 开头。带名称的操作先查目标，再决定是否改变状态。

| 对象 | 常用命令 | 用途 |
| --- | --- | --- |
| 容器生命周期 | `create`、`start`、`stop`、`restart` | 创建、启动、停止、重启。`run` 合并了创建和启动两步 |
| 容器进程 | `exec`、`top`、`logs`、`stats`、`wait` | 执行新命令、查看进程与资源、等待退出 |
| 文件变化 | `diff`、`cp` | 查看容器可写层的变化，在主机和容器之间复制文件 |
| 镜像 | `image ls`、`build`、`history`、`tag` | 列出、构建、查看构建历史、添加标签 |
| 镜像仓库 | `login`、`pull`、`push`、`logout` | 登录、拉取、发布、退出。发布前确认仓库名和可见范围 |
| 网络 | `network ls`、`network inspect`、`network create`、`network connect` | 检查或配置容器之间的网络 |
| 数据卷 | `volume ls`、`volume inspect`、`volume create` | 核对持久化存储的名字和挂载信息 |

临时运行一个命令常用 `--rm`，容器退出后会自动清理，排查启动失败时反而应保留容器。交互式终端常用 `-it`，后台服务用 `-d`。设置挂载点可用 `--mount`，先看清来源、目标和是否需要只读访问。

还有一组经常记混的归档命令。`docker image save` 和 `docker image load` 用于搬运镜像，`docker export` 导出容器文件系统，**不包含挂载卷中的数据**。数据库应使用其自身的备份和恢复流程单独验证。

## Ubuntu 软件包和网络

回到 Linux 终端。先确认发行版，再刷新包索引、查询安装来源。

```bash
cat /etc/os-release
sudo apt update
apt-cache policy iproute2
```

`apt update` 刷新可用包的索引。`apt upgrade` 会升级已安装的软件，影响范围大得多。安装单个工具时，没必要顺便升级整套系统。

```bash
sudo apt install iproute2
ip -brief address
ip route
ss -ltn
```

`ip -brief address` 看网卡地址，`ip route` 看默认路由，`ss -ltn` 看当前 Linux 网络命名空间的 TCP 监听端口。Windows、WSL 和容器有各自的运行环境，WSL 中的监听清单不一定覆盖 Docker Desktop 发布的全部端口。

安装 .NET 等版本相关的软件包时，先用 `apt-cache policy dotnet-sdk-8.0 aspnetcore-runtime-8.0` 核对当前软件源有没有候选版本，再按目标选择开发工具或运行时。

## 用 systemd 跑一次初始化任务

在 Linux 终端执行 `ps -p 1 -o comm=`。输出为 `systemd` 才继续。部分 WSL 环境需要先按[微软的 systemd 配置说明](https://learn.microsoft.com/zh-cn/windows/wsl/systemd)启用支持。WSL 里的发行版启动与 Windows 用户登录是两个不同事件。

要验证启动任务，先用一条只写日志的命令。确认文件名未被占用后，用 `sudoedit /etc/systemd/system/island-check.service` 创建以下单元。

```ini
[Unit]
Description=Island startup check

[Service]
Type=oneshot
ExecStart=/usr/bin/echo island-check-ready
RemainAfterExit=yes

[Install]
WantedBy=multi-user.target
```

加载配置并手动试跑一次。

```bash
sudo systemctl daemon-reload
sudo systemctl start island-check.service
systemctl status island-check.service --no-pager
sudo journalctl -u island-check.service -n 20 --no-pager
```

日志中出现 `island-check-ready`，服务状态显示 `active (exited)`，就符合这个例子的预期。`Type=oneshot` 等待命令执行结束，`RemainAfterExit=yes` 让 systemd 在命令成功退出后仍把单元视为活动状态，并没有留下后台进程。

确实需要随系统启动时再执行 `sudo systemctl enable island-check.service`。若以后改成实际脚本，使用绝对路径，确认解释器、执行权限和运行账号。单独写 `After=network.target` 只能约束启动顺序，不能证明外部服务已经可达。

## 官方速查

- [WSL 基本命令](https://learn.microsoft.com/zh-cn/windows/wsl/basic-commands)
- [容器命令](https://docs.docker.com/reference/cli/docker/container/)、[运行参数](https://docs.docker.com/engine/containers/run/)、[容器导出的限制](https://docs.docker.com/reference/cli/docker/container/export/)
- [Ubuntu 软件包管理](https://ubuntu.com/server/docs/how-to/software/package-management/)、[systemd 服务类型](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html)和[systemctl 操作](https://www.freedesktop.org/software/systemd/man/latest/systemctl.html)
