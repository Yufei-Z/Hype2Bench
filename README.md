# Hype2Bench

[English](#english) · [简体中文](#简体中文) · [GIF](docs/hype2bench.gif) · [Screenshot / 静态截图](docs/workbench.png)

**Saw a great AI demo? Give every model the same challenge.**<br>
**刷到神级 Demo？让其他模型也来交卷。**

![A sample post becomes a task and a 100-point rubric. Two models build players and both seek to 0:12. 从模拟帖文提取题目与评分标准，分别拖动两个模型生成的播放器到第 12 秒。](docs/hype2bench.gif)

This 24-second replay uses a sample post and two real submissions. Model wait times are shortened.<br>
这段 24 秒的演示用模拟帖文回放真实双模型答卷，已压缩模型等待时间。

[Source / 原图](examples/player/7a9b7208-7ed7-4fcc-a4ad-a7ebce1017f9.png) · [Task & scores / 题目与初评](examples/player/benchmark.json) · [GPT-6.2 Sol](examples/player/c4ba74e8-055e-4e64-b8bf-dca61787698b.html) · [GPT-6.3 Astra](examples/player/a38b7103-4298-4159-b16b-d58f2f4ab49e.html)

## English

Hype2Bench turns posts, screenshots, videos and experimental observations into tasks you can run again. Codex CLI drafts the brief, a description of the source and a 100-point rubric. Each model gets the same title, prompt, requirements and output instructions. The original media, reference description and rubric stay out of the solver prompt.

### Quick start

You need Node.js 22.13+, npm and a signed-in Codex CLI for task generation and automatic review. The bundled examples work without calling a model.

```sh
git clone https://github.com/Yufei-Z/Hype2Bench.git
cd Hype2Bench
npm ci
npm start
```

Open [the workbench](http://127.0.0.1:4317) and select [BF-002](http://127.0.0.1:4317/#BF-002). Press play, pause, then drag each slider halfway. Both players should show **0:12 / 0:24**. The reviewers gave both submissions full marks on this task. Try dragging past the end or restarting playback to check the behavior yourself.

[BF-001](http://127.0.0.1:4317/#BF-001) is a visual tour with three illustrative variations and example scores. Keep those scores separate from real runs.

### Run your own comparison

The interface and generated briefs are in Chinese. These labels will get you through the workflow.

1. **Import · 新建题目** — Paste a post, read a public HTTPS link or attach a screenshot, video or HTML file. Choose a task type or use automatic detection.
2. **Review · 题目要求 / Rubric** — Check that the brief contains everything a solver needs. Use **编辑** to change requirements, checks and weights. Weights must be positive integers totaling 100. Edits create a new version. Previous runs keep their task snapshots.
3. **Run · 运行模型** — Select one or more models. Optionally enable Codex review. Two jobs can run at once, with a 15-minute limit per call. Each CLI uses its own credentials and quota.
4. **Compare · 模型对比** — Try the HTML submissions or read the answers side by side. Open **评分表** for a breakdown by task version. Download individual answers or use **导出题目** for the task JSON and a run summary.

**What the scores mean.** Codex reviews the task, reference description, rubric and answer. It does not operate a browser, execute Python, reproduce an experiment or formally verify a proof. Check the evidence before drawing conclusions. Answers over 110,000 characters require manual review. Rescoring replaces the current score.

### Five starting points

| Task type | Try pasting this into the post field | Submission |
| --- | --- | --- |
| Web interaction | Build a sunset scene with parallax. Nearby trees should move faster than distant mountains. | Self-contained HTML |
| AI for Science | In a 20°C room, coffee cools from 80°C to 50°C after 10 minutes and 35°C after 20. Predict the temperature at 30 minutes and propose a measurement that could challenge your model. | Markdown report |
| Math | Prove which rectangle maximizes area for a fixed perimeter. Give the equality condition. | Markdown solution |
| Programming | A stream contains one million integers. Output the maximum of the last k values after each full window. | Python 3 source |
| General | Turn two conflicting pieces of product feedback into a testable design hypothesis. | Markdown response |

<details>
<summary><b>Import limits, data handling and model access</b></summary>

- Public pages supply a title, description or article text. X links use public oEmbed. Linked videos are not downloaded. If the post requires a login, paste the text or attach your own media.
- Attach up to six files, including at most one video and one HTML file. JPG, PNG and WebP images are limited to 10 MB each, HTML to 2 MB, and MP4, MOV or WebM to 120 MB. The combined limit is 130 MB. Your browser must be able to decode the video.
- Your browser samples six frames locally. Codex receives the source text, URL, images, sampled frames and the first 80,000 characters of attached HTML. The full video stays local. Audio is not analyzed. Local CLIs may send inputs to cloud providers.
- Check sign-in with `codex login status`. Hype2Bench reads visible models from `$CODEX_HOME/models_cache.json` or `~/.codex/models_cache.json` and falls back to the CLI default. Listed models may require additional account access. Under **模型管理**, check executable paths and add model IDs.

| Client | Executable | How it runs |
| --- | --- | --- |
| Codex CLI | `codex` | Ephemeral, read-only `exec` sessions with user configuration ignored. Task generation and review use JSON Schema. |
| Claude Code | `claude` | Print mode with built-in tools disabled. |
| Pi | `pi` | Print mode with tools and persistent sessions disabled. |
| OpenCode | `opencode` | `run` with tool permissions set to deny. Model IDs can use `provider/model`. |

Install and sign in to each additional CLI separately. Available flags depend on the installed version. Review tasks from untrusted posts before running them. Each invocation gets a temporary directory, which does not provide OS-level isolation. HTML previews run in sandboxed iframes with a content security policy. Inspect downloaded files before executing them outside the preview.

</details>

<details>
<summary><b>Custom clients, storage, uploads and tests</b></summary>

Add trusted clients in `.hype2bench/clients.json`, or override an existing client's `bin` or `models` by ID. Refresh the page after saving.

```json
[
  {
    "id": "local",
    "name": "Local CLI",
    "bin": "/absolute/path/to/client",
    "args": ["--model", "{model}", "--print"],
    "models": ["my-model"]
  }
]
```

The program reads a UTF-8 prompt on stdin, writes the requested file contents to stdout and exits with code 0 on success. Arguments are passed directly without a shell. Prefer non-interactive clients with tools disabled.

The server listens on loopback only. Use `PORT=4321 npm start` to change the port. On macOS you can also double-click `启动 Hype2Bench.command`. Keep one instance per data directory. Back up the entire `.hype2bench/` folder, including `data.json` and `media/`. Use `HYPE2BENCH_HOME` to change the location. Restarting the server marks unfinished jobs as interrupted.

External uploads are off by default. To enable them, set `HYPE2BENCH_UPLOAD_URL` before starting the server and optionally set `HYPE2BENCH_UPLOAD_TOKEN` for Bearer authentication. Each successful submission triggers a JSON POST with `benchmark`, `version`, `task` (including the reference and rubric), `runId`, `client`, `model` and `format`. HTML goes in `html` and Markdown or Python goes in `content`. The request excludes raw media, CLI credentials and later scores. Deduplicate by `runId` and return a 2xx response. Failed uploads can be retried from the result details.

- `npm run dev` rebuilds the frontend on refresh. Restart after server changes.
- `npm test` uses mock clients, temporary storage and a loopback receiver.
- With the server running and Chrome installed, `npm run test:browser` checks the examples, player controls, frame extraction and mobile layout. It intercepts creation and upload requests, without calling live models.

</details>

## 简体中文

Hype2Bench 把社媒帖子、截图、视频和实验观察变成可重复运行的评测题。Codex CLI 提取题干、参考说明和百分制 Rubric。每个模型独立作答，只收到相同的标题、题干、核心要求和输出格式指令。原始素材、参考说明和评分表不会放进答题提示词。

### 快速开始

需要 Node.js 22.13+ 和 npm。出题和自动初评还需安装并登录 Codex CLI。查看内置案例不会调用模型。

```sh
git clone https://github.com/Yufei-Z/Hype2Bench.git
cd Hype2Bench
npm ci
npm start
```

打开[本地工作台](http://127.0.0.1:4317)，进入 [BF-002 山谷暮色极简播放进度条](http://127.0.0.1:4317/#BF-002)。分别点击播放、暂停，再把两个进度条拖到中点。两个播放器都应该显示 **0:12 / 0:24**。这两份真实答卷的源码初评都是满分。你还可以试试拖出进度条边界、播完后重新开始，看看交互是否真的符合要求。

[BF-001 日落山谷动态壁纸](http://127.0.0.1:4317/#BF-001) 用于熟悉操作。三种风格与分数均为演示内容，不代表模型的实际表现。

### 从帖子到多模型对比

1. **新建题目**　粘贴原帖、读取公开 HTTPS 链接，或附上截图、视频和 HTML 文件。题型可自动识别，也可以手动指定。
2. **检查题目要求与 Rubric**　确认题干已包含答题所需的信息。点击「编辑」调整要求、验收标准和权重。权重为正整数，合计 100 分。修改后生成新版本，既有运行保留题目快照。
3. **运行模型**　选择一个或多个模型，可勾选「完成后用 Codex 初评」。最多同时执行两个任务，每次调用限时 15 分钟。各客户端使用自己的登录状态和额度。
4. **模型对比**　并排操作 HTML 成品或阅读答卷，切换到「评分表」按题目版本查看分项得分。可单独下载答卷，也可以通过「导出题目」保存题目 JSON 和运行摘要。

**怎么看分数？** Codex 根据题目、参考说明、Rubric 和答卷进行初评。它不会实际操作网页、执行 Python、复现实验或形式化验证证明。请根据评分依据实测或复核。超过 11 万字符的答卷需手动评分，重新打分会覆盖当前分数。

### 五种题型，挑一句粘贴到「帖子正文」

| 题型 | 示例输入 | 交付格式 |
| --- | --- | --- |
| 前端交互 | 做一个有视差的日落场景。移动鼠标时，近处的松林应该比远处的山峰移动得更快。 | 离线 HTML |
| AI for Science | 室温 20°C，咖啡起初 80°C，10 和 20 分钟后分别是 50 和 35°C。预测第 30 分钟时的温度，并设计一次能检验模型的测量。 | Markdown 研究报告 |
| 数学推理 | 长方形周长固定。证明面积最大时它是正方形，并给出等号条件。 | Markdown 题解 |
| 编程与算法 | 数据流包含一百万个整数。每形成一个长度为 k 的完整窗口，就输出最近 k 个数的最大值。 | Python 3 源码 |
| 综合任务 | 把两条相互矛盾的产品反馈整理成一个能验证的设计假设。 | Markdown 答卷 |

<details>
<summary><b>导入限制、数据流向与模型接入</b></summary>

- 公开网页读取标题、描述或文章正文，X 链接使用公开 oEmbed。链接不会下载社媒视频。遇到登录限制时，可直接粘贴文字或上传自己的素材。
- 最多 6 个文件，至多含一个视频和一个 HTML。每张 JPG、PNG 或 WebP 图片上限 10 MB，HTML 上限 2 MB，MP4、MOV 或 WebM 视频上限 120 MB。文件总计不超过 130 MB。浏览器须能解码所选视频。
- 浏览器在本地抽取 6 帧。Codex 会收到正文、来源链接、图片、视频关键帧和参考 HTML 的前 8 万字符。完整视频留在本机，不分析音轨。本地 CLI 可能将输入发往云端模型服务。
- 用 `codex login status` 检查登录状态。工作台读取 `$CODEX_HOME/models_cache.json` 或 `~/.codex/models_cache.json` 中的可见模型。缓存缺失时使用 CLI 默认模型。列表不代表账户权限。「模型管理」可查看可执行路径并添加模型 ID。

| 客户端 | 程序 | 调用方式 |
| --- | --- | --- |
| Codex CLI | `codex` | `exec`、只读沙箱、临时会话、忽略用户配置。出题和初评使用 JSON Schema。 |
| Claude Code | `claude` | 打印模式，禁用内置工具。 |
| Pi | `pi` | 打印模式，禁用工具与持久会话。 |
| OpenCode | `opencode` | `run`，通过环境配置拒绝工具权限，模型 ID 可用 `provider/model`。 |

其他客户端需分别安装并登录，可用参数取决于本机版本。请先检查从不可信帖子提取的题目。每次调用使用独立临时目录，临时目录不能提供操作系统级隔离。HTML 预览在带内容安全策略的沙箱 iframe 内运行，下载后请先检查文件再执行。

</details>

<details>
<summary><b>自定义客户端、存储、自动上传与测试</b></summary>

在 `.hype2bench/clients.json` 添加可信客户端，或按现有 ID 覆盖 `bin`、`models`。保存后刷新页面。

```json
[
  {
    "id": "local",
    "name": "Local CLI",
    "bin": "/absolute/path/to/client",
    "args": ["--model", "{model}", "--print"],
    "models": ["my-model"]
  }
]
```

程序从标准输入读取 UTF-8 提示词，向标准输出返回指定格式的文件正文，成功时退出码为 0。参数直接传给子进程，不经过 shell。建议使用禁用工具的非交互模式。

服务只监听回环地址。可用 `PORT=4321 npm start` 切换端口。macOS 也可双击 `启动 Hype2Bench.command`。一个数据目录同一时间只运行一个实例。备份时复制整个 `.hype2bench/`，包括 `data.json` 和 `media/`。可通过 `HYPE2BENCH_HOME` 更改位置。重启服务时，未完成的任务会标记为中断。

默认关闭外部上传。在启动前设置 `HYPE2BENCH_UPLOAD_URL` 即可启用，鉴权可配置 `HYPE2BENCH_UPLOAD_TOKEN` 作为 Bearer 令牌。成功生成答卷后自动发送 JSON POST，包含 `benchmark`、`version`、`task`（含参考说明和评分表）、`runId`、`client`、`model` 和 `format`。网页正文放在 `html`，Python 和 Markdown 正文放在 `content`。不发送原始媒体、客户端凭据和后续评分。接收端应按 `runId` 去重并返回 2xx。失败时可在成品详情里重试。

- `npm run dev` 启用开发模式，修改前端后刷新页面，修改服务端后重启。
- `npm test` 使用模拟客户端、临时目录和本地接收器验证工作流。
- 启动服务并安装 Chrome 后，运行 `npm run test:browser` 验证内置题目、播放交互、视频抽帧和小屏布局。测试拦截新建和上传请求，不调用真实模型。

</details>
