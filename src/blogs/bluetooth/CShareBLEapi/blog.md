---
title: C# 与 WPF 的 BLE 实战：扫描、读写和订阅通知
series: ble
modtime: 2023/11/24
---

一个 WPF 窗口，一块能提供标准电池服务的 BLE 开发板。先让窗口列出附近可连接的设备，再由用户选中自己的板子，读出电量，并在外设支持时订阅 15 秒的变化通知。最后拔掉板子的电源，看程序能不能把失败的位置说清楚。

选择电池服务有个好处，电量值只有一个字节。例如读回 `4B`，十进制是 75，界面应当显示 75%。这样可以先验证连接、数据和 UI 线程，再换成自己定义的传感器协议。标准 Battery Level 不能拿来测试任意写入，文末另列自定义可写特征的发送方法。

## 1. 项目准备

这里以普通 Windows 桌面 WPF 项目为例。用带 Windows 平台版本的目标框架，SDK 就能为项目引入对应的 Windows Runtime API。下面是一组明确的示例配置，开发机需要对应的 .NET SDK 和桌面开发组件。

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net8.0-windows10.0.22000.0</TargetFramework>
    <UseWPF>true</UseWPF>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
  </PropertyGroup>
</Project>
```

双击 Visual Studio 解决方案中的项目名即可编辑 `.csproj`。示例选用 Windows 11 build 22000 的 API 面。目标框架里的 `windows10.0` 是版本字符串的一部分，面向 Windows 11 也沿用它。

| Windows 目标版本后缀 | 对应系统基线 |
| --- | --- |
| `windows10.0.17763.0` | Windows 10，1809 |
| `windows10.0.18362.0` | Windows 10，1903 |
| `windows10.0.19041.0` | Windows 10，2004 |
| `windows10.0.22000.0` | Windows 11，21H2 |
| `windows10.0.22621.0` | Windows 11，22H2 |

编译时可见的 API 和实际支持的最低系统版本要分别考虑。若项目另设 `SupportedOSPlatformVersion` 以兼容老系统，需要检查较新的 API 是否可用。例如下面使用的 `IsConnectable`、`BluetoothAddressType` 等广播属性在较老系统上不能直接假设存在。

这里不需要把 UWP 的清单片段复制到普通 WPF 窗口中。采用 UWP 或依赖应用清单的打包方式时，按部署模型配置蓝牙能力和权限。目标板需要支持 BLE 外设模式，测试电脑要有可工作的蓝牙适配器、驱动和系统访问权限。

项目设置的依据见 [Microsoft Learn · 在桌面应用中调用 WinRT API](https://learn.microsoft.com/en-us/windows/apps/desktop/modernize/winrt-apis-desktop-apps)。广播示例和设备能力说明见 [Bluetooth LE Advertisements](https://learn.microsoft.com/en-us/windows/apps/develop/devices-sensors/ble-beacon)。

### 先把几个对象分开

| 对象 | 生命周期 | 用途 |
| --- | --- | --- |
| `BluetoothLEAdvertisementWatcher` | 一次扫描 | 收广播、扫描响应和停止事件 |
| `BluetoothLEAdvertisement` | 一条广播数据 | 名称、Flags、服务 UUID、厂商数据、原始数据段 |
| `BluetoothLEDevice` | 本应用访问某个 BLE 设备的期间 | 获取设备状态、服务、权限和连接变化 |
| `GattDeviceService` | 使用服务期间 | 找特征、管理服务访问和会话 |
| `GattCharacteristic` | 所属服务仍有效时 | 对特征进行读、写和订阅 |
| `GattSession` | 持有会话期间 | 观察会话状态、最大 PDU、保持连接策略 |

经典蓝牙设备用的是 `BluetoothDevice`，下面的示例全部使用 `BluetoothLEDevice`。可将接下来的三段 C# 代码依次放入同一个 `BleProbe.cs` 文件。每段都是同一命名空间下同一个 `partial` 类的一部分，文件开头的 using 只写一次。

## 2. 扫描 8 秒，按地址和类型合并

第一次联调时我只要求设备发过可连接广播，不拿名称做硬过滤。有些设备把名称放在后面的 Scan Response 上，要求一条事件同时是主广播和扫描响应，会把目标设备筛掉。

```cs
using System;
using System.Collections.Concurrent;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Windows.Devices.Bluetooth;
using Windows.Devices.Bluetooth.Advertisement;
using Windows.Devices.Bluetooth.GenericAttributeProfile;
using Windows.Storage.Streams;
using Cccd = Windows.Devices.Bluetooth.GenericAttributeProfile.GattClientCharacteristicConfigurationDescriptorValue;
using Props = Windows.Devices.Bluetooth.GenericAttributeProfile.GattCharacteristicProperties;

namespace BleDemo;

public sealed record SeenDevice(
    ulong Address, BluetoothAddressType Type, string Name,
    short Rssi, bool Connectable)
{
    public override string ToString() =>
        $"{Name}   {Address:X12}   {Type}   {Rssi} dBm";
}

public static partial class BleProbe
{
    public static async Task<SeenDevice[]> ScanAsync(CancellationToken token)
    {
        token.ThrowIfCancellationRequested();
        var seen = new ConcurrentDictionary<
            (ulong, BluetoothAddressType), SeenDevice>();
        var stopped = new TaskCompletionSource<BluetoothError>(
            TaskCreationOptions.RunContinuationsAsynchronously);
        var watcher = new BluetoothLEAdvertisementWatcher
        {
            ScanningMode = BluetoothLEScanningMode.Active
        };

        void Received(BluetoothLEAdvertisementWatcher sender,
                      BluetoothLEAdvertisementReceivedEventArgs e)
        {
            if (e.IsAnonymous) return;
            var key = (e.BluetoothAddress, e.BluetoothAddressType);
            string name = e.Advertisement.LocalName;
            var item = new SeenDevice(e.BluetoothAddress, e.BluetoothAddressType,
                string.IsNullOrWhiteSpace(name) ? "未命名" : name,
                e.RawSignalStrengthInDBm, e.IsConnectable);

            seen.AddOrUpdate(key, item, (_, old) => item with
            {
                Name = string.IsNullOrWhiteSpace(name) ? old.Name : name,
                Connectable = old.Connectable || item.Connectable
            });
        }

        void Stopped(BluetoothLEAdvertisementWatcher sender,
                     BluetoothLEAdvertisementWatcherStoppedEventArgs e)
            => stopped.TrySetResult(e.Error);

        watcher.Received += Received;
        watcher.Stopped += Stopped;
        try
        {
            watcher.Start();
            var delay = Task.Delay(TimeSpan.FromSeconds(8), token);
            var done = await Task.WhenAny(delay, stopped.Task);
            token.ThrowIfCancellationRequested();
            if (done == stopped.Task)
            {
                var error = await stopped.Task;
                if (error != BluetoothError.Success)
                    throw new InvalidOperationException($"扫描失败：{error}");
            }
        }
        finally
        {
            watcher.Received -= Received;
            watcher.Stopped -= Stopped;
            if (watcher.Status == BluetoothLEAdvertisementWatcherStatus.Started)
                watcher.Stop();
        }

        return seen.Values.Where(d => d.Connectable)
                          .OrderByDescending(d => d.Rssi).ToArray();
    }
}
```

事件回调可能不在 UI 线程上，这里使用线程安全的字典，结束后才把快照交给界面。地址和地址类型只作为本轮扫描的合并键。隐私地址可能轮换，设备名也可能相同，授权或绑定逻辑不能只信赖这些字段。

### 按需要添加过滤条件

| 属性 | 用法 | 调试建议 |
| --- | --- | --- |
| `ScanningMode` | Active 主动请求扫描响应，Passive 被动接收 | 想读扫描响应里的名字时用 Active |
| `AdvertisementFilter` | 按名称、服务、厂商数据或字节模式过滤 | 先无过滤观察，确认同一条消息里确实有这些字段 |
| `SignalStrengthFilter` | 设置信号进入和离开阈值、采样间隔及超时 | 先观察 RSSI 波动，再设两条不同的门限 |
| `AllowExtendedAdvertisements` | 允许接收扩展广播 | 先确认控制器、驱动和系统支持 |
| `Status` | 判断 Started、Stopping、Stopped 或 Aborted 等状态 | 在启动和停止失败时记录实际状态 |

常用的 `Received` 属性可以分三类记录。

- **来源**。`BluetoothAddress`、`BluetoothAddressType`、`Timestamp`。地址类型可能为 Public、Random 或 Unspecified。匿名广播没有可供连接的设备地址。
- **能力**。`IsConnectable` 表示可连接，`IsScannable` 表示可扫描，`IsScanResponse` 表示本次收到的是扫描响应，`IsDirected` 表示定向。`AdvertisementType` 还可区分传统广播和 Extended，不能只拿一个旧枚举值覆盖全部情况。
- **信号**。`RawSignalStrengthInDBm` 是接收端观测到的 RSSI。`TransmitPowerLevelInDBm` 是可用时的发射功率信息，不能把两者当作同一个值，也不能用一次 RSSI 断言距离。

`Advertisement.Flags` 是可空的位标志。常规可发现和不支持经典蓝牙可以同时出现，直接与单个枚举值比较会漏报。若想在上面的 Received 内观察标志，可加入这两行。

```cs
var flags = e.Advertisement.Flags ?? BluetoothLEAdvertisementFlags.None;
bool general = (flags & BluetoothLEAdvertisementFlags.GeneralDiscoverableMode) != 0;
```

名称或标志可能缺失。缺失只表示这条数据没携带它，需要结合其他事件判断。厂商数据可从 `Advertisement.ManufacturerData` 取出，`CompanyId` 已经单独解析。`DataSections` 则提供 DataType 和原始 Data。使用 `BluetoothLEAdvertisementBytePattern` 时，Offset 是相对于对应数据段的偏移，先验证长度再读取。

如果只关心离开和靠近，可以设置 `InRangeThresholdInDBm` 和更低的 `OutOfRangeThresholdInDBm`，再配合 `OutOfRangeTimeout`。例如进入门限 −65 dBm、退出门限 −78 dBm，两者错开可减轻边界抖动。`SamplingInterval` 用 `TimeSpan` 表示，具体上限和下限查 Watcher 的 Max/Min 属性。见 [Microsoft 对采样间隔的说明](https://learn.microsoft.com/en-us/uwp/api/windows.devices.bluetooth.bluetoothsignalstrengthfilter.samplinginterval)。

## 3. 找到电池服务，读电量并临时订阅

选中设备后使用地址和类型创建对象。拿到非空对象只是取得了访问入口，Windows 可能要等第一次未缓存的服务发现或实际读写才建立物理连接。这里请求 `Uncached`，是为了在联调时确认当前外设实际返回的结果。

示例只处理**一个电池服务、一个 Battery Level 实例**。设备若有左右耳两块电池，代码会明确提示有多个实例，此时需要根据服务句柄、描述符和产品定义区分，不能随意选列表第一项。

```cs
public static partial class BleProbe
{
    private static readonly Guid Battery =
        new("0000180f-0000-1000-8000-00805f9b34fb");
    private static readonly Guid Level =
        new("00002a19-0000-1000-8000-00805f9b34fb");

    private static void Check(string stage, GattCommunicationStatus status,
                              byte? protocolError)
    {
        if (status == GattCommunicationStatus.Success) return;
        string att = protocolError.HasValue ? $" ATT=0x{protocolError.Value:X2}" : "";
        throw new InvalidOperationException($"{stage}：{status}{att}");
    }

    private static string DecodeLevel(IBuffer value)
    {
        if (value.Length != 1) return $"长度异常：{value.Length} 字节";
        using var reader = DataReader.FromBuffer(value);
        byte percent = reader.ReadByte();
        return percent <= 100 ? $"{percent}%" : $"电量超出范围：{percent}";
    }

    public static async Task ObserveAsync(
        SeenDevice selected, IProgress<string> log, CancellationToken token)
    {
        token.ThrowIfCancellationRequested();
        using var device = await BluetoothLEDevice.FromBluetoothAddressAsync(
            selected.Address, selected.Type)
            ?? throw new InvalidOperationException("找不到设备，请重新扫描");

        void State(BluetoothLEDevice sender, object args)
            => log.Report($"链路状态：{sender.ConnectionStatus}");

        device.ConnectionStatusChanged += State;
        try
        {
            token.ThrowIfCancellationRequested();
            var found = await device.GetGattServicesForUuidAsync(
                Battery, BluetoothCacheMode.Uncached);
            Check("发现服务", found.Status, found.ProtocolError);
            try
            {
                if (found.Services.Count != 1)
                    throw new InvalidOperationException(
                        $"找到 {found.Services.Count} 个电池服务，请检查设备或选择实例");

                var service = found.Services[0];
                token.ThrowIfCancellationRequested();
                var result = await service.GetCharacteristicsForUuidAsync(
                    Level, BluetoothCacheMode.Uncached);
                Check("发现特征", result.Status, result.ProtocolError);
                if (result.Characteristics.Count != 1)
                    throw new InvalidOperationException(
                        $"找到 {result.Characteristics.Count} 个电量特征");

                var ch = result.Characteristics[0];
                var props = ch.CharacteristicProperties;
                log.Report($"特征句柄 0x{ch.AttributeHandle:X4}，属性 {props}");
                if (!props.HasFlag(Props.Read))
                    throw new InvalidOperationException("发现的特征不支持读取");

                token.ThrowIfCancellationRequested();
                var read = await ch.ReadValueAsync(BluetoothCacheMode.Uncached);
                Check("读取电量", read.Status, read.ProtocolError);
                log.Report("本次读取：" + DecodeLevel(read.Value));

                if (!props.HasFlag(Props.Notify))
                {
                    log.Report("设备没有宣告 Notify，结束本次读取");
                    return;
                }
                token.ThrowIfCancellationRequested();
                await ListenAsync(ch, log, token);
            }
            finally
            {
                foreach (var service in found.Services) service.Dispose();
            }
        }
        finally
        {
            device.ConnectionStatusChanged -= State;
        }
    }
}
```

服务发现要做两重判断。Status 为 Success 说明操作成功，集合为空则说明没有找到指定 UUID。`FromBluetoothAddressAsync` 也可能返回空，例如系统没有缓存到对应的未配对设备。此时重新扫描，保留刚收到的地址和类型。已有系统设备 ID 的程序可以改用 `FromIdAsync`。

此处用 `await` 保持窗口能响应输入。不要在 UI 线程用 `.Result`、`.Wait()` 或 `GetAwaiter().GetResult()` 强制等待。示例中的取消令牌负责阻止启动后续步骤和中止等待，已经发给系统的 GATT 操作可能要等它自然返回，不能把「点了取消」等同于系统已完成断连。

参考 [FromBluetoothAddressAsync](https://learn.microsoft.com/en-us/uwp/api/windows.devices.bluetooth.bluetoothledevice.frombluetoothaddressasync)、[按 UUID 发现特征](https://learn.microsoft.com/en-us/uwp/api/windows.devices.bluetooth.genericattributeprofile.gattdeviceservice.getcharacteristicsforuuidasync) 和 [Windows GATT 客户端流程](https://learn.microsoft.com/en-us/windows/apps/develop/devices-sensors/gatt-client)。

## 4. 通知、指示和一次可控的写入

先挂接 `ValueChanged`，再配置远端的 CCCD。这样可以接住外设刚开启通知就发出的第一条数据。无论设备断开、用户取消还是配置失败，都必须解除本地处理函数。

```cs
public static partial class BleProbe
{
    private static async Task ListenAsync(
        GattCharacteristic ch, IProgress<string> log, CancellationToken token)
    {
        void Changed(GattCharacteristic sender, GattValueChangedEventArgs args)
        {
            string value = DecodeLevel(args.CharacteristicValue);
            log.Report($"{args.Timestamp:HH:mm:ss.fff} 通知：{value}");
        }

        bool enabled = false;
        ch.ValueChanged += Changed;
        try
        {
            var result = await ch
                .WriteClientCharacteristicConfigurationDescriptorWithResultAsync(
                    Cccd.Notify);
            Check("开启通知", result.Status, result.ProtocolError);
            enabled = true;
            log.Report("已开启通知，请在 15 秒内改变开发板的模拟电量");
            await Task.Delay(TimeSpan.FromSeconds(15), token);
        }
        finally
        {
            ch.ValueChanged -= Changed;
            if (enabled)
            {
                try
                {
                    var off = await ch
                        .WriteClientCharacteristicConfigurationDescriptorWithResultAsync(
                            Cccd.None);
                    Check("关闭通知", off.Status, off.ProtocolError);
                }
                catch (Exception ex)
                {
                    // 清理出错单独记录，保留最初的异常或取消状态。
                    log.Report($"未能确认远端关闭通知：{ex.Message}");
                }
            }
        }
    }

    // 仅用于开发板协议中明确允许的可写特征，不向 Battery Level 调用。
    public static async Task WriteCommandAsync(
        GattCharacteristic target, byte[] payload, int maxCommandBytes)
    {
        if (!target.CharacteristicProperties.HasFlag(Props.Write))
            throw new InvalidOperationException("目标不支持带响应写入");
        if (payload.Length == 0 || payload.Length > maxCommandBytes)
            throw new ArgumentException("命令长度超出设备协议限制", nameof(payload));

        using var writer = new DataWriter();
        writer.WriteBytes(payload);
        var result = await target.WriteValueWithResultAsync(
            writer.DetachBuffer(), GattWriteOption.WriteWithResponse);
        Check("写入命令", result.Status, result.ProtocolError);
    }
}
```

在 15 秒窗口内看不到通知，可能只是电量从来没有变化。让测试固件在订阅成功后把电量从 75% 改为 74%，再改回 75%。先确认固件确实调用了发送接口，再看应用日志。这个短示例先读后订阅，两者之间有空隙。如果每一次变化都重要，应先订阅、再读取快照，并用外设定义的序号处理快照与事件的先后关系。

| 用途 | 检查的属性 | WinRT 操作 |
| --- | --- | --- |
| 读取当前值 | `Read` | `ReadValueAsync` |
| 带响应写入 | `Write` | `WriteWithResponse` |
| 无响应写入 | `WriteWithoutResponse` | `WriteWithoutResponse` |
| 接收通知 | `Notify` | 写入 `Cccd.Notify` 并接收 ValueChanged |
| 接收指示 | `Indicate` | 写入 `Cccd.Indicate` 并接收 ValueChanged |
| 结束接收 | 原订阅仍有效 | 写入 `Cccd.None`，移除回调 |

`WriteCommandAsync` 的 `maxCommandBytes` 由业务协议和传输方式共同决定。若协议只允许普通单次 ATT 写入，请取设备上限和 `MaxPduSize - 3` 中的较小值。比如上限 32，MTU 为 23，传入的上限就是 20。更长的记录需要双方明确支持长写或约定应用层分片。

带响应写入得到 Success，说明 GATT 写操作成功。若发的是「启动一次采样」，完成采样应由状态特征或业务应答另外确认。切换到无响应写入时，还要处理发送队列和流量控制。不要仅凭一次本地调用返回就把界面更新成「采样完成」。

相关重载见 [写入 CCCD 并获取结果](https://learn.microsoft.com/en-us/uwp/api/windows.devices.bluetooth.genericattributeprofile.gattcharacteristic.writeclientcharacteristicconfigurationdescriptorwithresultasync) 和 [写特征并获取结果](https://learn.microsoft.com/en-us/uwp/api/windows.devices.bluetooth.genericattributeprofile.gattcharacteristic.writevaluewithresultasync)。

## 5. 接到 WPF 窗口

创建一个名为 `BleDemo` 的 WPF 项目，保留模板中的 App.xaml，用下面的内容替换 MainWindow.xaml 和 MainWindow.xaml.cs。项目名若不同，记得同时调整窗口类的命名空间和 XAML 的 `x:Class`。将前面的 BleProbe.cs 放在同一项目中。

```xml
<Window x:Class="BleDemo.MainWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="BLE 电量观察" Width="600" Height="420">
    <DockPanel Margin="18">
        <StackPanel DockPanel.Dock="Top">
            <WrapPanel>
                <Button x:Name="Scan" Click="Scan_Click" Padding="12,6">扫描 8 秒</Button>
                <Button x:Name="Read" Click="Read_Click" Padding="12,6"
                        Margin="8,0" IsEnabled="False">读电量并监听</Button>
                <Button x:Name="Stop" Click="Stop_Click" Padding="12,6"
                        IsEnabled="False">取消</Button>
            </WrapPanel>
            <ComboBox x:Name="Devices" Margin="0,12" />
        </StackPanel>
        <TextBox x:Name="Output" IsReadOnly="True" TextWrapping="Wrap"
                 VerticalScrollBarVisibility="Auto"/>
    </DockPanel>
</Window>
```

```cs
using System;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;

namespace BleDemo;

public partial class MainWindow : Window
{
    private CancellationTokenSource? running;

    public MainWindow()
    {
        InitializeComponent();
        Closed += (_, _) => running?.Cancel();
    }

    private void Log(string message)
    {
        Output.AppendText(message + Environment.NewLine);
        Output.ScrollToEnd();
    }

    private async Task RunAsync(Func<CancellationToken, Task> operation)
    {
        if (running != null) return;
        using var source = new CancellationTokenSource();
        running = source;
        Scan.IsEnabled = Read.IsEnabled = Devices.IsEnabled = false;
        Stop.IsEnabled = true;
        try
        {
            await operation(source.Token);
            Log("本轮结束");
        }
        catch (OperationCanceledException)
        {
            Log("操作已取消");
        }
        catch (Exception ex)
        {
            Log($"操作失败：{ex.Message} (0x{ex.HResult:X8})");
        }
        finally
        {
            running = null;
            Scan.IsEnabled = Devices.IsEnabled = true;
            Read.IsEnabled = Devices.Items.Count > 0;
            Stop.IsEnabled = false;
        }
    }

    private async void Scan_Click(object sender, RoutedEventArgs e)
    {
        await RunAsync(async token =>
        {
            Devices.ItemsSource = null;
            Log("正在扫描…");
            var devices = await BleProbe.ScanAsync(token);
            Devices.ItemsSource = devices;
            Log($"收到 {devices.Length} 个可连接设备，请选择自己的开发板");
        });
    }

    private async void Read_Click(object sender, RoutedEventArgs e)
    {
        if (Devices.SelectedItem is not SeenDevice selected)
        {
            Log("请先选中开发板");
            return;
        }
        var progress = new Progress<string>(Log);
        await RunAsync(token => BleProbe.ObserveAsync(selected, progress, token));
    }

    private void Stop_Click(object sender, RoutedEventArgs e) => running?.Cancel();
}
```

这里只让窗口事件使用 `async void`，其余异步方法返回 Task。`Progress<string>` 在 UI 线程创建，BLE 回调只负责读出字节并上报结果。如果是每秒数百条的传感器数据，请使用有界队列并批量刷新界面，避免每包都向 UI 线程投递一条文本。

## 6. 改成自己的设备时查这些 API

### 设备和访问权限

| 关注点 | 成员 | 解释 |
| --- | --- | --- |
| 识别 | `Name`、`BluetoothAddress`、`BluetoothAddressType` | 名称可能为空，地址可能变化 |
| 系统身份 | `DeviceId`、`BluetoothDeviceId` | 前者是系统设备 ID 字符串，后者可用于建立 GattSession |
| 设备枚举 | `DeviceInformation` | 查看 Id、Name、Pairing、Properties 等信息 |
| 外观 | `Appearance` | 查看 RawValue、Category、SubCategory，外观只作为展示提示 |
| 访问 | `DeviceAccessInformation.CurrentStatus`、`RequestAccessAsync` | 区分未确定、已允许、系统拒绝或用户拒绝 |
| 连接 | `ConnectionStatus`、`ConnectionStatusChanged` | 连接和断开可能发生在任何操作期间 |
| 变化 | `GattServicesChanged`、`NameChanged` | 服务表变化时丢弃旧句柄并重新发现 |
| 链路参数 | `GetConnectionParameters`、`GetConnectionPhy` | 在支持这些 API 的系统上，连接后观察间隔与 PHY |

如果需要系统的设备选择器，可从 `DeviceInformation` 取得 ID，再调用 `BluetoothLEDevice.FromIdAsync`。它可能需要用户同意，宜由前台 UI 操作发起。连接参数、PHY 等较新接口要根据目标系统判断可用性。

### 服务和会话

| 场景 | 方法或属性 |
| --- | --- |
| 不知道服务 UUID | `GetGattServicesAsync` 枚举全部服务，逐个记录 Uuid 与 AttributeHandle |
| 已知 UUID | `GetGattServicesForUuidAsync`，再用 `GetCharacteristicsForUuidAsync` |
| 需要看完整服务组成 | `GetCharacteristicsAsync`、`GetIncludedServicesAsync`、`GetIncludedServicesForUuidAsync` |
| 检查服务权限和共享方式 | `RequestAccessAsync`、`OpenAsync`、`SharingMode` |
| 已经持有服务 | `service.Session` 查看关联会话，`service.DeviceId` 识别该服务实例 |
| 应用另建会话 | 用 `GattSession.FromDeviceIdAsync(device.BluetoothDeviceId)`，由创建者负责释放 |

`GattSession.CanMaintainConnection` 表示能否请求系统保持连接。允许时可按业务需要设置 `MaintainConnection`。它是一项持续策略，设置后不能当成「马上连接成功」的回执。离开业务页面时撤销自己设置的保持请求，解除事件并释放持有的对象。

观察 `SessionStatusChanged` 时，同时记录 Status 和 Error。`MaxPduSize` 随协商可能改变，需要动态调整时监听 `MaxPduSizeChanged`。Windows 维护链路和缓存，同一设备也可能正被其他应用使用，调用 Dispose 只表示当前应用放弃自己的对象，不能保证无线链路立即消失。见 [GattSession 参考](https://learn.microsoft.com/en-us/uwp/api/windows.devices.bluetooth.genericattributeprofile.gattsession)。

### 特征、描述符和有效负载

- `AttributeHandle` 在一个服务表实例内定位特征。`Uuid` 描述类型，同一 UUID 可以出现多次。`UserDescription` 可能为空，不能依赖它选择设备。
- `GetDescriptorsAsync` 列出所有描述符，`GetDescriptorsForUuidAsync` 按 UUID 定位。`ReadClientCharacteristicConfigurationDescriptorAsync` 可以复查 CCCD。
- `PresentationFormats` 提供数据格式、指数、单位、命名空间和描述。实际解析还要核对符号位、字节序和业务协议。`DataReader` 的多字节读取要显式指定与协议一致的 ByteOrder。
- `CharacteristicProperties` 中的 Read、Write、Notify 等位表示支持哪些操作。`ProtectionLevel` 表示所需的安全条件。支持读写并不表示当前连接已经通过授权，不能靠降低保护级别绕过设备要求。
- `ValueChanged` 的事件参数里有 CharacteristicValue 和 Timestamp。若需要异步保存或批处理，先把缓冲区内容复制到自己的 byte 数组，并标记本次会话。

## 7. 失败怎样复现和定位

Watcher 的错误属于 BluetoothError，服务发现和特征操作用 GattCommunicationStatus。两者分开打印，别只输出一串不带类型的数字。

| 现象或状态 | 先做什么 |
| --- | --- |
| `RadioNotAvailable` | 确认系统蓝牙开关、驱动和适配器状态 |
| `DisabledByUser / DisabledByPolicy` | 查看用户选择与组织策略，按授权流程处理 |
| `ResourceInUse` | 检查重复启动的 Watcher 和尚未释放的访问对象 |
| 创建对象返回 null | 本轮重新扫描，检查搭配的地址类型 |
| 发现返回 Success 但数量为 0 | 检查服务 UUID、固件版本和缓存，确认选择的是正确外设 |
| `Unreachable` | 检查设备是否断电、超出距离或连接已失效 |
| `AccessDenied` | 检查权限、系统保留服务和配对要求 |
| `ProtocolError` | 一起记录可空的 ProtocolError，查 ATT 错误含义和固件日志 |
| 第二次监听出现重复回调 | 核对上一次的 ValueChanged 是否解除，排查重复运行的会话 |

错误码定义见 [BluetoothError](https://learn.microsoft.com/en-us/uwp/api/windows.devices.bluetooth.bluetootherror) 和 [GattCommunicationStatus](https://learn.microsoft.com/en-us/uwp/api/windows.devices.bluetooth.genericattributeprofile.gattcommunicationstatus)。

最后做三轮回归。第一轮把模拟电量设为 75，在订阅期间改为 74，预期先读回 75%，再收到 74%。第二轮主动取消后重新开始，同一次电量变化应只触发一次对应回调。第三轮在读值或监听时切断开发板电源，确认窗口保持响应，日志能区分链路状态变化和 GATT 操作失败，重新上电后可以再次扫描。
