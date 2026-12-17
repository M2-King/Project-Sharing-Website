# Sample App

这是一个**模板应用**。它的作用是让你看到应用页面每个部分在真实内容下的样子，并复制需要的部分。这里没有真正的下载文件。

## 应用文件夹里有什么

| 文件 | 用途 |
|---|---|
| `app.json` | 名称、简介、平台、状态，以及每个版本和对应的文件 |
| `icon.png` | 1024 × 1024 的应用图标，网站会自动加圆角 |
| `README.md` | 这段概览。中文请写在 `README.zh.md` |
| `INSTALL.md` | 安装步骤，每个平台一个 `## 平台` 小节 |
| `CHANGELOG.md` | 每个版本一个 `## 1.2.0 — 2026-10-03` 小节 |
| `screenshots/` | PNG 或 JPG 文件，按文件名顺序显示 |

## 应用的外观

每个应用都会自动得到自己的配色和背景：颜色取自 `icon.png`，背景根据文件夹名称挑选。想自己指定，可以在
`app.json` 里加上（全部可选）：

```json
"accent": "#FF7A59",
"theme": { "accent2": "#FFC857", "mood": "waves", "title": "script" }
```

`mood` 可选 `glow`、`grid`、`waves`、`stars`、`rings`；`title` 可选 `condensed`、`script`、`heavy`。
网站上的 `/themes` 页面展示了所有效果。

## 写作小提示

- 第一段要短：这是大家最先读到的内容。
- 需要点击的东西用**粗体**，比如 **安装** 或 **仍要运行**。
- 代码和命令会自动带上复制按钮：

```powershell
Get-FileHash .\SampleSetup-2.0.0-beta.2-x64.exe -Algorithm SHA256
```

> 同一个应用的截图尺寸最好统一，比如桌面端都用 2560 × 1600，iPhone 都用 1179 × 2556。
