## MLP 算法与神经网络

多层感知机（Multilayer Perceptron, MLP）是最基础的前馈人工神经网络（Feedforward Neural Network），由输入层、一个或多个隐藏层以及输出层构成。

---

### 1. 正向推理 (Forward Propagation)

#### 1.1 数学公式推导

假设第 $i$ 层包含 $n$ 个神经元，输入数据向量为 $X_i$，权重矩阵为 $W_i$，偏置向量为 $B_i$。

对于第 $i$ 层的未激活输出向量 $Z_i$（线性加权和）：
$$
Z_i = X_i W_i + B_i
$$

若写为标量形式，第 $i$ 层第 $j$ 个神经元的净输入：
$$
z_{i,j} = \sum_{k=1}^{n} x_{i,k} w_{k,j} + b_j
$$

经非线性激活函数 $\text{act}(\cdot)$ 映射后，得到下一层的输入数据 $X_{i+1}$：
$$
X_{i+1} = \text{act}(Z_i) = \text{act}(X_i W_i + B_i)
$$

用矩阵形式展开：
$$
X_i = \begin{pmatrix} x_1 & x_2 & \dots & x_n \end{pmatrix}
$$

$$
W_i = \begin{pmatrix} 
w_{1,1} & w_{1,2} & \dots & w_{1,m} \\ 
w_{2,1} & w_{2,2} & \dots & w_{2,m} \\ 
\vdots & \vdots & \ddots & \vdots \\ 
w_{n,1} & w_{n,2} & \dots & w_{n,m} 
\end{pmatrix}, \quad
B_i = \begin{pmatrix} b_1 & b_2 & \dots & b_m \end{pmatrix}
$$

#### 1.2 C# 代码实现

```csharp
using MathNet.Numerics.LinearAlgebra.Double;

public class NeuralLayer
{
    public DenseMatrix Weight { get; set; }
    public DenseMatrix Bias { get; set; }
}

public class MultilayerPerceptron
{
    public List<NeuralLayer> Layers { get; set; } = new();

    public DenseMatrix Forward(DenseMatrix input)
    {
        DenseMatrix res = input;
        for (int i = 0; i < Layers.Count; i++) 
        {
            res = (DenseMatrix)(res * Layers[i].Weight);
            res.Add(Layers[i].Bias, res);
            ActivateInPlace(ref res);
        }
        return res;
    }

    private void ActivateInPlace(ref DenseMatrix m)
    {
        // 激活函数实现，例如 ReLU 或 Sigmoid
    }
}
```

---

### 2. 反向传播 (Back Propagation)

#### 2.1 链式法则求导推导

设输出层预测值为 $\hat{y}$，真实目标值为 $y$，损失函数标量为 $\mathcal{L} = \text{Loss}(\hat{y}, y)$。

定义输出层误差敏感度（Error Term）为损失对未激活输入的偏导：
$$
\delta_{out} = \frac{\partial \mathcal{L}}{\partial Z_{out}} = \frac{\partial \mathcal{L}}{\partial \hat{y}} \odot \text{act}'(Z_{out})
$$

根据多变量微积分的链式法则，上一隐藏层的误差敏感度可通过当前层反向回传：
$$
\delta_{l-1} = (\delta_l \cdot W_l^T) \odot \text{act}'(Z_{l-1})
$$

计算损失函数对权重矩阵 $W_l$ 的梯度：
$$
\frac{\partial \mathcal{L}}{\partial W_l} = X_{l-1}^T \cdot \delta_l
$$

计算损失函数对偏置向量 $B_l$ 的梯度：
$$
\frac{\partial \mathcal{L}}{\partial B_l} = \sum_{\text{samples}} \delta_l
$$

根据梯度下降（SGD）准则，以学习率 $\eta$ 更新网络参数：
$$
W_l \leftarrow W_l - \eta \frac{\partial \mathcal{L}}{\partial W_l}
$$
$$
B_l \leftarrow B_l - \eta \frac{\partial \mathcal{L}}{\partial B_l}
$$

#### 2.2 C# 反向传播核心

```csharp
using MathNet.Numerics.LinearAlgebra.Double;

public class LayerState
{
    public DenseMatrix Error;               // 误差项 delta
    public DenseMatrix LayerData_NotAct;    // 未激活数据 Z = X * W + B
    public DenseMatrix LayerData;           // 激活后数据 A = act(Z)
    public DenseMatrix Weight;
    public DenseMatrix Bias;
}

public void Backpropagate(List<LayerState> layers, DenseMatrix input, DenseMatrix target, double lr)
{
    int last = layers.Count - 1;

    // 1. 输出层误差
    DenseMatrix lossGrad = ComputeLossDerivative(layers[last].LayerData, target);
    DenseMatrix actGrad = DerivActivation(layers[last].LayerData_NotAct);
    layers[last].Error = (DenseMatrix)lossGrad.PointwiseMultiply(actGrad);

    // 2. 隐藏层误差反向传递
    for (int i = last; i > 0; i--)
    {
        DenseMatrix wt = (DenseMatrix)layers[i].Weight.Transpose();
        DenseMatrix na = DerivActivation(layers[i - 1].LayerData_NotAct);
        layers[i - 1].Error = (DenseMatrix)(layers[i].Error * wt).PointwiseMultiply(na);

        // 更新当前层权重与偏置
        DenseMatrix xt = (DenseMatrix)layers[i - 1].LayerData.Transpose();
        DenseMatrix gradW = (DenseMatrix)(xt * layers[i].Error);
        layers[i].Weight = (DenseMatrix)(layers[i].Weight - gradW.Multiply(lr));
        layers[i].Bias = (DenseMatrix)(layers[i].Bias - layers[i].Error.Multiply(lr));
    }

    // 3. 第一层权重更新
    DenseMatrix inputT = (DenseMatrix)input.Transpose();
    DenseMatrix gradW0 = (DenseMatrix)(inputT * layers[0].Error);
    layers[0].Weight = (DenseMatrix)(layers[0].Weight - gradW0.Multiply(lr));
    layers[0].Bias = (DenseMatrix)(layers[0].Bias - layers[0].Error.Multiply(lr));
}
```

---

### 3. 常用激活函数与导数

#### 3.1 ReLU (Rectified Linear Unit)

函数表达式：
$$
f(x) = \begin{cases} x, & x > 0 \\ 0, & x \le 0 \end{cases}
$$

导数：
$$
f'(x) = \begin{cases} 1, & x > 0 \\ 0, & x \le 0 \end{cases}
$$

#### 3.2 Leaky ReLU

解决神经元“死亡”问题，在负半轴引入微小斜率 $\alpha$（通常取 0.01）：
$$
f(x) = \begin{cases} x, & x > 0 \\ \alpha x, & x \le 0 \end{cases}
$$

导数：
$$
f'(x) = \begin{cases} 1, & x > 0 \\ \alpha, & x \le 0 \end{cases}
$$

#### 3.3 GELU (Gaussian Error Linear Unit)

现代 Transformer 与主流模型首选激活函数：
$$
\text{GELU}(x) = x \Phi(x) \approx 0.5x \left(1 + \tanh\left(\sqrt{\frac{2}{\pi}} (x + 0.044715 x^3)\right)\right)
$$

---

### 4. 损失函数 (Loss Functions)

设预测值为 $\hat{y}$，目标真实值为 $y$：

#### 4.1 MSE (均方误差)
适用于连续值回归任务：
$$
\mathcal{L}_{\text{MSE}} = \frac{1}{n} \sum_{i=1}^{n} (y_i - \hat{y}_i)^2, \quad \frac{\partial \mathcal{L}}{\partial \hat{y}_i} = -\frac{2}{n}(y_i - \hat{y}_i)
$$

#### 4.2 MAE (平均绝对误差)
对离群异常值鲁棒性更强：
$$
\mathcal{L}_{\text{MAE}} = \frac{1}{n} \sum_{i=1}^{n} |y_i - \hat{y}_i|, \quad \frac{\partial \mathcal{L}}{\partial \hat{y}_i} = \frac{1}{n} \text{sgn}(\hat{y}_i - y_i)
$$

#### 4.3 Smooth L1 Loss (Huber Loss)
结合 MSE 平滑可导与 MAE 抗异常值特性：
$$
\mathcal{L}_{\delta}(e) = \begin{cases} 
0.5 e^2, & |e| \le \delta \\ 
\delta |e| - 0.5 \delta^2, & |e| > \delta 
\end{cases}
$$
其中误差 $e = y - \hat{y}$。

---

### 5. 动态学习率调度

#### 余弦退火 (Cosine Annealing)

学习率随训练轮次按余弦函数平滑衰减，有助于模型跳出局部尖锐极小值：
$$
\eta_t = \eta_{\min} + \frac{1}{2}(\eta_{\max} - \eta_{\min}) \left( 1 + \cos\left( \frac{T_{\text{cur}}}{T_{\max}} \pi \right) \right)
$$

其中：
- $\eta_{\max}$ 为初始最大学习率
- $\eta_{\min}$ 为终止退火最小学习率
- $T_{\text{cur}}$ 为当前 Epoch 计数
- $T_{\max}$ 为半周期总步数
