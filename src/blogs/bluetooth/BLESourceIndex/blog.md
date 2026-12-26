开发板报出一行 `02 01 06 03 03 0F 18 05 09 44 65 6D 6F`。同一行里为什么有两个 `03`？`0F 18` 又该去哪里查？这篇索引按调试时遇到的问题排，后面用这 13 个字节走一遍。

## 1. 先找编号，再找字段定义

我把 [Bluetooth SIG · Assigned Numbers](https://www.bluetooth.com/specifications/assigned-numbers/) 放在书签最前面。它提供编号文档和机器可读的 YAML 数据。只查一次，用页面里的 PDF 或 [可检索的 HTML 版](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/Assigned_Numbers/out/en/index-en.html)。项目里要生成常量表，建议记录 YAML 的版本或提交号，便于以后复现。

编号表能告诉我们「叫什么」，字段如何解释、哪些值可省略、什么状态能发，则要回到具体的规范。下表沿用笔记中 HTML 版的章节号，新版目录若有调整，按英文标题搜索更稳。

| 手上拿到的东西 | 编号表里搜什么 | 确定名称后读哪里 |
| --- | --- | --- |
| 广播或扫描响应中的 AD Type | §2.3 Common Data Types | [Core Supplement · Data Types](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/CSS_v14/out/en/core-supplementary-features/data-types-specification.html) |
| 服务 UUID、特征 UUID、描述符 UUID | Services、Characteristics、Descriptors | [GATT](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/Core_v6.3/out/en/host/generic-attribute-profile--gatt-.html) 和对应的服务规范 |
| 读写命令、句柄、错误码 | 先分清是 ATT 报错还是主机 API 状态 | [ATT · 方法与错误响应](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/Core-62/out/en/host/attribute-protocol--att-.html) |
| 厂商自定义广播 | Company Identifiers | 厂商定义的字段表，编号表只负责分配公司编号 |
| Mesh 模型和操作码 | §4.1 Mesh Model Identifiers、§4.2 Mesh Model Message Opcodes | [Mesh Model 1.1](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/MMDL_v1.1/out/en/index-en.html) |
| Mesh 信标、配网、网络层和分段 | 先按 AD Type 区分承载方式 | [Mesh Protocol 1.1.1](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/mshprt_v1-1-1_1761227399/MshPRT_v1.1.1/out/en/index-en.html) |

查鼠标、键盘一类的报告映射，可以从 [HID over GATT Profile](https://www.bluetooth.com/specifications/specs/hid-over-gatt-profile/) 进入。查其他 Profile 或 Service 时，回到 [SIG 规范目录](https://www.bluetooth.com/specifications/specs/) 按名称找，并核对设备实现对应的版本。

## 2. 手拆一条广播

取到的是广播里的 **AD 数据区**，不包含空口前导码、链路层头、设备地址或 CRC。每个 AD 结构按 `Length / Type / Data` 排列。Length 统计自己后面的 Type 和 Data，不含 Length 本身。

```text
偏移 00    02 01 06
偏移 03    03 03 0F 18
偏移 07    05 09 44 65 6D 6F
```

| 偏移 | Length | Type | 解释 |
| --- | --- | --- | --- |
| 0 | `02` | `01` | Flags 值 `06` 同时置位常规可发现和不支持 BR/EDR |
| 3 | `03` | `03` | 第一个 `03` 是长度，第二个 `03` 表示完整的 16 位服务 UUID 列表。`0F 18` 按小端读成 `0x180F`，即 Battery Service |
| 7 | `05` | `09` | 完整本地名称。四个字节按 UTF-8 解码为 `Demo` |

知道外设广播了电池服务后，连接并发现它的 `0x2A19` Battery Level 特征，再按特征属性读取电量。广播只列出某个服务时，还不能据此得出电量值。反过来，列表中没看到某个服务，也可以通过实际发现结果检查外设有没有实现它。

### 一段可以放进单元测试的 C 代码

下面的函数只处理 AD 结构边界，返回指定类型的第一次出现。返回值 `1` 表示找到，`0` 表示没有，`-1` 表示参数有误或遇到截断的字段。输出指针指向原缓冲区，回调结束后还要用的数据请复制出来。

```c
#include <stddef.h>
#include <stdint.h>

int find_ad(const uint8_t *buf, size_t size, uint8_t type,
            const uint8_t **data, size_t *data_size)
{
    if (!buf || !data || !data_size) return -1;
    *data = NULL;
    *data_size = 0;

    size_t pos = 0;
    while (pos < size) {
        uint8_t len = buf[pos++];
        if (!len) break;                 // 固定长度缓冲区的填充区
        if (len > size - pos) return -1;
        if (buf[pos] == type) {
            *data = buf + pos + 1;
            *data_size = (size_t)len - 1;
            return 1;
        }
        pos += len;
    }
    return 0;
}
```

拿开头的示例做四次测试。找 `0x09` 应得到长度 4 的 `Demo`，找 `0x03` 应得到长度 2 的 `0F 18`，找 `0xFF` 应返回 0。最后故意把传入长度从 13 改成 12，再找 `0x09`，应该返回 -1，不能把最后一个字节读出界。

解析 16 位 UUID 列表时再做一步检查。长度必须能被 2 整除，每两个字节还原一个值。厂商数据和服务数据可能出现多次，要枚举全部条目时，把找到后的 `return` 换成回调并继续遍历。

## 3. 常查的几组值

| AD Type | 含义 | 容易看错的地方 |
| --- | --- | --- |
| `0x01` | Flags | 同一个字节能同时表达多个标志，按位检查 |
| `0x02 / 0x03` | 16 位服务 UUID 的不完整 / 完整列表 | `0x02` 明确表示列表不完整 |
| `0x06 / 0x07` | 128 位服务 UUID 的不完整 / 完整列表 | 解析单位为 16 字节 |
| `0x08 / 0x09` | 缩短 / 完整的本地名称 | 名称可能在扫描响应里 |
| `0x16` | 16 位 UUID 的 Service Data | 前两字节是服务 UUID，后续内容按服务定义 |
| `0x29 / 0x2A / 0x2B` | PB-ADV / Mesh Message / Mesh Beacon | 进入各自的 Mesh 消息格式后再解释下一个字节 |
| `0xFF` | Manufacturer Specific Data | 原始 AD Data 的前两字节是公司编号。SDK 已拆出 CompanyId 时不要再跳过两字节 |

**不要给所有字段统一倒序。** 比如在广播的服务 UUID 列表里读出 `0x180F`，扩展到 Bluetooth Base UUID 后是 `0000180f-0000-1000-8000-00805f9b34fb`。而 Mesh Access 层日志里的 `82 02` 两字节按表直接对应 Generic OnOff Set，其后的 `01 2A` 才是目标状态和事务编号。

一个实用的排错习惯是让日志同时打印「层名、字节偏移、原始字节、解释后的值」。如果日志只显示 `0x03`，它可能是上面例子里的长度，也可能是 AD Type，甚至可能是另外一层协议的消息类型。
