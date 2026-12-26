# HAR Postcard · 分享网页性能瀑布图

[在线体验](https://anlan666.github.io/har-postcard/?lang=zh) · [English](README.md) · [示例 HAR](examples/demo.har)

页面右上角可切换中英文。文中的英文按钮名对应英文界面。

开发者工具中导出的 HAR 可能带有登录信息。把文件留在本机，只把重新生成的耗时图或 JSON 发给协作者。建议使用浏览器提供的脱敏导出，并在检查过的离线版本中处理敏感文件。

![示例瀑布图](media/waterfall.svg)

1. 下载并解压[源码](https://github.com/anlan666/har-postcard/archive/refs/heads/main.zip)，打开 `docs/index.html`。
2. 拖入 64 MiB 以内的 UTF-8 HAR。可按耗时、等待时间排序，或者只看 4xx 和 5xx。
3. 如有需要，勾选 **Round to 50 ms**，显示状态码大类并按 50 毫秒取整。检查导出预览后保存。

命令行需要 Node.js 20+，无需安装依赖。

```sh
node cli.js examples/demo.har --coarse > timing.svg
node cli.js examples/demo.har --json --errors > errors.json
node --test
```

SVG 最多展示当前排序的前 60 条，JSON 包含筛选后的全部条目。输出只含相对时间、阶段耗时、主机编号、资源分类、状态和行号。主机名、网址、请求头、Cookie 和正文均不写入。即使取整，时间模式也可能暴露业务特征，分享前仍需检查。TLS 耗时已经包含在连接阶段，缺失时间用灰色标注。请勿把真实 HAR 附在反馈中。

<!-- portable -->

## 打包为单个网页

在仓库根目录用 Node.js 20 或更新版本运行下面的命令。生成的 `har-postcard.html` 自带脚本、样式、图标和 MIT 许可证。可以复制到另一台机器离线使用，外部文档链接仍需要联网。

```sh
node scripts/standalone.js > har-postcard.html
node --test
```

<!-- related -->

## 相关工具

[用 Mask Repeat 批量遮挡问题截图中的重复信息](https://github.com/anlan666/mask-repeat) · [浏览全部十款工具](https://anlan666.github.io/anlan3422/?lang=zh)
