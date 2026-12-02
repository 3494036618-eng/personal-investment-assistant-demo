# 个人投资助手 · 体验版

复用原版 Demo 的 React 界面和四只关注标的。2026 年 7 月历史快照含 39 份个股简评、31 份盘后风险摘要，以及报告正文、来源、历史配置和执行记录。访客的关注列表及设置保存在当前浏览器。

此版本部署为静态 GitHub Pages 站点。报告使用固定的历史摘录，浏览和维护关注列表可以直接在页面完成。实时生成和自动盘后任务由单独运行的完整版提供。

```sh
npm ci
npm run dev
npm run build:pages
```

GitHub Pages 使用 `main` 分支的 `/docs` 目录。更新网页后重新构建，并提交源码和 `docs/` 中的发布产物。

`src/web/demo-snapshot.json` 是经过字段筛选的页面历史快照。维护者可以用 `node scripts/export-demo-snapshot.mjs <备份绝对路径>` 从原演示 SQLite 备份重新导出。导出脚本只读原库，仓库保存供界面使用的字段和公开引用链接。
