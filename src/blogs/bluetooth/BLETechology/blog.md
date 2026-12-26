---
title: BLE Mesh 配网详解：从设备信标到首条配置消息
series: ble
modtime: 2023/11/21
---

调试手机给灯具配网时，常见的第一条写入只有 `03 00 05`。如果直接拿第一个字节到配网指令表里找，会把它读成「公钥」。实际意思却是邀请设备加入网络，并请设备提示用户 5 秒。

这篇以 [Bluetooth Mesh Protocol 1.1.1](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/mshprt_v1-1-1_1761227399/MshPRT_v1.1.1/out/en/index-en.html) 为准。先把外层承载拆开，再跟一遍两个设备之间的对话。后半段保留配网字段、出错位置和网络安全上下文，方便对照自己设备的协议栈日志。

## 1. 看日志前，先确定从哪一层开始

Provisioner 是配网器，例如手机。Provisionee 是等待入网的设备，例如有两路开关的灯。两者要完成发现、交换能力、验证身份和分配网络参数。常见的直接配网方式有两种。

| 场景 | PB-ADV | PB-GATT |
| --- | --- | --- |
| 怎样发现设备 | 监听未配网设备信标 | 扫描包含 Mesh Provisioning Service 的可连接广播 |
| 怎样开始 | 建立带 Link ID 的逻辑会话 | 建立 LE 连接，发现服务，开启 Data Out 通知 |
| 怎样搬运配网 PDU | 广播里的 Generic Provisioning PDU | 特征值里的 Proxy PDU |
| 长消息看哪里 | Transaction Number、SegN、Segment Index | SAR、Message Type 和实际 ATT MTU |

还有一种 [远程配网 PB-Remote](https://www.bluetooth.com/mesh-remote-provisioning/)，由网络中的远程配网服务器帮助接触远处的设备。下面的字节示例仅覆盖前两种直接承载。

### 广播类型和服务 UUID

| 字段来源 | 编号 | 含义 |
| --- | --- | --- |
| 广播 AD Type | `0x29` | PB-ADV 配网事务 |
| 广播 AD Type | `0x2A` | Mesh Message，数据区是 Network PDU |
| 广播 AD Type | `0x2B` | Mesh Beacon，接着看 Beacon Type |
| 广播 AD Type | `0x16` | 16 位 UUID 的 Service Data，例如 PB-GATT 的设备识别信息 |

| 服务 | UUID | Data In，客户端写入 | Data Out，服务器通知 |
| --- | --- | --- | --- |
| Mesh Provisioning | `0x1827` | `0x2ADB` | `0x2ADC` |
| Mesh Proxy | `0x1828` | `0x2ADD` | `0x2ADE` |

服务里的 In 和 Out 以服务器为参照。配网时客户端用 Write Without Response 写入 `0x2ADB`，在发送第一条消息之前，先在 `0x2ADC` 上注册通知回调并成功配置 CCCD 为 `01 00`。普通 GATT 连接成功，仍不代表完成了 Mesh 配网。

查编号可用 [Bluetooth SIG · Assigned Numbers](https://www.bluetooth.com/specifications/assigned-numbers/)。在广播的 16 位服务 UUID 字段里，`0x1827` 按小端排列为 `27 18`。进入 Mesh 协议后要按相应 PDU 的字段规则读取，不能对整包做一次统一的字节翻转。

### 未配网信标逐字节检查

以下偏移以 Beacon Type 为第 0 字节，不包括 AD Length 和 AD Type。`0x00` 是未配网设备信标，`0x01` 是 Secure Network Beacon，`0x02` 是 Mesh Private Beacon。

| 偏移 | 长度 | 字段 | 如何使用 |
| --- | --- | --- | --- |
| 0 | 1 | Beacon Type | 未配网应为 `00` |
| 1–16 | 16 | Device UUID | 与配网器上选中的设备核对 |
| 17–18 | 2 | OOB Information | 标示带外信息来源和可用能力 |
| 19–22 | 4，可选 | URI Hash | 用于关联另一个 URI 广播 |

没有 URI Hash 时，信标本体 19 字节，完整 AD 结构开头应是 `14 2B 00`。有 URI Hash 时，本体 23 字节，开头为 `18 2B 00`。这里 `14`、`18` 都是十六进制，Length 只算后面的 AD Type 和数据。

OOB（Out of Band）位图从最低位 0 起算。下表的位号用十进制书写。

| 位号 | 说明 |
| --- | --- |
| 0、1 | 其他方式、电子信息或 URI |
| 2、3、4 | 二维码、条形码、NFC |
| 5、6 | 数字、字符串 |
| 7、8 | 支持证书配网、支持配网记录 |
| 9、10 | 保留 |
| 11、12 | 包装盒上、盒内 |
| 13、14、15 | 纸张上、手册内、设备上 |

例如 `0x8004` 同时表示设备上有二维码。它是查找带外信息的提示，不能证明扫描到的设备已经通过认证。

## 2. PB-GATT 的两层消息头

取出 Data In 或 Data Out 的特征值后，先解释 Proxy PDU 首字节。高两位为 SAR，低六位为 Message Type。完整内容重组完，才轮到里面的 Provisioning PDU 类型。

| SAR | 内容 | 配网消息的首字节 |
| --- | --- | --- |
| `00` | 完整消息 | `03` |
| `01` | 首段 | `43` |
| `10` | 中间段 | `83` |
| `11` | 末段 | `C3` |

Proxy Message Type 分为 `00` 网络 PDU、`01` 信标、`02` 代理配置和 `03` 配网 PDU。Mesh Provisioning Service 上使用的是最后一种。每段都有自己的 Proxy 头，重组时只拼接各段头之后的数据。

```text
03 00 05
│  │  └─ Attention Duration，5 秒
│  └──── Provisioning Invite，配网协议的消息类型
└─────── SAR=00，Message Type=03，完整的配网消息
```

Attention Duration 指设备用来吸引注意的时间，例如让选中的灯闪烁。它与配网会话的超时是两回事。

### 一个可以核算的分段例子

假设实际 ATT MTU 是 23，普通 Write Command 或单值通知可用 20 字节特征值。每段再减去 1 字节 Proxy 头，剩 19 字节。Provisioning Public Key 含 1 字节类型和 64 字节公钥，合计 65 字节。在各段尽量装满时，会看到以下四次传输。

| 次数 | Proxy 头 | 本段承载的数据 | 特征值总长 |
| --- | --- | --- | --- |
| 1 | `43` | `03` 和前 18 字节公钥 | 20 |
| 2 | `83` | 接下来 19 字节 | 20 |
| 3 | `83` | 再 19 字节 | 20 |
| 4 | `C3` | 最后 8 字节 | 9 |

检查点是 `19 + 19 + 19 + 8 = 65`。若应用收到的已经是协议栈重组后的 Provisioning PDU，起始字节就直接是公钥类型 `03`，不应再跳过一个字节。ATT MTU 足够大时，完整特征值才可能是 `03 03 [X:32] [Y:32]`。

## 3. PB-ADV 的事务头

广播数据区从 AD Length 开始时，依次是下列字段。

```text
Length | AD Type=29 | Link ID(4) | Transaction Number(1) | Generic Provisioning PDU(1…24)
```

同一配网 PDU 的各段及其重发共用 Transaction Number。Link ID 区分会话。Generic Provisioning PDU 首字节的低两位是 GPCF，高六位随格式变化。它与 Proxy 头的位分配正好是两套规则。

| 低两位 GPCF | 高六位 | 后续内容 |
| --- | --- | --- |
| `00`，Transaction Start | 最后一段编号 SegN | TotalLength 两字节，FCS 一字节，然后是第 0 段 |
| `01`，Transaction Ack | 全零 | 无，单字节 `01` |
| `10`，Transaction Continuation | 当前段号 | 该段的配网数据 |
| `11`，Bearer Control | BearerOpcode | 根据操作码确定 |

例如 `0x12` 的低两位为 `10`，右移两位得到 4，表示编号为 4 的继续段。段号从 0 计，不能把高六位按整个字节的数值解释。

PB-ADV 的 Generic Provisioning PDU 最多 24 字节。首段扣掉 4 字节头能放 20 字节，继续段扣掉 1 字节头能放 23 字节。上节那条 65 字节公钥消息，在这里可以切为 `20 + 23 + 22` 三段。SegN 为 2，因此首段的控制字节是 `08`，后两段的控制字节依次是 `06` 和 `0A`。

FCS 覆盖完整的 Provisioning PDU，采用规范引用的 3GPP TS 27.010 算法，多项式为 `x^8 + x^2 + x + 1`。比较时注意不要把 Link ID、事务号或每段的传输头算进去。

### 建链与关链

| 动作 | BearerOpcode | 合入 GPCF 后的字节 | 参数 |
| --- | --- | --- | --- |
| Link Open | `00` | `03` | Device UUID，16 字节 |
| Link ACK | `01` | `07` | 无 |
| Link Close | `02` | `0B` | Reason，`00` 成功、`01` 超时、`02` 失败 |

Link ACK 确认会话已经建立，Transaction Ack 确认一笔配网 PDU 已经收齐，Provisioning Complete 才表示设备完成配网。日志里笼统写「收到 ACK」很难定位后续卡住的阶段。

## 4. 两端怎样选定配网参数

下面的类型都从 **重组后的 Provisioning PDU** 开始数，首字节高两位为零，低六位是类型。表中长度只统计参数，不含这个类型字节。

| 类型 | 名称 | 参数字节数 | 方向或作用 |
| --- | --- | --- | --- |
| `00` | Invite | 1 | 配网器发送 Attention Duration |
| `01` | Capabilities | 11 | 设备报告元素数量、安全算法和带外能力 |
| `02` | Start | 5 | 配网器选择公钥方式和认证方法 |
| `03` | Public Key | 64 | 配网器发送公钥，设备公钥可经约定的带外方式提供 |
| `04` | Input Complete | 0 | 设备完成所需输入时通知配网器 |
| `05` | Confirmation | 16 或 32 | 双方交换确认值 |
| `06` | Random | 16 或 32 | 双方交换本次会话的随机数 |
| `07` | Data | 33 | 配网器发送 25 字节密文和 8 字节 MIC |
| `08` | Complete | 0 | 设备确认完成 |
| `09` | Failed | 1 | 设备报告错误码 |
| `0A` 至 `0D` | 配网记录相关 | 可变 | 详见下文的记录请求 |

### Capabilities 的 11 字节

假设有一块双路灯板，能显示 6 位数字。下面给出一组示例字段，空格按字段边界划分。

```text
01    02  0002  00  00  06  0008  00  0000
类型  数量 算法  公钥 OOB 输出 输出项 输入 输入项
```

| 按顺序排列 | 字节数 | 示例解释 |
| --- | --- | --- |
| Number of Elements | 1 | `02`，需要两个连续单播地址。合法数量为 1 至 255 |
| Algorithms | 2 | `0002`，位 1 置位，支持 HMAC-SHA-256 方案 |
| Public Key Type | 1 | 位 0 为 1 表示公钥可通过带外方式获得，这里为 0 |
| OOB Type | 1 | 位 0 表示有静态带外信息，位 1 表示只接受带外认证 |
| Output OOB Size | 1 | `06`，输出能力上限为 6 |
| Output OOB Action | 2 | `0008`，支持输出数字 |
| Input OOB Size | 1 | `00`，不支持输入 |
| Input OOB Action | 2 | `0000`，没有输入操作 |

按 1.1.1 版，Algorithms 的位 1 必须置位。位 0 代表 CMAC 方案。若 OOB Type 的位 1 置位，则算法位 0 必须清零，同时至少提供一种带外认证方式。输入和输出 Size 为 0 表示不支持，对应能力字段的非零范围为 1 至 32，实际使用还要满足算法和动作的约束。

### Capabilities 是位图，Start 是选择值

| 操作 | 能力里的置位掩码 | Start 的 Action |
| --- | --- | --- |
| 输出闪灯、鸣响、振动 | `0001 / 0002 / 0004` | `00 / 01 / 02` |
| 输出数字、字母数字 | `0008 / 0010` | `03 / 04` |
| 输入按压、扭动 | `0001 / 0002` | `00 / 01` |
| 输入数字、字母数字 | `0004 / 0008` | `02 / 03` |

对上面的能力选择输出 6 位数字，Start 的示例为 `02 01 00 02 03 06`。

| 字段 | 取值 | 解释 |
| --- | --- | --- |
| PDU Type | `02` | Start |
| Algorithm | `01` | HMAC-SHA-256，`00` 才对应 CMAC |
| Public Key | `00` | 带内传输设备公钥，`01` 表示使用带外设备公钥 |
| Authentication Method | `02` | Output OOB，由设备输出、用户在配网器一侧输入 |
| Authentication Action | `03` | 数字输出 |
| Authentication Size | `06` | 使用 6 位数字 |

其他认证方法为 `00` 无 OOB、`01` 静态 OOB、`03` 输入 OOB。无 OOB 和静态方式的 Action 与 Size 都填零。如果设备不支持产品要求的认证方式，停止并提示用户检查设备，不能为了让流程成功自行降低安全要求。

## 5. 认证和写入网络参数

接着上面的例子，公钥走带内通道，认证方式为 Output OOB。下面按配网协议层的顺序列出要观察的事件。方括号表示长度占位，真实日志无需打印安全材料。

```text
配网器 → 灯板    00 05                          Invite
灯板 → 配网器    01 02 0002 00 00 06 0008 00 0000
配网器 → 灯板    02 01 00 02 03 06              Start
配网器 → 灯板    03 [X:32] [Y:32]              Public Key
灯板 → 配网器    03 [X:32] [Y:32]              Public Key
                灯板显示数字，用户在配网器输入
配网器 → 灯板    05 [32]                       Confirmation
灯板 → 配网器    05 [32]                       Confirmation
配网器 → 灯板    06 [32]                       Random
灯板 → 配网器    06 [32]                       Random
配网器 → 灯板    07 [密文:25] [MIC:8]          Data
灯板 → 配网器    08                            Complete
```

若使用 Input OOB，用户在入网设备上完成输入后，设备还要发 `04` Input Complete。若使用已验证的带外设备公钥，配网器发送自身公钥，设备不再通过这条链路重复传回公钥。无论公钥从哪来，都必须由协议栈验证。

### 认证时常见的三个长度

1. P-256 公钥的 X、Y 各 32 字节，线上的参数共 64 字节。库函数导出的公钥若带格式前缀，先用库的规范接口完成转换和校验。
2. ConfirmationInputs 顺序固定，是 Invite 参数 1、Capabilities 参数 11、Start 参数 5、配网器公钥 64、设备公钥 64，合计 145 字节。这里不含 Proxy 头或各条配网消息的类型字节，也不随本地角色改变顺序。
3. 算法 `00` 对应 16 字节 Confirmation 和 16 字节 Random，算法 `01` 对应 32 和 32。145 字节是确认计算的输入之一，绝不会原样作为 Confirmation 发出去。确认失败时应终止本次会话，核对选项和用户输入，重新建立安全会话。

### Provisioning Data 的 25 字节

| 字段 | 字节数 | 设备要保存的内容 |
| --- | --- | --- |
| Network Key | 16 | 网络密钥 NetKey |
| Key Index | 2 | NetKey 的全局索引，按协议指定格式编码 |
| Flags | 1 | 位 0 表示密钥刷新状态，位 1 表示是否正在 IV 更新，位 2 至 7 保留 |
| IV Index | 4 | 该网络当前的 IV Index |
| Unicast Address | 2 | 主元素的单播地址 |

这是**加密前**的格式。线上看到 `07` 后面应当是完整密文和 8 字节认证字段。按配网器给主元素分配 `0x0101` 的例子，两个元素使用 `0x0101` 和 `0x0102`，下一个节点至少要避开这两个地址。单播范围是 `0x0001` 到 `0x7FFF`，最后一个地址不能作为双元素节点的起点。

### 可选的配网记录

支持证书或配网记录的设备，可在相关配网流程中提供记录列表和分片。按设备能力和协议规定的顺序请求，无对应能力时不要把读记录当成所有设备都要经过的步骤。

| 类型 | 参数 | 边界检查 |
| --- | --- | --- |
| `0C` Records Get | 无 | 请求支持的记录 ID |
| `0D` Records List | 2 字节扩展位图，随后为记录 ID 列表 | 按两字节 ID 解析剩余内容 |
| `0A` Record Request | Record ID、片段偏移、片段最大长度，各 2 字节 | 最大长度必须非零，并且不超过当前承载的接收能力 |
| `0B` Record Response | 状态 1 字节，ID、偏移、总长各 2 字节，随后是片段 | 状态 `00` 成功、`01` 无此记录、`02` 偏移越界 |

接收片段时检查 ID 和偏移是否与请求相符，实际片段长度不得超过剩余长度。未收齐但返回了空数据时要停止重试并报告异常，避免在同一偏移处循环。收齐证书数据也不等于证书有效，仍需执行规定的身份验证。

## 6. 收到 Complete 后，先读组成数据

Complete 说明设备拿到了网络参数。这一步还没有给应用模型配置 AppKey、绑定关系和发布订阅地址。

1. 配网器保存设备记录和地址范围，通过配置客户端读取 Composition Data Page 0，核对元素数量和每个元素的模型列表。
2. 需要通过手机继续接入时，重新发现可用的 Mesh Proxy 服务并启用 Data Out 通知。配网连接和代理连接的服务 UUID 不同。
3. 对目标节点执行 AppKey Add，检查状态后，对正确的元素及模型执行 Model App Bind。配置操作使用设备密钥，由协议栈管理。
4. 先对单播地址发一条 Generic OnOff Get，确认收到 Status。最后再设组订阅和模型发布，并测试两个元素是否独立受控。

### Network PDU 的各段

| 字段 | 长度 | 用途 |
| --- | --- | --- |
| IVI / NID | 1 位 + 7 位 | IV Index 的最低位和网络标识，帮助选择安全上下文 |
| CTL / TTL | 1 位 + 7 位 | 区分控制消息和 Access 消息，限制中继传播 |
| SEQ | 3 字节 | 本次网络层发送的序号 |
| SRC / DST | 各 2 字节 | 来源元素和目标地址 |
| TransportPDU | 变长 | 在普通承载下，Access 最多 16 字节，Control 最多 12 字节 |
| NetMIC | 4 或 8 字节 | CTL 为 0 时用 4，CTL 为 1 时用 8 |

受管泛洪中，TTL 为 0 的新消息只供邻近节点接收。收到 TTL 为 1 的消息时不再继续中继。收到 2 至 127 的消息，还要满足中继功能、缓存和网络配置等条件才会转发，中继时递减 TTL。

同一源地址创建新的 Network PDU 时要遵守 24 位 SEQ 的单调递增规则。24 位有 16,777,216 个取值，假设平均 5 秒创建一个新 PDU，约 2.66 年便会耗尽一轮。分段、额外业务和重启时预留的序号都会改变实际消耗速度。**不要重启就把 SEQ 清零。** 使用协议栈的持久化、IV Update 和 IV Index Recovery 流程，掉电恢复也要纳入测试。

IV Index 是网络共享的 32 位状态。IVI 只携带它的最低一位，不能单独还原全部索引。长时间离线的设备重新上线时，由协议栈处理安全网络信标或私有信标，按状态机执行必要的恢复。

## 7. 安全材料速查

下面保留的是核对协议栈接口时常用的记号。实现使用经验证的 Mesh 协议栈和平台密码库。调试采用规范测试向量，不将设备私钥、认证值、会话密钥和生产网络密钥写入日志。

### 从 s1、k1 到业务密钥

| 记号 | 输出和用途 |
| --- | --- |
| AES-CCM | 使用 128 位密钥和 13 字节 Nonce，输出密文和相应长度的 MIC。附加认证数据由具体消息决定 |
| s1、s2 | 生成盐。s1 使用全零 128 位密钥的 AES-CMAC，s2 使用全零 256 位密钥的 HMAC-SHA-256 |
| k1、k5 | 输入 N、SALT 和 P，分别使用 AES-CMAC、HMAC-SHA-256 进行两步派生，输出分别为 128、256 位 |
| k2 | 产生 7 位 NID 和两个 128 位的网络层密钥 EncryptionKey、PrivacyKey |
| k3 | 从 NetKey 得到 64 位 Network ID，用于识别子网 |
| k4 | 从 AppKey 得到 6 位 AID，帮助选择候选应用密钥 |

原笔记中的拼接记号 `||` 表示按顺序连接字节串，`lowN` 取最低 N 位。排查已有实现的互操作差异时，可以对照以下关系和 [Mesh Protocol 第 3.9 节与第 5.4 节](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/mshprt_v1-1-1_1761227399/MshPRT_v1.1.1/out/en/index-en.html)，尤其注意不同用途的标签和输出长度。

```text
k1: T = CMAC(SALT, N)           → CMAC(T, P)
k5: T = HMAC-SHA256(SALT, N)    → HMAC-SHA256(T, P)

k2: T = CMAC(s1("smk2"), N)
    T1 = CMAC(T, P || 0x01)
    T2 = CMAC(T, T1 || P || 0x02)
    T3 = CMAC(T, T2 || P || 0x03)
    结果 = low263(T1 || T2 || T3)

k3: T = CMAC(s1("smk3"), N)    → low64(CMAC(T, "id64" || 0x01))
k4: T = CMAC(s1("smk4"), N)    → low6(CMAC(T, "id6" || 0x01))
```

受管泛洪用 `k2(NetKey, 0x00)`，定向转发场景中的定向安全材料用 `k2(NetKey, 0x02)`。网络层保护的是 DST 与 TransportPDU，另有独立的头部混淆处理。采用哪组凭据由协议栈根据实际传输路径决定。

配网时，CMAC 方案用 s1 处理 ConfirmationInputs，HMAC 方案用 s2。ProvisioningSalt 则统一由 s1 处理按顺序拼接的 ConfirmationSalt、配网器随机数、设备随机数。会话密钥对应 k1 的 `prsk` 标签，会话 Nonce 对应 `prsn` 标签，并且只取结果的低 13 字节。会话 Nonce 不使用下一张表的网络层字段。

### 五种 13 字节 Nonce

字段括号内为字节数。Pad 表示填零。

| 类型 | 第一个字节之后的 12 字节 | 场景 |
| --- | --- | --- |
| `00` Network | CTL/TTL(1)、SEQ(3)、SRC(2)、Pad(2)、IV Index(4) | 网络消息 |
| `01` Application | ASZMIC/Pad(1)、SEQ(3)、SRC(2)、DST(2)、IV Index(4) | 使用 AppKey 的上层传输 |
| `02` Device | 与 Application 的字段布局相同 | 使用 DevKey 的上层传输 |
| `03` Proxy | Pad(1)、SEQ(3)、SRC(2)、Pad(2)、IV Index(4) | 代理配置 |
| `04` Proxy Solicitation | Pad(1)、SSEQ(3)、SSRC(2)、Pad(6) | 代理请求 |

ASZMIC 占最高 1 位，其余 7 位填零。对分段 Access 消息，ASZMIC 取自 SZMIC，SEQ 取 SeqAuth 的低 24 位。不能随意用最后到达的那一段的 SEQ 代替它。

## 8. 配网失败时，先看最后一次成功的动作

如果没收到任何响应，先核对承载、通知配置、SAR 完整性和超时，再看应用状态机。只有收到 `09 xx` 形式的配网协议消息时，第二字节才按下面的 Failed 错误表解释。

| 错误码 | 含义 | 首先核对 |
| --- | --- | --- |
| `01` | 无法识别 PDU | 是否把 Proxy 头当成了配网类型 |
| `02` | 格式错误 | 类型对应的参数长度、选定算法和能力位图 |
| `03` | 消息顺序错误 | 是否重复启动、遗漏了输入完成事件或沿用旧会话 |
| `04` | 确认未通过 | 停止本次配网，核对 OOB 输入和双方选择的认证方法 |
| `05` | 资源不足 | 会话槽、缓冲区及持久化空间 |
| `06` | 配网数据校验或解密失败 | 停止本次配网，核对分段完整性和会话生命周期 |
| `07` | 意外错误 | 保存双方状态及发生时间，排查设备复位 |
| `08` | 无法分配地址 | 单播范围是否足够容纳全部连续元素 |
| `09` | 配网数据不合法 | 索引、标志和地址字段是否符合约束 |

一条够用的日志可以只写 `PB-GATT / Rx / Capabilities / 11 B / elements=2`。每个阶段记录方向、类型、参数长度、结果和时间，就能把「连上了却不亮」分成配网未完成、配置未完成和模型通信失败三类。
