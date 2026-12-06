export const TOTAL_DURATION = 58.0;

export const SHOTS = [
  {
    id: 1,
    code: '01',
    start: 0.0,
    end: 4.5,
    topic: '开场 · 绿联六盘位 AI NAS 苏醒与记忆弹出',
    shortTitle: '01 NAS苏醒',
  },
  {
    id: 2,
    code: '02',
    start: 4.5,
    end: 9.2,
    topic: '破题 · 从前向后丝滑五层点亮 + 穿屏转场',
    shortTitle: '02 五层拆解',
  },
  {
    id: 3,
    code: '03',
    start: 9.2,
    end: 13.8,
    topic: '亮相 · Trip Planner 光标掠过与五项输入依次点亮',
    shortTitle: '03 产品亮标',
  },
  {
    id: 4,
    code: '04',
    start: 13.8,
    end: 21.0,
    topic: '第 1 站 · 3D 三层精密光轨分拣矩阵',
    shortTitle: '04 光轨分拣',
  },
  {
    id: 5,
    code: '05',
    start: 21.0,
    end: 30.0,
    topic: '第 2 站 · Uliya Multi-Agent 透视只读协同',
    shortTitle: '05 Agent协同',
  },
  {
    id: 6,
    code: '06',
    start: 30.0,
    end: 37.0,
    topic: '第 3 站 · 证据隔离防幻觉（故宫 20 年冲突阻断）',
    shortTitle: '06 防幻觉实测',
  },
  {
    id: 7,
    code: '07',
    start: 37.0,
    end: 44.8,
    topic: '第 4 站 · 控制变量 A/B 极速光尺 3D 翻面',
    shortTitle: '07 A/B翻转',
  },
  {
    id: 8,
    code: '08',
    start: 44.8,
    end: 54.6,
    topic: '交付与边界 · 光点引导四模块拼装 + 红盾急停',
    shortTitle: '08 看板与急停',
  },
  {
    id: 9,
    code: '09',
    start: 54.6,
    end: 58.0,
    topic: '收尾 · 流光归仓与实机测试准备就绪',
    shortTitle: '09 实机就绪',
  },
];

export function getShotAtTime(t) {
  for (let i = 0; i < SHOTS.length; i++) {
    if (t < SHOTS[i].end || i === SHOTS.length - 1) {
      return SHOTS[i];
    }
  }
  return SHOTS[0];
}
