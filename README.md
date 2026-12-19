# Protocol Explorer

> 交互式全流程网络协议学习与排错实验室（Electron + React + TypeScript + Vite · 支持 macOS 菜单栏常驻）

[![CI](https://github.com/maxiaoleking/protocol-explorer/actions/workflows/ci.yml/badge.svg)](https://github.com/maxiaoleking/protocol-explorer/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Electron](https://img.shields.io/badge/Electron-36-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

Protocol Explorer 是一个面向网络工程师、后端开发者与学习者的桌面端交互工具。它把 **RFC 标准流程、典型故障分支、动态网络拓扑、交互时序图、四位一体报文检查器（封装栈 / Hex-Bit 位视图 / 实时改包实验 / 异常 Diff）与排错挑战模式** 融为一体，并内置 **115 个真实抓包回放场景**。

---

## 核心特性

- **15 个 RFC 校验核心精讲协议（覆盖 L2–L7 与路由）**
  - 每个协议包含：正常流程、典型故障分支、每步「这一步在干什么 / 为什么 / RFC 依据」、节点状态机演进徽章。
- **精美的交互动画与具象矢量设备图标**
  - 定制 10 类矢量设备图标：`PC`、`Phone`、`Switch`、`Router`、`Firewall`、`DNS`、`Server`、`Load Balancer`、`AP`、`Cloud`。
  - 多段路径数据包飞行动画、L2 广播泛洪副本动画（如 ARP Request）、丢包爆裂 `DROP` 动画、链路状态（Up / Down / Blocked / Degraded / Encrypted）与深色/浅色高对比主题切换。
- **四位一体报文交互模式**
  1. **协议栈封装视图**：OSI 分层色块与字段详解。
  2. **Hex / Bit 位级视图**：字节与字段双向 Hover 联动高亮 + 8-bit 二进制展开。
  3. **交互改包实验**：可编辑 TTL / TCP Flags / 窗口大小 / 端口 / RD / Target IP 等字段，实时触发协议栈反应与排查命令。
  4. **异常 Diff 对比**：正常期望值 vs 当前异常值逐字段对照。
- **排错手册与交互挑战模式**
  - 每个故障分支内置：故障现象 → 抓包特征 → 根因分析 → Wireshark 过滤器 → CLI 排查命令 → 修复方案。
  - 可一键开启「排错挑战模式」（隐藏根因，引导通过时序图与关键帧定位问题）。
- **115 个真实抓包回放库**
  - 集成真实 tshark 解析的抓包场景，支持关键字搜索与逐帧回放。
- **macOS 菜单栏（Tray）常驻**
  - 支持点击菜单栏图标显示/隐藏窗口、关闭窗口自动隐藏到菜单栏常驻、右键快速跳转 15 个核心协议、登录自启开关与单实例锁。
- **数据驱动 + 自动化校验**
  - 严格 TypeScript Schema 定义字段 `bitOffset` / `bitLength` / `enum` / RFC 引用，由 **Vitest** 自动校验 33 项测试（位偏移无重叠、不越界、wire bytes 合成、RFC 1071 校验和）。

---

## 已收录核心协议矩阵

| 层级 | 协议 | 标准依据 | 故障分支 / 排错演练 |
|---|---|---|---|
| **L2 链路层** | ARP | RFC 826 / 5227 | ARP 欺骗 / IP 冲突、目标离线超时 |
| **L2 链路层** | VLAN / STP | IEEE 802.1Q / 802.1w | BPDU 被过滤引发广播风暴环路 |
| **L2 链路层** | LACP | IEEE 802.1AX | Passive-Passive 协商失败 |
| **L3 网络层** | ICMPv4 | RFC 792 / 1191 | MTU 黑洞（DF=1 Fragmentation Needed） |
| **L3 网络层** | IPv6 / NDP | RFC 8200 / 4861 | 防火墙误禁 ICMPv6 导致 IPv6 黑洞 |
| **L3 网络层** | NAT / PAT | RFC 3022 / 5382 | NAT 会话表老化导致长连接断流 |
| **L4 传输层** | TCP | RFC 9293 / 6298 | SYN 丢包指数退避重传、端口未监听秒回 RST |
| **L4 传输层** | UDP | RFC 768 | 端口未监听 ICMP Type 3 Code 3 |
| **L7 应用与安全** | DNS | RFC 1035 / 1123 | NXDOMAIN、TC=1 截断回退 TCP/53 |
| **L7 应用与安全** | DHCP | RFC 2131 | DHCP Snooping 未信任端口丢弃 Offer |
| **L7 应用与安全** | TLS 1.3 & HTTPS | RFC 8446 / 9112 | 证书过期 Fatal Alert 45 |
| **L7 应用与安全** | IPsec (IKEv2+ESP) | RFC 7296 / 4303 | `NO_PROPOSAL_CHOSEN` (Notify 14) |
| **路由与高可用** | OSPF | RFC 2328 | 接口 MTU 不匹配卡死 ExStart |
| **路由与高可用** | BGP-4 | RFC 4271 | Bad Peer AS (`NOTIFICATION 2/2`) |
| **路由与高可用** | VRRP | RFC 5798 | 心跳阻断双主脑裂 (Split-Brain) |

---

## 快速开始

### 环境要求
- Node.js >= 20
- macOS（菜单栏常驻特性针对 macOS 优化，Windows / Linux 可运行 Web 预览或桌面窗口）

### 安装与运行

```bash
git clone https://github.com/maxiaoleking/protocol-explorer.git
cd protocol-explorer
npm install

# 运行类型检查与自动化协议校验测试
npm run typecheck
npm test

# 浏览器开发预览
npm run dev

# 构建并打包 macOS .app
npm run electron:build
```

> 若 npm 默认跳过了 Electron 的 `postinstall` 脚本导致 `electron:dev` 提示二进制缺失，可执行：
> ```bash
> rm -rf node_modules/electron/dist && node node_modules/electron/install.js
> ```

---

## 快捷键

| 快捷键 | 功能 |
|---|---|
| `Space` | 播放 / 暂停当前动画 |
| `←` / `→` | 切换上一步 / 下一步 |
| `Cmd + Q` | 彻底退出桌面应用（点击红点默认隐藏至菜单栏） |

---

## 项目结构

```text
protocol-explorer/
├── build/                    # 应用图标 (icon.png)
├── electron/                 # Electron 主进程、Preload 与菜单栏模板图标
│   ├── main.cjs              # 窗口生命周期、Tray 菜单栏常驻、快速跳转 IPC
│   ├── preload.cjs           # 安全 contextBridge
│   ├── trayTemplate.png      # 菜单栏 1x 模板图标
│   └── trayTemplate@2x.png   # 菜单栏 2x Retina 模板图标
├── scripts/
│   └── migrate-legacy.mjs    # 可选：从旧版 captures.js 迁移抓包数据
├── src/
│   ├── __tests__/            # Vitest 自动化 RFC/Schema/Checksum 测试
│   ├── components/           # DeviceIcons / TopologyScene / SequenceDiagram / PacketInspector / TroubleshootingPanel
│   ├── data/
│   │   ├── protocols/        # 15 个核心协议数据定义（数据驱动）
│   │   └── legacyCaptures.json # 115 个真实抓包场景
│   ├── engine/               # bytes.ts (Hex/Checksum) & validator.ts (Schema 校验)
│   ├── styles/app.css        # 深浅色自适应主题样式
│   ├── types/protocol.ts     # 严格 TypeScript Schema
│   └── App.tsx
└── .github/                  # CI 工作流与 Issue 模板
```

---

## 参与贡献

欢迎提交新的协议场景、故障分支或真实报文 `rawHex` 样例！详见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 开源协议

基于 [MIT License](LICENSE) 开源。
