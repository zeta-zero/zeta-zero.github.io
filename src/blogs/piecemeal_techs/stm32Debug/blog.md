---
layout: post
title: STM32F4 调试笔记：备份 SRAM、异常栈与断点
series: techs
modtime: 2023/10/27
---

程序跑飞时，最想知道的两件事是“它刚才跑到了哪儿”和“重启以后还能留下什么”。以带有 4 KiB 备份 SRAM 的 STM32F407 为例，把备份域、异常现场和 Keil 断点串起来用。

## 备份 SRAM 能留住什么

普通复位后数据还在，并不能证明主电源断开后也能保留。先把几种情况分开。

| 测试条件 | 观察重点 |
| --- | --- |
| VDD 正常，软件复位 | 启动代码有没有清掉这块区域，应用是否一启动就写入默认值 |
| 进入 Standby，或断开 VDD 但 VBAT 仍有效 | 备份稳压器是否已启用且就绪，电池或超级电容能否持续供电 |
| VDD 和 VBAT 都断开 | 不能依赖 SRAM 中的内容，上电后应验证记录并准备默认值 |

它适合保留运行计数、上次异常的地址等少量信息。想在彻底断电时也保存配置，就要另选非易失存储。并非每颗 STM32 都带备份 SRAM，RTC 备份寄存器和备份 SRAM 的容量、地址也不同。本文的依据是 [ST RM0090 的电源控制与备份域章节](https://www.st.com/resource/en/reference_manual/rm0090-stm32f4xx-reference-manual-stmicroelectronics.pdf#page=120)。

### 先让写入和保持各自生效

STM32F407 的 `BKPSRAM_BASE` 是 `0x40024000`，优先使用设备头文件里的定义。下列代码在 HAL 时基正常工作后调用，假设备份 SRAM 的前两个字已专门留给本测试。

```c
#include "stm32f4xx_hal.h"
#include <stdbool.h>

bool backup_init(void)
{
    __HAL_RCC_PWR_CLK_ENABLE();       // RCC_APB1ENR.PWREN
    HAL_PWR_EnableBkUpAccess();       // PWR_CR.DBP
    __HAL_RCC_BKPSRAM_CLK_ENABLE();   // RCC_AHB1ENR.BKPSRAMEN
    return HAL_PWREx_EnableBkUpReg() == HAL_OK;
}

static volatile uint32_t *const backup =
    (volatile uint32_t *)BKPSRAM_BASE;

void backup_write_test(void)
{
    backup[0] = 0x12345678u;
    backup[1] = ~backup[0];
    __DSB();
}

bool backup_test_passed(void)
{
    return backup[0] == 0x12345678u &&
           backup[1] == 0xEDCBA987u;
}
```

`DBP` 解决写访问问题，`BRE` 控制备份稳压器。ST 的 [HAL_PWREx_EnableBkUpReg 实现](https://github.com/STMicroelectronics/stm32f4xx-hal-driver/blob/master/Src/stm32f4xx_hal_pwr_ex.c) 会等待 `BRR` 就绪，并在超时后返回错误。初始化失败应先报告错误，不要继续做保持测试。

### 怎样验证真的保存了

1. 第一次上电，初始化成功后手动调用一次 `backup_write_test()`，立即读回确认。
2. 先做软件复位对照。第二次启动只执行初始化和读取，跳过写入。
3. 保持 VBAT 供电，断开 VDD。留意调试器、串口模块或 USB 有没有从其他路径给板子供电。
4. 恢复 VDD，再读一次。若复位能通过而断电失败，先测 VBAT，再查 `BRE` 和 `BRR`。

测试值和反码只适合快速确认。真正的故障记录建议包含格式版本、序号、有效标记以及校验信息。写入时先撤销有效标记，数据写齐后再提交。不要等进了 HardFault 才去初始化时钟和等待 HAL 超时。

## 从异常入口找回 PC

Cortex-M4 在线程模式下可用 MSP 或 PSP，处理器进入 Handler 模式后使用 MSP。**异常现场压在哪个栈上，取决于被打断时正在使用的栈。** RTOS 任务常用 PSP，裸机主循环和嵌套中断则经常遇到 MSP。

我会先把断点放在异常入口的第一条汇编指令上。函数序言可能已经改变 MSP，调用其他函数又可能覆盖 LR。入口处的 LR 是 `EXC_RETURN`，堆栈里另有一份被打断代码的 LR。对照 [ST PM0214 中的栈帧图和异常返回表](https://www.st.com/resource/en/programming_manual/pm0214-stm32-cortexm4-mcus-and-mpus-programming-manual-stmicroelectronics.pdf#page=43)，先认下面三种基本帧。

| 入口 LR | 返回位置 | 从哪儿读栈帧 |
| --- | --- | --- |
| `0xFFFFFFF1` | Handler 模式 | MSP |
| `0xFFFFFFF9` | Thread 模式 | MSP |
| `0xFFFFFFFD` | Thread 模式 | PSP |

在 Cortex-M4 上，`EXC_RETURN` 的 bit 2 为 1 选 PSP，为 0 选 MSP。bit 4 为 0 表示有扩展浮点上下文，计算整帧长度时还要处理浮点区和可能的对齐填充。使用 CMSIS 读取栈指针的函数名是 `__get_PSP()` 和 `__get_MSP()`。

### 手算一次基本栈帧

假设入口 LR 为 `0xFFFFFFFD`，PSP 为 `0x20001FC0`，且本次压栈成功。打开 Memory 窗口，从这个地址开始按 32 位查看。

```text
偏移     +00  +04  +08  +0C  +10  +14  +18  +1C
寄存器    R0   R1   R2   R3  R12   LR   PC  xPSR
```

所以 `0x20001FD8` 里存的 32 位数才是要拿去看反汇编的 PC。不要把 `0x20001FD8` 这个栈地址本身当成指令地址。

如果发生的是 HardFault，还要记录 `SCB->HFSR` 和 `SCB->CFSR`。出现压栈错误时，先核实栈地址和栈空间。遇到非精确总线错误时，保存的 PC 可能已经越过引起错误的指令。只有相应的地址有效位被置位时，才使用 `BFAR` 或 `MMFAR` 进一步定位。

## 谁改掉了我的变量

在 µVision 的 **Debug → Breakpoints** 里，按问题选择断点。

| 想查的问题 | 断点类型 | 具体做法 |
| --- | --- | --- |
| 进没进异常入口 | 执行断点 | 在反汇编窗口定位入口第一条指令 |
| 谁写坏了某个字 | 写访问断点 | 对准变量的实际地址，按变量宽度设定范围，再复现故障 |
| 某个分支第几次才出错 | 条件断点或命中计数 | 限定计数或简单条件，注意停机检查可能改变实时行为 |

硬件断点的数量和支持的条件取决于芯片和调试驱动。若 CPU 写断点始终没响，内存却变了，别漏掉 DMA 和启动时的数据初始化。具体操作可查 [Keil 的断点设置说明](https://www.keil.com/support/man/docs/uv4/uv4_dg_breakp.asp)。
