# 参与贡献指南 (Contributing)

感谢你为 **Protocol Explorer** 贡献新的网络协议、故障分支或改进体验！

## 添加一个新协议

1. 在 `src/data/protocols/` 下新建 `<protocol>.ts`，实现 `ProtocolSpec` 接口（定义见 `src/types/protocol.ts`）。
2. 确保满足以下规范（Vitest 会自动校验）：
   - `curated: true`
   - 至少包含 1 个 `normal` 流程和 1 个 `fault` 流程
   - 每个 `fault` 流程必须包含 `troubleshooting` 排错卡与 `challenge` 挑战题
   - 每个步骤的 `rfc` 需标注 RFC / IEEE 标准与章节号
   - 每个 `PacketLayer` 内所有字段的 `bitOffset` / `bitLength` 不得重叠且不得超出 `headerBits`
3. 在 `src/data/protocols/index.ts` 中注册新协议。
4. （可选）在 `electron/main.cjs` 的 `QUICK_PROTOCOLS` 列表中添加菜单栏快捷入口。

## 提交前自检

```bash
npm run typecheck
npm test
npm run build
```

确保以上三条命令全部通过且无新增错误后再发起 Pull Request。
