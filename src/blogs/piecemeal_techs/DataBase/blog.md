---
layout: post
title: MariaDB 入门：给采集程序建一张温度表
series: techs
modtime: 2024/08/20
---

假设有两块板子，每分钟各上报一次温度。采集程序要能写入样本、查询最近几条记录，却不需要改表结构或删除历史数据。我用这个例子把安装、账号授权和写入验证串起来。

下面在使用 systemd 的 Debian 或 Ubuntu 上操作，服务端和采集程序运行在同一台机器。示例用一套新的练习库和账号，遇到重名先停下来确认用途。

## 安装后先确认连接

在 Linux 终端执行。若使用发行版自带的软件源，先用 `apt-cache policy mariadb-server` 确认候选版本。

```bash
sudo apt update
sudo apt install mariadb-server mariadb-client
systemctl status mariadb --no-pager
```

看到 `active (running)` 后，再打开管理会话。如果状态是 `inactive`，确认这是刚安装的实例，再用 `sudo systemctl start mariadb` 启动。遇到 `failed` 先查 `sudo journalctl -u mariadb -n 50 --no-pager`。

MariaDB 10.4 起，常见的 Linux 安装允许本机系统管理员通过 Unix socket 登录。下面的写法还会关闭本次交互会话的客户端历史记录，避免刚设定的口令留在 `.mysql_history`。服务端审计日志和终端录制仍应按敏感信息处理。

```bash
sudo env MYSQL_HISTFILE=/dev/null mariadb --protocol=socket
```

若管理员已经配置了口令认证，就用对应的管理员账号和 `-p` 提示输入口令。新装实例还可用 `sudo mariadb-secure-installation` 检查匿名账号、测试库和远程管理员登录设置。逐项看清影响，保留正在使用的认证方式。

进入 MariaDB 客户端后执行 SQL。后面的 SQL 语句都以分号结束。

```sql
SELECT VERSION(), USER(), CURRENT_USER();
SHOW DATABASES;
SELECT User, Host FROM mysql.user WHERE User = 'sensor_app';
```

`USER()` 记录客户端提交的身份，`CURRENT_USER()` 显示服务端用于判定权限的账号。排查“明明已经授权，怎么还进不去”时，先对照这两个值。

## 让表结构贴合查询

我把温度存成摄氏度的百分之一。板子上报 `2365`，查询时再显示为 `23.65` °C。字段名带上单位，后面写解析程序就不容易多除一次 100。

```sql
CREATE DATABASE sensor_lab CHARACTER SET utf8mb4;
USE sensor_lab;

CREATE TABLE readings (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    device_id VARCHAR(32) NOT NULL,
    measured_at DATETIME(3) NOT NULL,
    temp_centi_c SMALLINT NOT NULL,
    PRIMARY KEY (id),
    INDEX by_device_time (device_id, measured_at, id)
) ENGINE=InnoDB;

SHOW TABLES;
SHOW CREATE TABLE readings;
```

- 约定 `measured_at` 一律写 UTC，保留毫秒。`DATETIME` 本身不记录时区，采集端要先统一时间。
- 设备编号统一用小写。常见默认排序规则会忽略大小写，若编号区分大小写，应在建表时选择合适的排序规则。
- 复合索引按“哪台设备、哪个时间、哪条记录”排列。同一毫秒收到多条数据时，用 `id` 决定先后。若需要去重，另行设计设备端采样序号和唯一约束。

## 只给一张表的读写权限

仍在管理员会话中。先用密码管理器生成**独立的随机口令**，把下方 `<生成的随机口令>` 整段替换成用单引号包住的口令。故意让占位符无法直接执行，避免复制时误用示例密码。不要把填好的语句放进代码仓库。若口令含 SQL 特殊字符，应通过支持安全输入的管理工具设置。

```sql
CREATE USER 'sensor_app'@'localhost'
    IDENTIFIED BY <生成的随机口令>;

GRANT SELECT, INSERT ON sensor_lab.readings
    TO 'sensor_app'@'localhost';

SHOW GRANTS FOR 'sensor_app'@'localhost';
```

核对授权输出中有 `sensor_lab.readings` 这张表，权限为 `SELECT` 和 `INSERT`。通常还会看到全局的 `USAGE`，它本身不提供数据访问权限。这里没有授予 `UPDATE`、`DELETE`、`DROP` 或转授权的权限。

Linux 下，`'sensor_app'@'localhost'` 匹配本机 Unix socket 连接。显式使用 `127.0.0.1` 往往会走 TCP，两种连接匹配的账号可能不同。先让调试工具和程序采用相同的连接方式。

## 用采集账号试写，再回滚

保留管理员窗口，另开一个 Linux 终端。`-p` 后不写口令，等客户端提示再输入。

```bash
mariadb --protocol=socket -u sensor_app -p sensor_lab
```

在新会话中执行下面这组 SQL。第一条计数在空表上应为 0，事务内能查到 A 板的两条数据，回滚后计数恢复到 0。

```sql
SELECT CURRENT_USER(), DATABASE();
SHOW GRANTS;
SELECT COUNT(*) FROM readings;

START TRANSACTION;

INSERT INTO readings (device_id, measured_at, temp_centi_c) VALUES
    ('board-a', '2024-08-20 08:00:00.000', 2365),
    ('board-b', '2024-08-20 08:00:00.000', 2510),
    ('board-a', '2024-08-20 08:01:00.000', 2372);

SELECT device_id, measured_at, temp_centi_c / 100 AS temp_c
FROM readings
WHERE device_id = 'board-a'
ORDER BY measured_at DESC, id DESC
LIMIT 10;

ROLLBACK;
SELECT COUNT(*) FROM readings;
```

| 设备 | 时间（UTC） | 温度（°C） |
| --- | --- | ---: |
| board-a | 08:01:00 | 23.72 |
| board-a | 08:00:00 | 23.65 |

实际采集时，用数据库驱动的参数绑定传入读数，确认一批数据写入成功后再提交事务。不要把建表、授权等语句混进这次回滚测试，它们可能触发隐式提交。自增编号也可能留下空档，统计总行数应使用 `COUNT(*)`。

## 连接和权限排查

| 现象 | 优先检查 |
| --- | --- |
| `Can't connect ... through socket` | 看服务状态和 socket 路径。可在能连上的管理会话里执行 `SHOW VARIABLES LIKE 'socket';` |
| `Access denied for user` | 核对用户名、客户端协议和授权的 Host，再检查认证方式 |
| 登录后提示 `INSERT command denied` | 用 `SELECT CURRENT_USER(), DATABASE();` 和 `SHOW GRANTS;` 核对实际账号、库名和授权范围 |
| 写入后另一窗口查不到 | 检查写入事务是否已提交，查询窗口是否还处在旧事务里 |
| 查询越来越慢 | 在查询前加 `EXPLAIN`，查看 `key` 和预计访问的行数。小表选全表扫描也可能合理 |

需要看当前连接时用 `SHOW PROCESSLIST;`，普通账号通常只能看到自己的连接。观察连接数可用 `SHOW GLOBAL STATUS LIKE 'Threads_connected';`。两者都不能替代账号清单。

## 延伸阅读

- [MariaDB 的 DEB 安装说明](https://mariadb.com/docs/server/server-management/install-and-upgrade-mariadb/installing-mariadb/binary-packages/installing-mariadb-deb-files)与[首次安装检查](https://mariadb.com/docs/server/clients-and-utilities/deployment-tools/mariadb-secure-installation)
- [客户端历史文件](https://mariadb.com/docs/server/clients-and-utilities/mariadb-client/mariadb-command-line-client)、[账号与 Host 匹配](https://mariadb.com/docs/server/reference/sql-statements/account-management-sql-statements/create-user)和[当前授权身份](https://mariadb.com/docs/server/reference/sql-functions/secondary-functions/information-functions/current_user)
- [GRANT 的授权范围](https://mariadb.com/docs/server/reference/sql-statements/account-management-sql-statements/grant)、[SHOW GRANTS](https://mariadb.com/docs/server/reference/sql-statements/administrative-sql-statements/show/show-grants)与[事务控制](https://mariadb.com/docs/server/reference/sql-statements/transactions/start-transaction)
