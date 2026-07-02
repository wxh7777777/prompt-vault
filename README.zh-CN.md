# Prompt Vault for AI

Prompt Vault for AI 是一个轻量级 Microsoft Edge 浏览器扩展，用来保存常用 AI prompts 和传给 AI 的参考文件。它会在浏览器右侧边栏打开，让你的 prompt 库和文件素材一直贴在 ChatGPT、Claude、Gemini、Copilot 或其他 AI 网页旁边。

这个扩展基于 Manifest V3 构建，数据保存在浏览器本地，不需要服务器、账号或外部 API。

## 功能特性

- 保存、编辑、搜索、删除和复制常用 prompt。
- 使用简单的逗号分隔标签整理 prompt。
- 添加常见 AI 参考文件，例如 Markdown、纯文本、PDF、Word 文档、CSV、JSON、代码文件和日志。
- 文本类文件可以直接从侧边栏复制内容。
- PDF、Word 等二进制文件可以重新导出到本地，再上传给 AI 工具。
- 支持导入和导出 JSON 备份。
- prompt 保存在浏览器本地存储中，文件内容保存在 IndexedDB 中。

## 为什么做这个扩展

很多 AI 工作流都会反复用到同一批上下文：角色设定、审查指令、输出格式、项目说明、PDF 资料、规范文档、Markdown 草稿等。Prompt Vault 把这些材料放在浏览器侧边栏里，不用额外打开笔记软件，也不依赖云端数据库。

## 安装方式

当前项目是一个未打包的开发版扩展。

1. 下载或克隆这个仓库。
2. 打开 Microsoft Edge。
3. 访问 `edge://extensions/`。
4. 打开 `开发人员模式`。
5. 点击 `加载解压缩的扩展`。
6. 选择包含 `manifest.json` 的项目目录。
7. 点击浏览器工具栏里的 Prompt Vault 图标，扩展会从右侧边栏打开。

## 使用方式

- 点击 `New Prompt` 新增常用 prompt。
- 点击 `Add File` 保存后续 AI 对话中常用的文档或文本文件。
- 用搜索框按标题、标签、prompt 正文或文件名筛选内容。
- 点击 prompt 或文本文件上的 `Copy`，即可复制到剪贴板。
- 点击 `Export` 下载完整 JSON 备份。
- 点击 `Import` 恢复之前导出的备份。

## 隐私说明

Prompt Vault 不会把你的 prompts 或文件发送到任何外部服务。它使用：

- `chrome.storage.local` 保存 prompt 元数据和正文。
- IndexedDB 保存文件内容。
- `clipboardWrite` 仅在你点击复制按钮时写入剪贴板。
- `unlimitedStorage` 降低较大本地文件触发浏览器存储限制的概率。

你仍然需要自行判断哪些文件适合保存在浏览器配置中。

## 项目结构

```text
.
|-- manifest.json        # 扩展元数据和权限
|-- service_worker.js    # 让工具栏图标可以打开侧边栏
|-- sidepanel.html       # 侧边栏页面结构
|-- sidepanel.css        # 侧边栏样式
`-- sidepanel.js         # prompt/文件存储和界面交互逻辑
```

## 开发

项目没有构建步骤。直接编辑文件，然后在 `edge://extensions/` 中重新加载扩展即可。

可用的本地检查：

```powershell
node --check sidepanel.js
node --check service_worker.js
```

## 已知限制

- Word 和 PDF 文件会作为文件保存和导出，但目前不会解析其中正文用于复制。
- 数据只保存在安装扩展的浏览器配置中。
- 暂未实现多设备同步。
- 还没有打包发布到 Microsoft Edge Add-ons 商店。

## 后续想法

- 支持文件夹或集合。
- 支持 prompt 变量和模板。
- 可选云同步。
- 支持拖拽导入文件。
- 为 PDF 和 Word 文档提供更丰富的预览。

## 参与贡献

欢迎提交 issue 和 pull request。小而聚焦的改进最容易 review，例如 bug 修复、可访问性优化、浏览器兼容性修复或简单的工作流改进。
