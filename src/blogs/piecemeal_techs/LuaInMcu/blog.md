---
layout: post
title: 把 Lua 5.4 移植到单片机：从 C 函数到脚本调用
series: techs
modtime: 2022/11/11
---

一块采集板上，ADC 的驱动和校准由 C 负责，报警阈值却可能每周都要调整。这样的分工很适合试试 Lua。先用固定的采样值跑通一次调用，再把真实驱动接进去，调试时就能分清是硬件、算法，还是脚本接口出了问题。

下文使用 **Lua 5.4**。目标是让脚本调用 `board.millivolts(2048)`，得到整数 `1650`，再把值交回 C。示例只运行固件内置、来源可信的脚本。

## 先决定编进哪些文件

从 Lua 源码的 `src` 目录开始。先按同一版本的 Makefile 对照源文件，保留原始目录，裁剪通过工程配置完成。

| 文件或选项 | 怎么处理 |
| --- | --- |
| `lua.c`、`luac.c` | 分别是命令行解释器和编译器入口。将这两个文件排除出固件构建，避免和自己的 `main` 冲突 |
| 核心源码与 `lauxlib.c` | 本例需要虚拟机、解析器和辅助库。脚本以文本加载，不能省掉解析器 |
| `linit.c` 和标准库 | 调用 `luaL_openlibs` 时要链接相应的库。本例按需注册自定义模块，不依赖全量标准库 |
| `lua.h`、`lauxlib.h`、`lualib.h` | 分别提供核心 API、辅助函数和标准库入口。调用哪些接口就包含对应头文件 |
| `luaconf.h` | `LUA_32BITS` 可让整数和浮点数都使用 32 位。先评估数值范围和精度，再统一配置所有编译单元 |

只把 `LUA_32BITS` 设为 1，无法保证固件就能装下。先用默认配置跑通，在相同优化等级下比较 Flash 占用和运行时分配峰值，再决定是否切换。32 位有符号整数连当前的 Unix 毫秒时间戳都装不下，时间接口也要一起设计。

有时明明没开 `os` 库，链接器仍然报 `undefined reference to time`。Lua 5.4 的 `lstate.c` 默认会在创建状态时调用 `time(NULL)` 参与种子初始化。先从链接映射文件找出引用位置，再核对平台 C 库的时间支持和本版本的配置接口。不要为了消掉链接错误就假定板子已经有实时时钟。

## 给脚本一个可测的接口

先做一个小模块。输入是 12 位 ADC 码，假设满量程对应 3300 mV，采用端点线性换算并四舍五入。这个模型用来测试脚本接口，实测电压还要看芯片的数据手册、参考电压和校准参数。

下面两段 C 代码顺序放进同一个文件。

```c
#include <stdio.h>
#include "lua.h"
#include "lauxlib.h"

static int millivolts(lua_State *L)
{
    luaL_argcheck(L, lua_isinteger(L, 1), 1, "integer expected");
    lua_Integer raw = lua_tointeger(L, 1);
    luaL_argcheck(L, raw >= 0 && raw <= 4095, 1, "expected 0..4095");

    lua_pushinteger(L, (raw * 3300 + 2047) / 4095);
    return 1;
}

static int open_board(lua_State *L)
{
    static const luaL_Reg functions[] = {
        {"millivolts", millivolts},
        {NULL, NULL}
    };
    luaL_newlib(L, functions);
    return 1;
}

static int register_board(lua_State *L)
{
    luaL_requiref(L, "board", open_board, 1);
    lua_pop(L, 1);
    return 0;
}
```

这里有三个容易写错的地方。

1. C 函数的 `return 1` 表示**栈顶有一个返回值**。要返回 1650，先用 `lua_pushinteger` 把数压栈。
2. `luaL_newlib` 接收实际的注册数组，末尾用 `{NULL, NULL}` 结束。不要先把数组退化成指针再传入这个宏。
3. `luaL_requiref` 最后一个参数为 1，模块会以全局名 `board` 提供给脚本。它还会在栈顶留下一份模块表，用完弹出。

如果只有单个函数，也可以在注册回调里用 `lua_register(L, "millivolts", millivolts)`。这时脚本直接调用 `millivolts(2048)`，无需模块前缀。

## 分开处理加载错误和运行错误

`luaL_loadbufferx` 负责解析脚本，成功时把函数留在栈顶。`lua_pcall` 执行函数，并让调用方有机会处理脚本错误。这里把模块初始化也放进受保护的调用中，便于发现注册阶段的内存错误。

```c
int lua_board_demo(void)
{
    static const char script[] = "return board.millivolts(2048)";
    const char *phase = "init";
    lua_State *L = luaL_newstate();
    if (L == NULL) return LUA_ERRMEM;

    lua_pushcfunction(L, register_board);
    int status = lua_pcall(L, 0, 0, 0);
    if (status != LUA_OK) goto failed;

    phase = "load";
    status = luaL_loadbufferx(L, script, sizeof script - 1,
                              "sample.lua", "t");
    if (status != LUA_OK) goto failed;

    phase = "run";
    status = lua_pcall(L, 0, 1, 0);
    if (status != LUA_OK) goto failed;

    if (!lua_isinteger(L, -1) || lua_tointeger(L, -1) != 1650) {
        puts("unexpected result");
        lua_close(L);
        return LUA_ERRRUN;
    }

    puts("ADC = 1650 mV");
    lua_pop(L, 1);
    lua_close(L);
    return LUA_OK;

failed:
    printf("%s: %s\n", phase, lua_type(L, -1) == LUA_TSTRING
        ? lua_tostring(L, -1) : "Lua error");
    lua_close(L);
    return status;
}
```

在板级初始化完成、串口日志可用后调用 `lua_board_demo()`。没有重定向标准输出的工程，可以把 `puts` 和 `printf` 换成已有的日志接口，或者在调试器里观察 `status` 和栈顶的值。

`sizeof script - 1` 适用于这里的静态字符数组。若脚本来自串口接收区，传入本帧实际收到的字节数，不能对指针取 `sizeof` 代替长度。加载模式 `"t"` 只接受文本，它不限制执行时间和内存消耗。

### 改一行脚本做四次验证

| 替换后的脚本 | 预期结果 |
| --- | --- |
| `return board.millivolts(2048)` | 返回整数 1650，示例通过 |
| `return board.millivolts(` | 加载阶段报告语法错误 |
| `return board.millivolts(4096)` | 运行阶段收到越界错误 |
| `return board.millivolts("2048")` | 运行阶段收到整数类型错误 |

想试报警逻辑时，把脚本改成 `return board.millivolts(2048) > 1600`。此时结果为布尔值 `true`，C 端也要同步改为 `lua_isboolean` 和 `lua_toboolean`。若只改脚本，示例会按预期报告返回类型不符。

## 读懂 Lua 栈

正索引从 1 开始，负索引从栈顶往下数。C 回调里的 `1` 指第一个参数，`-1` 指当前栈顶。Lua 值栈和执行 C 代码所用的任务栈是两笔不同的内存开销。

| 目的 | 常用 API | 注意点 |
| --- | --- | --- |
| 区分未传参数与空值 | `lua_isnone`、`lua_isnil`、`lua_isnoneornil` | `nil`、数字 0 和布尔值 `false` 是不同的值 |
| 检查数值 | `lua_isinteger`、`lua_isnumber` | 后者还接受能转换为数值的字符串 |
| 严格检查字符串 | `lua_type(L, i) == LUA_TSTRING` | `lua_isstring` 也会接受数字 |
| 识别其他对象 | `lua_istable`、`lua_isfunction`、`lua_isthread`、`lua_islightuserdata` | 向 C 传对象时还要约定生命周期 |
| 压入结果 | `lua_pushinteger`、`lua_pushnumber`、`lua_pushboolean`、`lua_pushnil` | 回调返回的数量要和栈顶结果一致 |
| 传入一段二进制数据 | `lua_pushlstring(L, data, len)` | 显式长度允许数据中出现零字节 |
| 记录和恢复栈顶 | `lua_gettop`、`lua_settop`、`lua_pop` | 长期复用状态时，成功和失败路径都要检查栈是否平衡 |

## 接上真实硬件前

- **内存预算。** `luaL_newstate` 使用默认分配器。需要统计峰值或限额时，用 `lua_newstate` 提供符合 `lua_Alloc` 约定的分配器。除了常规运行，还要测最长脚本的加载、异常处理和反复运行。
- **任务栈。** 没有适用于所有芯片的固定 4 KiB 配置。对实际 RTOS 任务测栈高水位，覆盖 C 与 Lua 相互调用最深的路径，预留中断和异常处理所需空间。
- **库和执行时机。** 本例没有加载基础库，脚本也不能直接用 `print`。需要哪一个库，再用 `luaL_requiref` 注册并弹栈。若调用了 `luaL_openlibs`，就不用再单独执行 `luaopen_base`。
- **实时性。** 让中断只提交采样事件，由一个任务串行驱动 Lua 状态。`lua_pcall` 可以接住运行错误，却不会给死循环设置超时。本文示例没有实现不可信脚本隔离。

## 对照源码

- [Lua 5.4 手册中的 C API](https://www.lua.org/manual/5.4/manual.html#4)、[辅助库](https://www.lua.org/manual/5.4/manual.html#5)和[标准库初始化](https://www.lua.org/manual/5.4/manual.html#6)
- [数值类型配置 luaconf.h](https://www.lua.org/source/5.4/luaconf.h.html)、[状态初始化 lstate.c](https://www.lua.org/source/5.4/lstate.c.html)和[标准库列表 linit.c](https://www.lua.org/source/5.4/linit.c.html)
