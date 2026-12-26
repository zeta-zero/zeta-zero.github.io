---
layout: post
title: 一个按键的自白：从消抖到组合键
series: techs
modtime: 2023/10/26
---

我是一个平平无奇的按键。墙上有我，键盘上有我，电动玩具的遥控器上也有我。放在 MCU 的入门教程里，我一般排第二。第一位是我大哥，LED。

“啪嗒”一声，大哥亮了。手指还没松开，大哥又灭了。要查清这件事，先分辨两种现象。按下的一瞬间反复跳变，多半是触点抖动。按住以后一直翻转，通常是程序每次扫描都把“还按着”当成“刚按下”。

## 给我一个统一的读法

假设输入已经配置好上拉，按下时接地。把引脚极性放在最底层，向上只回答一件事，按下返回 `true`。

| 平台 | 读取“按下”的表达式 |
| --- | --- |
| STM32F4 寄存器，PA0 | `(GPIOA->IDR & 1u) == 0u` |
| STM32 HAL，PA0 | `HAL_GPIO_ReadPin(GPIOA, GPIO_PIN_0) == GPIO_PIN_RESET` |
| ESP-IDF，示例用 GPIO18 | `gpio_get_level(GPIO_NUM_18) == 0` |
| Arduino，已设为 `INPUT_PULLUP` | `digitalRead(buttonPin) == LOW` |

引脚只是举例，先查板子的原理图。高电平有效的板子在这一层把比较方向反过来。STM32 的读值实现见 [HAL GPIO 源码](https://github.com/STMicroelectronics/stm32f4xx-hal-driver/blob/master/Src/stm32f4xx_hal_gpio.c)，ESP32 要特别确认已开启输入功能，见 [ESP-IDF GPIO 文档](https://docs.espressif.com/projects/esp-idf/en/latest/esp32/api-reference/peripherals/gpio.html)。

## 延时消抖能解决哪一半

最简单的办法是读到按下，等 20 ms，再读一次。做个演示挺省事，但这两次恰好都读到低电平，并不能说明中间一直稳定。再给我找个搭档 B，先等我 20 ms，再等它 20 ms，两次观察就错开了。

我更喜欢隔几毫秒看一眼，原始值一变就重记时间。下面把消抖时间暂定为 20 ms，实际按开关、布线和响应要求调整。按下、松开都要消抖。可以对照 [Arduino 的非阻塞消抖示例](https://docs.arduino.cc/built-in-examples/digital/Debounce)。

| 采样时间 | 原始值 | 已确认状态 | 新事件 |
| --- | --- | --- | --- |
| 0 ms | 松开 | 松开 | 无 |
| 5 ms | 按下 | 松开 | 开始计时 |
| 10 ms | 松开 | 松开 | 上次候选作废 |
| 15 ms | 按下 | 松开 | 重新计时 |
| 35 ms | 按下 | 按下 | 仅发一次按下事件 |
| 80 ms | 按下 | 按下 | 无 |
| 85 ms | 松开 | 按下 | 开始确认松开 |
| 105 ms | 松开 | 松开 | 仅发一次松开事件 |

## 给每个按键发一张工牌

工牌上写好编号、读取函数、最近一次采样值和变化时间。编号从 1 开始，数组下标从 0 开始。每个按键占一个位，所有按键的稳定状态放进同一个掩码里。

下面是独立的 C99 示例。最多注册 10 个按键和 5 组组合键。初始化时完成注册，扫描和回调都在同一个任务执行。先更新所有按键，再分发事件，这样 A 的回调也能读到 B 本轮的状态。

```c
#include <stdbool.h>
#include <stdint.h>

enum { KEY_COUNT = 10, GROUP_COUNT = 5, DEBOUNCE_MS = 20 };

typedef bool (*ReadPin)(void);
typedef void (*Event)(unsigned id, bool down);

typedef struct {
    ReadPin read;
    Event notify;
    bool sample;
    uint32_t changed_at;
} Key;

typedef struct {
    uint16_t mask;
    Event notify;
} Group;

static Key keys[KEY_COUNT];
static Group groups[GROUP_COUNT];
static uint16_t registered;
static uint16_t held;

static uint16_t bit(unsigned id)
{
    if (id == 0 || id > KEY_COUNT) return 0;
    return (uint16_t)(1u << (id - 1u));
}

bool add_key(unsigned id, ReadPin read, Event notify)
{
    uint16_t b = bit(id);
    if (!b || !read || (registered & b)) return false;
    keys[id - 1u] = (Key){ .read = read, .notify = notify };
    registered |= b;
    return true;
}

bool add_group(unsigned id, uint16_t mask, Event notify)
{
    if (id == 0 || id > GROUP_COUNT || !notify) return false;
    if (!mask || (mask & registered) != mask) return false;
    if (groups[id - 1u].mask) return false;
    groups[id - 1u] = (Group){ .mask = mask, .notify = notify };
    return true;
}

void scan_keys(uint32_t now_ms)
{
    uint16_t before = held;

    for (unsigned i = 0; i < KEY_COUNT; ++i) {
        Key *k = &keys[i];
        if (!k->read) continue;
        bool sample = k->read();
        if (sample != k->sample) {
            k->sample = sample;
            k->changed_at = now_ms;
        }
        if ((uint32_t)(now_ms - k->changed_at) < DEBOUNCE_MS)
            continue;

        uint16_t b = bit(i + 1u);
        if (sample) held |= b;
        else held &= (uint16_t)~b;
    }

    uint16_t changed = before ^ held;
    if (!changed) return;

    for (unsigned i = 0; i < KEY_COUNT; ++i) {
        uint16_t b = bit(i + 1u);
        if ((changed & b) && keys[i].notify)
            keys[i].notify(i + 1u, (held & b) != 0);
    }

    for (unsigned i = 0; i < GROUP_COUNT; ++i) {
        Group g = groups[i];
        if (!g.mask) continue;
        bool was_down = (before & g.mask) == g.mask;
        bool is_down = (held & g.mask) == g.mask;
        if (was_down != is_down) g.notify(i + 1u, is_down);
    }
}
```

`before ^ held` 只留下发生变化的位。哪怕我按住一分钟，按下事件仍只有一次。`now_ms` 用单调递增的毫秒计数器，差值按无符号数计算，可以跨越计数器回绕点。调用要足够频繁，不能用两次相隔很久的读数去保证中间发生了什么。

## 先在电脑上演一遍

把这一段接在上面代码的后面，不用连接开发板。A 在 5 ms 时抖一下，B 从 50 ms 开始按住。组合键要求两者都确认按下，任意一个确认松开就解除。

```c
#include <stdio.h>

static uint32_t now;

static bool read_a(void)
{
    return now == 5 || (now >= 15 && now < 85);
}

static bool read_b(void)
{
    return now >= 50 && now < 110;
}

static void key_event(unsigned id, bool down)
{
    printf("%lu key %u %s\n", (unsigned long)now, id,
           down ? "down" : "up");
}

static void group_event(unsigned id, bool down)
{
    printf("%lu group %u %s\n", (unsigned long)now, id,
           down ? "down" : "up");
}

int main(void)
{
    if (!add_key(1, read_a, key_event) ||
        !add_key(2, read_b, key_event) ||
        !add_group(1, bit(1) | bit(2), group_event))
        return 1;

    for (now = 0; now <= 140; now += 5)
        scan_keys(now);
    return 0;
}
```

预期输出如下。注意 70 ms 和 105 ms 各有两条记录，单键、组合键都上报了。

```text
35 key 1 down
70 key 2 down
70 group 1 down
105 key 1 up
105 group 1 up
130 key 2 up
```

移到开发板时，把 `read_a` 和 `read_b` 换成实际引脚读取函数，每隔约 5 ms 调用一次 `scan_keys`，传入真实时刻。回调里只投递事件，别等显示刷新或写 Flash。乐鑫的 [Button 组件](https://docs.espressif.com/projects/esp-iot-solution/en/release-v2.0/input_device/button.html) 也把扫描、消抖与事件回调分开处理。

## 一次按下，算单击还是组合键

这取决于希望我做什么。上面的按键管理器只负责报出状态变化，业务层还要定几条规矩。

- **单击大哥亮一下**。仅在确认按下时翻转 LED，松开时不翻转。如果要在一次完整点击后才动作，就等确认松开。
- **长按调亮度**。确认按下时记时，保持期间每轮检查是否达到阈值。第一次到点时发长按事件，再按独立的重复间隔调节亮度。用标志位避免松手后又触发短按。
- **双击和单击互斥**。第一次短按松开后先暂存，等待双击窗口结束。若窗口内完成第二次短按，取消单击，改发双击。
- **A+B 独占一个动作**。先缓存单键事件，在约定窗口内等搭档。组合成功就消费对应单键事件，失败才放行。若只要求 A 按着时再按 B，可直接用示例中的掩码判断。

只有一个按键时，一份状态和一个定时扫描函数就够用。按键数量固定时，静态数组还能直接算出 RAM 开销。至于我，依旧是那个平平无奇的[按键](https://github.com/zeta-zero/ButtonMarger)。
