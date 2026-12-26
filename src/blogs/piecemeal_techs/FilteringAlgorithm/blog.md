轮子上的编码器每隔一段时间给出一个速度。把速度乘上时间再累加，就能知道小车走了多远吗？

可以估算位移，但别急着相信小数点后的数字。车停在原地时，如果传感器一直多报 0.02 m/s，一分钟后积分就会多出 1.2 m。滤波能减小随机抖动，单靠速度观测无法找回绝对位置，也无法自动消除这种固定偏差。

## 先分清传感器量到了什么

把状态写成一列，上面是位置 `p`（m），下面是速度 `v`（m/s）。这一篇假设传感器直接给出速度，采样间隔 `dt` 用秒表示。

| 观测量 | H | 预测观测值 | 测量噪声方差 R 的单位 |
|---|---|---|---|
| 速度 | [0, 1] | v | (m/s)² |
| 位置 | [1, 0] | p | m² |

H 决定了取预测协方差的哪一列来算增益。上表两种模型只差两个数字，混用时程序照常运行，估计结果却会慢慢跑偏。

## 把一步计算拆开

### 预测

在短时间内假设匀速。实际加速和刹车引入的不确定性，用每个采样区间独立、区间内恒定的随机加速度表示。设它的标准差为 σₐ，速度测量的标准差为 σᵥ。

```text
x = [p, v]ᵀ      F = [[1, dt], [0, 1]]
G = [dt²/2, dt]ᵀ
Q = σₐ² GGᵀ      R = σᵥ²
x⁻ = F x         P⁻ = F P Fᵀ + Q
```

这里用了离散随机加速度模型。若传感器手册给的是连续白噪声谱密度，应重新离散化。两种模型对应的时间幂次不同，参看 [FilterPy 的两种白噪声模型](https://filterpy.readthedocs.io/en/latest/common/common.html)。

### 观测更新

```text
y = z − Hx⁻                         本次速度读数与预测之差
S = H P⁻ Hᵀ + R                     新息方差
K = P⁻ Hᵀ / S                       两个增益组成的一列
x = x⁻ + K y
A = I − K H
P = A P⁻ Aᵀ + K R Kᵀ                Joseph 形式
```

因为观测量是速度，所以 `S = P⁻vv + R`，两个增益依次是 `P⁻pv / S` 和 `P⁻vv / S`。位置也会跟着变，因为速度的不确定性已经通过运动模型传递给了位置。协方差更新先保留预测值，再一起写回，可以避免拿刚写过的元素接着算。

### 用笔算一帧

设初始位置和速度都为 0，P 为单位阵。先令 σₐ = 0，σᵥ = 1，隔 1 s 收到 2 m/s 的速度读数。

1. 预测后 P 的两行分别是 `[2, 1]`、`[1, 1]`。
2. 新息为 2，S 为 2，位置和速度的增益都是 0.5。
3. 更新后位置为 1 m，速度为 1 m/s，P 的两行变成 `[1.5, 0.5]`、`[0.5, 0.5]`。

## 可以直接运行的 C99 示例

这里只存对称矩阵的三个独立元素。代码要求初始 P 合法，时间和读数处在正常工程量程内。`predict` 每次都按实际采样间隔重新计算 Q，`observe_speed` 只在收到新数据时调用。

```c
#include <math.h>
#include <stdio.h>

typedef struct {
    double p, v;
    double pp, pv, vv;
} Filter;

static int predict(Filter *f, double dt, double sigma_a) {
    if (!isfinite(dt) || dt <= 0 || !isfinite(sigma_a) || sigma_a < 0)
        return 0;
    double g = 0.5 * dt * dt, q = sigma_a * sigma_a;
    double pp = f->pp + 2 * dt * f->pv + dt * dt * f->vv + g * g * q;
    double pv = f->pv + dt * f->vv + g * dt * q;
    f->p += dt * f->v;
    f->pp = pp;
    f->pv = pv;
    f->vv += dt * dt * q;
    return 1;
}

static int observe_speed(Filter *f, double z, double sigma_v) {
    if (!isfinite(z) || !isfinite(sigma_v) || sigma_v <= 0)
        return 0;
    double r = sigma_v * sigma_v;
    double s = f->vv + r;
    if (!(s > 0) || !isfinite(s)) return 0;
    double kp = f->pv / s, kv = f->vv / s;
    double y = z - f->v, b = 1 - kv;
    double pp = f->pp - 2 * kp * f->pv + kp * kp * s;
    double pv = b * (f->pv - kp * f->vv) + kp * kv * r;
    double vv = b * b * f->vv + kv * kv * r;
    f->p += kp * y;
    f->v += kv * y;
    f->pp = pp;
    f->pv = pv;
    f->vv = vv;
    return 1;
}

int main(void) {
    Filter f = {.pp = 1, .vv = 1};
    if (!predict(&f, 1, 0) || !observe_speed(&f, 2, 1)) return 1;
    printf("p=%.2f v=%.2f P=[%.2f %.2f %.2f]\n",
           f.p, f.v, f.pp, f.pv, f.vv);
    return 0;
}
```

保存为 `speed.c`，用 `gcc -std=c99 -Wall -Wextra speed.c -lm -o speed` 编译。运行应当得到 `p=1.00 v=1.00 P=[1.50 0.50 0.50]`。这组数字只用于核对公式，实际项目应根据第一帧和传感器量程设置初值。

## 上板后怎么调

| 看到的现象 | 先检查什么 | 可以做的实验 |
|---|---|---|
| 刹车后速度很久才降下来 | 过程噪声是否设得太小 | 固定 R，逐步增大 σₐ，记录响应时间 |
| 静止时速度抖动 | 速度单位和 R 的量级 | 匀速或静止采样，先去均值再估计方差 |
| 少一帧就出现明显突变 | 有没有把旧值当作新观测 | 缺帧时只预测，避免下一次重复累计 dt |
| 速度平稳但位置漂移 | 初始位置、零偏与打滑 | 在已知位置加入独立位置观测，比较累计误差 |

如果速度由相邻两个位置读数差分得到，连续两次速度估计共享中间那次位置读数，噪声往往相关。此时可直接把原始位置作为观测量，用对应的 H 和增益重做更新。

## 什么时候需要 EKF 或 UKF

把小车换成沿直线移动的目标，测距基站在轨道旁，横向距离固定为 d。这时传感器读到的是 `h(p,v) = √(p² + d²)`。原来那行固定的 H 就不够用了。

- **EKF** 在预测点用雅可比矩阵近似观测函数。这里的 H 是 `[p / √(p² + d²), 0]`，假设 d 大于 0。
- **UKF** 用一组带权采样点表示状态分布。以常用的 2n+1 点方案为例，二维状态生成五个点，逐一通过非线性函数，再根据加权均值、观测协方差和互协方差算增益。

这个测距例子还有个限制，位于基站左右对称位置时距离完全相同。想区分方向，需要初始方向信息或额外观测。更复杂的滤波器也无法凭空补全这个信息。

可对照 [线性滤波的预测和更新](https://filterpy.readthedocs.io/en/latest/kalman/KalmanFilter.html) 和 [UKF 的采样点与权重](https://filterpy.readthedocs.io/en/latest/kalman/UnscentedKalmanFilter.html) 做一组对比实验。
