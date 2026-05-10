# TFTP 固件传输客户端

桌面 TFTP 客户端，用于向下位机（嵌入式设备）传输固件。基于 Electron + React + TypeScript 构建。

## 功能

- **固件上传** — 通过 TFTP WRQ 将固件发送到嵌入式设备
- **固件下载** — 通过 TFTP RRQ 从设备读取固件
- **设备配置管理** — 保存多个设备的连接配置（IP、端口、块大小等）
- **传输进度** — 实时显示进度、速度、块计数、传输日志
- **超时重传** — 指数退避策略，保障传输可靠性
- **选项协商** — 支持 RFC 2347/2348（blksize、timeout、tsize）

## 技术栈

| 层 | 技术 |
|---|---|
| 框架 | Electron 28 |
| 前端 | React 18 + TypeScript |
| 构建 | electron-vite + Vite |
| 样式 | Tailwind CSS（暗色主题） |
| 状态管理 | Zustand |
| 持久化 | electron-store |
| 打包 | electron-builder（NSIS） |
| TFTP | Node.js dgram（UDP），自实现协议栈 |

## 开发

```bash
# 安装依赖
npm install

# 启动开发模式（热重载）
npm run dev

# 构建生产版本
npm run build

# 预览生产版本
npm run preview
```

> 如果系统设置了 `ELECTRON_RUN_AS_NODE` 环境变量，npm scripts 会自动取消该变量。

## 打包

```bash
# Windows（NSIS 安装包）
npm run build:win

# macOS（DMG）
npm run build:mac

# Linux（AppImage）
npm run build:linux
```

构建产物在 `release/` 目录。

## 使用说明

### 1. 添加设备配置

点击侧边栏 **+** 按钮，填写：

- **设备名称** — 便于识别的名称，如"生产环境交换机"
- **IP 地址** — 下位机的 IP 地址
- **端口** — TFTP 服务端口（默认 69）
- **块大小** — 建议 512（兼容性好）或 1468（以太网优化）
- **超时** — 每块数据等待 ACK 的超时时间（默认 3000ms）
- **最大重试** — 超时后的重试次数（默认 5 次）

### 2. 上传固件

1. 在侧边栏选择目标设备
2. 点击左侧「上传固件」标签
3. 点击虚线框选择本地固件文件
4. 调整传输参数（可选）
5. 点击「开始上传」

### 3. 下载固件

1. 在侧边栏选择目标设备
2. 点击左侧「下载固件」标签
3. 输入远程文件名
4. 选择本地保存路径
5. 点击「开始下载」

## TFTP 协议说明

本客户端实现标准 TFTP 协议（RFC 1350），并支持以下扩展：

- **RFC 2347** — 选项协商（OACK）
- **RFC 2348** — 块大小协商（blksize）

### 支持的操作码

| 操作码 | 名称 | 说明 |
|--------|------|------|
| 1 | RRQ | 读请求（下载） |
| 2 | WRQ | 写请求（上传） |
| 3 | DATA | 数据块 |
| 4 | ACK | 确认 |
| 5 | ERROR | 错误 |
| 6 | OACK | 选项确认 |

### 注意事项

- TFTP 基于 UDP，无连接、无认证机制
- 标准 TFTP 不支持目录列表和断点续传
- 传输大文件时块号会从 65535 绕回（sorcerer's apprentice syndrome 已处理）
- 建议在稳定局域网环境中使用

## 测试

推荐使用 [tftpd64](https://pjo2.github.io/tftpd64/) 作为测试服务器：

1. 启动 tftpd64，设置 TFTP 根目录和端口
2. 在客户端添加设备配置（host: `127.0.0.1`, port: `69`）
3. 测试上传/下载功能
4. 可拔掉网线模拟网络中断，验证超时重传和错误提示

## 项目结构

```
├── electron/                     # 主进程
│   ├── main.ts                   # Electron 入口
│   ├── preload.ts                # contextBridge API
│   ├── ipc/                      # IPC handlers
│   ├── tftp/                     # TFTP 协议实现
│   │   ├── constants.ts          # 常量定义
│   │   ├── types.ts              # 类型定义
│   │   ├── packets.ts            # 数据包编解码
│   │   └── client.ts             # TFTP 客户端状态机
│   └── store/                    # 持久化存储
├── src/                          # 渲染进程（React）
│   ├── App.tsx                   # 根组件
│   ├── components/
│   │   ├── layout/               # 布局组件
│   │   ├── upload/               # 上传页面
│   │   ├── download/             # 下载页面
│   │   ├── transfer/             # 传输页面
│   │   └── profiles/             # 配置管理
│   ├── store/                    # Zustand 状态
│   └── hooks/                    # React hooks
└── resources/                    # 静态资源（图标等）
```
