export const kinds = {
  frontend: { name: '前端交互', ext: 'html', format: '单文件 HTML' },
  science: { name: 'AI for Science', ext: 'md', format: 'Markdown 研究报告' },
  math: { name: '数学推理', ext: 'md', format: 'Markdown 题解' },
  coding: { name: '编程与算法', ext: 'py', format: 'Python 3 源码' },
  general: { name: '综合任务', ext: 'md', format: 'Markdown 答卷' },
}
export function spec(kind = 'frontend') {
  if (!Object.hasOwn(kinds, kind)) throw Error('未知题型')
  return kinds[kind]
}
