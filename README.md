# AFM Studio

浏览器端 AFM 表面形貌分析工具。打开 index.html，选择 Asylum IBW v5 高度图。首页使用合成示例，导入文件在浏览器本地处理。

支持一阶平面校正、粗糙度、颗粒检测、分水岭分区、二维与三维形貌、批量对比，以及 PNG、CSV、Word 和 ZIP 导出。

默认色阶为 ±190 pm。超过色阶的像素以端点颜色显示，仍参与统计。形貌分区不能单独证明结晶。Ra 和 Rq 使用整幅图计算，对应面参数 Sa 和 Sq。

## GitHub Pages

将本目录内容放在 main 分支根目录，在 Settings → Pages 中选择 Deploy from a branch，指定 main 和 / (root)。

## 第三方组件

zip.js 为 JSZip 3.10.1，许可见 LICENSE.txt。该文件仅适用于第三方组件。
