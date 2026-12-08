# 橘皮不断

一个手机优先的轻量浏览器小游戏：按住橘子向下拖，尽可能完整地剥下一整条橘子皮。

## 玩法

- 点「开始剥橘子」，再按住橘子向下拖动。
- 放慢速度并保持方向稳定；太快、偏移过多或中途松手都会让橘皮断开。
- 完成后可生成并分享成绩图。个人最长成绩保存在当前浏览器的 `localStorage` 中。

## 本地试玩

直接用浏览器打开 `index.html` 即可，不需要安装依赖或运行构建命令。

## GitHub Pages

工作流位于 `.github/workflows/deploy.yml`。在仓库 **Settings → Pages → Build and deployment** 中将 **Source** 设为 **GitHub Actions**。之后推送 `main` 分支即可自动部署。
