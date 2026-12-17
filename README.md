# 形色设计词典 1.0.1

**把“弹窗出来得太硬了”变成能预览、能调整、能交给 AI 实现的设计要求。**

说不出效果的名字时，可以先说说哪里不对。形色把 92 个设计术语做成了一本可以操作的离线词典。你可以看到效果、比较差别，再把选好的参数和验收标准交给 AI。

- **在线预览**：[https://starscg.github.io/xingse-design-vocabulary/](https://starscg.github.io/xingse-design-vocabulary/)
- **Releases 下载**：[v1.0.1 发布页](https://github.com/StarsCG/xingse-design-vocabulary/releases/tag/v1.0.1)（含单页离线 HTML、完整 Agent Skill 包与 SHA-256 校验和）

## 先试一个弹窗

1. 打开词典，搜索“弹簧动画”，选第 22 项。
2. 点击重播，看看窗口停下来之前有没有回弹。
3. 把阻尼比从 0.7 调到 1，保持固有频率 2.5 Hz，再重播一次。
4. 如果喜欢第二种手感，点“复制需求”，粘贴给 AI。

同一句“别弹得太夸张”，有人想要轻微回弹，有人希望完全不越过终点。亲手试一次，就能把差别说清楚。

## 还能用它做什么

- **找效果**　输入中文、英文、俗称或日常描述，例如“页面太挤了”“按钮按下去没什么感觉”。
- **比效果**　并排观察毛玻璃和液态玻璃，或对比弹簧动画和缓动。动态示例可以播放、暂停和重播。
- **试交互**　亲手打开侧边抽屉、拖动控件，或用小样体验游戏里的起跳时机。
- **留方案**　收藏喜欢的效果，按作用对象组合，导出带参数、限制和验收标准的 Markdown 规范。部分效果支持直接复制 CSS。
- **交给 AI**　配套 Skill 让智能体按需查词。它能给出设计参数和检查方法，也能保留“不要毛玻璃”“不要越过终点”等限制。

内容覆盖视觉风格、光影与质感、动画与转场、鼠标交互、滚动效果、文字与排版、页面布局、操作体验与游戏手感、基础规范与可访问性。

## 怎么选下载文件

| 想怎么用 | 下载哪个文件 | 第一步 |
| --- | --- | --- |
| 自己浏览或分享给朋友 | [形色设计词典.html (xingse-design-vocabulary-1.0.1.html)](https://github.com/StarsCG/xingse-design-vocabulary/releases/download/v1.0.1/xingse-design-vocabulary-1.0.1.html) | 保存到本地，用浏览器打开 |
| 让智能体也能查词、打开演示 | [完整 Skill 包 (xingse-design-vocabulary-1.0.1.zip)](https://github.com/StarsCG/xingse-design-vocabulary/releases/download/v1.0.1/xingse-design-vocabulary-1.0.1.zip) | 完整解压，查看 `design-vocabulary` 文件夹里的 `README.md` |

完整包已经包含同一份网页，选一个下载即可。下载校验值见 [SHA256SUMS.txt](https://github.com/StarsCG/xingse-design-vocabulary/releases/download/v1.0.1/SHA256SUMS.txt)。网页无需安装、注册或启动服务器。

## 怎样让智能体打开词典

在支持本地 Skill 和命令执行的客户端中，导入本仓库的 [`skills/design-vocabulary/`](skills/design-vocabulary/) 目录（或解压 Release 中的完整 Skill 包，确保 `SKILL.md` 位于第一层）并启用。运行脚本需要 Node.js，建议使用 22 或更新版本。

安装后，可以直接说出下面任意一句。

> 打开设计词典。

> 让我看看毛玻璃效果。

> 打开第 22 项弹簧动画。

也可以直接问：“给弹窗一点弹性，但不要越过终点，应该怎么调？”智能体可以在本地查询参数，不需要打开网页。复杂需求仍需结合实际界面判断，最终效果应在作品中验证。

如果客户端无法打开本地浏览器，直接双击包内 `viewer` 文件夹的 HTML 文件。手动解压不会自动启动浏览器。

## 本地使用说明

网页浏览和词条检索可离线进行。主动点开参考资料会访问外部网站。收藏、组合和参数保存在当前浏览器中，重要方案建议另存。智能体不会自动同步网页中的选择，想让它沿用当前参数时，请复制需求或导出的规范。

使用智能体时，模型服务、联网方式和费用取决于你选择的客户端。词典本身无需额外的付费 API。

## 仓库结构

```text
.
├── docs/
│   └── index.html                  # GitHub Pages 在线预览页（与离线单页同字节）
├── skills/
│   └── design-vocabulary/          # 标准 Agent Skill 目录（含 SKILL.md、scripts、references、viewer）
├── LICENSE                         # MIT License
└── README.md
```

## 致谢与许可

- 词条灵感源自 [@RhymeTheDev](https://x.com/RhymeTheDev) 的 *85 Design Terms for Vibe Coding*，以及小黑盒社区中文整理贴（[原帖](https://www.xiaoheihe.cn/app/bbs/link/6c2472f2ca32)）与 [teapawt.net/afabriciius](https://www.teapawt.net/afabriciius) 的启发。
- 本项目基于此独立重构并扩展至 92 个词条，所有离线交互演示、矢量图形、参数调节器、CSS/Markdown 导出与本地检索编译脚本均为原创实现。
- 本项目以 [MIT License](LICENSE) 开源。
