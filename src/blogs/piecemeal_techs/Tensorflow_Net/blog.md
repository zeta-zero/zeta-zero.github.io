同一组输出 `[2, 3]`，送进分类模型和 DQN，含义完全不同。分类器可以把它当作两个类别的打分，DQN 则把它当作两个动作各自的未来回报估计。后者甚至可以全是负数。

所以我调模型时会先拿三行数据，把标签、输出形状和损失算明白。要是这么小的一批都对不上，跑上一千轮也只会更难排查。

## 先把 .NET 环境和执行模式分开

TensorFlow.NET 提供 C# 绑定，运行时还需要本机的 TensorFlow 原生库。使用 Keras 高层接口的项目要另核对 TensorFlow.Keras 包。Python 文档可以帮助理解参数，但 C# 的类名、重载和可用功能请以所装的版本为准。

本文的计算示例在 Windows x64、.NET 10、TensorFlow.NET 0.150.0 和 SciSharp.TensorFlow.Redist 2.16.0 的 CPU 环境验证过。该组合仅说明下文的自测可以运行，其他项目应按 [SciSharp 的版本说明](https://github.com/SciSharp/TensorFlow.NET) 选型。

```bash
dotnet new console -n Bellman -f net10.0
cd Bellman
dotnet add package TensorFlow.NET --version 0.150.0
dotnet add package SciSharp.TensorFlow.Redist --version 2.16.0
```

### 遇到 placeholder 和 eager execution 冲突

旧代码可能报 `RuntimeError: tf.placeholder() is not compatible with eager execution`。这是把依赖计算图和会话的占位符带进了即时执行模式。

- 新示例在启动时启用即时执行，直接传张量，去掉占位符和 `feed_dict`。
- 维护旧图模式程序时，先确认当前绑定提供兼容入口。若采用 `tf.compat.v1.disable_eager_execution()`，应在创建任何张量和图之前调用，再沿用会话执行的写法。两种模式的示例分进程运行更容易排错。
- 若程序连第一个常量都创建不了，先确认原生库、进程架构及相关运行库。此时换损失函数没有帮助。

参考 [TensorFlow 关于 placeholder 的迁移说明](https://www.tensorflow.org/api_docs/python/tf/compat/v1/placeholder)。

## 损失函数从标签形状选起

约定 B 为批量大小，C 为类别数。表里列的是 Keras 通用名称。

| 任务 | 一条标签长什么样 | 预测形状 | 常用损失 |
|---|---|---|---|
| 回归温度 | 23.5 | [B, 1] | MSE、MAE 或 Huber |
| 判断一个按键是否按下 | 0 或 1 | [B, 1] | BinaryCrossentropy |
| 三选一，标签是整数 | 2 | [B, 3] | SparseCategoricalCrossentropy |
| 三选一，标签是独热向量 | [0, 0, 1] | [B, 3] | CategoricalCrossentropy |
| 多个故障可同时发生 | [1, 0, 1] | [B, 3] | 每类分别计算二元交叉熵 |

原始分数通常配合 `from_logits=true`。若模型已输出归一化概率，则使用对应的概率模式。二选一任务若输出两个互斥类别的分数，也可以按两类分类处理，关键是标签、输出层和损失三者匹配。参见 [Keras 概率损失函数](https://keras.io/api/losses/probabilistic_losses/)。

### 还有哪些选择

- MSE 放大大误差的影响，MAE 对离群点更温和。Huber 在小误差处用二次项，超过阈值后线性增长。LogCosh 也会减轻大误差的影响。
- MAPE 以目标值的量级作分母，遇到接近零的目标时容易出现难解释的大数。速度过零时，可以直接看 MAE 的物理单位。
- Poisson 适合建模计数，预测均值要为正。KL 散度用于比较分布，输入要满足对应的概率约束。余弦相似度关注向量方向，注意库将相似度转换成损失时的符号。

### 编码和数据泄漏

按键类型、本地语言等无自然次序的输入可用独热编码或嵌入向量。低、中、高这样的有序特征可以使用序号，但相邻两档未必等距。分类标签用整数编号，只是给损失函数一个索引。

做频数编码时只在训练集统计。目标编码需要更小心，训练样本使用折外统计，验证集和测试集只能使用训练数据拟合出的映射。对于同一台设备连续上报的数据，还要按设备或时间拆分，防止相邻帧分别跑进训练集和验证集。

## 优化器该看哪个参数

| 优化器 | 优先记录 | 对照实验 |
|---|---|---|
| SGD | 学习率、动量、Nesterov 开关 | 固定批量大小，比较有无动量 |
| Adam、Nadam | 学习率、β₁、β₂、ε | 先保留默认矩估计参数，单独改学习率 |
| RMSprop | 学习率、ρ、ε | 观察梯度幅度变化后的稳定性 |
| Adagrad、Adadelta | 累积量或衰减率 | 观察后期更新是否过小 |
| FTRL | 学习率与 L1、L2 强度 | 用在高维稀疏特征时同时看非零权重数 |

L-BFGS 属于拟牛顿方法，需要目标函数和梯度接口。不要假定它与 [Keras 标准优化器](https://keras.io/api/optimizers/) 具有相同入口。每轮对比固定数据切分、随机种子和评价指标，否则很难判断差异来自哪里。

## DQN 的训练目标怎么得到

假设有四维状态、两个离散动作。在线网络以 `[B, 4]` 为输入，最后一层用两个线性输出，得到 `[B, 2]` 的 Q 值。对每条经验，只用当时选择的动作对应的那个预测值计算损失。

```text
预测值     q = Q_online(s, a)
下一步     v = max_a' Q_target(s', a')
训练目标   y = r + γ × mask × v
损失       loss = mean(Huber(y − q))
```

真正终止时 `mask=0`，否则为 1。对外部时间上限导致的截断，如果任务本身仍可继续且拿到了重置前的真实下一状态，仍可计算后续回报。环境要不要重置，与目标里要不要保留下一项，是两个判断。参见 [Gymnasium 的时间上限说明](https://gymnasium.farama.org/tutorials/gymnasium_basics/handling_time_limits/)。

### 三条经验，一次验算

取 γ = 0.9。下面的下一状态输出来自目标网络。

| 样本 | 即时奖励 | 下一状态 Q 值 | 情况 | 目标 |
|---|---|---|---|---|
| A | 1 | [2, 3] | 继续 | 1 + 0.9 × 3 = 3.7 |
| B | −1 | [4, 1] | 终止 | −1 |
| C | 0 | [1, 2] | 外部截断，有真实下一帧 | 0.9 × 2 = 1.8 |

把下面的代码放到项目的 `Program.cs` 中运行 `dotnet run`。它单独测试目标计算，暂时用固定的网络输出，方便判断究竟是哪一行算错了。

```csharp
using System;
using static Tensorflow.Binding;

tf.enable_eager_execution();
var nextQ = tf.constant(new float[,] {
    { 2f, 3f },
    { 4f, 1f },
    { 1f, 2f },
});
var reward = tf.constant(new float[] { 1f, -1f, 0f });
var mask = tf.constant(new float[] { 1f, 0f, 1f });
var best = tf.reduce_max(nextQ, axis: 1);
var targets = tf.stop_gradient(reward + 0.9f * mask * best);
float[] actual = targets.numpy().ToArray<float>();
float[] expected = { 3.7f, -1f, 1.8f };

for (int i = 0; i < expected.Length; i++)
{
    if (!float.IsFinite(actual[i]) ||
        Math.Abs(actual[i] - expected[i]) > 1e-5f)
        throw new Exception($"Unexpected target at {i}");
}
Console.WriteLine(string.Join(", ", actual));
```

本次输出是 `3.6999998, -1, 1.8`。第一项是单精度浮点数的表示差异。测试同时检查有限性和允许误差，避免 NaN 绕过普通的大小比较。

### 接回训练循环

把模型接口与环境接口隔开，先确定这个顺序。下方是伪代码，`step` 跨回合累计，`s_next` 是环境重置之前的观察值。

```text
初始化 online 和 target，并把 online 权重复制给 target
建立容量有限的回放池，令 step = 0
对每个回合：
    s = 环境重置()
    最多执行 maxSteps 步：
        a = 以 ε 的概率随机选动作，否则取 online(s) 的最大值下标
        s_next, reward, terminated, truncated = 环境执行(a)
        回放池写入(s 的副本, a, reward, s_next 的副本, terminated)
        step += 1
        若样本已足够：
            随机抽取一个批次
            用 target 计算上节的 y，阻断目标分支的梯度
            按样本的动作索引取出 online 的预测 q
            计算损失并只更新 online 的参数
            每隔固定的全局步数复制 online 权重给 target
        ε = max(ε_min, ε × decay)
        若 terminated 或 truncated，结束本回合
        s = s_next
```

经验回放把时序上相邻的样本打散，目标网络让训练目标在一段时间内相对稳定。两个模型要各自持有权重，不能用对象赋值把它们指向同一个实例。完整算法见 [TensorFlow Agents 的 DQN 教程](https://www.tensorflow.org/agents/tutorials/0_intro_rl)。

## 三个很容易漏掉的检查

1. **损失形状意外变成 [B, B]**。一边是 [B, 1]，另一边是 [B]，广播后就可能得到两两组合。先把奖励、掩码、预测值和目标统一成 [B]。
2. **训练卡在第一回合**。先记录每次环境返回的状态和终止标志。如果示例始终返回零状态、零奖励和 `false`，模型没有可学的信号。用步数上限阻止无限循环。
3. **回放池里全是最后一帧**。有些环境反复复用同一个数组。入池时复制观察值，再检查第一帧是否会随下一步改变。
