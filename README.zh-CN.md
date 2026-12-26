# HAR Postcard · 分享网页性能瀑布图

[在线体验](https://anlan666.github.io/har-postcard/) · [English](README.md) · [示例 HAR](examples/demo.har)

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
