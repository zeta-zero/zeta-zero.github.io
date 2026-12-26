---
layout: post
title: Keil 工程从 Arm Compiler 5 迁到 6
series: techs
modtime: 2023/02/09
---

同一个 Keil 工程，换了编译器，报错却出现在一个只给 GCC 用的头文件里。以前我会先去改报错的那一行。现在我先看两样东西，编译命令里跑的是谁，预处理器又选中了谁。

## 先留一个能跑的版本

复制一份 Target，保留原来能跑的 AC5 配置，给 AC6 单独的输出目录，免得两边混用旧的 `.o`。在新 Target 的 **Options for Target → Target** 中选择已安装的 Arm Compiler 6，先保持芯片、时钟、浮点设置、宏定义和链接布局不变，执行 Rebuild。

AC5 的 C/C++ 编译器是 `armcc`，AC6 用的是基于 Clang 的 `armclang`。编译器变了，工程仍可能使用 `armlink` 和原有的分散加载文件。先从 Build Output 核对实际命令，再决定哪些选项要改。[Keil 的迁移指南 AN298](https://www.keil.com/appnotes/files/apnt_298.pdf) 给出了常见选项与关键字的对应关系。

## 为什么会进 GCC 分支

`armclang` 在常见配置下也会定义 `__GNUC__`。这个宏能提示 GNU 兼容性，单独用来认编译器就容易误判。另一个容易看漏的细节是拼写，`__GNUC__` 左右各有两个下划线。

下面沿用 [CMSIS 5 的编译器判断顺序](https://arm-software.github.io/CMSIS_5/develop/Core/html/device_h_pg.html)。示例针对 AC5、AC6.1 及以后版本和 GCC，也单独留出普通 Clang 分支。

```c
#if defined(__CC_ARM)
    #define PORT_ARMCC5 1
#elif defined(__ARMCC_VERSION) && (__ARMCC_VERSION >= 6010050)
    #define PORT_ARMCLANG 1
#elif defined(__clang__)
    #define PORT_CLANG 1
#elif defined(__GNUC__)
    #define PORT_GCC 1
#else
    #error "Unsupported compiler"
#endif
```

如果两套 Arm 工具链确实能共用同一份代码，后面写 `#if defined(PORT_ARMCC5) || defined(PORT_ARMCLANG)` 即可。涉及内联汇编时，先分别检查两边的语法。

### 做一次最小验证

临时把下面的小段放在判断代码后面，用刚建的 AC6 Target 编译一次。只要这一步报错，就先排查头文件搜索路径、宏拼写和条件顺序。确认后移除这段临时检查，让其他 Target 也能正常构建。

```c
#if !defined(PORT_ARMCLANG)
    #error "Expected armclang port"
#endif
```

## 处理老工程的三个常见卡点

| 现象 | 先查哪里 | 改动后验证什么 |
| --- | --- | --- |
| `unknown argument` | C/C++ 和单个文件的 Misc Controls 中有没有遗留的 `armcc` 参数 | 实际命令行里的 CPU、指令集、浮点 ABI 和优化级别 |
| `__weak`、`__align`、`__packed` 一带报错 | 工程使用的 CMSIS 版本和设备头文件 | 用对应的 `__WEAK`、`__ALIGNED(n)`、`__PACKED_STRUCT`，核对结构体长度和字段偏移 |
| 老式 `__asm` 函数无法编译 | 区分 C 文件里的内联汇编与独立启动文件 | 检查反汇编中的寄存器、栈和返回指令，特别是 RTOS 的上下文切换 |

比如为了等一次中断而写的汇编，可以改用设备头文件提供的 CMSIS 接口。下面假设工程已包含对应芯片的头文件。

```c
__WEAK void board_idle(void)
{
    __WFI();
}
```

对于独立的汇编文件，先看项目实际选择了哪种汇编器。`armasm` 和 `armclang` 集成汇编器的指令伪码、段声明及符号导出语法有差别，翻译示例见 [Arm 的汇编迁移说明](https://developer.arm.com/community/arm-community-blogs/b/tools-software-ides-blog/posts/migration-of-assembly-code-to-arm-compiler-6)。

## 最后再开优化

1. 对比两份 `.map`，确认向量表、代码段、读写数据、堆栈和保留区都落在预期位置。带 Bootloader 的应用尤其要核对起始地址。
2. 启动后先看时基和一个外设中断，再测串口收发、DMA 数据长度、RTOS 任务切换等实际用到的路径。
3. 逐步恢复优化。只有优化版本出问题时，重点查未初始化变量、越界、别名和中断共享数据的同步方式。

我关心的最后一个数字才是编译时间。拿同一份源码、同样的构建方式和机器各跑几次，全量构建与增量构建分开比较，才知道这次迁移省下了多少等待。
