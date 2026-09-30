## 卡尔曼滤波 / Kalman Filter

卡尔曼滤波（Kalman Filter）是一种高效率的递归滤波器，它能够在存在测量噪声与系统不确定性的情况下，对线性动态系统的内部状态进行最优估计。

### 1. 核心数学公式

卡尔曼滤波由两大核心循环构成：**预测阶段（时间更新）**与**更新阶段（测量更新）**。

#### 1.1 预测阶段 (Predict)

- **先验状态估计**：根据上一时刻的最优估计与系统动力学矩阵预测当前状态：
$$
\hat{x}_k^- = F_k \hat{x}_{k-1} + B_k u_{k-1}
$$

- **先验误差协方差预测**：评估预测状态的不确定性，并计入系统过程噪声：
$$
P_k^- = F_k P_{k-1} F_k^T + Q_k
$$

其中：
- $\hat{x}_k^-$ 为 $k$ 时刻的先验状态估计向量
- $F_k$ 为状态转移矩阵
- $B_k$ 为控制输入矩阵，$u_{k-1}$ 为控制变量
- $P_k^-$ 为先验估计误差协方差矩阵
- $Q_k$ 为过程激励噪声协方差矩阵

#### 1.2 更新阶段 (Update)

- **卡尔曼增益计算**：权衡模型预测不确定性与测量噪声：
$$
K_k = P_k^- H_k^T (H_k P_k^- H_k^T + R_k)^{-1}
$$

- **后验状态估计**：融合传感器测量值 $z_k$ 更新当前状态：
$$
\hat{x}_k = \hat{x}_k^- + K_k (z_k - H_k \hat{x}_k^-)
$$

- **后验误差协方差更新**：收敛估计误差协方差：
$$
P_k = (I - K_k H_k) P_k^-
$$

其中：
- $K_k$ 为卡尔曼增益（Kalman Gain）
- $H_k$ 为观测矩阵
- $R_k$ 为测量噪声协方差矩阵
- $z_k$ 为传感器实际测量值
- $I$ 为单位矩阵

---

### 2. 嵌入式 C 实现

以下以一维位置（$x_0$）与速度（$x_1$）运动模型为例：

```c
typedef struct {
    float X_State[2];         // 线性状态空间: [0]-位置, [1]-速度
    float F_Model[2][2];      // 运动模型: [[1, dt], [0, 1]]
    float P_Covariance[2][2]; // 预测协方差矩阵
    float H_Obser[2];         // 观测矩阵
    float Q_Noisy[2][2];      // 过程噪声协方差
    float R_Obser;            // 观测噪声协方差
} kalmanparam_t;

// _sigma_a : 加速度过程噪声标准差
// _sigma_v : 速度测量噪声标准差
void KalmanFilter_Init(kalmanparam_t *_obj, float _dt, float _sigma_a, float _sigma_v)
{
    _obj->X_State[0] = 0.0f;
    _obj->X_State[1] = 0.0f;

    _obj->F_Model[0][0] = 1.0f;
    _obj->F_Model[0][1] = _dt;
    _obj->F_Model[1][0] = 0.0f;
    _obj->F_Model[1][1] = 1.0f;

    _obj->H_Obser[0] = 0.0f;
    _obj->H_Obser[1] = 1.0f;

    // 过程噪声协方差 Q
    float dt2 = _dt * _dt;
    float dt3 = dt2 * _dt;
    float dt4 = dt2 * dt2;
    float sigma_a_d = _sigma_a * _sigma_a;
    _obj->Q_Noisy[0][0] = (dt4 / 4.0f) * sigma_a_d;
    _obj->Q_Noisy[0][1] = (dt3 / 2.0f) * sigma_a_d;
    _obj->Q_Noisy[1][0] = (dt3 / 2.0f) * sigma_a_d;
    _obj->Q_Noisy[1][1] = dt2 * sigma_a_d;

    _obj->R_Obser = _sigma_v * _sigma_v;

    // 估计协方差矩阵 P（初始化为适当初值）
    _obj->P_Covariance[0][0] = 1.0f;
    _obj->P_Covariance[0][1] = 0.0f;
    _obj->P_Covariance[1][0] = 0.0f;
    _obj->P_Covariance[1][1] = 1.0f;
}

// 滤波迭代步: 输入观测值 _val 与时间步长 _dt
float KalmanFilter_Step(kalmanparam_t *_obj, float _val, float _dt)
{
    // 1. 状态预测: x = F * x
    _obj->F_Model[0][1] = _dt;
    float pred_x0 = _obj->F_Model[0][0] * _obj->X_State[0] + _obj->F_Model[0][1] * _obj->X_State[1];
    float pred_x1 = _obj->F_Model[1][0] * _obj->X_State[0] + _obj->F_Model[1][1] * _obj->X_State[1];
    _obj->X_State[0] = pred_x0;
    _obj->X_State[1] = pred_x1;

    // 2. 协方差预测: P = F * P * F^T + Q
    float p00 = _obj->P_Covariance[0][0];
    float p01 = _obj->P_Covariance[0][1];
    float p10 = _obj->P_Covariance[1][0];
    float p11 = _obj->P_Covariance[1][1];

    _obj->P_Covariance[0][0] = p00 + _dt * (p10 + p01) + _dt * _dt * p11 + _obj->Q_Noisy[0][0];
    _obj->P_Covariance[0][1] = p01 + _dt * p11 + _obj->Q_Noisy[0][1];
    _obj->P_Covariance[1][0] = p10 + _dt * p11 + _obj->Q_Noisy[1][0];
    _obj->P_Covariance[1][1] = p11 + _obj->Q_Noisy[1][1];

    // 3. 计算卡尔曼增益: K = P * H^T / (H * P * H^T + R)
    float s = _obj->P_Covariance[1][1] + _obj->R_Obser;
    float k0 = _obj->P_Covariance[0][1] / s;
    float k1 = _obj->P_Covariance[1][1] / s;

    // 4. 更新状态估计: x = x + K * (z - H * x)
    float y = _val - _obj->X_State[1];
    _obj->X_State[0] += k0 * y;
    _obj->X_State[1] += k1 * y;

    // 5. 更新协方差: P = (I - K * H) * P
    _obj->P_Covariance[0][0] -= k0 * _obj->P_Covariance[1][0];
    _obj->P_Covariance[0][1] -= k0 * _obj->P_Covariance[1][1];
    _obj->P_Covariance[1][0] -= k1 * _obj->P_Covariance[1][0];
    _obj->P_Covariance[1][1] -= k1 * _obj->P_Covariance[1][1];

    return _obj->X_State[0];
}
```

---

## 无迹卡尔曼滤波 / Unscented Kalman Filter (UKF)

对于高度非线性系统，扩展卡尔曼滤波（EKF）采用一阶泰勒展开线性化可能带来较大截断误差甚至发散。UKF 采用**无迹变换 (Unscented Transform, UT)**，通过确定性采样（Sigma 点）近似非线性高斯分布。

### 1. Sigma 点采样机制

对于 $n$ 维状态向量，构建 $2n + 1$ 个对称分布的 Sigma 点：

$$
\chi_0 = \bar{x}
$$

$$
\chi_i = \bar{x} + \left( \sqrt{(n + \lambda) P} \right)_i, \quad i = 1, \dots, n
$$

$$
\chi_{i+n} = \bar{x} - \left( \sqrt{(n + \lambda) P} \right)_i, \quad i = 1, \dots, n
$$

其中标度参数定义为 $\lambda = \alpha^2 (n + \kappa) - n$。

对应的均值权值 $W_m$ 与协方差权值 $W_c$：

$$
W_m^{[0]} = \frac{\lambda}{n + \lambda}, \quad W_c^{[0]} = \frac{\lambda}{n + \lambda} + (1 - \alpha^2 + \beta)
$$

$$
W_m^{[i]} = W_c^{[i]} = \frac{1}{2(n + \lambda)}, \quad i = 1, \dots, 2n
$$

### 2. 非线性传递与重构

将 Sigma 点代入非线性方程传递：

$$
\chi_{k|k-1}^{[i]} = f(\chi_{k-1}^{[i]}, u_{k-1})
$$

加权重构预测状态与先验协方差：

$$
\hat{x}_k^- = \sum_{i=0}^{2n} W_m^{[i]} \chi_{k|k-1}^{[i]}
$$

$$
P_k^- = \sum_{i=0}^{2n} W_c^{[i]} \left( \chi_{k|k-1}^{[i]} - \hat{x}_k^- \right) \left( \chi_{k|k-1}^{[i]} - \hat{x}_k^- \right)^T + Q_k
$$
