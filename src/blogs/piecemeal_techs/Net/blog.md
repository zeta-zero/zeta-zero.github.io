---
layout: post
title: Linux Socket 编程：从 TCP、UDP 到 HTTP 与 MQTT
series: techs
modtime: 2024/03/01
---

假设采集板每秒上报一次 `temp=2365`，表示温度为 23.65 °C。写程序时，三个故障很容易混在一起。

- 明明发送了一整条读数，对端为什么只读到 `temp=`？
- 发完 UDP 没有报错，怎么判断接收端真的收到了？
- MQTT 发布已经收到确认，仪表盘为什么还没更新？

先在同一台 Linux 主机上把字节收发跑通，再逐层看“收到”到底意味着什么。示例使用阻塞式 IPv4 套接字，只在 `127.0.0.1` 上收发，不需要开发板或外部服务。

## 一条读数经过哪些层

| TCP/IP 层次 | 对应的 OSI 层次（近似） | 在这个例子里关心什么 |
| --- | --- | --- |
| 应用层 | 应用、表示、会话 | 读数的单位、消息格式、HTTP 方法、MQTT 主题 |
| 传输层 | 传输 | TCP 或 UDP、端口、字节流与数据报 |
| 网际层 | 网络 | IPv4 或 IPv6、源地址与目的地址 |
| 网络接口层 | 数据链路、物理 | 以太网、Wi-Fi 等实际链路。本机回环不依赖物理网卡 |

端口字段为 16 位，范围是 0 到 65535。Linux 中给 `bind` 传入端口 0，会请求内核选择一个可用端口，之后用 `getsockname` 取回。HTTP 和 HTTPS 的默认端口分别为 80、443，实际服务可以选其他端口。TCP 和 UDP 有各自的端口空间。

### 先选传输方式

| 关注点 | TCP | UDP |
| --- | --- | --- |
| 应用读到的东西 | 有序字节流，应用自行划分消息 | 一次接收取一条数据报，缓冲区不足时可能截断 |
| 建立连接 | 普通主动打开时，通常经过 SYN、SYN+ACK、ACK | 发送前不需要传输层握手 |
| 丢包与顺序 | 协议负责重传和按序交付，连接仍可能失败 | 可能丢失、重复或乱序，按业务需要补偿 |
| 首部大小 | 最小 20 字节，选项可增加长度 | 8 字节，不含 IP 首部 |
| 适合这块板子的场景 | 传输完整日志、配置请求和响应 | 允许丢少量旧值、优先呈现最新状态的本机试验 |

TCP 的两个发送方向可以分别关闭。某一端用 `shutdown(fd, SHUT_WR)` 表示不再发送，仍可以接收对方的数据。正常关闭涉及两个方向的 FIN 和确认，确认可与其他控制信息合并，实际报文数量不固定。

## 看懂 socket 的返回值

以 Linux 的阻塞套接字为例。系统调用失败通常返回 `-1`，应立即检查 `errno` 或调用 `perror`。文件描述符 0 也可能有效，别用 `fd <= 0` 判断失败。

| 调用 | 成功时得到什么 | 容易写错的地方 |
| --- | --- | --- |
| `socket(AF_INET, SOCK_STREAM, 0)` | 新的文件描述符 | IPv4 TCP 用 `SOCK_STREAM`，UDP 用 `SOCK_DGRAM`。`AF_INET6` 对应 IPv6 |
| `bind(fd, addr, len)` | 0 | 绑定本地地址。长度传地址结构体的字节数 |
| `getsockname(fd, addr, &len)` | 0，并填入本地地址 | `len` 调用前设为缓冲区容量，返回时变为实际地址长度 |
| `listen(fd, backlog)` | 0 | Linux 的 `backlog` 约束等待接受的已完成连接队列，受系统上限影响，和服务可维持的总连接数不同 |
| `accept(fd, addr, &len)` | **已连接的新描述符** | 原来的监听描述符可继续接受连接。不需要对端地址时后两项都传 `NULL` |
| `connect(fd, addr, len)` | **0** | 连接成功后继续用原来的 `fd`。UDP 也可用它指定默认对端 |
| `send`、`recv` | 实际收发的字节数 | 两者都有 `flags` 参数。TCP 一次调用可能只处理部分字节 |
| `read`、`write` | 实际读写的字节数 | 原型只有描述符、缓冲区、字节数三个参数 |
| `sendto`、`recvfrom` | 实际发送或接收的长度 | 前者传目的地址长度，后者传来源地址长度的指针。使用 `MSG_TRUNC` 时见下文 |
| `shutdown`、`close` | 0 | 前者控制连接方向，后者释放这个描述符。应用要分别管理监听和通信描述符 |

### 地址和字节序

`struct sockaddr_in` 里的 `sin_port` 和 `sin_addr.s_addr` 使用网络字节序。16 位整数用 `htons` 与 `ntohs`，32 位整数用 `htonl` 与 `ntohl`。它们也可以用于自定义协议里的定长字段。

文本地址转二进制用 `inet_pton(AF_INET, "127.0.0.1", &addr.sin_addr)`，返回 1 表示转换成功，0 表示地址文本无效，-1 表示地址族不受支持。结果已经是网络字节序，无需再调 `htonl`。反向输出用 `inet_ntop`。旧代码里的 `inet_ntoa` 负责把 IPv4 地址转成文本，方向恰好相反。

## 一个文件跑通 TCP 和 UDP

把整段代码保存为 `loop.c`。同一个进程依次扮演客户端和服务端，只交换一条短消息。服务端先监听，客户端随后连接。Linux 内核可以在应用调用 `accept` 前完成握手，让连接等在队列里。

TCP 的请求格式约定为 **2 字节大端长度 + 指定长度的正文**，回复固定为两个字节 `OK`。UDP 直接把正文装入一条数据报。两个例子都故意不发 C 字符串末尾的零字节。

```c
#include <arpa/inet.h>
#include <errno.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/time.h>
#include <unistd.h>

static void fail(const char *what)
{
    perror(what);
    exit(EXIT_FAILURE);
}

static void require(int ok, const char *why)
{
    if (!ok) {
        fprintf(stderr, "%s\n", why);
        exit(EXIT_FAILURE);
    }
}

static int local_socket(int type, struct sockaddr_in *addr)
{
    int fd = socket(AF_INET, type, 0);
    if (fd < 0) fail("socket");

    *addr = (struct sockaddr_in){
        .sin_family = AF_INET,
        .sin_addr.s_addr = htonl(INADDR_LOOPBACK),
        .sin_port = htons(0)
    };
    if (bind(fd, (struct sockaddr *)addr, sizeof *addr) < 0)
        fail("bind");

    socklen_t n = sizeof *addr;
    if (getsockname(fd, (struct sockaddr *)addr, &n) < 0)
        fail("getsockname");

    struct timeval timeout = { .tv_sec = 2, .tv_usec = 0 };
    if (setsockopt(fd, SOL_SOCKET, SO_RCVTIMEO,
                   &timeout, sizeof timeout) < 0)
        fail("SO_RCVTIMEO");
    return fd;
}

static void send_all(int fd, const void *src, size_t len)
{
    const unsigned char *p = src;
    while (len) {
        ssize_t n = send(fd, p, len, MSG_NOSIGNAL);
        if (n < 0 && errno == EINTR) continue;
        if (n < 0) fail("send");
        require(n > 0, "send made no progress");
        p += n;
        len -= (size_t)n;
    }
}

static void recv_exact(int fd, void *dst, size_t len)
{
    unsigned char *p = dst;
    while (len) {
        ssize_t n = recv(fd, p, len, 0);
        if (n < 0 && errno == EINTR) continue;
        if (n < 0) fail("recv");
        require(n > 0, "unexpected EOF inside frame");
        p += n;
        len -= (size_t)n;
    }
}

static void tcp_example(void)
{
    struct sockaddr_in service, caller;
    int listener = local_socket(SOCK_STREAM, &service);
    if (listen(listener, 4) < 0) fail("listen");

    int client = local_socket(SOCK_STREAM, &caller);
    if (connect(client, (struct sockaddr *)&service, sizeof service) < 0)
        fail("connect");
    int peer = accept(listener, NULL, NULL);
    if (peer < 0) fail("accept");
    close(listener);

    const char data[] = "temp=2365";
    uint16_t prefix = htons((uint16_t)(sizeof data - 1));
    send_all(client, &prefix, sizeof prefix);
    send_all(client, data, sizeof data - 1);

    char buf[64];
    uint16_t received;
    recv_exact(peer, &received, sizeof received);
    size_t len = ntohs(received);
    require(len <= sizeof buf, "frame too long");
    recv_exact(peer, buf, len);
    require(len == sizeof data - 1 && !memcmp(buf, data, len),
            "TCP payload mismatch");
    send_all(peer, "OK", 2);

    char reply[2];
    recv_exact(client, reply, sizeof reply);
    require(!memcmp(reply, "OK", 2), "bad TCP reply");
    printf("TCP: %zu bytes, OK\n", len);
    close(peer);
    close(client);
}

static void udp_example(void)
{
    struct sockaddr_in service, caller, from;
    int server = local_socket(SOCK_DGRAM, &service);
    int client = local_socket(SOCK_DGRAM, &caller);
    const char data[] = "temp=2365";

    ssize_t n = sendto(client, data, sizeof data - 1, 0,
                       (struct sockaddr *)&service, sizeof service);
    if (n < 0) fail("sendto");
    require((size_t)n == sizeof data - 1, "short datagram");

    char buf[64];
    socklen_t from_len = sizeof from;
    n = recvfrom(server, buf, sizeof buf, MSG_TRUNC,
                 (struct sockaddr *)&from, &from_len);
    if (n < 0) fail("recvfrom");
    require((size_t)n <= sizeof buf, "datagram truncated");
    require(from.sin_addr.s_addr == caller.sin_addr.s_addr &&
            from.sin_port == caller.sin_port, "unexpected source");
    require((size_t)n == sizeof data - 1 && !memcmp(buf, data, (size_t)n),
            "UDP payload mismatch");

    if (sendto(server, "OK", 2, 0, (struct sockaddr *)&from, from_len) < 0)
        fail("UDP reply");
    char reply[2];
    ssize_t count = recv(client, reply, sizeof reply, MSG_TRUNC);
    if (count < 0) fail("UDP recv");
    require(count == 2 && !memcmp(reply, "OK", 2), "bad UDP reply");
    printf("UDP: %zd bytes, OK\n", n);
    close(client);
    close(server);
}

int main(void)
{
    tcp_example();
    udp_example();
    return 0;
}
```

在安装了 C 编译器和 Linux 开发头文件的终端中运行。

```bash
cc -std=c11 -Wall -Wextra -O2 loop.c -o loop
./loop
```

预期输出如下。

```text
TCP: 9 bytes, OK
UDP: 9 bytes, OK
```

这里的 9 只统计正文。TCP 的长度前缀另外占 2 字节。`send_all` 中的 `MSG_NOSIGNAL` 让管道断开时的发送错误能通过返回值处理，示例为了简洁在错误时直接退出。长期运行的服务应清理当前连接，记录具体错误，并继续处理其他客户端。

### 为什么 TCP 要循环读写

`send` 成功表明本机已经接受相应数量的字节，不能证明对端业务逻辑已经处理。客户端先发长度，再发正文，接收方可能一次就读到两部分，也可能连长度字段都要分两次读。`recv_exact` 每次只请求还缺的字节数，读够后才处理下一段。

- TCP 请求读取的长度大于 0 时，`recv` 返回 0 表示对端有序结束发送且已无待读字节。读帧途中遇到它，这条帧就不完整。
- 从网络取到的长度先检查上限，再读正文。示例最多接受 64 字节，避免按不受控的长度写缓冲区。
- 试把发送端的正文改为两次发送，再次运行，接收结果应保持不变。能否复现短读取决于调度，不必假设两次发送一定对应两次接收。
- 示例只交换短消息。如果双方都抢先往套接字里写入大量数据，单线程顺序演示可能互相等待。长期连接需要独立的读写调度和完整请求期限。

### 为什么 UDP 不能照搬这个循环

UDP 的一次 `recvfrom` 读取一条数据报。若只给 4 字节缓冲区，9 字节的包会丢掉放不下的部分，下一次接收将等待下一条数据报。Linux 下为 Internet 数据报接收指定 `MSG_TRUNC`，可以得到原始数据报长度，即使它比缓冲区大。代码先检查这个长度，再访问数据。

可把 `udp_example` 里的 `char buf[64]` 改成 `char buf[4]`。预期程序会报告 `datagram truncated`，避免将截断内容当成完整读数。另一个区别是 UDP 允许零长度数据报，`recvfrom` 返回 0 也可能只是收到空包。

`sendto` 成功并不等待接收端应用去读。例子里的 `OK` 是我们加上的应用层回执。如果回执丢了，发送方单靠超时无法区分“没收到请求”和“已经处理、回执丢失”。需要重试的业务应带上稳定的消息编号，由接收端识别重复请求。

## 套接字选项和多播

`setsockopt(fd, level, name, &value, sizeof value)` 的值类型取决于选项。常见的 Linux 开关参数使用 `int`，不要把所有选项都写成固定 1 字节。读取当前值可用 `getsockopt`，长度参数传 `socklen_t` 的地址。

| 层次与选项 | 常用参数 | 实际作用 |
| --- | --- | --- |
| `SOL_SOCKET / SO_REUSEADDR` | `int` | 在 `bind` 前设置，按内核规则放宽地址复用限制，不能保证任意两个监听器都能绑定同一地址 |
| `SO_RCVBUF`、`SO_SNDBUF` | `int` | 调整内核收发缓冲区。Linux 还会计入管理开销，读回值可能和设置值不同 |
| `SO_RCVTIMEO`、`SO_SNDTIMEO` | `struct timeval` | 为适用的阻塞 I/O 设置超时。示例给接收操作设置 2 秒，整条业务请求可能包含多次调用 |
| `SO_KEEPALIVE` | `int` | 开启 TCP 存活探测。业务是否健康还要看应用响应 |
| `SO_BROADCAST` | `int` | 允许发送数据报到广播地址。组播另有自己的选项 |
| `SO_LINGER` | `struct linger` | 影响存在待发数据时的关闭行为。应用确认仍需自己定义 |

非阻塞程序可以用 `fcntl` 保留现有标志并加入 `O_NONBLOCK`，也会见到 `ioctl(fd, FIONBIO, &on)`。此时 `EAGAIN` 或 `EWOULDBLOCK` 通常表示暂时无法推进，可等待 `poll` 等通知。非阻塞 `connect` 返回 `EINPROGRESS` 后，还要在就绪时读取 `SO_ERROR` 判断实际结果。

### 把加组和选出口分开

IPv4 UDP 多播适合让一组接收者关注同一份数据。接收端要先确定端口、组地址和本地接口。多网卡机器上，加入哪张网卡和从哪张网卡发送是两个独立决定。下表说明 Linux 上的参数，前面的回环程序不会发出多播报文。

| `IPPROTO_IP` 选项 | 谁设置 | 作用 |
| --- | --- | --- |
| `IP_ADD_MEMBERSHIP` | 接收端 | 用 `ip_mreq` 指定多播组 `imr_multiaddr` 和本地接口 `imr_interface`，Linux 也支持带接口索引的 `ip_mreqn` |
| `IP_DROP_MEMBERSHIP` | 接收端 | 按组和接口撤销成员关系 |
| `IP_MULTICAST_IF` | 发送端 | 指定发出多播数据报的本地接口 |
| `IP_MULTICAST_LOOP` | 发送端 | 控制本机加入该组的接收者能否收到本机发送的副本 |
| `IP_MULTICAST_TTL` | 发送端 | 控制数据报的跳数范围，和应用重试次数无关 |

调试本机收不到多播时，依次核对接收端绑定的端口、加入的组、入组接口、发送接口和回送设置。`recvfrom` 返回的是**发送者**地址，不能据此判断目标多播组。若要区分同一端口上的多个目标组，可查看 Linux 的 `IP_PKTINFO` 和 `recvmsg` 辅助数据。

## 用 HTTP 查询和提交读数

TCP 把字节送到对端，HTTP 进一步规定方法、请求目标、字段和状态码。HTTP 的无状态语义意味着每个请求原则上可以独立理解。多次请求可以复用同一条连接，应用也可以借助 Cookie 和服务端会话维持登录状态。

### 看一对 HTTP/1.1 报文

下面是报文示意，假设本机另有一个 HTTP 服务。它与前面只识别长度前缀的 TCP 程序使用不同的应用协议。HTTP/1.1 的起始行和字段行用 CRLF 结束，字段区后面再留一行空行。

```http
GET /readings/latest?device=board-a HTTP/1.1
Host: 127.0.0.1:8080
Accept: application/json

```

```http
HTTP/1.1 200 OK
Content-Type: application/json
Content-Length: 13
Cache-Control: no-store

{"temp":2365}
```

正文取 `{"temp":2365}` 这 13 个 ASCII 字节，不额外发送末尾换行。如果序列化器改变空格、换行或编码，长度也要跟着重算。实际工程让 HTTP 库负责分帧和长度计算。

| 比较项 | GET | POST |
| --- | --- | --- |
| 常见用途 | 读取某台板子的最新状态 | 向采集服务提交一批读数 |
| 参数位置 | 常用路径和查询串，GET 内容没有通用的语义 | 可使用请求体，URL 也可以有查询串 |
| 重试语义 | 语义上安全且幂等，多读一次不应产生额外的业务写入 | 一般不保证幂等，超时重试可能重复入库 |
| 缓存 | 是否复用取决于响应、缓存指令和请求条件 | 只有满足规范条件时才可缓存，实际支持有限 |

请求行和正文都可能受到客户端、网关或服务端的大小限制。HTTP 方法也不决定 TCP 分段数量。`Expect: 100-continue` 可用于在传送大段内容前先询问服务端是否愿意接收，普通 POST 无需固定经历一次 `100 Continue`。

### 把字段用在排查里

| 现象 | 重点检查 |
| --- | --- |
| 同一 IP 上访问到了其他站点 | HTTP/1.1 的 `Host` 是否含正确的主机和必要端口 |
| 正文看起来像乱码 | `Content-Type` 表示媒体类型，`Content-Encoding` 表示实际使用的内容编码，例如 gzip |
| 返回的格式或语言不符合预期 | 请求里的 `Accept`、`Accept-Language`、`Accept-Encoding` 表达偏好。`Content-Language` 描述响应内容面向的语言受众 |
| 读数没有刷新 | `Cache-Control: no-cache` 通常要求复用前重新验证，`no-store` 要求不存储这次交换的相应内容 |
| 一直收到 `304` | 查看 `ETag` 和 `If-None-Match`。条件 GET 未发生变化时，可复用已有表示，304 本身不携带正文 |
| 固件下载无法续传 | 看服务端是否接受 `Range`。成功的单段范围响应通常为 `206` 并带 `Content-Range`，服务端也可忽略范围而返回完整表示 |
| 命令行能读，浏览器脚本读不到 | 查看浏览器的跨源提示和 `Access-Control-Allow-Origin` 等字段。跨源读取策略不能代替应用鉴权 |

Cookie 是客户端保存并按适用范围随请求发送的数据。常见的服务端会话设计只把会话标识放进 Cookie，具体状态保存在服务端。两者可以配合使用。排障分享日志前，先去掉 Cookie 和认证信息。

### HTTP 版本与 HTTPS

| 版本 | 常见承载方式 | 调试时需要知道的区别 |
| --- | --- | --- |
| HTTP/1.0 | TCP | 通常一次交换后关闭连接，部分实现支持保持连接 |
| HTTP/1.1 | TCP | 默认支持持久连接，能用明确长度或分块编码等方式确定消息边界 |
| HTTP/2 | TCP，浏览器常配合 TLS | 二进制帧、多路复用、HPACK 字段压缩。TCP 字节流缺口可能拖住同连接上的多个流 |
| HTTP/3 | 基于 UDP 的 QUIC | 使用 QUIC 流和 QPACK 字段压缩。丢包主要阻塞包含缺失数据的流，多个流仍共享拥塞控制等资源 |

发起 HTTPS 请求时，名称解析受系统配置、缓存和客户端实现影响，不宜假定固定查询顺序。对新建的 HTTP/1.1 或 HTTP/2 安全连接，通常先建立 TCP 连接，再由 TLS 协商安全参数和应用协议。常见的 TLS 1.3 证书握手中，客户端与服务端交换 Hello 消息，服务端随后提供证书、签名和完成消息，客户端验证后完成握手。连接复用、会话恢复和网络状况都会影响时延。

HTTP/3 使用与 TLS 1.3 集成的 QUIC 握手，没有前置的 TCP 三次握手。设备端遇到证书验证失败时，先检查系统时间、信任锚、证书链和目标主机名，保留证书校验。TCP 建连成功仅说明传输层连通，不能代表 TLS 或 HTTP 已经成功。

## MQTT 设备上报与订阅

这里按 **MQTT 3.1.1** 说明。采集板向代理服务器（Broker）发布读数，仪表盘向 Broker 订阅感兴趣的主题。两端各自建立连接，无需知道彼此的 IP 地址。

接入前核对服务地址、端口、是否使用 TLS、认证方式和客户端标识。每个同时在线的客户端应使用独立的 Client ID。若两台设备误用了同一个标识，后一个连接可能使前一个掉线。使用持久会话时，同一设备重连应继续使用原来的标识。

### 主题和过滤器

斜杠 `/` 表示主题层级。`topic1/topic2` 是一个两层主题。想订阅两个互不相关的主题，就在一次 SUBSCRIBE 中提交两组“过滤器和请求 QoS”，或分别发起两次订阅。逐项查看 SUBACK 返回的授权结果，订阅也可能被拒绝。

| 订阅过滤器 | 匹配示例 | 不匹配示例 |
| --- | --- | --- |
| `lab/a/temp` | `lab/a/temp` | `lab/b/temp` |
| `lab/+/temp` | `lab/a/temp`、`lab/b/temp` | `lab/a/outdoor/temp` |
| `lab/a/#` | `lab/a`、`lab/a/temp`、`lab/a/sensor/1` | `lab/b/temp` |

`+` 占据完整的一层，`#` 只能位于过滤器最后一层，匹配零层或多层。主题区分大小写。发布消息时必须写具体的主题名，不能把这两个通配符放进 PUBLISH 的主题名。

### 在本机订阅两个主题

假设已安装 Mosquitto 客户端，本机有一个允许本次测试的独立 Broker，监听 `127.0.0.1:1883`。下面明确选择 MQTT 3.1.1。若服务要求认证，请使用已有的本地客户端配置，不要把密码写进命令行或关闭认证。

先在终端 A 启动订阅，等订阅成功。`-v` 让输出带上主题名。

```bash
mosquitto_sub -h 127.0.0.1 -p 1883 -V mqttv311 -q 1 -v \
  -t 'lab/+/temp' -t 'lab/a/status'
```

再在终端 B 发布两条测试消息。

```bash
mosquitto_pub -h 127.0.0.1 -p 1883 -V mqttv311 -q 1 \
  -t 'lab/a/temp' -m '{"seq":42,"temp":2365}'
mosquitto_pub -h 127.0.0.1 -p 1883 -V mqttv311 -q 0 \
  -t 'lab/a/status' -m 'online'
```

终端 A 应能看到对应的主题和内容。测试结束用 Ctrl+C 退出订阅。再试一次，把第二条的主题改成 `lab/b/status`，它就不会匹配当前的两个过滤器。

### QoS 到底确认了哪一段

| 等级 | 单段协议交付语义 | 主要报文顺序 |
| --- | --- | --- |
| QoS 0 | 至多一次，允许丢失 | PUBLISH |
| QoS 1 | 至少一次，可能重复 | PUBLISH → PUBACK |
| QoS 2 | 协议层恰好一次，维护额外状态 | PUBLISH → PUBREC → PUBREL → PUBCOMP |

发布者到 Broker、Broker 到订阅者是两段独立的交付。对于一个成功匹配的订阅，发往订阅者的 QoS 取**发布 QoS 和该订阅实际获准的最高 QoS 中较小者**。例如发布为 2、订阅请求为 2，但 SUBACK 只批准 1，订阅者收到的是 QoS 1。订阅申请 1 也不能把发布时的 QoS 0 升为 1。

发布端收到 PUBACK，只说明与 Broker 之间这一步完成了。仪表盘有没有收到、数据库有没有提交，需要分别验证。若要确认写入，可给采集数据附加设备编号、启动批次和采样序号，服务端以这三个字段去重，提交成功后再发布一条带同一编号的业务回执。

不要用 Packet Identifier 充当长期业务编号。它只用于当前方向上尚未完成的相应协议交换，完成后可以复用。QoS 0 的 PUBLISH 甚至没有这个字段。

### 断线后需要什么数据

- **新订阅时希望马上看到当前状态。** 可让设备把状态发布成保留消息，由 Broker 为该主题保留最近一条状态。保留消息不提供完整的历史序列。
- **短暂离线后希望补收消息。** MQTT 3.1.1 可用稳定的 Client ID 和 `Clean Session = 0`，并在重连后检查 CONNACK 的 `Session Present`。若旧会话仍存在，匹配的 QoS 1、2 离线消息按会话规则交付。若会话丢失，要恢复订阅并考虑业务补采。
- **希望知道设备异常掉线。** 可以在连接时配置遗嘱主题和消息，由 Broker 在符合条件的异常断开时发布。正常 DISCONNECT 不会触发这条遗嘱。

## 回到最初的三个问题

只读到半条温度，先检查 TCP 分帧和循环读取。UDP 发送成功却不知道对方是否处理，就给请求加编号和回执。MQTT 已确认但页面没刷新，从发布记录、SUBACK、订阅回调到入库结果逐段核对，找出最后一个确认了这条采样编号的位置。

## 参考资料

- Linux 套接字手册见[socket(7)](https://man7.org/linux/man-pages/man7/socket.7.html)、[ip(7)](https://man7.org/linux/man-pages/man7/ip.7.html)、[tcp(7)](https://man7.org/linux/man-pages/man7/tcp.7.html)、[udp(7)](https://man7.org/linux/man-pages/man7/udp.7.html)
- 调用及返回值见[bind](https://man7.org/linux/man-pages/man2/bind.2.html)、[getsockname](https://man7.org/linux/man-pages/man2/getsockname.2.html)、[listen](https://man7.org/linux/man-pages/man2/listen.2.html)、[accept](https://man7.org/linux/man-pages/man2/accept.2.html)、[connect](https://man7.org/linux/man-pages/man2/connect.2.html)、[send](https://man7.org/linux/man-pages/man2/send.2.html)、[recv](https://man7.org/linux/man-pages/man2/recv.2.html)
- 多播选项包括[加入组](https://man7.org/linux/man-pages/man2/IP_ADD_MEMBERSHIP.2const.html)、[发送接口](https://man7.org/linux/man-pages/man2/IP_MULTICAST_IF.2const.html)、[本机回送](https://man7.org/linux/man-pages/man2/IP_MULTICAST_LOOP.2const.html)和[跳数限制](https://man7.org/linux/man-pages/man2/IP_MULTICAST_TTL.2const.html)
- HTTP 规范包括[语义 RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html)、[缓存 RFC 9111](https://www.rfc-editor.org/rfc/rfc9111.html)、[HTTP/1.1](https://www.rfc-editor.org/rfc/rfc9112.html)、[HTTP/2](https://www.rfc-editor.org/rfc/rfc9113.html)、[HTTP/3](https://www.rfc-editor.org/rfc/rfc9114.html)
- 安全连接可参考[TLS 1.3](https://www.rfc-editor.org/rfc/rfc8446.html)、[服务身份验证](https://www.rfc-editor.org/rfc/rfc9525.html)、[QUIC 传输](https://www.rfc-editor.org/rfc/rfc9000.html)及[QUIC 与 TLS](https://www.rfc-editor.org/rfc/rfc9001.html)
- 消息通信可参考[OASIS MQTT 3.1.1 规范](https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/os/mqtt-v3.1.1-os.html)，重点看 3.8、3.9、4.3 与 4.7 节，以及 [Mosquitto 订阅](https://mosquitto.org/man/mosquitto_sub-1.html)和[发布命令](https://mosquitto.org/man/mosquitto_pub-1.html)
