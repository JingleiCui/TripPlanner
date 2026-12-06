import { TOTAL_DURATION, getShotAtTime } from '../data/shots.js';

function checkItemHtml(idx, label, tone = 'teal', symbol = '✓') {
  return `
    <div class="check-row" data-check-idx="${idx}" data-tone="${tone}" data-symbol="${symbol}">
      <span class="check-box"></span>
      <span class="check-text">${label}</span>
    </div>
  `;
}

function applyCheckState(root, idx, checked) {
  const row = root.querySelector(`[data-check-idx="${idx}"]`);
  if (!row) return;
  const tone = row.dataset.tone || 'teal';
  const symbol = row.dataset.symbol || '✓';
  const isNow = row.classList.contains('checked');
  if (isNow === Boolean(checked)) return;
  row.classList.toggle('checked', Boolean(checked));
  row.classList.toggle(tone, Boolean(checked));
  const box = row.querySelector('.check-box');
  if (box) box.textContent = checked ? symbol : '';
}

function renderStationRail(activeStation) {
  const stations = [
    { id: 1, name: '触发门禁', code: '01' },
    { id: 2, name: 'Agent协同', code: '02' },
    { id: 3, name: '证据隔离', code: '03' },
    { id: 4, name: '真实对照', code: '04' },
  ];
  return `
    <div class="station-rail">
      ${stations
        .map(
          (st, idx) => `
        <div class="station-stop ${st.id === activeStation ? 'active' : st.id < activeStation ? 'done' : ''}">
          <span class="st-dot"></span>
          <span class="st-label">${st.name} <em class="mono">${st.code}</em></span>
        </div>
        ${idx < 3 ? `<div class="station-seg ${st.id < activeStation ? 'lit' : ''}"></div>` : ''}
      `
        )
        .join('')}
    </div>
  `;
}

const DELEGATE_LINES = [
  "> delegate --target photo-agent --instruction '仅检索指定相册 · 保持只读'",
  "> delegate --target file-agent --instruction '多候选列清单由用户选 · 只读'",
  "> delegate --target document-agent --instruction '仅读已确认旅行复盘 · 只读'",
];

export function createHudRenderer({ stageEl, indexEl, topicEl, progressEl }) {
  let currentLayoutKey = '';
  let lastShotCode = '';

  function mountLayout(layoutKey, shot) {
    if (layoutKey === currentLayoutKey) return;
    currentLayoutKey = layoutKey;

    if (layoutKey === '1') {
      stageEl.innerHTML = `
        <div class="sf-a1 hud-enter">
          <div class="sf-a1-left">
            <div class="sf-h1">存满回忆</div>
            <div class="sf-en mono">NAS MEMORY ARCHIVE</div>
          </div>
          <div class="sf-a1-right" id="a1-right" style="opacity:0.18">
            <div class="sf-question">下一站，去哪？</div>
          </div>
        </div>
      `;
    } else if (layoutKey === '2') {
      const steps = ['相册原图', '旅行复盘', '触发门禁', '只读委托', '专属方案'];
      stageEl.innerHTML = `
        <div class="sf-a2 hud-enter" id="a2-wrap">
          <div class="sf-stage-labels">
            ${steps
              .map(
                (label, idx) => `
              <div class="stage-tick" data-tick-idx="${idx}">
                <span class="mono">0${idx + 1}</span>
                <strong>${label}</strong>
              </div>
            `
              )
              .join('')}
          </div>
          <div class="sf-bottom-left">
            <div class="sf-en mono">BEHIND YOUR ARCHIVE</div>
            <div class="sf-h2">读懂自家记忆</div>
            <div class="sf-flow mono">01 相册 → 02 旅行复盘 → 03 触发门禁 → 04 Agent只读委托 → 05 专属方案</div>
          </div>
        </div>
      `;
    } else if (layoutKey === '3') {
      const chips = ['01 指定范围', '02 出发地', '03 天数/日期', '04 同行人', '05 硬约束'];
      stageEl.innerHTML = `
        <div class="brand-center hud-enter">
          <span class="chapter-pill mono">UGREEN AI NAS SKILL</span>
          <div class="brand-display" id="brand-wordmark">Trip Planner</div>
          <p class="brand-lead">只读绿联 NAS 指定旅行相册与旅行复盘，定制全家的下一站慢节奏行程</p>
          <div class="five-chips">
            ${chips
              .map(
                (ch, idx) =>
                  `<span class="mini-chip ${idx === 4 ? 'accent' : ''}" data-chip-idx="${idx}">${ch}</span>`
              )
              .join('')}
          </div>
        </div>
      `;
    } else if (layoutKey === '4-intro') {
      stageEl.innerHTML = `
        <div class="sf-station hud-enter">
          <div class="chapter-intro">
            <div class="code-accent mono">&gt; skill.route(intent, nas_scope)</div>
            <div class="chapter-num-row">
              <span class="chapter-pill mono">TRIGGER</span>
              <span class="chapter-outline">01</span>
            </div>
            <div class="sf-h1">懂接管，更懂让路</div>
          </div>
          ${renderStationRail(1)}
        </div>
      `;
    } else if (layoutKey === '4-main') {
      stageEl.innerHTML = `
        <div class="sf-station hud-enter">
          <div class="top-left-compact">
            <div class="kicker-blue mono">01 · 三层精密光轨分拣矩阵</div>
            <div class="sf-h3">懂接管，更懂让路</div>
          </div>
          <div class="rule-panel">
            <div class="rule-panel-head">
              <strong>意图分拣 · 三路规则</strong>
              <span class="rule-status mono">精准路由</span>
            </div>
            <div class="rule-divider"></div>
            <div class="check-list">
              ${checkItemHtml(0, '未定目的地 → 生成主推+备选方案', 'teal', '✓')}
              ${checkItemHtml(1, '已定目的地 → 先问是否对比方案', 'warm', '?')}
              ${checkItemHtml(2, '仅搜图/查天气 → 旁路让行不抢答', 'slate', '↷')}
            </div>
          </div>
          ${renderStationRail(1)}
        </div>
      `;
    } else if (layoutKey === '5-intro') {
      stageEl.innerHTML = `
        <div class="sf-station hud-enter">
          <div class="chapter-intro">
            <div class="code-accent mono">&gt; delegate --target photo-agent --instruction '...'</div>
            <div class="chapter-num-row">
              <span class="chapter-pill mono">ULIYA MULTI-AGENT</span>
              <span class="chapter-outline">02</span>
            </div>
            <div class="sf-h1">只读委托，绝不越界</div>
          </div>
          ${renderStationRail(2)}
        </div>
      `;
    } else if (layoutKey === '5-main') {
      stageEl.innerHTML = `
        <div class="sf-station hud-enter">
          <div class="top-left-compact">
            <div class="kicker-blue mono">02 · 绿联 Uliya Multi-Agent 透视协同</div>
            <div class="sf-h3">只读委托，绝不越界</div>
            <div class="code-live mono" id="a5-delegate-line"></div>
          </div>
          <div class="rule-panel">
            <div class="rule-panel-head">
              <strong>Uliya Multi-Agent · 只读守则</strong>
              <span class="rule-status mono">READ-ONLY</span>
            </div>
            <div class="rule-divider"></div>
            <div class="check-list">
              ${checkItemHtml(0, 'photo-agent：全扫 8 张 EXIF，抽 2 张看图', 'teal', '✓')}
              ${checkItemHtml(1, 'file-agent：多候选文档由用户点选确认', 'warm', '✓')}
              ${checkItemHtml(2, 'document-agent：只读解析 · 零修改原盘', 'teal', '✓')}
            </div>
          </div>
          ${renderStationRail(2)}
        </div>
      `;
    } else if (layoutKey === '6-intro') {
      stageEl.innerHTML = `
        <div class="sf-station hud-enter">
          <div class="chapter-intro">
            <div class="code-accent mono">&gt; audit.isolate(exif_date, review_date)</div>
            <div class="chapter-num-row">
              <span class="chapter-pill mono">GUARDRAIL</span>
              <span class="chapter-outline">03</span>
            </div>
            <div class="sf-h1">看图不瞎编</div>
          </div>
          ${renderStationRail(3)}
        </div>
      `;
    } else if (layoutKey === '6-main') {
      stageEl.innerHTML = `
        <div class="sf-station hud-enter">
          <div class="top-left-compact">
            <div class="kicker-blue mono">03 · 证据隔离防幻觉检验</div>
            <div class="sf-h3">看图不瞎编</div>
          </div>
          <div class="conflict-callout" id="a6-callout">⛔ 相差 20 年 · 拒绝强行合并</div>
          <div class="rule-panel">
            <div class="rule-panel-head">
              <strong>证据隔离 · 核验单</strong>
              <span class="rule-status mono" id="a6-status">核验中</span>
            </div>
            <div class="rule-divider"></div>
            <div class="check-list">
              ${checkItemHtml(0, '无 EXIF 标为“仅找到文件”', 'teal', '✓')}
              ${checkItemHtml(1, '差 20 年线索红线独立列示', 'danger', '✓')}
              ${checkItemHtml(2, '扫描日期推断归入待核实', 'warm', '✓')}
            </div>
          </div>
          ${renderStationRail(3)}
        </div>
      `;
    } else if (layoutKey === '7-intro') {
      stageEl.innerHTML = `
        <div class="sf-station hud-enter">
          <div class="chapter-intro">
            <div class="code-accent mono">&gt; compare.ab(fixed_constraints, archive_swap)</div>
            <div class="chapter-num-row">
              <span class="chapter-pill mono">A / B PROOF</span>
              <span class="chapter-outline">04</span>
            </div>
            <div class="sf-h1">因记忆而变</div>
          </div>
          ${renderStationRail(4)}
        </div>
      `;
    } else if (layoutKey === '7-main') {
      stageEl.innerHTML = `
        <div class="sf-station hud-enter">
          <div class="sf-c-top">
            <div>
              <div class="kicker-blue mono">04 · 控制变量真实对照</div>
              <div class="sf-h3">因记忆而变</div>
            </div>
            <div class="locked-pill">
              <span class="mono" style="color:var(--accent)">🔒 同一条件</span>
              <span>杭州出发 · 自驾 3 天 · 孩子+老人 · 少爬台阶</span>
            </div>
          </div>

          <div class="ab-floating-bar">
            <div class="ab-node" id="ab-node-a">
              <span class="dot"></span>
              <span>A 轮 · 慕田峪相册 → <strong>千岛湖（游船+索道）</strong></span>
            </div>
            <div class="ab-rail-line"></div>
            <div class="ab-node" id="ab-node-b">
              <span class="dot"></span>
              <span>B 轮 · 阿拉斯加相册 → <strong>桐庐营地（车到营位+划船）</strong></span>
            </div>
          </div>

          ${renderStationRail(4)}
        </div>
      `;
    } else if (layoutKey === '8-intro') {
      stageEl.innerHTML = `
        <div class="sf-station hud-enter">
          <div class="chapter-intro">
            <div class="code-accent mono">&gt; verify.delivery(sections=4, strict_scope=true)</div>
            <div class="chapter-num-row">
              <span class="chapter-pill mono">DELIVERY</span>
              <span class="chapter-outline">05</span>
            </div>
            <div class="sf-h1">有据可查，缺项诚实</div>
          </div>
        </div>
      `;
    } else if (layoutKey === '8-main') {
      stageEl.innerHTML = `
        <div class="sf-station hud-enter">
          <div class="top-left-compact">
            <div class="kicker-blue mono">05 · 立体行程看板与断路安全边界</div>
            <div class="sf-h3">有据可查，缺项诚实</div>
          </div>
          <div class="rule-panel">
            <div class="rule-panel-head">
              <strong>交付前自查 · 安全底线</strong>
              <span class="rule-status mono" id="a8-status">拼装核对</span>
            </div>
            <div class="rule-divider"></div>
            <div class="check-list">
              ${checkItemHtml(0, '四模块看板：主备选 + 午休轴 + 出处', 'teal', '✓')}
              ${checkItemHtml(1, '未查票价车程集中列入待核实', 'warm', '✓')}
              ${checkItemHtml(2, '空相册红盾急停 · 邻盘加锁不越界', 'danger', '!')}
            </div>
          </div>
        </div>
      `;
    } else if (layoutKey === '9') {
      stageEl.innerHTML = `
        <div class="finale-wrap hud-enter">
          <div class="finale-top">
            <span class="chapter-pill mono">TRIP PLANNER FOR UGREEN AI NAS</span>
            <div class="sf-h2">让每一次旅行记忆，精准决定下一站</div>
          </div>
          <div class="finale-bottom">
            <div class="finale-pills">
              <span class="f-pill teal">✓ static-pass（0 Error / 0 Warning）</span>
              <span class="f-pill teal">✓ 全程只读 · 绿联 Uliya Multi-Agent 协同</span>
              <span class="f-pill warm">▶ 本地实测已通过 · 待NAS真机验证</span>
            </div>
            <div class="finale-license mono">
              开放许可照片遵循 CC0 / CC BY 2.0 / CC BY-SA 4.0 · 署名见档案清单
            </div>
          </div>
        </div>
      `;
    }
  }

  function update(t) {
    const shot = getShotAtTime(t);
    if (shot.code !== lastShotCode) {
      lastShotCode = shot.code;
      indexEl.textContent = `${shot.code} / 09`;
      topicEl.textContent = shot.topic;
    }

    // Determine template layoutKey (zero innerHTML thrash inside acts!)
    let layoutKey = String(shot.id);
    if (shot.id === 4) layoutKey = t < 14.95 ? '4-intro' : '4-main';
    else if (shot.id === 5) layoutKey = t < 22.15 ? '5-intro' : '5-main';
    else if (shot.id === 6) layoutKey = t < 31.05 ? '6-intro' : '6-main';
    else if (shot.id === 7) layoutKey = t < 38.10 ? '7-intro' : '7-main';
    else if (shot.id === 8) layoutKey = t < 45.75 ? '8-intro' : '8-main';

    mountLayout(layoutKey, shot);

    // Smooth in-place state updates (allowing native 120fps CSS GPU transitions!)
    if (layoutKey === '1') {
      const r = stageEl.querySelector('#a1-right');
      if (r) r.style.opacity = t >= 1.15 ? '1' : '0.18';
    } else if (layoutKey === '2') {
      const wrap = stageEl.querySelector('#a2-wrap');
      if (wrap) wrap.style.opacity = t >= 7.85 ? '0' : '1';
      const activeIdx = Math.min(4, Math.max(0, Math.round(((t - 5.05) / 2.20) * 4)));
      const ticks = stageEl.querySelectorAll('.stage-tick');
      ticks.forEach((el, idx) => {
        el.classList.toggle('active', t >= 4.90 && idx === activeIdx);
        el.classList.toggle('passed', t >= 4.90 && idx < activeIdx);
      });
    } else if (layoutKey === '3') {
      const wm = stageEl.querySelector('#brand-wordmark');
      if (wm) {
        const sweepPct = Math.max(0, Math.min(100, ((t - 9.55) / 0.85) * 100));
        wm.style.setProperty('--sweep-pct', `${sweepPct.toFixed(1)}%`);
        wm.classList.toggle('swept', t >= 10.35);
      }
      // Slower, calm 0.45s intervals across 10.90s -> 12.70s!
      const chipCount = Math.min(5, Math.max(0, Math.floor((t - 10.90) / 0.45) + 1));
      const chips = stageEl.querySelectorAll('.mini-chip');
      chips.forEach((el, idx) => {
        el.classList.toggle('lit', t >= 10.90 && idx < chipCount);
      });
    } else if (layoutKey === '4-main') {
      applyCheckState(stageEl, 0, t >= 16.30);
      applyCheckState(stageEl, 1, t >= 17.95);
      applyCheckState(stageEl, 2, t >= 19.60);
    } else if (layoutKey === '5-main') {
      const activeAgent = t < 24.80 ? 0 : t < 27.45 ? 1 : 2;
      const lineEl = stageEl.querySelector('#a5-delegate-line');
      if (lineEl && lineEl.textContent !== DELEGATE_LINES[activeAgent]) {
        lineEl.textContent = DELEGATE_LINES[activeAgent];
      }
      applyCheckState(stageEl, 0, t >= 23.25);
      applyCheckState(stageEl, 1, t >= 25.80);
      applyCheckState(stageEl, 2, t >= 27.85);
    } else if (layoutKey === '6-main') {
      const c2 = t >= 32.95;
      const c3 = t >= 34.20;
      applyCheckState(stageEl, 0, t >= 31.75);
      applyCheckState(stageEl, 1, c2);
      applyCheckState(stageEl, 2, c3);
      const callout = stageEl.querySelector('#a6-callout');
      if (callout) callout.classList.toggle('visible', c2);
      const st = stageEl.querySelector('#a6-status');
      if (st) st.textContent = c3 ? '已核验' : '核验中';
    } else if (layoutKey === '7-main') {
      const isB = t >= 40.90;
      const nodeA = stageEl.querySelector('#ab-node-a');
      const nodeB = stageEl.querySelector('#ab-node-b');
      if (nodeA) nodeA.classList.toggle('active-teal', !isB);
      if (nodeB) nodeB.classList.toggle('active-warm', isB);
    } else if (layoutKey === '8-main') {
      const c3 = t >= 51.35;
      applyCheckState(stageEl, 0, t >= 46.35);
      applyCheckState(stageEl, 1, t >= 48.65);
      applyCheckState(stageEl, 2, c3);
      const st = stageEl.querySelector('#a8-status');
      if (st) st.textContent = c3 ? '断路保护' : '拼装核对';
    }

    const pct = Math.max(0, Math.min(100, (t / TOTAL_DURATION) * 100));
    progressEl.style.width = `${pct.toFixed(2)}%`;

    return { shot };
  }

  return { update };
}
