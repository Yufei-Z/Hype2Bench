export function example() {
  const task = {
    title: '日落山谷动态壁纸',
    prompt:
      '用 HTML Canvas 实现一幅可交互的日落山谷动态壁纸。通过多层视差营造纵深感，让用户在移动鼠标时感受到山谷与湖面的细微变化。',
    reference:
      '夕阳落在远山之间，湖水倒映着金色光带。近景松林随指针移动，鸟群掠过天际，天空从暖橙渐变到暮紫。示例由 Hype2Bench 内置动画演示。',
    requirements: [
      '绘制天空、远山、湖面和近景松林，至少包含 4 个独立图层。',
      '鼠标移动时，各图层以不同速度平滑偏移，形成视差效果。',
      '湖面呈现动态波纹和落日倒影，天空中有飞鸟掠过。',
      '支持日落到暮色的自然过渡，画面自适应窗口尺寸。',
    ],
    rubric: [
      {
        name: '场景构图',
        weight: 25,
        check: '查看首屏，天空、远山、湖面、松林层次分明，落日与倒影位置对应。',
      },
      { name: '视差交互', weight: 25, check: '左右移动指针，近景位移大于远景，停止后平滑减速，无边缘露白。' },
      { name: '动态细节', weight: 20, check: '观察 10 秒，湖面反光随波纹变化，飞鸟持续移动并有振翅动作。' },
      {
        name: '光影过渡',
        weight: 20,
        check: '观察完整循环，天空和水面同步从日落暖色过渡到暮色冷色，无突变。',
      },
      {
        name: '响应式布局',
        weight: 10,
        check: '分别在手机和桌面比例预览，场景铺满可见区域，主体无明显拉伸。',
      },
    ],
  }
  return {
    id: 'BF-001',
    sample: true,
    version: 1,
    created: Date.now(),
    source: {
      text: '用 Canvas 画了一个会呼吸的山谷。移动鼠标看群山错落，等一会儿，还能看到日落后的蓝调时刻。',
      files: [],
    },
    task,
    runs: ['GPT-6.3 Astra', 'Claude Sonnet', 'GPT-6.2 Sol'].map((model, i) => ({
      id: 'style' + (i + 1),
      sample: i + 1,
      model,
      client: i === 1 ? 'claude' : 'codex',
      state: 'done',
      version: 1,
      scores: [
        [24, 23, 18, 19, 10],
        [23, 22, 17, 17, 9],
        [22, 19, 17, 15, 9],
      ][i].map((points) => ({ points, reason: '演示分值，仅用于展示对比方式。' })),
    })),
  }
}
