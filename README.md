# 橘皮不断

一个手机优先的轻量浏览器小游戏：按住橘子向下拖，尽可能完整地剥下一整条橘子皮。

## 玩法

- 点「开始新一局」，按住橘子顶部亮点，沿着本局生成的弯曲虚线向下滑。
- 路线每局随机；转弯偏离、拉得太快、往回滑或中途松手都会让橘皮断开。
- 每颗橘子的可剥长度也会变化。失败或成功后都能生成成绩图；个人最长成绩保存在当前浏览器的 `localStorage` 中。

## 本地试玩

直接用浏览器打开 `index.html` 即可，不需要安装依赖或运行构建命令。

## GitHub Pages

工作流位于 `.github/workflows/deploy.yml`。首次运行会自动启用 GitHub Pages，之后推送 `main` 分支即可自动部署。如果仓库策略阻止工作流启用 Pages，在仓库 **Settings → Pages → Build and deployment** 中将 **Source** 设为 **GitHub Actions** 后重试。
