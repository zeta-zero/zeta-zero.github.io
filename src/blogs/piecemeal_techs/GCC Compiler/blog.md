---
layout: post
title: 用 Arm GCC 和 Makefile 构建 Cortex-M 固件
series: techs
modtime: 2024/12/13
---

从 IDE 迁到命令行时，我先拿一个不依赖开发板的 C 函数试编译。能生成目标文件后，再接入启动汇编、芯片初始化和链接脚本。这样遇到错误，就知道该先查工具链，还是查板级配置。

下面以 **Cortex-M4、Thumb 指令集、软件浮点** 为例，使用 Arm GNU Toolchain、GNU Make 和带 `mkdir -p` 的 POSIX shell。在 Windows 上可以用 WSL 或配置好工具链的 MSYS2 环境。文中的构建步骤不涉及烧录。

## 该选哪个交叉编译器

先问程序运行在哪儿。单片机上即便使用了 RTOS，通常仍然需要面向裸机环境的工具链。运行在 Linux 用户空间的程序则要匹配目标系统的 ABI、启动文件和运行库。

| 常见前缀 | 典型目标 |
| --- | --- |
| `arm-none-eabi-` | 32 位 Arm 裸机或 MCU 上的 RTOS，常见于 Cortex-M |
| `arm-linux-gnueabi-` | 32 位 Arm Linux 用户程序，采用基础浮点调用约定 |
| `arm-linux-gnueabihf-` | 32 位 Arm Linux 的硬浮点 ABI 环境 |
| `aarch64-linux-gnu-` | 64 位 Arm Linux 应用 |
| `aarch64-none-elf-` | AArch64 裸机环境 |

类似 crosstool-NG 的工具链常把架构、厂商、目标系统和 ABI 等信息组合到前缀里。字段可能省略，例如 `arm-none-linux-gnueabihf-` 比表里的写法多了一个厂商字段。不要单靠 `none` 这个词判断有没有操作系统。

ABI 是应用二进制接口，它约定函数怎样传参、结果放在哪里等细节。ELF 是文件格式。两个文件都能用 ELF 工具打开，并不意味着它们可以链接进同一个工程。

```bash
arm-none-eabi-gcc --version
arm-none-eabi-gcc -dumpmachine
arm-none-eabi-gcc -print-multi-lib
```

第二条预期输出 `arm-none-eabi`。第三条列出安装包提供的多套预编译库及选项组合。若找不到命令，先查当前终端的 `PATH`，以及 IDE 有没有偷偷指定另一套编译器。

## 先生成一个目标文件

在空的练习目录里创建 `sample.c`。为便于观察汇编，这个函数只做整数运算，输入范围约定为 0 到 4095。

```c
#include <stdint.h>

uint32_t sample_to_mv(uint16_t raw)
{
    return ((uint32_t)raw * 3300U + 2047U) / 4095U;
}
```

先查看汇编，再生成目标文件和反汇编清单。

```bash
arm-none-eabi-gcc -mcpu=cortex-m4 -mthumb -mfloat-abi=soft -Os -S sample.c -o sample.s
arm-none-eabi-gcc -mcpu=cortex-m4 -mthumb -mfloat-abi=soft -Os -g -Wall -Wextra -std=gnu11 -c sample.c -o sample.o
arm-none-eabi-objdump -d -S sample.o
arm-none-eabi-readelf -A sample.o
```

能看到 `sample_to_mv` 符号和对应指令，就跑通了从 C 到目标文件的过程。这里故意没有 `main`，也不需要启动文件。`sample.o` 仍是可重定位目标文件，不能直接当固件烧录。

| GCC 参数 | 停在哪一步或改变了什么 |
| --- | --- |
| `-E` | 预处理后停止，用来查宏展开和条件编译 |
| `-S` | 编译为汇编文本后停止 |
| `-c` | 汇编为目标文件，不做链接 |
| `-o 路径` | 指定当前步骤的输出文件 |
| `-Iinclude`、`-DBOARD_REV=2` | 增加头文件搜索目录、定义预处理宏 |
| `-std=gnu11` | 使用带 GNU 扩展的 C11。严格 C11 可选择 `-std=c11` |
| `-g`、`-Og`、`-Os` | 分别用于生成调试信息、兼顾调试的优化、倾向减小体积的优化 |
| `-Wall -Wextra` | 启用两组常用警告，仍有其他诊断需要按项目开启 |

## 浮点设置要贯穿编译和链接

同系列芯片的 FPU 配置可能不同。先查芯片手册，再核对 SDK 预编译库的参数。`-mcpu=cortex-m4` 指定内核，`-mthumb` 指定 Thumb 模式，浮点指令和传参方式还要看下面这组选项。

| `-mfloat-abi` | 浮点运算 | 参数传递 |
| --- | --- | --- |
| `soft` | 使用软件库调用 | 基础调用约定 |
| `softfp` | 目标允许时可以生成硬件浮点指令 | 仍采用基础调用约定 |
| `hard` | 目标允许时可以生成硬件浮点指令 | 使用硬浮点调用约定 |

如果芯片确实带有 FPv4-SP-D16，且配套库采用硬浮点 ABI，可以考虑 `-mfpu=fpv4-sp-d16 -mfloat-abi=hard`。还要确认启动代码按芯片要求启用了 FPU。不能只改某个源文件的参数，否则链接时可能遇到 `uses VFP register arguments`。

查这类问题时，用 `arm-none-eabi-readelf -A 文件名.o` 比较目标文件属性，重点看 `Tag_ABI_VFP_args` 等字段。个别汇编文件可能没有完整属性，还要回到实际编译命令核对。切换 ABI 后，用新的构建目录重新编译整个工程。

## 把板级文件接进 Makefile

接下来需要已有的、适配目标芯片的板级工程。下面的文件名是示例，启动代码和链接脚本应从**同一套板级支持包**取得，不能只凭内核型号互换。

```text
firmware/
  Makefile
  include/
    board.h
  src/
    main.c
    system.c
  drivers/
    uart.c
  startup/
    startup.s
  linker/
    board.ld
```

用 `arm-none-eabi-gcc -print-file-name=nano.specs` 和 `arm-none-eabi-gcc -print-file-name=nosys.specs` 检查工具链是否带有对应文件。若只原样输出文件名，先核对安装内容。下例采用带 newlib-nano 和 libnosys 的工具链。

```makefile
TARGET := firmware
BUILD := build
PREFIX := arm-none-eabi-
CC := $(PREFIX)gcc
OBJCOPY := $(PREFIX)objcopy
SIZE := $(PREFIX)size

CPU := -mcpu=cortex-m4 -mthumb -mfloat-abi=soft
NANO := --specs=nano.specs
LDSCRIPT := linker/board.ld
STARTUP := startup/startup.s
SOURCES := $(wildcard src/*.c drivers/*.c)
OBJECTS := $(patsubst %.c,$(BUILD)/%.o,$(SOURCES))
STARTUP_OBJ := $(BUILD)/startup/startup.o
ALL_OBJ := $(STARTUP_OBJ) $(OBJECTS)
ELF := $(BUILD)/$(TARGET).elf

CPPFLAGS := -Iinclude -DBOARD_REV=2
CFLAGS := $(CPU) $(NANO) -std=gnu11 -g -Os -Wall -Wextra
CFLAGS += -ffunction-sections -fdata-sections
LDFLAGS := $(CPU) $(NANO) --specs=nosys.specs -T$(LDSCRIPT)
LDFLAGS += -Wl,--gc-sections -Wl,-Map=$(BUILD)/$(TARGET).map

.PHONY: all
all: $(BUILD)/$(TARGET).hex $(BUILD)/$(TARGET).bin

$(BUILD)/%.o: %.c Makefile
	mkdir -p $(@D)
	$(CC) $(CPPFLAGS) $(CFLAGS) -MMD -MP -c $< -o $@

$(STARTUP_OBJ): $(STARTUP) Makefile
	mkdir -p $(@D)
	$(CC) $(CPU) -g -c $< -o $@

$(ELF): $(ALL_OBJ) $(LDSCRIPT) Makefile
	$(CC) $(LDFLAGS) $(ALL_OBJ) $(LDLIBS) -o $@
	$(SIZE) $@

$(BUILD)/%.hex: $(BUILD)/%.elf
	$(OBJCOPY) -O ihex $< $@

$(BUILD)/%.bin: $(BUILD)/%.elf
	$(OBJCOPY) -O binary $< $@

-include $(OBJECTS:.o=.d)
```

注意保留规则命令行开头的 **Tab**。先用 `make -n` 预览将要执行的命令，再用 `make -j4` 构建。第一次检查输出时，我重点看这四处。

1. **路径是否重复。** `src/uart.c` 和 `drivers/uart.c` 会生成不同子目录下的目标文件。若先用 `notdir` 抹去路径，同名文件就容易互相覆盖。`wildcard` 只取列出的目录，新增子目录要显式加入。
2. **依赖是否完整。** `$<` 取第一个依赖，`$@` 是当前目标，`$(@D)` 是它的目录。`-MMD -MP` 生成用户头文件依赖和相应的空规则。链接脚本也列为依赖，修改后会重新链接。
3. **启动汇编是否需要预处理。** 示例的 `.s` 文件直接交给 GCC 驱动汇编。若 SDK 提供的是含 `#include` 或条件宏的 `.S`，保留大写扩展名，在汇编规则里也传入 `$(CPPFLAGS)`，并按需生成头文件依赖。
4. **链接时使用了哪些库。** `nano.specs` 在编译和链接时选择 newlib-nano 的配套配置。`nosys.specs` 提供无操作系统环境的占位系统调用，不能自动把 `printf` 接到 UART。若 SDK 已接管系统调用或启动文件，优先核对原工程的链接选项。

## ELF、HEX 和 BIN 分别看什么

```bash
arm-none-eabi-size -A build/firmware.elf
arm-none-eabi-objdump -h build/firmware.elf
arm-none-eabi-readelf -h build/firmware.elf
```

- **ELF** 保留段布局、符号及可用的调试信息。排查启动和断点问题时，优先保留与烧录版本配套的 ELF 和 MAP。
- **HEX** 是带地址的文本记录，适合描述多段地址范围。
- **BIN** 是按加载地址展开的原始字节。烧录器需要另行知道起始地址。若 BIN 异常大，先看 `objdump -h` 列出的加载地址之间是否有大段空洞。

`-ffunction-sections -fdata-sections` 让编译器把函数和数据细分到独立节，`-Wl,--gc-sections` 将清理未引用节的选项传给链接器。有些表只由硬件或启动流程使用，普通代码未必会引用。例如向量表的输入节名确实为 `.isr_vector` 时，链接脚本通常应在合适的输出节内写 `KEEP(*(.isr_vector))`。

### 三个容易漏掉的检查

| 现象 | 先查哪里 |
| --- | --- |
| `missing separator` | Makefile 命令缩进是否被编辑器替换成空格 |
| `undefined reference to SystemInit` | 启动文件要求的符号是否由当前 SDK 提供，定义它的目标文件是否参加链接 |
| 链接成功却上电无反应 | 对照 MAP、芯片启动配置和烧录地址，查向量表位置、初始栈指针、复位入口及 Flash/RAM 范围 |

最后别只盯着 BIN 大小。常见 MCU 布局中，已初始化的 `.data` 既要有 Flash 中的初值，也要占用运行时 RAM。`.bss` 通常只占 RAM。堆、任务栈和保留区还要按链接脚本与实测峰值另算。

## 官方资料

- [GCC 编译步骤](https://gcc.gnu.org/onlinedocs/gcc/Overall-Options.html)、[Arm 目标选项](https://gcc.gnu.org/onlinedocs/gcc/ARM-Options.html)、[预处理和依赖文件](https://gcc.gnu.org/onlinedocs/gcc/Preprocessor-Options.html)与[链接选项](https://gcc.gnu.org/onlinedocs/gcc/Link-Options.html)
- [GNU Make 手册](https://www.gnu.org/software/make/manual/)、[Arm 工具链的 newlib-nano 说明](https://github.com/ARM-software/toolchain-gnu-bare-metal/blob/master/readme.txt)
- [链接脚本 KEEP](https://sourceware.org/binutils/docs/ld/Input-Section-Keep.html)、[objcopy 输出格式](https://sourceware.org/binutils/docs/binutils/objcopy.html)和[readelf 属性检查](https://sourceware.org/binutils/docs/binutils/readelf.html)
