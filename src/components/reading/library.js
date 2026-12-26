import { blogArticles, blogSeries } from '../../data/islandData.js'

// Posts ship with the lazy blog route. Search runs locally, including offline.
const sources = import.meta.glob('../../blogs/**/blog.md', { as: 'raw', eager: true })

const headings = {
  rtos: 'RTOS',
  techs: '技术笔记',
  ble: '蓝牙',
  zrtp: '运行时语言',
  others: '综合',
}

// A topic page and the reader's previous/next links share one reading order.
const guides = {
  ble: {
    BLESourceIndex: '从 13 字节的广播中找出服务 UUID 和设备名称，顺着编号查规范。',
    BLE: '跟踪键盘按下和松开时的两次通知，核对 MTU、CCCD 和报告格式。',
    CShareBLEapi: '用 WPF 读开发板电量，处理扫描、通知、取消和资源释放。',
    BLETechology: '区分 PB-ADV 和 PB-GATT，从最后一条成功消息定位配网故障。',
    BLEMesh1: '把四字节的开灯指令逐层封装，算出什么时候需要分段。',
  },
  techs: {
    BtnManager: '用两路模拟按键复现抖动，按毫秒核对单键和组合键事件。',
    Electronic: '从一个 5 V 电路算出静态工作点，再看开关管的导通条件。',
    stm32Debug: '验证掉电后数据是否保留，在异常栈里找到出错的位置。',
    USB: '拆解一条 GET_DESCRIPTOR，按端点 0 的最后一次成功请求排错。',
    NRF52Des: '对照芯片和 SoftDevice 版本划分存储区，逐项测量通知速率。',
    AC5ToAC6: '核对预定义宏和编译参数，找出老工程为什么走进 GCC 分支。',
    'GCC Compiler': '从编译一个源文件到链接固件，核对浮点选项和产物格式。',
    LuaInMcu: '让脚本调用 C 函数转换采样值，分开处理加载错误与运行错误。',
    FilteringAlgorithm: '用编码器的速度估计位移，手算一帧，再用 C 程序对答案。',
    NeuralNetworkAlgorithm: '对照 C# 代码推导多层感知机的前向计算和反向传播，再比较激活函数与损失函数。',
    Tensorflow_Net: '先确认标签和输出形状，再用三条经验验证 DQN 的训练目标。',
    Net: '对照 TCP 字节流与 UDP 数据报，理清 HTTP 请求和 MQTT 订阅。',
    EDEcrypt: '辨认公钥编码，用两组独立的 C# 自测核对派生结果和认证码。',
    DataBase: '给温度采集程序建表、分配读写权限，做一次能回滚的试写。',
    Command: '从 WSL 发行版到 Docker 测试页，逐步核对本机开发环境。',
    GithubCommand: '保留未提交的修改，判断冲突来源，安全查看旧版本。',
  },
}

export function seriesPosts(id) {
  const list = posts.filter(post => post.series === id)
  if (!guides[id]) return list.reverse()
  return list.sort((a, b) => a.order - b.order)
}

export const sections = blogSeries.map(series => ({
  ...series,
  label: headings[series.id] || series.name,
  count: blogArticles.filter(item => item.series === series.id).length,
})).sort((a, b) => b.count - a.count)

// The repository predates the metadata files. Keep old posts readable without YAML headers.
export const posts = blogArticles.map(article => {
  const key = '../../blogs/' + article.slug + '/blog.md'
  const source = (sources[key] || '').replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, '').trim()
  const date = article.modtime?.slice(0, 10).replaceAll('/', '-') || ''
  const section = sections.find(item => item.id === article.series)
  const label = section?.label || article.series
  const guide = guides[article.series] || {}
  const keyName = article.slug.split('/').pop()
  const summary = guide[keyName]
  const order = summary ? Object.keys(guide).indexOf(keyName) : Infinity
  const searchable = [article.title, label, section?.name, summary, source].join('\n').toLowerCase()
  return { ...article, source, label, date, searchable, summary, order }
}).sort((a, b) => b.date.localeCompare(a.date))
