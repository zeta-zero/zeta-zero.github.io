开关按了一次，固件日志里只有 `82 02 01 2A` 四个字节，广播里却出现了二十多个字节。多出来的部分都在哪里？这次只追一条 **Generic OnOff Set**，分别在模型、传输、网络和广播承载处记一次长度。

假设开关元素的单播地址为 `0x0003`，灯的单播地址为 `0x0101`。两边已经入网，分别实现 Generic OnOff Client 和 Server，模型已绑定同一个 AppKey。这里使用普通广播承载和受管泛洪，不经过 GATT Proxy。

## 1. 先确认业务消息只有四个字节

```text
Access Message
82 02    01    2A
操作码   开启   事务号
```

操作码和参数组成 Access Message。`82 02` 对应要求回复的 Generic OnOff Set，`01` 表示开，`2A` 是示例事务号 TID。这四个字节可以在自己固件的模型发送入口看到。传到空口时，这部分已受协议栈保护。

| 操作 | 操作码 | 最短参数 | 预期结果 |
| --- | --- | --- | --- |
| Get | `82 01` | 无 | 读取当前状态 |
| Set | `82 02` | OnOff 和 TID 各 1 字节 | 服务端回复 Status |
| Set Unacknowledged | `82 03` | 同上 | 不要求直接回复 |
| Status | `82 04` | Present OnOff，1 字节 | 过渡中还可能包含目标和剩余时间 |

如果想让灯延迟 100 毫秒，再用 1 秒完成过渡，可发送 `82 02 01 2B 0A 14`。新增的 `0A` 表示 10 个 100 毫秒步长，`14` 是十六进制的 20，每步 5 毫秒。Transition Time 和 Delay 成对出现。没有显式指定过渡时间时，还要考虑设备的默认过渡配置。

在服务端，6 秒内收到与上一次相同的 SRC、DST 和 TID，要按同一事务处理。重试同一动作沿用 TID，用户再次按键发起新动作要换 TID。**TID 属于模型层，不等于网络层的 SEQ。**

操作码可查 [Assigned Numbers §4.2](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/Assigned_Numbers/out/en/index-en.html)，参数和事务规则见 [Mesh Model 1.1，Generic OnOff 章节](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/MMDL_v1.1/out/en/index-en.html)。

## 2. 从模型入口一路算到广播

这里先选用不分段的 Access 消息。表中的长度从上一层的输出继续往下加，单位都是字节。

| 观察位置 | 本层做了什么 | 这条消息的长度 |
| --- | --- | --- |
| Access | 两字节 Opcode 加两字节 Parameters | `2 + 2 = 4` |
| Upper Transport | 加密 Access 消息，附加 4 字节 TransMIC | `4 + 4 = 8` |
| Lower Transport | 在前面放 1 字节的不分段头 | `1 + 8 = 9` |
| Network | 网络头 7，目标地址 2，传输内容 9，NetMIC 4 | `7 + 2 + 9 + 4 = 22` |
| Advertising Bearer | 加 AD 长度和 Mesh Message 类型 | `1 + 1 + 22 = 24` |

所以，一条只包含该 AD 结构的广播数据区以 `17 2A` 开始。`0x17` 即十进制 23，统计后面的 1 字节 AD Type 和 22 字节 Network PDU，不计它自己。`0x2A` 在这里表示 Mesh Message，碰巧和示例 TID 一样。**24 字节是这条 AD 结构的大小**，没有计入广播设备地址和链路层开销。

### 上层传输，先保护整条业务消息

Generic OnOff 属于应用模型，使用 AppKey 和 Application Nonce。配置节点的某些管理消息才使用目标设备的 DevKey 和 Device Nonce。对虚拟地址还要按规范带入相应的 Label UUID。密钥选择、认证和序号管理都交给合规的 Mesh 协议栈。

```text
Access Message             Opcode | Parameters
Upper Transport Access PDU 加密后的 Access Message | TransMIC
```

### 下层传输，决定要不要分段

不分段头占一个字节，依次为 SEG（1 位）、AKF（1 位）、AID（6 位）。本例 `SEG=0`，使用 AppKey 时 `AKF=1`。AID 帮接收端缩小候选应用密钥范围，它只有 6 位，不是全局唯一的密钥编号。

若消息需要分段，协议栈先完成整条消息的上层保护，再切分 Upper Transport Access PDU。每段各带自己的下层头，不会给每段重复加一份 TransMIC。

### 网络层和广播承载

```text
网络层逻辑字段
IVI/NID | CTL/TTL | SEQ | SRC | DST | Lower Transport PDU | NetMIC

传给广播承载的字段
IVI/NID | 混淆后的 6 字节头 | 加密后的 DST 与传输内容 | NetMIC
```

此例 `CTL=0`，网络层使用网络安全材料保护目标地址和传输内容，NetMIC 占 4 字节。随后对 `CTL/TTL、SEQ、SRC` 做头部混淆。中继时 TTL 变化，网络层按规范重新处理，模型层的 TID 保持不变。

**两个 MIC 的作用不同。** NetMIC 用于网络层，TransMIC 用于上层传输。节点具备所在子网的网络安全材料，并不意味着它绑定了控制这盏灯的 AppKey。

完整字段图和分段规则见 [Mesh Protocol 1.1.1，第 3 章](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/mshprt_v1-1-1_1761227399/MshPRT_v1.1.1/out/en/index-en.html)。

## 3. 从 11 字节到 12 字节，为什么突然多发一包

普通广播承载下，Network PDU 最多 29 字节。扣除网络头 7、DST 2 和 Access 消息的 NetMIC 4，留给下层传输的空间最多 16 字节。

- 不分段时，下层头占 1 字节，Upper Transport Access PDU 最多 15 字节，其中 TransMIC 占 4 字节。因此操作码加参数最多 **11 字节**。
- 分段时，下层头占 4 字节，每段最多放 12 字节上层数据。最多 32 段，合计 384 字节，已包含末尾的 4 或 8 字节 TransMIC。
- 当明确需要下层确认时，协议栈也可以用分段格式只发一段。不能仅凭消息短就假设 `SEG=0`。

### 换一个厂商自定义模型做边界测试

假设某自定义操作码为 3 字节，使用 4 字节 TransMIC，协议栈在能容纳时优先不分段。

| 参数长度 | Access 长度 | 加 TransMIC 后 | 下层预期 |
| --- | --- | --- | --- |
| 8 | 11 | 15 | 1 个不分段 PDU |
| 9 | 12 | 16 | 2 段，分别为 12、4 字节 |
| 17 | 20 | 24 | 2 段，各 12 字节 |
| 18 | 21 | 25 | 3 段，分别为 12、12、1 字节 |

对 16 字节的例子，两个分段头的 SegO 分别为 0 和 1，SegN 都是 1。**SegN 表示最后一段的编号**，所以总段数为 `SegN + 1`。SeqZero 用于关联同一笔分段传输，SZMIC 表示上层认证字段的长度选择。

向单播地址发送分段消息时，接收方可以通过 Segment Acknowledgment 的位图反馈收到了哪些段。这个确认解决重组问题。需要确认灯到底开了没有，仍然要看模型层 Status 或随后主动 Get。向组地址或虚拟地址发送时，不要等每个订阅端都发分段确认。

## 4. 两块开发板怎样验收

1. 先发 `82 01` 给一个单播地址。若灯处于关且没有过渡，客户端应能收到 `82 04 00`。先把双向通信跑通。
2. 再发 `82 02 01 2A`。记录客户端 TID、服务端收到的目标状态和实际 GPIO 变化。若存在过渡，等过渡完成再 Get 一次。
3. 六秒内按同一事务重试。服务端可以再次回复 Status，但不应重新执行同一动作。要从回调计数或过渡开始时间判断，不能只看灯最终是亮的。
4. 给下一次关灯动作分配新 TID，例如 `82 02 00 2B`。先完成单播验证，再做组订阅测试。
5. 若要测分段，换成接受相应长度的厂商模型，按上表逐项发送。不要往 Generic OnOff Set 末尾硬填额外字节。

| 现象 | 最有用的检查点 |
| --- | --- |
| Get 有回复，Set 不动作 | 核对操作码、参数长度、目标状态和最近 6 秒的 TID |
| 单播能控，组播无效 | 核对服务端模型订阅的组地址及 AppKey 绑定，再检查发送目标 |
| 短消息能到，参数多一字节就超时 | 对照上层总长度、分段缓冲区、重组超时和单播段确认 |
| 抓到的广播数比预期多 | 分开统计分段、网络重发、中继和模型重试，不能把广播条数当成按键次数 |

延伸阅读可参考 [Bluetooth SIG 的双开发板 Mesh 互通测试](https://www.bluetooth.com/blog/proving-mesh-interoperability/)。联调日志保留地址、模型、状态、长度和错误阶段即可，生产密钥及配网认证值不要落盘。
