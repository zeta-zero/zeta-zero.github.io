---
layout: post
title: Git 冲突处理、版本回看与远程同步
series: techs
modtime: 2023/11/06
---

切换分支时遇到 `you need to resolve your current index first`，最想做的往往是赶紧回到刚才还能编译的版本。先花半分钟确认一件事：**现在还有哪些改动只存在于这台电脑上？**

下面用 `main` 和 `origin/main` 举例。GitHub 是远程仓库的托管平台，处理冲突、比较版本和查看历史用的是本机的 Git。示例里的分支名、文件名和提交号都要换成自己的。

## 先看工作区、暂存区和分支

在仓库目录执行这组只读命令。

```bash
git status
git branch -vv
git diff --name-only --diff-filter=U
git diff
git diff --cached
```

| 命令 | 我会先看什么 |
| --- | --- |
| `git status` | 当前分支、正在进行的操作、冲突文件和未跟踪文件 |
| `git branch -vv` | 当前分支跟踪哪个远程分支，本机已知的领先或落后情况 |
| `git diff --name-only --diff-filter=U` | 索引里仍未合并的路径 |
| `git diff` | 工作区相对暂存区改了什么，冲突时还能看到未解决的差异 |
| `git diff --cached` | 已暂存、准备写入提交的改动 |

如果冲突处理到一半，先把值得保留的工作文件另存到仓库外，包括未跟踪文件。**新建分支只能固定一次提交的位置**，单靠它保存不了尚未提交的编辑。

## 看清是哪一步停住了

冲突文件可能来自合并、变基、拣选提交，甚至一次 `stash pop`。先读 `git status` 的完整提示，再选表里对应的一行。继续和中止二选一。

| 当前操作 | 解决冲突后继续 | 放弃本次操作 |
| --- | --- | --- |
| 合并分支 | `git merge --continue` | `git merge --abort` |
| 变基 | `git rebase --continue` | `git rebase --abort` |
| 拣选提交 | `git cherry-pick --continue` | `git cherry-pick --abort` |

### 继续合并的例子

假设 `src/config.h` 有一处冲突。一边把采样间隔改成了 100 ms，另一边调整了宏名和调用点。只保留某一边可能丢掉另一项需求。先统一宏名和单位，再从调用处确认值确实按毫秒使用。

编辑文件，去掉冲突标记并运行项目测试。随后只暂存这次确认过的文件。

```bash
git add -- src/config.h
git diff --cached -- src/config.h
git diff --cached --check
git diff --name-only --diff-filter=U
git status
```

最后一条冲突清单应为空。`--check` 会检查新出现的冲突标记和部分空白错误，无法替你判断采样周期是否正确。仅当状态提示正在合并、所有冲突已解决时，才执行 `git merge --continue`。变基可能在后续提交再次暂停，按新的状态重复处理即可。

### 想退出这次操作

已有未提交修改时，`git merge --abort` 可能无法完整恢复合并前的状态，尤其是合并后又编辑了同一文件。先备份，再中止，之后用 `git status` 和 `git diff` 对照。

过去我常记一条 `git reset --merge`。它在某些合并情形下很有用，但碰上自动暂存时，和 `git merge --abort` 的处理并不完全相同。若是 `git stash pop` 产生冲突，Git 通常保留该条暂存记录，先查 `git stash list`，手动解决后用 `git add` 标记完成。这种情况下没有一个待继续的 merge 操作。

## 不动当前文件，回看旧版本

只想知道“驱动在哪一次改坏了”，通常无需切换整个目录。

```bash
git log --oneline -n 12 -- src/config.h
git show HEAD~1:src/config.h
git diff HEAD~1 HEAD -- src/config.h
```

`HEAD~1` 表示当前提交沿第一父提交回退一步，前提是确实存在父提交。要看更早的版本，可以换成从日志里找到的提交号。

### 另开一份目录做对比

如果还要编译旧固件，先确认相邻目录 `../firmware-check` 不存在，再执行下面的命令。第二份工作区与原仓库共享提交历史，各自有独立的工作文件和暂存区。

```bash
git worktree add --detach ../firmware-check HEAD~1
git worktree list
```

在新目录编译旧版，尽量使用相同的编译器和参数。若准备保留在这份目录里的修改，先在新目录执行 `git switch -c investigate-timing`，再按正常流程提交。使用完毕、确认目录干净后，可在原仓库用 `git worktree remove ../firmware-check` 注销这份临时工作区，不要强制移除有改动的目录。

如果原工作区已经干净，也可以直接 `git switch --detach HEAD~1` 临时查看。结束时 `git switch -` 返回之前的分支。旧笔记里常见的 `git checkout 提交号` 也会进入分离 HEAD 状态，离开前记得给需要保留的新提交建分支。

## 跟上远端之前，先看两边差了多少

假设当前分支为 `main`，已跟踪 `origin/main`，工作区干净，且没有未完成的合并或变基。先更新远程跟踪引用，再比较差异。

```bash
git fetch origin
git rev-list --left-right --count HEAD...origin/main
git log --oneline --left-right HEAD...origin/main
git diff --stat HEAD origin/main
```

`rev-list` 的第一个数字表示仅本地有的提交数，第二个数字表示仅远端有的提交数。`git diff --stat` 则比较两个端点的文件内容。

| 输出示例 | 含义 | 下一步 |
| --- | --- | --- |
| `0 0` | 指向相同提交 | 无需同步 |
| `0 3` | 本地落后 3 个提交 | 核对日志后执行 `git merge --ff-only origin/main` |
| `2 0` | 本地多 2 个提交 | 检查这两次提交，决定是否发布 |
| `2 3` | 双方都有独立提交 | 先看两侧日志，按项目约定决定合并还是变基 |

`--ff-only` 要求能直接快进，分叉时会停下来。它适合“只想跟到已检查过的远程版本”的场景。`git reset --hard origin/main` 会重写当前分支指向，覆盖已跟踪文件的本地改动，也可能移除挡路的未跟踪文件，因此不适合做日常同步。

## 已经误操作了，先找提交

```bash
git reflog --date=local -n 20
```

从输出找到操作前的提交，先用 `git show --stat 提交号` 检查，再用 `git branch rescue-before-sync 提交号` 给它起个名字。这样可以从容比较两条分支，不必立刻改动工作区。

reflog 是本地引用变动记录，有保留期限。它不能保证找回从未提交、也没另存过的内容。对于已经共享出去的普通错误提交，可考虑在干净工作区使用 `git revert 提交号` 生成一次反向提交，保留团队可追溯的历史。

## 参考手册

- [状态说明](https://git-scm.com/docs/git-status)、[差异筛选](https://git-scm.com/docs/git-diff)和[左右提交计数](https://git-scm.com/docs/git-rev-list)
- [合并](https://git-scm.com/docs/git-merge)、[变基](https://git-scm.com/docs/git-rebase)、[拣选提交](https://git-scm.com/docs/git-cherry-pick)与[暂存工作](https://git-scm.com/docs/git-stash)
- [切换版本](https://git-scm.com/docs/git-switch)、[独立工作区](https://git-scm.com/docs/git-worktree)和[更新远程跟踪分支](https://git-scm.com/docs/git-fetch)
- [reset 各模式的影响](https://git-scm.com/docs/git-reset)、[reflog](https://git-scm.com/docs/git-reflog)和[反向提交](https://git-scm.com/docs/git-revert)
