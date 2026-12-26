调试蓝牙 Mesh 配网时，手机和开发板明明都用了 P-256，算出的结果却对不上。我的第一步是把双方正在比较的数据写清楚。是在比公钥、原始共享秘密、派生密钥，还是在比消息认证码？这四项哪怕长度相同，含义也不同。

## 配网过程中谁拿着什么

ECDH 的全称是 Elliptic Curve Diffie-Hellman。双方各自生成密钥对，**只交换公钥，私钥留在本端**。各自验证对方公钥，再用自己的私钥和对方的公钥计算共享秘密。只有这一步还不能确认对方的身份，实际设备要完成协议要求的认证和确认流程。

| 数据 | 在 C# 里怎么找 | 联调时看什么 |
|---|---|---|
| 曲线 | `ECParameters.Curve` | P-256、secp256r1、prime256v1 是同一条曲线的常用名字 |
| 公钥 | `ECParameters.Q.X` 和 `Q.Y` | 先核对编码和每段长度 |
| 私钥 | `ECParameters.D` | 不传输，不写日志。只导出公钥时传 `false` |
| ECDH 共享秘密 | `DeriveRawSecretAgreement` | 仅作为规定的派生流程输入，别当成最终业务密钥 |
| 消息认证码 | 例如 AES-CMAC 输出 | 按协议规定的消息字节和密钥计算，不承担内容保密功能 |

[Bluetooth SIG 的 Mesh Protocol](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/MshPRT_v1.1/out/en/index-en.html) 第 5.4.2 节给出了配网流程。对接时先确认协商使用的配网算法，再逐步对照该版本的样例数据。不要把通用库的默认派生结果填进 Mesh 的 `ECDHSecret` 字段。

## 把三种公钥格式分开

P-256 的 X、Y 各占 32 字节。前导零是定长编码的一部分。常见的三个表示如下。

| 表示 | 内容 | 应该交给谁 |
|---|---|---|
| 原始坐标对 | 32 字节 X 加 32 字节 Y | 使用这种字段布局的协议，例如 Mesh 配网公钥字段 |
| 未压缩点 | `04 ∥ X ∥ Y`，共 65 字节 | 支持未压缩点的接口 |
| SubjectPublicKeyInfo | 额外包含算法和曲线等信息的 ASN.1 结构 | `ImportSubjectPublicKeyInfo` |

如果确认拿到的是未压缩点，C# 的两个切片应是 `point[1..33]` 和 `point[33..65]`。区间不包含右端点。只有坐标时可以组装 `ECParameters`，指定命名曲线并设置 Q，再用平台的公钥导入接口处理。解析成功不等于身份已验证。

相关编码见 [RFC 5480 第 2.2 节](https://www.rfc-editor.org/rfc/rfc5480#section-2.2)。读到 PEM 文本时先区分公钥和证书，不能把整段文本当成坐标。

## .NET 接口速查

| 需求 | 选用的接口 | 注意事项 |
|---|---|---|
| 新建临时密钥对 | `ECDiffieHellman.Create(ECCurve.NamedCurves.nistP256)` | 一次会话结束后释放实例 |
| 查看公钥坐标 | `ExportParameters(false)` | 查看 Q，不需要导出 D |
| 与另一端交换标准公钥 | `ExportSubjectPublicKeyInfo` 和 `ImportSubjectPublicKeyInfo` | 检查读入字节数、曲线及导入异常 |
| 已有 EC 参数 | `ImportParameters` | 接收参数结构，不能传 PEM 字符串 |
| 协议指定了后续派生步骤 | `DeriveRawSecretAgreement` | 检查目标运行时和平台是否支持 |
| 通用的哈希派生示例 | `DeriveKeyFromHash` | 双方应约定相同的哈希和附加数据 |
| 带 HMAC 的派生 | `DeriveKeyFromHmac` | 参数跟随协议，不能与上一行互换 |

使用 Bouncy Castle 处理旧项目时，先区分 `ECPublicKeyParameters`、`ECPrivateKeyParameters` 和编码后的字节。若库返回的是整数，转无符号字节数组后可能丢掉前导零，按协议恢复定长表示再做互操作比较。优先使用 [BouncyCastle.Cryptography](https://www.nuget.org/packages/BouncyCastle.Cryptography/)，避免在同一个项目同时引用多个提供相同命名空间的包。

## 一次跑通两组独立自测

第一组在一个进程里创建两端，交换 SPKI 公钥，确认 .NET 的 SHA-256 派生结果一致。第二组独立使用 [RFC 4493 第 4 节](https://www.rfc-editor.org/rfc/rfc4493#section-4) 的公开向量核对 AES-CMAC。这里没有实现完整的 Mesh 配网，也不输出会话秘密。

使用 .NET 10 控制台项目，在空目录执行下面的命令。示例固定了本次验证使用的库版本。

```bash
dotnet new console -n Interop -f net10.0
cd Interop
dotnet add package BouncyCastle.Cryptography --version 2.7.0
```

用下面的内容替换 `Program.cs`，然后执行 `dotnet run`。

```csharp
using System;
using System.Security.Cryptography;
using Org.BouncyCastle.Crypto.Engines;
using Org.BouncyCastle.Crypto.Macs;
using Org.BouncyCastle.Crypto.Parameters;

static ECDiffieHellman ReadPeer(byte[] spki)
{
    var peer = ECDiffieHellman.Create();
    try
    {
        peer.ImportSubjectPublicKeyInfo(spki, out int consumed);
        var curve = peer.ExportParameters(false).Curve;
        if (consumed != spki.Length ||
            curve.Oid.Value != ECCurve.NamedCurves.nistP256.Oid.Value)
            throw new CryptographicException("Expected one P-256 public key");
        return peer;
    }
    catch
    {
        peer.Dispose();
        throw;
    }
}

static byte[] Cmac(byte[] key, byte[] data)
{
    var mac = new CMac(new AesEngine());
    mac.Init(new KeyParameter(key));
    mac.BlockUpdate(data, 0, data.Length);
    var output = new byte[mac.GetMacSize()];
    mac.DoFinal(output, 0);
    return output;
}

using var a = ECDiffieHellman.Create(ECCurve.NamedCurves.nistP256);
using var b = ECDiffieHellman.Create(ECCurve.NamedCurves.nistP256);
using var pubA = ReadPeer(a.ExportSubjectPublicKeyInfo());
using var pubB = ReadPeer(b.ExportSubjectPublicKeyInfo());
using var aKey = pubA.PublicKey;
using var bKey = pubB.PublicKey;
var left = a.DeriveKeyFromHash(bKey, HashAlgorithmName.SHA256);
var right = b.DeriveKeyFromHash(aKey, HashAlgorithmName.SHA256);
try
{
    Console.WriteLine("ECDH match: " +
        CryptographicOperations.FixedTimeEquals(left, right));
}
finally
{
    CryptographicOperations.ZeroMemory(left);
    CryptographicOperations.ZeroMemory(right);
}

// RFC 4493 公开测试向量。只用于自测。
var key = Convert.FromHexString("2b7e151628aed2a6abf7158809cf4f3c");
var msg = Convert.FromHexString("6bc1bee22e409f96e93d7e117393172a");
var tests = new[] {
    (Array.Empty<byte>(), "bb1d6929e95937287fa37d129b756746"),
    (msg, "070a16b46b4d4144f79bdd9dd04a287c")
};
foreach (var (data, hex) in tests)
{
    bool ok = CryptographicOperations.FixedTimeEquals(
        Cmac(key, data), Convert.FromHexString(hex));
    Console.WriteLine($"CMAC {data.Length} bytes: {ok}");
}
```

预期输出如下。

```text
ECDH match: True
CMAC 0 bytes: True
CMAC 16 bytes: True
```

选择空消息和刚好 16 字节的消息，是为了同时覆盖两种末块处理路径。传给库的是原始消息，无需自己补齐，空消息也不等于 16 个零字节。实际业务使用独立管理的密钥，不能复用测试向量里的公开常量。

## 结果对不上时按这个顺序排查

1. **导入失败**。先核对格式和曲线。协议里拿到的 64 字节坐标对不能直接交给 SPKI 导入函数。
2. **两端都有 32 字节结果**。先确认是不是一端拿了原始共享秘密，另一端拿了哈希派生结果。可对照微软的 [ECDH API 列表](https://learn.microsoft.com/zh-cn/dotnet/api/system.security.cryptography.ecdiffiehellman) 和 [原始协商结果说明](https://learn.microsoft.com/zh-cn/dotnet/api/system.security.cryptography.ecdiffiehellman.deriverawsecretagreement)。
3. **CMAC 只有部分长度通过**。先用公开向量排查输入。`"01"` 经 UTF-8 编码是两个字符，`Convert.FromHexString("01")` 才是一个字节。也要检查是否重复填充、复用了已被修改的缓冲区。
4. **自测通过，实际配网仍失败**。回到配网时选择的算法、字段拼接顺序、上下文和认证方式。把失败的阶段、字段长度及返回状态写进诊断记录即可。不要记录私钥、共享秘密或设备密钥。
