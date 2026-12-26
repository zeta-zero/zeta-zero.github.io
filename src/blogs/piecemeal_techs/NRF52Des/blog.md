---
layout: post
title: nRF52 开发笔记：Flash 布局、DFU 与 BLE 吞吐量
series: techs
modtime: 2023/07/18
---

换了 SoftDevice，原来能跑的程序停在 Bootloader。增加通知队列以后，蓝牙协议栈又报内存不足。这两个问题看起来很像，前者我会先核对 **Flash 里的应用入口**，后者先看 **RAM 里留给协议栈的空间**。

这篇记录的是经典 nRF5 SDK 和 S112、S132、S140 SoftDevice。用 nRF Connect SDK、Zephyr 或 MCUboot 的工程有另一套分区和启动流程，下面的地址不能直接套过去。

## 先给分区表标上版本

旧工程的这组地址来自 [nRF5 SDK 15.2 的 Bootloader 示例](https://docs.nordicsemi.com/r/bundle/nrf5_sdk_v15.2.0/page/lib_bootloader.html)。表中数字均为十六进制，范围包含起点、不含终点。每列都把芯片型号、Flash 容量和 SoftDevice 版本绑在一起看。

| 区域 | nRF52832 · 512 KiB · S132 6.1.x | nRF52840 · 1 MiB · S140 6.1.x | nRF52810 · 192 KiB · S112 6.1.x |
| --- | --- | --- | --- |
| MBR | 00000–01000 | 00000–01000 | 00000–01000 |
| SoftDevice 主体 | 01000–26000 | 01000–26000 | 01000–19000 |
| 应用及空闲区 | 26000–78000 | 26000–F8000 | 19000–28000 |
| Bootloader | 78000–7E000 | F8000–FE000 | 28000–2E000 |
| MBR 参数页 | 7E000–7F000 | FE000–FF000 | 2E000–2F000 |
| Bootloader 设置页 | 7F000–80000 | FF000–100000 | 2F000–30000 |

拿第一列验算，`0x78000 − 0x26000 = 0x52000`，共 328 KiB。这个范围还要容纳预留数据页和升级时需要的空闲空间。双区升级如果要同时放下新旧两个镜像，就不能把 328 KiB 全给当前固件。

再看 [nRF5 SDK 17.1.1 的对照表](https://docs.nordicsemi.com/r/bundle/nrf5_sdk_v17.1.1/page/lib_bootloader.html)。其中 nRF52840 搭配 S140 **7.0.x** 的示例把应用起点改成了 `0x27000`，应用及空闲区减为 836 KiB。只换一个小版本号就可能用到不同布局，最终要核对手上实际使用的 HEX、版本说明和链接脚本。

### 下载成功却进不了应用

1. 在应用的 `.map` 文件里找向量表，比较链接地址、烧录地址和实际 SoftDevice 的结束位置。向量表首字应给出可用的初始 MSP，次字是带 Thumb 标记的复位入口，清除最低位后应落在有效代码区。
2. 查看 Bootloader 地址来自哪里。旧示例使用 `UICR.BOOTLOADERADDR`，地址为 `0x10001014`。新版示例启动时还会用到 MBR 中保存的 Bootloader 地址。
3. 如果进了升级模式，先查进入条件、应用验证结果和设置页，确认程序是否真的执行到了 `nrf_bootloader_app_start()`。
4. 如果只在接收中断后出错，检查 MBR、SoftDevice 和应用间的[中断转发关系](https://docs.nordicsemi.com/r/bundle/sds_s132/page/sds/s1xx/processor_avail_interrupt_latency/exception_model.html)。带 SoftDevice 时，不能只按裸机的向量表搬移方式处理。

我会优先复用同版 SDK 的启动代码。直接把复位入口当普通 C 函数调用，容易漏掉栈、运行模式和中断状态的交接。尤其在改过 MSP 后，编译器生成的函数收尾代码还可能访问原来的栈帧。

## DFU 设置页里哪些字段值得看

拿 [SDK 17.1.1 的 nrf_dfu_settings_t](https://docs.nordicsemi.com/r/bundle/nrf5_sdk_v17.1.1/page/structnrf_dfu_settings_t.html) 对照调试器。升级到一半重启时，还要结合 [dfu_progress_t](https://docs.nordicsemi.com/r/bundle/nrf5_sdk_v17.1.1/page/structdfu_progress_t.html) 判断传输和激活走到哪一步。

| 字段 | 我拿它判断什么 |
| --- | --- |
| `settings_version`、`crc` | 设置页的布局版本和设置数据自身的完整性，别拿这个 CRC 与固件文件直接比较 |
| `bank_layout`、`bank_current` | 使用单区还是双区，当前关注哪一个区 |
| `bank_0`、`bank_1` 的 `image_size`、`image_crc`、`bank_code` | 各区记录的镜像长度、校验值和状态 |
| `progress.update_start_address` | 激活复制前新镜像所在的位置，随升级流程变化 |
| `boot_validation_app` | 先看验证类型，再解释验证数据，内容不一定是 CRC32 |

保留一份升级前、传输完成后和重新启动后的设置页记录，比较字段变化。发现镜像存在但验证失败时，回头查包版本、目标芯片、所需 SoftDevice 和验证配置，按 SDK 的 DFU 流程重新生成升级包。

## 让协议栈先正常启动

这里使用 [SoftDevice Handler 的 BLE 接口](https://docs.nordicsemi.com/r/bundle/nrf5_sdk_v17.1.1/page/group_nrf_sdh_ble.html)。常见顺序如下。

1. 调用 `nrf_sdh_enable_request()` 请求启用 SoftDevice。
2. 调用 `nrf_sdh_ble_default_cfg_set(tag, &ram_start)` 应用 `sdk_config.h` 的默认配置，再按需覆盖连接参数。
3. 调用 `nrf_sdh_ble_enable(&ram_start)` 启用 BLE。若返回内存不足，比较日志里要求的 RAM 起点和链接器配置。提高起点时要相应缩小应用 RAM 长度，保持末地址不越界。
4. 配置 GAP 设备名、首选连接参数和 GATT 服务。添加特征时保存值句柄和 CCCD 句柄，随后配置广播数据、扫描响应和广播参数。
5. 开始可连接广播，或以中心设备身份发起连接。创建连接时要使用与配置一致的 `tag`。

### 两条发送队列要分开配置

`ble_conn_cfg_t.params` 是联合体。`gatts_conn_cfg` 和 `gattc_conn_cfg` 写进同一个对象后只提交一次，前一次赋值就可能被覆盖。下面的辅助函数放在第 2 步末尾调用，适用 S132 7.x 的接口。`tag` 使用工程分配的非默认连接配置标识，队列深度 10 只是起始试验值。

```c
#include "ble.h"

static uint32_t configure_queues(uint8_t tag, uint32_t ram_start)
{
    ble_cfg_t server = {0};
    server.conn_cfg.conn_cfg_tag = tag;
    server.conn_cfg.params.gatts_conn_cfg.hvn_tx_queue_size = 10;

    uint32_t err = sd_ble_cfg_set(BLE_CONN_CFG_GATTS, &server, ram_start);
    if (err != NRF_SUCCESS) return err;

    ble_cfg_t client = {0};
    client.conn_cfg.conn_cfg_tag = tag;
    client.conn_cfg.params.gattc_conn_cfg.write_cmd_tx_queue_size = 10;

    return sd_ble_cfg_set(BLE_CONN_CFG_GATTC, &client, ram_start);
}
```

调用者要检查返回值。只做通知发送的设备可以只配置 GATTS，一味加深两条队列会占用协议栈 RAM。字段见 [ble_conn_cfg_t](https://docs.nordicsemi.com/r/bundle/s132_v7.3.0_api/page/structble_conn_cfg_t.html)，调用时机见 [sd_ble_cfg_set 和 sd_ble_enable](https://docs.nordicsemi.com/r/bundle/s132_v7.3.0_api/page/group_b_l_e_c_o_m_m_o_n_f_u_n_c_t_i_o_n_s.html)。

## 沿事件流排查收发

用了 SDK 的事件分发以后，用 `NRF_SDH_BLE_OBSERVER` 注册观察者。低层的 `sd_ble_evt_get()` 会从待处理队列中取走事件，别再让另一段代码与分发器争抢。同一工程若出现中断重定义，查所用版本的 `nrf_soc.h` 与启动文件，部分 nRF52 配置把 `SD_EVT_IRQHandler` 映射为 `SWI2_EGU2_IRQHandler`。

| 观察点 | 事件名称 | 调试时记什么 |
| --- | --- | --- |
| 连接建立和断开 | `BLE_GAP_EVT_CONNECTED`、`BLE_GAP_EVT_DISCONNECTED` | 连接句柄、实际间隔、断开原因 |
| 参数协商 | `BLE_GAP_EVT_PHY_UPDATE`、`BLE_GAP_EVT_DATA_LENGTH_UPDATE`、`BLE_GAP_EVT_CONN_PARAM_UPDATE` | 协商后的 PHY、数据长度和间隔 |
| 对端写入服务 | `BLE_GATTS_EVT_WRITE` | 写入句柄、操作类型、长度和偏移量 |
| 通知发送完成 | `BLE_GATTS_EVT_HVN_TX_COMPLETE` | 完成数量，是否可以继续提交排队的数据 |
| 指示得到确认 | `BLE_GATTS_EVT_HVC` | 哪个特征收到了客户端确认 |
| 客户端接收数据 | `BLE_GATTC_EVT_HVX` | 通知或指示、值句柄、数据长度 |
| 无响应写完成 | `BLE_GATTC_EVT_WRITE_CMD_TX_COMPLETE` | 客户端发送队列释放了多少位置 |

`0x2902` 是客户端特征配置描述符（CCCD）的 UUID。处理写入时，要比较服务创建时得到的 `cccd_handle`，确认数据长度为两个字节，再解读通知和指示使能位。多连接场景下，每个连接的订阅状态分别保存。

发送通知时，`sd_ble_gatts_hvx()` 返回成功表示已排队。遇到 `NRF_ERROR_RESOURCES`，保留当前数据，等发送完成事件后再试。只有对端应用实际收到了、处理了，才能在业务层算一次成功交付。返回值和队列语义见 [Nordic GATTS 接口说明](https://docs.nordicsemi.com/r/bundle/s132_v7.3.0_api/page/group_b_l_e_g_a_t_t_s_f_u_n_c_t_i_o_n_s.html)。

## 逐项测 BLE 吞吐量

先从有效载荷算起。普通通知的 ATT 操作码和句柄共占 3 字节，默认 ATT MTU 为 23 时可装 20 字节。双方协商到 247 时可装 244 字节，再加上 4 字节 L2CAP 头，完整 ATT 包正好装进 251 字节的链路层载荷。特征最大长度和对端能力也要跟上。

| 调整项 | 如何确认真的生效 |
| --- | --- |
| ATT MTU | 记录交换后的有效 MTU，核对实际单包长度 |
| 数据长度扩展 DLE | 记录收发方向的实际链路层长度，查看是否仍在分片 |
| LE 2M PHY | 请求 `sd_ble_gap_phy_update()` 后等结果事件，确认双方都支持 |
| 连接间隔与 GAP 事件长度 | 分别记录连接多久发生一次、每次可使用多少无线时间。`event_length` 的单位为 1.25 ms |
| 连接事件延长 | 在支持的版本中评估 `BLE_COMMON_OPT_CONN_EVT_EXT`，同时观察其他连接的调度和时延 |

我原先记下的两个数字，补上条件才有可比性。按 [S132 的单连接吞吐量表](https://docs.nordicsemi.com/r/bundle/sds_s132/page/sds/s1xx/ble_data_throughput/ble_data_throughput.html)，ATT MTU 247、链路层载荷 251、LE 2M PHY、服务端发送通知时，50 ms 间隔对应的最大吞吐量为 1327.5 kbit/s，400 ms 间隔为 1376.2 kbit/s。这是规范示例条件下的最大值，较长间隔也会增加等待下次发送的时间。

复现实验可以先用 [SDK 的 ATT MTU 吞吐量示例](https://docs.nordicsemi.com/r/bundle/nrf5_sdk_v17.1.1/page/ble_sdk_app_att_mtu.html)。固定对端和距离，每轮只变一项，在接收端按有效字节数计速。例如 10 秒收到 5000 个 244 字节的通知，应用数据速率就是 `5000 × 244 × 8 ÷ 10 ÷ 1000 = 976 kbit/s`。再把丢失的业务序号和响应延迟记录下来，才能判断这个参数组合是否合用。
