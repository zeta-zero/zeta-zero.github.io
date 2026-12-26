// 博客系列 UI 配置 — 将 series type 映射为博物馆展厅的展示信息
// 实际博客数据 (title/slug/modtime) 从 TOML 文件动态加载
export const blogcfg = Object.freeze({
  techs:     { hall: '昆虫馆', desc: '各种技术知识的标本收集', icon: 'techs' },
  zrtp:      { hall: '档案室', desc: '运行时语言报告存档', icon: 'others' },
  embedded:  { hall: '机械坊', desc: 'MCU 底层外设驱动、总线协议与硬件电路实践', icon: 'embedded' },
  algorithm: { hall: '星象馆', desc: '神经网络、滤波算法与数学公式的美妙推导', icon: 'algorithm' },
  ble:       { hall: '深海馆', desc: '潜入低功耗蓝牙与 Mesh 协议栈的深水区', icon: 'ble' },
  rtos:      { hall: '化石翼', desc: '从寄存器到操作系统的演进与任务调度器探索', icon: 'rtos' },
  network:   { hall: '通信塔', desc: 'Socket 网络编程、密码学安全与数据持久化', icon: 'network' },
  tools:     { hall: '罗盘室', desc: '交叉编译工具链、开发工作流与编程语言规则', icon: 'tools' },
  others:    { hall: '艺术馆', desc: '全栈技能树、实战项目履历与开发随笔', icon: 'others' },
});
