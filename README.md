# SUE · SJTU

面向上海交通大学师生的非官方学习工作台。把今日课程、近期待办、校园邮箱和项目对话放在同一页。支持 Canvas、课堂回放、课表和水源社区。各项校园功能需要对应的访问权限。

## 开发预览

本仓库仅发布源码。建议在 Apple Silicon Mac 使用 Node.js 24.24 和 pnpm 12.29。运行 `pnpm install --frozen-lockfile`，再运行 `pnpm dev`。使用 `pnpm typecheck` 和 `pnpm build:bundle` 验证类型和构建。未随源代码分发第三方预编译工具，搜索、远端辅助与完整安装包需另行准备上游 vendor 依赖。暂未验证 Windows。

可在模型中心配置自行获准使用的模型服务。没有随附账号、密钥或个人订阅转接功能。请先阅读[使用条款](docs/terms.md)和[隐私说明](docs/privacy.md)。应用具备本机文件与命令执行能力，勿向模型提交无权分享的资料。

## 来源与许可

基于 [Chang-Yo/Dela v3.5.1](https://github.com/Chang-Yo/Dela/tree/v3.5.1)。感谢 Chang-Yo 和所有 Dela 贡献者，原作者保留版权。非学校或 Dela 官方发行版。2026-12-22 由 husuxin 修改，新增首页仪表盘，调整界面、登录弹窗、品牌与隐私说明，停用上游更新、统计和反馈上传。CHANGELOG.md 记录上游历史。

按 [GPL-3.0-or-later](LICENSE) 发布，不提供担保。第三方声明见 [LICENSES](LICENSES)。
