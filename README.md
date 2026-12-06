# Winc 插件开发文档

使用 [Hugo](https://gohugo.io/) 与 [Lotus Docs](https://lotusdocs.dev/) 主题构建的 Winc 插件开发文档站点。

## 本地预览

需要安装 Hugo（v0.170+ 需同时安装 [Dart Sass](https://sass-lang.com/dart-sass/)，例如 `brew install dart-sass`）与 Go：

```sh
hugo server
```

## 部署

推送到 `main` 分支或手动触发工作流后，`.github/workflows/pages.yml` 会通过 GitHub Actions 自动构建并部署到 GitHub Pages。
