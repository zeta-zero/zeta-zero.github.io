一块蓝牙键盘能被手机发现，也显示「已连接」，按键却没反应。调试时我会把问题拆成三段。主机找到的是哪一块板？它订阅了哪一个输入报告？这串字节和报告描述符里的定义一致吗？

下面先按普通低功耗蓝牙（BLE）外设梳理 GATT 流程，再以键盘为例说明 HID。实际操作系统可能接管 HID 服务。要查看底层数据，优先用自己开发板的固件日志和测试主机，普通应用未必有权限直接读写系统键盘。

## 1. 连接成功以后还要做什么

中心设备（Central）通常发起连接，外设（Peripheral）通常发送广播。读写属性时要换一套角色看问题。GATT 客户端请求数据，GATT 服务器提供服务、特征和描述符。键盘通常同时充当外设和服务器。

| 阶段 | 客户端要做的事 | 能继续的证据 |
| --- | --- | --- |
| 扫描 | 检查系统权限和蓝牙开关，结合服务 UUID 和广播字段选设备 | 收到符合条件的可连接广播，记下地址类型和时间 |
| 连接 | 发起连接，等待状态回调 | 操作成功且链路进入 Connected |
| 发现 | 枚举服务，再枚举目标特征和描述符 | 找到了正确的服务实例、特征句柄及操作属性 |
| 访问 | 按外设要求配对或建立加密链路，读一次已知的静态值 | 数据长度、内容和固件约定一致 |
| 订阅 | 注册本地回调，写客户端特征配置描述符（CCCD），等待写入完成 | 配置成功，外设触发变化后能收到回调 |
| 收尾 | 停止业务，取消订阅，断开并释放应用持有的对象 | 再连接时一次动作只收到一次对应事件 |

**不要把名称当主键。** 有的设备把名字放在扫描响应里，有的根本不发名字，使用隐私地址的设备还可能更换地址。调试阶段先记录广播和扫描响应，再逐项添加过滤条件。

同一连接上，最容易验证的实现是把「发现服务 → 读描述符 → 写 CCCD → 读值」排进队列，上一个操作得到结果后再启动下一个。状态、错误码和时间戳要一起记录。若写入要求认证，按系统流程完成授权后再重试。

### ATT MTU 能装下多少数据

ATT MTU 限制一条 ATT 协议数据单元的大小。以普通单特征通知为例，操作码占 1 字节，句柄占 2 字节，值最多占 `ATT_MTU - 3` 字节，还要遵守属性值本身的长度上限。

| 实际 ATT MTU | 单次普通通知的值上限 | 应用层另占 2 字节序号后 |
| --- | --- | --- |
| 23 | 20 字节 | 18 字节 |
| 185 | 182 字节 | 180 字节 |
| 247 | 244 字节 | 242 字节 |

发送 40 字节传感器记录时，若 MTU 为 23，每片又要带两字节序号，就要切成 `18 + 18 + 4` 三片。接收端校验序号、总长度和超时。**这是一种自定义数据协议的办法**，HID 报告要遵守对应的报告格式，不能随意多塞两个字节。普通读响应、长写、链路层数据长度都有自己的开销，不能套用这张表。

在 Android 上，`requestMtu()` 提交请求后要看 `onMtuChanged` 的状态和实际值。Android 14 起，首个 GATT 客户端请求 MTU 时系统会请求 517，后续请求被忽略。对端仍可能只支持较小的值。Windows 的协商由系统处理，可观察 `GattSession.MaxPduSize`。

### Android 的 disconnect 与 close

- `BluetoothGatt.disconnect()` 请求断开现有连接或取消尚未完成的连接请求。保留对象时，可以按应用策略调用 `connect()` 重新连接。
- `BluetoothGatt.close()` 释放该 GATT 客户端。确定不用时要及时调用。下一轮重新创建对象，清理旧回调和缓存的句柄。
- 设备断电时可能没有机会取消远端订阅，本地仍然要清理。重新连接后重新确认服务、权限和订阅状态。

[Android BluetoothGatt 文档](https://developer.android.com/reference/android/bluetooth/BluetoothGatt) 给出了各方法的前置权限和回调。GATT 的配置见 [Core · Generic Attribute Profile](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/Core_v6.3/out/en/host/generic-attribute-profile--gatt-.html)，长度规则见 [Core · Attribute Protocol](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/Core-62/out/en/host/attribute-protocol--att-.html)。

## 2. 按下一个键，数据从哪里来

这里讨论 HID over GATT（HOGP）的 **GATT 报告路径**。Host 指电脑或手机，Device 指键盘、鼠标等设备。输入和输出方向都站在 Host 一侧看。

| 报告 | 类型值 | 常见用途 |
| --- | --- | --- |
| Input | `0x01` | 键盘向主机上报按下和松开，通常使用通知 |
| Output | `0x02` | 主机向键盘设置 Caps Lock 等指示灯 |
| Feature | `0x03` | 主机读取或设置设备的功能参数，具体由描述符约定 |

### 从 UUID 找到正确的报告

| UUID | 对象 | 调试时读什么 |
| --- | --- | --- |
| `0x1812` | HID Service | 找出 HID 服务的范围 |
| `0x2A4A` | HID Information | HID 版本、国家代码和标志 |
| `0x2A4B` | Report Map | 每种报告的用途、位宽、数量与顺序 |
| `0x2A4C` | HID Control Point | 挂起和退出挂起的控制 |
| `0x2A4D` | Report | 实际报告，服务里可能有多个同 UUID 的实例 |
| `0x2908` | Report Reference 描述符 | 第一个字节为 Report ID，第二个字节为 Report Type |
| `0x2902` | CCCD 描述符 | 配置某个特征的通知或指示 |
| `0x2A4E` | Protocol Mode | 支持时，`00` 表示 Boot，`01` 表示 Report |

假设固件给普通键盘、指示灯和多媒体键定义了三个 Report。主机读到三份 `0x2908` 的值分别为 `01 01`、`01 02` 和 `02 01`。第一份是 ID 1 的输入，第二份是 ID 1 的输出，第三份是 ID 2 的输入。只按 `0x2A4D` 查找并取第一项，就可能把多媒体键漏掉。

对需要的输入实例开启通知，CCCD 的值写作小端字节 `01 00`。`02 00` 开启的是指示，需要特征具有 Indicate 属性。`00 00` 关闭两者。通知没有 ATT 层的确认，指示有确认，两者都不能替代业务层检查。

### 用按下和松开验证偏移

设 Report Map 定义的输入值恰好是 8 字节，依次为一个修饰键位图、一个保留字节和六个键位。按下一个使用码为 `0x04` 的键再松开，开发板的报告日志应当类似下面这样。

```text
按下    00 00 04 00 00 00 00 00
松开    00 00 00 00 00 00 00 00
```

这只是对应这份 Report Map 的示例。HOGP 的 Report 特征通过 Report Reference 标明 ID，常规 GATT 报告值里不要再手工加一份 ID。对比 USB HID 解析器的输入时，要注意主机可能已经把 ID 加回去。

若主机选了 Boot 模式，检查它实际访问的是 Boot Keyboard Input Report（`0x2A22`）、Boot Keyboard Output Report（`0x2A32`）或 Boot Mouse Input Report（`0x2A33`）。不能假定它仍然在读普通 Report 特征。

具体映射见 [HID over GATT Profile 1.1，第 4 章](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/hogp-v1-1_1755558551/HOGP_v1.1/out/en/index-en.html)。各编号可在 [Assigned Numbers](https://www.bluetooth.com/specifications/assigned-numbers/) 里按英文名检索。

## 3. 经典蓝牙 HID 的另一套报文

调 BR/EDR 设备时，原来的 HIDP 笔记仍然用得上。L2CAP 的 Control 通道使用 PSM `0x0011`，负责控制和同步报告事务。Interrupt 通道使用 PSM `0x0013`，传输低延时异步报告。这个 HIDP 首字节不能用来解释前面的 BLE 特征值。

HIDP 头有一个字节，高四位是消息类型，低四位的含义随类型变化。例如 `0xA1` 的高四位是 DATA，低四位表示 Input。

| 高四位 | 消息 | 典型交互 |
| --- | --- | --- |
| `0` | HANDSHAKE | 设备在 Control 上回复写请求的结果，或报告读请求出错 |
| `1` | HID_CONTROL | 主机发起挂起、退出挂起等动作，双方可按规范发起 Virtual Cable Unplug |
| `4` | GET_REPORT | 主机指定报告，设备成功时返回 DATA |
| `5` | SET_REPORT | 主机下发报告，设备返回处理状态 |
| `6` | GET_PROTOCOL | 主机查询当前模式，设备返回 DATA |
| `7` | SET_PROTOCOL | 主机设置模式，设备用 HANDSHAKE 回复 |
| `A` | DATA | 携带报告数据，解释时结合所在通道和报告类型 |

键盘收到 Suspend 后可以降低扫描频率，退出挂起后恢复。Virtual Cable Unplug 涉及解除双方关联，普通临时断开无需模拟这个动作。更多细节见 [Human Interface Device Profile 1.1.2，第 3 章](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/hid_v1-1-2_1761240898/HID_v1.1.2/out/en/index-en.html)。

## 4. 现象和检查顺序

| 现象 | 先记录 | 下一步 |
| --- | --- | --- |
| 能搜到，连不上 | 广播的可连接标志、地址类型、时间 | 排除过期地址和已被其他主机占用的情况 |
| 连接后没有按键 | 主机选的协议模式、报告实例、CCCD 写结果 | 在固件侧确认按键扫描是否确实触发了发送 |
| 键值整体偏一字节 | Report Map、Report Reference、原始字节数 | 检查是否重复拼入 Report ID |
| 松开后仍像长按 | 按下与松开两次报告的时间和内容 | 检查消抖、发送队列和断线时的按键状态清理 |
| 近处稳定，远处不稳 | PHY、发射功率、天线方向、丢包与延迟 | 在相同业务负载下分距离重复测试 |

「Bluetooth 4.0 能传 100 米」不能当验收指标。天线、接收灵敏度、遮挡和同频干扰都会改变结果。我会把测试条件写完整，比如隔一道墙、固定板子朝向、每秒按一次，连续测 100 次，分别统计漏报和长延迟。参见 [Bluetooth SIG 对通信距离的说明](https://www.bluetooth.com/learn-about-bluetooth/key-attributes/range/)。
