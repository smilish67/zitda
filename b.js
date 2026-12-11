/* ZITDA 짓다
   - 히어로: 마우스를 따라 커튼이 움직임(호버), 터치는 가로로 끌 때만. 뒷면은 에이전트가 차례로 일하는 HUD
   - 각 장은 화면을 채운 채 잠시 멈췄다 넘어감 (내용을 스크롤에 묶지 않음) */
(function () {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  /* ---------------- hero curtain ---------------- */
  function initCurtain() {
    const stage = document.querySelector("[data-stage]");
    const curtain = document.querySelector("[data-curtain]");
    if (!stage || !curtain) return;

    const MIN = 4, MAX = 96, DEFAULT = 56;
    let target = DEFAULT, current = DEFAULT, raf = 0;

    function paint(v) {
      stage.style.setProperty("--pos", v.toFixed(2) + "%");
      curtain.setAttribute("aria-valuenow", String(Math.round(v)));
    }

    function tick() {
      const diff = target - current;
      if (reduced.matches || Math.abs(diff) < 0.05) {
        current = target;
        paint(current);
        raf = 0;
        return;
      }
      current += diff * 0.2;
      paint(current);
      raf = requestAnimationFrame(tick);
    }

    function moveTo(v, instant) {
      target = clamp(v, MIN, MAX);
      if (instant) { current = target; paint(current); return; }
      if (!raf) raf = requestAnimationFrame(tick);
    }

    const pctFromEvent = (e) => {
      const r = stage.getBoundingClientRect();
      return ((e.clientX - r.left) / r.width) * 100;
    };

    // 마우스: 누르지 않아도 따라옴
    stage.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse" || e.pointerType === "pen") moveTo(pctFromEvent(e));
    });

    // 터치: 가로로 끌 때만 잡고, 세로로 움직이면 스크롤에 양보
    let touch = null;
    stage.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "touch") return;
      touch = { id: e.pointerId, x: e.clientX, y: e.clientY, locked: false };
    });
    stage.addEventListener("pointermove", (e) => {
      if (!touch || e.pointerId !== touch.id) return;
      const dx = Math.abs(e.clientX - touch.x), dy = Math.abs(e.clientY - touch.y);
      if (!touch.locked) {
        if (dx > 6 && dx > dy) {
          touch.locked = true;
          stage.classList.add("is-dragging");
          try { stage.setPointerCapture(e.pointerId); } catch (_) { /* noop */ }
        } else if (dy > 8) {
          touch = null;
          return;
        }
      }
      if (touch.locked) moveTo(pctFromEvent(e));
    });
    const endTouch = (e) => {
      if (!touch || e.pointerId !== touch.id) return;
      touch = null;
      stage.classList.remove("is-dragging");
    };
    stage.addEventListener("pointerup", endTouch);
    stage.addEventListener("pointercancel", endTouch);

    // 키보드
    curtain.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 10 : 4;
      const keys = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step };
      if (e.key in keys) { e.preventDefault(); moveTo(target + keys[e.key]); }
      else if (e.key === "Home") { e.preventDefault(); moveTo(MIN); }
      else if (e.key === "End") { e.preventDefault(); moveTo(MAX); }
    });

    paint(DEFAULT);
    initHud(stage, () => current);
    requestAnimationFrame(() => stage.classList.add("is-ready"));
  }

  /* ---------------- 뒷면 HUD ----------------
     멈춰 있는 순간이 없게: 네 에이전트가 동시에 각자 일함(시뮬레이션 · 화면 생성 · 광고 집행 · 리뷰 수집).
     인식 박스 수치, 조준선, 지시선의 데이터 점, 격자 반짝임, OS 상태 막대가 계속 바뀌고,
     짓다 AI 커서는 그 사이를 돌며 하나씩 짚음. 한 개의 rAF 루프로 돌고, 화면 밖·탭 숨김이면 멈춤.
     운영체제의 '움직임 줄이기'가 켜져 있어도 멈추지 않음: 숫자·글자·밝기는 계속 바뀌고,
     화면을 가로지르는 이동(스캔 선·커서·데이터 점·회전·흐르는 그래프)만 빼서 차분하게. */
  const rnd = (a, b) => a + Math.random() * (b - a);
  const any = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const easeOut = (p) => 1 - Math.pow(1 - p, 3);
  const won = new Intl.NumberFormat("en-US");

  // 글자가 한 자씩 써지는 줄 (시간 기반이라 멈췄다 다시 돌아도 이어짐)
  function typer(el) {
    let text = "", t = 0, shown = -1, done = true;
    return {
      set(s) { text = s; t = 0; shown = -1; done = false; el.textContent = ""; el.classList.add("caret"); },
      update(dt) {
        if (done) return;
        t += dt;
        const k = Math.min(text.length, Math.floor(t / 34));
        if (k !== shown) { shown = k; el.textContent = text.slice(0, k); }
        if (k >= text.length && t > text.length * 34 + 700) { done = true; el.classList.remove("caret"); }
      },
    };
  }

  const AGENT = {
    niche: { id: "AGENT 01", run: "시뮬레이션", done: "채택 완료" },
    brand: { id: "AGENT 02", run: "생성 중", check: "검수 중", done: "검수 완료" },
    sales: { id: "AGENT 03", run: "LIVE", done: "최적화" },
    data: { id: "AGENT 04", run: "수집 중", done: "생산 반영", gold: true },
  };
  const VERDICT = { pick: "채택", test: "테스트", drop: "버림" };
  const NICHE = [
    { t: "bottle", q: "흑마늘 오일, 누구에게 팔까?", rows: [["캠핑 1인 요리", .82, "pick"], ["자취생 간편 반찬", .61, "test"], ["명절 선물세트", .28, "drop"]], who: ["30대 캠핑족", "1인 가구", "40대 미식가", "자취생", "선물 구매자"] },
    { t: "pouch", q: "당근 퓨레, 누구에게 팔까?", rows: [["이유식 시작한 부모", .86, "pick"], ["아침 스무디족", .57, "test"], ["일반 주스 시장", .22, "drop"]], who: ["초보 엄마", "워킹맘", "헬스족", "30대 직장인", "육아 아빠"] },
    { t: "kraft", q: "구좌 당근칩, 누구에게 팔까?", rows: [["아이 간식", .79, "pick"], ["등산 행동식", .64, "test"], ["편의점 과자", .19, "drop"]], who: ["유치원 학부모", "등산 동호회", "다이어터", "캠핑족", "20대 학생"] },
  ];
  const REACT = ["관심", "구매 의향", "장바구니", "이탈", "공유"];
  const BRAND = [
    { t: "kraft", title: "라벨 시안 생성", unit: "시안", total: 20, mock: [
      ["o", 4, 12, 19, 76], ["f", 4, 42, 19, 18, "rgba(122,160,110,.6)"], ["", 8, 22, 11, 7], ["", 30, 16, 46, 10], ["", 30, 36, 30, 7],
      ["f r", 30, 60, 7, 24, "#3E6B45"], ["f r", 39.5, 60, 7, 24, "#C9A46A"], ["f r", 49, 60, 7, 24, "#E9E2D2"], ["", 62, 64, 22, 8], ["", 62, 78, 13, 8]] },
    { t: "bottle", title: "상세페이지 카피 v3", unit: "카피", total: 3, copy: "캠핑장에서 3분, 불향 한 스푼", mock: [
      ["o", 4, 8, 17, 84], ["f", 6.5, 15, 12, 34, "rgba(201,164,106,.45)"], ["", 6.5, 55, 12, 6], ["", 6.5, 65, 8, 6], ["f", 6.5, 76, 12, 9],
      ["", 27, 58, 52, 6], ["", 27, 70, 36, 6], ["f", 27, 82, 18, 9]] },
    { t: "pouch", title: "숏폼 스크립트·편집", unit: "숏폼", total: 20, mock: [0, 1, 2, 3, 4, 5].map((k) => ["o v", 3 + k * 16, 10, 13.5, 80]) },
  ];
  const QA = [["언제 도착해요?", "내일 오전 도착 예정이에요."], ["선물 포장 되나요?", "네, 크라프트 상자로 보내드려요."], ["유통기한이 어떻게 돼요?", "제조일로부터 12개월이에요."]];
  const CHANNELS = [["스마트스토어", .42], ["쿠팡", .27], ["자사몰", .18], ["축제 현장", .13]];
  const REV = [
    [0, 3, "너무 달아요"], [0, 3, "단맛이 좀 강해요"], [0, 4, "아이한테는 조금 달아요"],
    [1, 4, "양이 조금 아쉬워요"], [1, 4, "큰 봉지는 없나요?"], [1, 3, "금방 다 먹었어요"],
    [2, 5, "또 살게요"], [2, 5, "벌써 세 번째 주문"], [2, 5, "선물용으로 재구매"],
    [-1, 5, "아이가 잘 먹어요"], [-1, 5, "캠핑에서 딱이에요"], [-1, 4, "포장이 예뻐요"], [-1, 5, "배송 빨라요"],
  ];
  const KW = [
    { label: "‘너무 달다’", n0: 11, th: 15, act: "다음 배치 당도 −8%", t: "pouch" },
    { label: "‘양 아쉬움’", n0: 6, th: 10, act: "대용량 봉지 추가 생산", t: "kraft" },
    { label: "‘재구매’", n0: 27, th: 31, act: "농가에 다음 수확 120kg 선주문", t: "carrotR" },
  ];
  const SALES = [["흑마늘 오일 1병", 14000], ["당근 퓨레 3팩", 12900], ["당근칩 2봉", 9800], ["선물세트 1개", 32000]];
  const CONF = { pouch: .95, bottle: .97, kraft: .93 };
  const DET_TAIL = { group: "· 판매 채널 6", carrotR: "" };
  const ORDER = ["niche", "brand", "sales", "data"];

  function initHud(stage, getPos) {
    const hud = stage.querySelector("[data-hud]");
    const scene = stage.querySelector("[data-scene]");
    const svg = stage.querySelector("[data-leaders]");
    if (!hud || !scene || !svg) return;
    const $ = (sel, root = stage) => root.querySelector(sel);
    const NS = "http://www.w3.org/2000/svg";
    const pick = (sel, key) => Object.fromEntries(Array.from(stage.querySelectorAll(sel)).map((el) => [el.dataset[key], el]));
    const dets = pick("[data-det]", "det"), pins = pick("[data-anchor]", "anchor"), cards = pick("[data-card]", "card");
    const cursor = $("[data-ai-cursor]"), cursorLabel = $("[data-ai-label]");
    const readout = $("[data-read]"), glintBox = $("[data-glints]");
    const restart = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
    const shown = (el) => !!el && el.offsetParent !== null;
    const box = () => stage.getBoundingClientRect();

    /* --- 인식 박스 이름표: 이름 + 계속 흔들리는 신뢰도 --- */
    const confEls = {};
    Object.entries(dets).forEach(([k, d]) => {
      const em = d.querySelector("em");
      if (!em || !d.dataset.name) return;
      em.innerHTML = `<b>${d.dataset.name}</b> <span></span>`;
      confEls[k] = em.lastChild;
      confEls[k].textContent = CONF[k] ? CONF[k].toFixed(2) : DET_TAIL[k] || "";
    });

    /* --- 초점: 인식 박스 잠금 + 스포트라이트 + 조준선 --- */
    let focused = null, fx = 50, fy = 46;
    function focus(t) {
      const d = dets[t];
      if (!d) return;
      focused = t;
      Object.values(dets).forEach((x) => x.classList.toggle("is-lock", x === d));
      restart(d, "is-lock");
      Object.entries(pins).forEach(([k, p]) => p.classList.toggle("is-on", k === t));
      const n = (v) => parseFloat(d.style.getPropertyValue(v));
      fx = n("--l") + n("--w") / 2; fy = n("--t") + n("--h") / 2;
      scene.style.setProperty("--fx", fx.toFixed(1) + "%");
      scene.style.setProperty("--fy", fy.toFixed(1) + "%");
    }

    /* --- 지시선: 각 카드가 지금 다루는 제품 → 카드 가장자리 --- */
    let ends = {}, dirCard = null;
    function draw(fresh) {
      const sr = box();
      svg.setAttribute("viewBox", `0 0 ${sr.width} ${sr.height}`);
      svg.querySelectorAll("line").forEach((l) => l.remove());
      ends = {};
      Object.values(pins).forEach((p) => p.classList.remove("is-used", "is-gold"));
      Object.entries(cards).forEach(([name, card]) => {
        const pin = pins[card.dataset.target];
        if (!pin || !shown(card)) return;
        const pr = pin.getBoundingClientRect(), cr = card.getBoundingClientRect();
        const px = pr.left + pr.width / 2 - sr.left, py = pr.top + pr.height / 2 - sr.top;
        const L = cr.left - sr.left, T = cr.top - sr.top, R = cr.right - sr.left, B = cr.bottom - sr.top;
        if (px > L && px < R && py > T && py < B) return;
        const cx = clamp(px, L, R), cy = clamp(py, T, B), ang = Math.atan2(cy - py, cx - px);
        const e = ends[name] = { x1: px + Math.cos(ang) * 9, y1: py + Math.sin(ang) * 9, x2: cx, y2: cy };
        const line = document.createElementNS(NS, "line");
        line.setAttribute("x1", e.x1.toFixed(1)); line.setAttribute("y1", e.y1.toFixed(1));
        line.setAttribute("x2", e.x2.toFixed(1)); line.setAttribute("y2", e.y2.toFixed(1));
        const gold = AGENT[name] && AGENT[name].gold;
        line.setAttribute("class", [gold && "gold", name === dirCard && "is-on", name === fresh && "is-new"].filter(Boolean).join(" "));
        line.setAttribute("data-for", name);
        svg.insertBefore(line, svg.firstChild);
        pin.classList.add("is-used");
        if (gold) pin.classList.add("is-gold");
      });
    }
    function packet(name, back) {
      const e = ends[name];
      if (!e) return;
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("r", "2.4");
      if (AGENT[name].gold) c.setAttribute("class", "gold");
      const [a, b] = back ? ["2", "1"] : ["1", "2"];
      c.style.setProperty("--x1", e["x" + a] + "px"); c.style.setProperty("--y1", e["y" + a] + "px");
      c.style.setProperty("--x2", e["x" + b] + "px"); c.style.setProperty("--y2", e["y" + b] + "px");
      svg.appendChild(c);
      setTimeout(() => c.remove(), 900);
    }

    /* --- 모듈이 공유하는 OS 상태 --- */
    const bar = { proc: $("[data-proc]"), queue: $("[data-queue]"), event: $("[data-event]"), clock: $("[data-clock]") };
    let proc = 1284, queue = 2;
    const os = {
      retarget(name, t) {
        const c = cards[name];
        if (!c || c.dataset.target === t) return;
        c.dataset.target = t;
        draw(name);
        if (dirCard === name) focus(t);
      },
      status(name, st) {
        const el = cards[name] && cards[name].querySelector("[data-st]");
        if (!el || el.dataset.st === st) return;
        el.dataset.st = st;
        el.textContent = st === "scan" ? "인식 중" : AGENT[name][st] || "";
      },
      event(text) { if (!bar.event) return; bar.event.textContent = text; restart(bar.event, "is-new"); },
      burst(name) {
        if (!reduced.matches) { packet(name); setTimeout(() => packet(name), 150); setTimeout(() => packet(name), 300); }
        restart(cards[name], "is-sheen");
      },
      proc(n) { proc += n || 1; if (bar.proc) bar.proc.textContent = won.format(proc); },
      queue(d) { queue = clamp(queue + d, 0, 9); if (bar.queue) bar.queue.textContent = String(queue); },
    };

    /* --- AGENT 01 · 니치: 가상 고객 1,000명 시뮬레이션이 계속 돌고, 끝나면 다음 제품 --- */
    function nicheMod(card) {
      const q = typer($("[data-q]", card)), ul = $("[data-rows]", card);
      const simEl = $("[data-sim]", card), simBar = $("[data-simbar]", card), log = $("[data-log]", card);
      const SIM = 5600, HOLD = 2800;
      let i = -1, t = 0, done = false, acc = 0, logAcc = 0, lis = [];
      function start() {
        i = (i + 1) % NICHE.length; t = 0; done = false;
        const f = NICHE[i];
        q.set(f.q);
        ul.classList.remove("is-final");
        ul.innerHTML = f.rows.map(([k, , c], n) => `<li class="is-${c}" style="--v:0;--k:${n}"><span>${k}</span><i><s></s></i><b>0.00</b></li>`).join("");
        lis = Array.from(ul.children);
        os.retarget("niche", f.t);
        os.status("niche", "run");
      }
      function update(dt) {
        t += dt; q.update(dt);
        const f = NICHE[i];
        if (t < SIM) {
          acc += dt; logAcc += dt;
          if (acc > 90) {
            acc = 0;
            const p = t / SIM;
            simEl.textContent = won.format(Math.round(p * 1000));
            simBar.style.setProperty("--p", p.toFixed(3));
            lis.forEach((li, k) => {
              const v = clamp(f.rows[k][1] * easeOut(Math.min(1, p * 1.3)) + rnd(-.14, .14) * (1 - p), .03, 1);
              li.style.setProperty("--v", v.toFixed(3));
              li.lastChild.textContent = v.toFixed(2);
            });
          }
          if (logAcc > 230) {
            logAcc = 0;
            log.textContent = `› 가상 고객 #${String(Math.round(t / SIM * 1000)).padStart(4, "0")} · ${any(f.who)} · ${any(REACT)}`;
          }
        } else if (!done) {
          done = true;
          simEl.textContent = "1,000"; simBar.style.setProperty("--p", "1");
          lis.forEach((li, k) => { li.style.setProperty("--v", String(f.rows[k][1])); li.lastChild.textContent = VERDICT[f.rows[k][2]]; });
          ul.classList.add("is-final");
          log.textContent = "› 레드오션 자동 제외 · 채택 1 · 테스트 1";
          os.status("niche", "done");
          os.event(`AGENT 01 · ${f.rows[0][0]} 채택`);
          os.burst("niche");
        } else if (t > SIM + HOLD) start();
      }
      return { start, update };
    }

    /* --- AGENT 02 · 브랜드: 화면 조각이 조립되고, 편집 상자가 옮겨 다니고, 짓다 팀 검수 후 다음 산출물 --- */
    function brandMod(card) {
      const q = typer($("[data-q]", card)), mock = $("[data-mock]", card);
      const nEl = $("[data-n]", card), prog = $("[data-prog]", card), rv = $("[data-review]", card);
      const BUILD = 5200, REVIEW = 1500, HOLD = 2400;
      let i = -1, t = 0, phase = 0, acc = 0, hop = 0, blocks = [], sel = null, copy = null, copyEl = null;
      function start() {
        i = (i + 1) % BRAND.length; t = 0; phase = 0;
        const f = BRAND[i];
        q.set(f.title);
        mock.innerHTML = f.mock.map(([c, l, tp, w, h, col]) => `<i class="${c}" style="left:${l}%;top:${tp}%;width:${w}%;height:${h}%${col ? `;--c:${col}` : ""}"></i>`).join("")
          + (f.copy ? `<p class="mock-copy"></p>` : "") + `<span class="sel"></span>`;
        blocks = Array.from(mock.querySelectorAll("i"));
        sel = $(".sel", mock);
        copyEl = $(".mock-copy", mock);
        copy = copyEl ? typer(copyEl) : null;
        rv.className = "review-badge is-pending"; rv.textContent = "짓다 팀 검수 대기";
        nEl.textContent = `${f.unit} 0/${f.total}`; prog.style.setProperty("--p", "0");
        os.retarget("brand", f.t);
        os.status("brand", "run");
      }
      function update(dt) {
        t += dt; q.update(dt); if (copy) copy.update(dt);
        const f = BRAND[i];
        if (phase === 0) {
          const p = Math.min(1, t / BUILD);
          acc += dt; hop += dt;
          if (acc > 100) {
            acc = 0;
            nEl.textContent = `${f.unit} ${Math.floor(p * f.total)}/${f.total}`;
            prog.style.setProperty("--p", p.toFixed(3));
            const on = Math.ceil(p * blocks.length * 1.2);
            blocks.forEach((b, k) => b.classList.toggle("is-on", k < on));
          }
          if (copy && copyEl.dataset.started !== "1" && p > .35) { copyEl.dataset.started = "1"; copy.set(f.copy); }
          if (hop > 430) {
            hop = 0;
            const live = blocks.filter((b) => b.classList.contains("is-on"));
            if (live.length) {
              const b = any(live);
              sel.style.transform = `translate(${b.offsetLeft - 3}px, ${b.offsetTop - 3}px)`;
              sel.style.width = b.offsetWidth + 6 + "px"; sel.style.height = b.offsetHeight + 6 + "px";
              sel.classList.add("is-on");
            }
          }
          if (p >= 1) {
            phase = 1; t = 0;
            nEl.textContent = `${f.unit} ${f.total}/${f.total}`; prog.style.setProperty("--p", "1");
            blocks.forEach((b) => b.classList.add("is-on"));
            sel.classList.remove("is-on");
            rv.className = "review-badge is-checking"; rv.textContent = "짓다 팀 검수 중";
            os.status("brand", "check"); os.queue(1);
          }
        } else if (phase === 1 && t > REVIEW) {
          phase = 2; t = 0;
          rv.className = "review-badge"; rv.textContent = "짓다 팀 검수 완료"; restart(rv, "is-stamp");
          os.status("brand", "done"); os.queue(-1);
          os.event(`AGENT 02 · ${f.title} · 짓다 팀 검수 완료`);
          os.burst("brand");
        } else if (phase === 2 && t > HOLD) start();
      }
      return { start, update };
    }

    /* --- AGENT 03 · 판매: 매출 그래프가 계속 흐르고, 주문·ROAS가 갱신되고, 아래 칸은 A/B · CS · 채널을 돌아가며 --- */
    function salesMod(card) {
      const line = $("[data-line]", card), area = $("[data-area]", card), sub = $("[data-sub]", card);
      const ordersEl = $("[data-orders]", card), roasEl = $("[data-roas]", card), impEl = $("[data-imp]", card);
      const N = 30, W = 200, H = 40, STEP = W / (N - 2), KINDS = ["ab", "cs", "ch"];
      const pts = [];
      let y = 16;
      for (let k = 0; k < N; k++) { y = clamp(y + rnd(-3, 3.6), 6, 34); pts.push(y); }
      let ph = 0, orders = 37, roas = 3.2, imp = 12400, tOrd = 0, nOrd = 1800, tRoas = 0;
      let kind = -1, subT = 0, subAcc = 0, stage2 = 0, rows = [], qa = 0, ans = null;
      function spark() {
        let s = "";
        for (let k = 0; k < N; k++) s += `${((k - ph) * STEP).toFixed(1)},${(H - pts[k]).toFixed(1)} `;
        line.setAttribute("points", s);
        area.setAttribute("points", `${(-ph * STEP).toFixed(1)},${H} ${s}${((N - 1 - ph) * STEP).toFixed(1)},${H}`);
      }
      function nextSub() {
        kind = (kind + 1) % KINDS.length; subT = 0; stage2 = 0; ans = null;
        const k = KINDS[kind];
        if (k === "ab") {
          sub.innerHTML = `<ul class="ab-rows">${["소재 A", "소재 B", "소재 C"].map((n) => `<li style="--v:.3"><span>${n}</span><i><s></s></i><b>0.0%</b><em>…</em></li>`).join("")}</ul>`;
        } else if (k === "cs") {
          const [qq, aa] = QA[qa++ % QA.length];
          sub.innerHTML = `<div class="chat"><p class="q">${qq}</p><span class="dots"><i></i><i></i><i></i></span><p class="a"></p></div>`;
          ans = { t: typer($(".a", sub)), text: aa };
        } else {
          sub.innerHTML = `<ul class="ch-rows">${CHANNELS.map(([n, v]) => `<li style="--v:${(v / .5).toFixed(3)}"><span>${n}</span><i><s></s></i><b>${Math.round(v * 100)}%</b></li>`).join("")}</ul>`;
        }
        rows = Array.from(sub.querySelectorAll("li"));
        os.status("sales", "run");
      }
      function update(dt) {
        ph += dt / 650;
        let moved = !reduced.matches;
        while (ph >= 1) {
          ph -= 1; pts.shift(); moved = true;
          const last = pts[pts.length - 1];
          pts.push(clamp(last + rnd(-3.4, 3.8) - (last > 30 ? 4 : 0), 6, 34));
        }
        if (moved) { const keep = ph; if (reduced.matches) ph = 0; spark(); ph = keep; }
        tOrd += dt;
        if (tOrd > nOrd) {
          tOrd = 0; nOrd = rnd(1300, 3000); orders += 1; imp += Math.round(rnd(60, 220));
          ordersEl.textContent = String(orders); restart(ordersEl, "is-tick");
          impEl.textContent = (imp / 1000).toFixed(1) + "k";
          os.proc();
        }
        tRoas += dt;
        if (tRoas > 900) { tRoas = 0; roas = clamp(roas + rnd(-.08, .09), 2.9, 3.6); roasEl.textContent = roas.toFixed(1); }

        subT += dt; subAcc += dt;
        const k = KINDS[kind];
        if (k === "ab") {
          const target = [3.1, 1.4, .9];
          if (stage2 === 0 && subAcc > 280) {
            subAcc = 0;
            const p = Math.min(1, subT / 3200);
            rows.forEach((li, n) => {
              const v = Math.max(.2, target[n] * (.55 + .45 * p) + rnd(-.5, .5) * (1 - p));
              li.style.setProperty("--v", (v / 3.6).toFixed(3));
              li.children[2].textContent = v.toFixed(1) + "%";
            });
          }
          if (stage2 === 0 && subT > 3200) {
            stage2 = 1;
            rows.forEach((li, n) => {
              li.style.setProperty("--v", (target[n] / 3.6).toFixed(3));
              li.children[2].textContent = target[n].toFixed(1) + "%";
              li.className = n === 0 ? "is-keep" : "is-stop";
              li.children[3].textContent = n === 0 ? "유지" : "중단";
            });
            os.status("sales", "done");
            os.event("AGENT 03 · 하위 소재 2개 자동 중단");
            os.burst("sales");
          }
          if (stage2 === 1 && subT > 4800) { stage2 = 2; os.status("sales", "run"); }
        } else if (k === "cs" && ans) {
          if (stage2 === 0 && subT > 1250) { stage2 = 1; ans.t.set(ans.text); }
          ans.t.update(dt);
          if (stage2 === 1 && subT > 3200) { stage2 = 2; os.event("AGENT 03 · CS 자동 응답 · 12초"); os.proc(); }
        } else if (k === "ch" && subAcc > 480) {
          subAcc = 0;
          const v = CHANNELS.map(([, b]) => Math.max(.04, b + rnd(-.03, .03)));
          const sum = v.reduce((a, b) => a + b, 0);
          rows.forEach((li, n) => {
            const s = v[n] / sum;
            li.style.setProperty("--v", (s / .5).toFixed(3));
            li.children[2].textContent = Math.round(s * 100) + "%";
          });
        }
        if (subT > 7000) nextSub();
      }
      return {
        start() { nextSub(); spark(); },
        update,
      };
    }

    /* --- AGENT 04 · 리뷰: 리뷰가 계속 흘러 들어오고, 키워드가 임계치에 닿으면 생산에 반영 --- */
    function dataMod(card) {
      const list = $("[data-stream]", card), kwEl = $("[data-kw]", card), kwBar = $("[data-kwbar]", card), kwN = $("[data-kwn]", card);
      const actEl = $("[data-act]", card), act = typer(actEl);
      const LH = 19;
      let ki = -1, n = 0, hold = false, holdT = 0, tRev = 0, nRev = 700, scroll = -1;
      function meter() { const k = KW[ki]; kwBar.style.setProperty("--p", (n / k.th).toFixed(3)); kwN.textContent = `${n}/${k.th}`; }
      function setKw() {
        ki = (ki + 1) % KW.length; hold = false;
        const k = KW[ki];
        n = k.n0; kwEl.textContent = k.label; meter();
        actEl.classList.add("is-wait"); actEl.classList.remove("caret");
        actEl.textContent = `› 임계치 ${k.th}건에 닿으면 생산에 반영`;
        os.retarget("data", k.t);
        os.status("data", "run");
      }
      function addReview(silent) {
        const k = KW[ki];
        const match = !hold && Math.random() < .62;
        const r = any(REV.filter((x) => (match ? x[0] === ki : x[0] !== ki)));
        const li = document.createElement("li");
        li.innerHTML = `<b>★${r[1]}</b><span>‘${r[2]}’</span>${match ? "<em>+1</em>" : ""}`;
        list.appendChild(li);
        if (!silent && !reduced.matches) scroll = 0;
        else while (list.children.length > 2) list.firstElementChild.remove();
        if (match) {
          n += 1; meter();
          if (!silent) restart(kwN, "is-tick");
          if (n >= k.th) {
            hold = true; holdT = 0;
            actEl.classList.remove("is-wait"); act.set(k.act);
            os.status("data", "done");
            os.event(`AGENT 04 · ${k.label} ${k.th}건 → ${k.act}`);
            os.burst("data");
          }
        }
        os.proc();
      }
      function update(dt) {
        act.update(dt);
        tRev += dt;
        if (tRev > nRev) { tRev = 0; nRev = rnd(950, 1600); addReview(); }
        if (scroll >= 0) {
          scroll += dt / 380;
          const p = Math.min(1, scroll);
          list.style.transform = `translateY(${(-easeOut(p) * LH).toFixed(1)}px)`;
          if (p >= 1) { scroll = -1; while (list.children.length > 2) list.firstElementChild.remove(); list.style.transform = ""; }
        }
        if (hold) { holdT += dt; if (holdT > 3600) setKw(); }
      }
      return {
        start() { list.replaceChildren(); setKw(); addReview(true); addReview(true); },
        update,
      };
    }

    /* --- LEDGER: 팔릴 때마다 농가·가공소 몫이 쌓임 --- */
    function ledgerMod() {
      const el = $("[data-ledger]"), log = $("[data-ledger-log]");
      let sum = 2418000, t = 0, next = 1600;
      return {
        start() {},
        update(dt) {
          if (!el || !shown(el)) return;
          t += dt;
          if (t < next) return;
          t = 0; next = rnd(1500, 2800);
          const [what, price] = any(SALES), share = Math.round(price * .42 / 10) * 10;
          sum += share;
          el.textContent = "₩" + won.format(sum); restart(el, "is-tick");
          if (log) log.textContent = `방금 +₩${won.format(share)} · ${what}`;
        },
      };
    }

    /* --- 늘 깔려 있는 움직임: 신뢰도 · 조준 좌표 · 격자 반짝임 · 데이터 점 · 시계 · 유리 반사 --- */
    function ambientMod() {
      const glints = glintBox ? Array.from({ length: 8 }, () => glintBox.appendChild(document.createElement("i"))) : [];
      let tConf = 0, tRead = 0, tGlint = 0, tPacket = 0, tClock = 1000, tSheen = 0, tProc = 0, gi = 0;
      return {
        start() {},
        update(dt) {
          tConf += dt; tRead += dt; tGlint += dt; tPacket += dt; tClock += dt; tSheen += dt; tProc += dt;
          if (tConf > 650) {
            tConf = 0;
            Object.entries(CONF).forEach(([k, c]) => { if (confEls[k]) confEls[k].textContent = (c + rnd(-.012, .012)).toFixed(2); });
          }
          if (readout && tRead > 120) {
            tRead = 0;
            readout.textContent = `TRK ${(fx / 100 + rnd(-.002, .002)).toFixed(3)} · ${(fy / 100 + rnd(-.002, .002)).toFixed(3)}`;
          }
          if (glints.length && tGlint > 380) {
            tGlint = 0;
            const sr = box(), x0 = Math.max(sr.width * getPos() / 100, sr.width * .3);
            const copy = stage.querySelector(".hero-copy"), yMax = Math.min(sr.height * .88, copy ? copy.getBoundingClientRect().top - sr.top - 24 : sr.height);
            const cols = Math.floor((sr.width * .97 - x0) / 64), rowsN = Math.floor((yMax - 100) / 64);
            if (cols > 0 && rowsN > 0) {
              const g = glints[gi++ % glints.length];
              const cx = Math.floor(x0 / 64) + 1 + Math.floor(Math.random() * cols), cy = 1 + Math.floor(Math.random() * rowsN);
              g.style.transform = `translate(${cx * 64 + 1}px, ${40 + cy * 64 + 1}px)`;
              restart(g, "is-on");
            }
          }
          if (tPacket > 520 && !reduced.matches) {
            tPacket = 0;
            const names = Object.keys(ends);
            if (names.length) packet(any(names), Math.random() < .3);
          }
          if (bar.clock && tClock > 1000) { tClock = 0; bar.clock.textContent = new Date().toTimeString().slice(0, 8); }
          if (tProc > 1100) { tProc = 0; os.proc(Math.ceil(rnd(0, 3))); }
          if (tSheen > 2600) {
            tSheen = 0;
            const vis = Object.values(cards).filter(shown);
            if (vis.length) restart(any(vis), "is-sheen");
          }
        },
      };
    }

    /* --- 짓다 AI 커서: 보이는 카드를 차례로 돌며 제품 → 카드를 짚음 --- */
    function directorMod() {
      let t = -1500, phase = 0, last = -1;
      function next() {
        const sr = box(), edge = sr.width * getPos() / 100 + 60;
        for (let k = 1; k <= ORDER.length; k++) {
          const i = (last + k) % ORDER.length, card = cards[ORDER[i]];
          if (shown(card) && card.getBoundingClientRect().right - sr.left > edge) { last = i; return ORDER[i]; }
        }
        return null;
      }
      const to = (el, ax, ay, ox, oy) => {
        if (!cursor || !el) return;
        const sr = box(), r = el.getBoundingClientRect();
        cursor.style.transform = `translate3d(${(r.left - sr.left + r.width * ax + (ox || 0)).toFixed(1)}px, ${(r.top - sr.top + r.height * ay + (oy || 0)).toFixed(1)}px, 0)`;
      };
      return {
        start() {
          if (!cursor) return;
          const sr = box();
          cursor.style.transition = "none";
          cursor.style.transform = `translate3d(${sr.width * .9}px, ${sr.height * .92}px, 0)`;
          void cursor.offsetWidth;
          cursor.style.transition = "";
        },
        update(dt) {
          t += dt;
          if (phase === 0 && t >= 0) {
            const name = next();
            if (!name) { t = -800; return; }
            if (dirCard && cards[dirCard]) cards[dirCard].classList.remove("is-active");
            dirCard = name;
            if (cursor) { cursor.classList.toggle("is-gold", !!AGENT[name].gold); cursorLabel.textContent = AGENT[name].id; }
            focus(cards[name].dataset.target);
            svg.querySelectorAll("line").forEach((l) => l.classList.toggle("is-on", l.getAttribute("data-for") === name));
            to(dets[cards[name].dataset.target], .55, .45);
            phase = 1;
          } else if (phase === 1 && t >= 1100) {
            const card = cards[dirCard];
            to(card, .62, 0, 0, 22);
            phase = 2;
          } else if (phase === 2 && t >= 1900) {
            const card = cards[dirCard];
            if (cursor) restart(cursor, "is-click");
            card.classList.add("is-active");
            restart(card, "is-sheen");
            if (!reduced.matches) { packet(dirCard); packet(dirCard, true); }
            phase = 3;
          } else if (phase === 3 && t >= 3200) { t = 0; phase = 0; }
        },
      };
    }

    const mods = [];
    if (cards.niche) mods.push({ card: cards.niche, ...nicheMod(cards.niche) });
    if (cards.brand) mods.push({ card: cards.brand, ...brandMod(cards.brand) });
    if (cards.sales) mods.push({ card: cards.sales, ...salesMod(cards.sales) });
    if (cards.data) mods.push({ card: cards.data, ...dataMod(cards.data) });
    mods.push(ledgerMod(), ambientMod(), directorMod());

    let running = false, raf = 0, prev = 0, inView = false;
    function loop(now) {
      if (!running) return;
      const dt = prev ? Math.min(100, now - prev) : 16;
      prev = now;
      mods.forEach((m) => { if (!m.card || shown(m.card)) m.update(dt); });
      raf = requestAnimationFrame(loop);
    }
    function start() {
      if (running) return;
      running = true; prev = 0;
      hud.classList.add("hud-run");
      raf = requestAnimationFrame(loop);
    }
    function stop() {
      running = false;
      cancelAnimationFrame(raf);
      hud.classList.remove("hud-run");
    }
    const sync = () => (inView && !document.hidden ? start() : stop());

    // 처음: 스캔 선이 훑는 동안 제품을 하나씩 인식
    Object.values(dets).sort((a, b) => parseFloat(a.style.getPropertyValue("--t")) - parseFloat(b.style.getPropertyValue("--t")))
      .forEach((d, i) => setTimeout(() => d.classList.add("is-seen"), 700 + i * 140));
    if (bar.clock) bar.clock.textContent = new Date().toTimeString().slice(0, 8);
    mods.forEach((m) => m.start());
    draw();
    setTimeout(draw, 2000);

    new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }, { threshold: 0.2 }).observe(stage);
    document.addEventListener("visibilitychange", sync);
    let queued = 0, rz = 0;
    const schedule = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; draw(); }); };
    window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(schedule, 150); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
    window.addEventListener("load", schedule);
  }

  /* ---------------- pages · edges · ambient · header ink ----------------
     각 장(.pg)은 활주로(.runway) 안에서 sticky로 멈춰 있다가 넘어감.
     스크롤 중에는 양옆 눈금과 배경 색 덩어리만 움직여 "스크롤이 먹고 있다"는 신호를 줌. */
  function initChrome() {
    const root = document.documentElement;
    const header = document.querySelector("[data-header]");
    const edge = document.querySelector("[data-edge]");
    const edgeNum = document.querySelector("[data-edge-num]");
    const edgeLabel = document.querySelector("[data-edge-label]");
    const pages = Array.from(document.querySelectorAll("main .pg"));
    const runways = pages.map((p) => p.closest(".runway") || p);
    const navLinks = Array.from(document.querySelectorAll("[data-nav] a"));
    const menuBtn = document.querySelector("[data-menu-btn]");
    const nav = document.querySelector("[data-nav]");
    const pageMode = window.matchMedia("(min-width: 960px) and (min-height: 620px)");

    // 화면보다 긴 장은 끝까지 읽은 뒤(아래 가장자리에서) 멈춤
    function layout() {
      stepLayouts.forEach((fn) => fn());
      const vh = window.innerHeight;
      pages.forEach((p) => {
        if (pageMode.matches) p.style.setProperty("--stick", Math.min(0, vh - p.offsetHeight) + "px");
        else p.style.removeProperty("--stick");
      });
      frame();
    }

    const pageAt = (y) => {
      for (let i = pages.length - 1; i >= 0; i--) {
        const r = pages[i].getBoundingClientRect();
        if (r.top <= y && r.bottom > y) return i;
      }
      return 0;
    };

    let lastY = window.scrollY, vel = 0, lastChapter = null, running = false;
    function frame() {
      const y = window.scrollY, vh = window.innerHeight;
      const dy = y - lastY;
      lastY = y;
      vel = vel * 0.86 + Math.min(1, Math.abs(dy) / 55) * 0.14;
      if (vel < 0.003) vel = 0;
      root.style.setProperty("--vel", vel.toFixed(3));
      root.style.setProperty("--ruler", (y * 0.45).toFixed(1));
      if (!reduced.matches) {
        root.style.setProperty("--ax1", (18 + 12 * Math.sin(y / 1100)).toFixed(2));
        root.style.setProperty("--ay1", (24 + 16 * Math.cos(y / 1400)).toFixed(2));
        root.style.setProperty("--ax2", (80 + 12 * Math.cos(y / 950)).toFixed(2));
        root.style.setProperty("--ay2", (74 + 14 * Math.sin(y / 1600)).toFixed(2));
      }

      const headerH = header ? header.offsetHeight : 0;
      const top = pages[pageAt(headerH / 2)];
      document.body.dataset.ink = top.dataset.ink || "light";
      if (header) header.classList.toggle("is-solid", top !== pages[0]);

      const ci = pageAt(vh * 0.45);
      const page = pages[ci];
      const rr = runways[ci].getBoundingClientRect();
      const cp = clamp(-rr.top / Math.max(1, rr.height - vh), 0, 1);
      if (edge) {
        edge.style.setProperty("--cp", cp.toFixed(4));
        edge.classList.toggle("is-hero", ci === 0);
      }
      const chapter = page.dataset.chapter;
      const key = chapter + page.dataset.label;
      if (key !== lastChapter) {
        lastChapter = key;
        if (edgeNum && edgeLabel) {
          edgeNum.textContent = chapter;
          edgeLabel.textContent = page.dataset.label;
          [edgeNum, edgeLabel].forEach((el) => { el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap"); });
        }
        navLinks.forEach((a) => {
          if (a.dataset.ch === chapter) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      }
    }
    function loop() {
      frame();
      if (vel > 0) requestAnimationFrame(loop);
      else running = false;
    }
    const onScroll = () => { if (!running) { running = true; requestAnimationFrame(loop); } };

    let resizeTimer = 0;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 120); });
    window.addEventListener("load", layout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    pageMode.addEventListener("change", layout);
    layout();

    if (menuBtn && nav) {
      const close = () => { nav.classList.remove("is-open"); menuBtn.setAttribute("aria-expanded", "false"); };
      menuBtn.addEventListener("click", () => {
        const open = !nav.classList.contains("is-open");
        nav.classList.toggle("is-open", open);
        menuBtn.setAttribute("aria-expanded", String(open));
      });
      nav.addEventListener("click", (e) => { if (e.target.closest("a")) close(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    }
  }


  /* ---------------- 00.5 이야기: 화면이 어두워지고 영상이 시작됨 ----------------
     스크롤 위치는 단계만 고름(어두워짐 → 재생 → 벗어나면 멈춤). 밝기·영상 등장은 CSS 시간 전환. */
  function initStory() {
    const sec = document.querySelector("[data-story]");
    const video = sec && sec.querySelector("[data-story-video]");
    if (!sec || !video) return;
    const $ = (s) => sec.querySelector(s);
    const fill = $("[data-story-fill]"), track = $("[data-story-track]"), time = $("[data-story-time]");
    const soundBtn = $("[data-story-sound]"), toggleBtn = $("[data-story-toggle]");
    const body = document.body;
    let loaded = false, dim = false, inPlace = false, userPaused = false, wantSound = false, uiTimer = 0;

    const fmt = (t) => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };
    function load() {
      if (loaded) return;
      loaded = true;
      const small = window.matchMedia("(max-width: 959px)").matches || (navigator.connection && navigator.connection.saveData);
      video.src = small ? video.dataset.srcSd : video.dataset.srcHd;
      video.preload = "auto";
    }
    function setSound(on) {
      video.muted = !on;
      sec.classList.toggle("is-unmuted", on);
      soundBtn.setAttribute("aria-label", on ? "소리 끄기" : "소리 켜기");
    }
    function play() {
      load();
      sec.classList.remove("is-ended");
      setSound(wantSound);
      const tryMuted = () => { setSound(false); return video.play(); };
      // 소리를 켠 채 재생을 시도하고, 브라우저가 막으면 소리 없이 재생
      video.play().catch(() => tryMuted()).then(() => {
        sec.classList.add("is-started");
        sec.classList.remove("needs-tap");
      }).catch(() => sec.classList.add("needs-tap"));
    }
    function pause() { if (!video.paused) video.pause(); }
    function showUi() {
      sec.classList.add("show-ui");
      clearTimeout(uiTimer);
      uiTimer = setTimeout(() => sec.classList.remove("show-ui"), 2600);
    }

    function check() {
      const r = sec.getBoundingClientRect(), vh = window.innerHeight;
      const nowDim = r.top < vh * 0.62 && r.bottom > vh * 0.6;
      const nowIn = r.top < vh * 0.12 && r.bottom > vh * 0.55;
      if (window.scrollY > vh * 0.3 && r.top < vh * 1.2) load();
      if (nowDim !== dim) {
        dim = nowDim;
        body.classList.toggle("is-story", dim);
        sec.classList.toggle("is-dim", dim);
      }
      if (nowIn !== inPlace) {
        inPlace = nowIn;
        if (inPlace && !userPaused && !sec.classList.contains("is-ended")) setTimeout(() => { if (inPlace) play(); }, 700);
        if (!inPlace) pause();
      }
    }

    video.addEventListener("play", () => { sec.classList.remove("is-paused"); sec.classList.add("is-playing"); toggleBtn.setAttribute("aria-label", "일시정지"); });
    video.addEventListener("pause", () => { sec.classList.add("is-paused"); sec.classList.remove("is-playing"); toggleBtn.setAttribute("aria-label", "재생"); });
    video.addEventListener("timeupdate", () => {
      const d = video.duration || 190;
      fill.style.setProperty("--p", (video.currentTime / d).toFixed(4));
      time.textContent = fmt(video.currentTime) + " / " + fmt(d);
      track.setAttribute("aria-valuenow", String(Math.floor(video.currentTime)));
    });
    video.addEventListener("ended", () => { sec.classList.add("is-ended"); userPaused = true; });

    toggleBtn.addEventListener("click", () => {
      if (video.paused) { userPaused = false; play(); } else { userPaused = true; pause(); }
    });
    video.addEventListener("click", () => toggleBtn.click());
    soundBtn.addEventListener("click", () => { wantSound = video.muted; setSound(wantSound); if (video.paused) { userPaused = false; play(); } });
    $("[data-story-play]").addEventListener("click", () => { userPaused = false; wantSound = true; play(); });
    $("[data-story-replay]").addEventListener("click", () => { video.currentTime = 0; userPaused = false; play(); });
    const seek = (x) => {
      const r = track.getBoundingClientRect();
      if (video.duration) video.currentTime = clamp((x - r.left) / r.width, 0, 1) * video.duration;
    };
    track.addEventListener("pointerdown", (e) => {
      seek(e.clientX);
      track.setPointerCapture(e.pointerId);
      const move = (ev) => seek(ev.clientX);
      track.addEventListener("pointermove", move);
      track.addEventListener("pointerup", () => track.removeEventListener("pointermove", move), { once: true });
    });
    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { video.currentTime += 5; e.preventDefault(); }
      if (e.key === "ArrowLeft") { video.currentTime -= 5; e.preventDefault(); }
    });
    sec.addEventListener("pointermove", showUi);
    sec.addEventListener("touchstart", showUi, { passive: true });
    // 화면을 처음 누르거나 키를 누른 뒤에는 소리를 켠 채로 재생할 수 있음
    const firstGesture = () => { wantSound = true; window.removeEventListener("pointerdown", firstGesture); window.removeEventListener("keydown", firstGesture); };
    window.addEventListener("pointerdown", firstGesture);
    window.addEventListener("keydown", firstGesture);
    // 다른 탭에 다녀오면 멈췄던 자리에서 이어서 재생
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) pause();
      else if (inPlace && !userPaused && sec.classList.contains("is-started") && !sec.classList.contains("is-ended")) play();
    });

    let ticking = false;
    window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; check(); }); } }, { passive: true });
    window.addEventListener("resize", check);
    check();
  }

  /* ---------------- 숫자 카운트업 ---------------- */
  function countUp(el) {
    const target = Number(el.dataset.count);
    if (!Number.isFinite(target)) return;
    const d = Number(el.dataset.decimals || 0);
    const fmt = new Intl.NumberFormat("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
    const pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
    const put = (v) => { el.textContent = pre + fmt.format(v) + suf; };
    const t0 = performance.now();
    const step = (now) => {
      const t = clamp((now - t0) / 1200, 0, 1);
      put(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    put(0);
    requestAnimationFrame(step);
  }

  /* ---------------- one-shot reveals ---------------- */
  function initReveals() {
    const els = document.querySelectorAll(".rv, .rv-lines");
    if (!("IntersectionObserver" in window)) { els.forEach((el) => el.classList.add("is-in")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        entry.target.querySelectorAll("[data-count]").forEach(countUp);
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
    els.forEach((el) => io.observe(el));
  }

  /* ---------------- 03 OS 작업 창: 에이전트가 차례로 일하고, 끝날 때마다 데이터가 쌓임 ----------------
     창에는 지금 일하는 에이전트의 결과물(키워드·숏폼·광고·리뷰)이 보이고, 오른쪽 설명이 함께 밝아짐.
     목록에 마우스를 올리면 그 에이전트로 바로 넘어가고 순환을 멈춤. */
  function initLoop() {
    const win = document.querySelector("[data-loop]");
    const list = document.querySelector("[data-agents]");
    if (!win || !list) return;
    const steps = Array.from(win.querySelectorAll("[data-agent]"));
    const views = Array.from(win.querySelectorAll("[data-view]"));
    const dbs = Array.from(win.querySelectorAll("[data-db]"));
    const items = Array.from(list.children);
    const VIEW_MS = 4800;
    let cur = -1, timer = 0, hovering = false, visible = false;

    // 가상 고객 1,000명: 점 하나가 4명, 38%가 무작위 순서로 켜짐
    const dots = win.querySelector("[data-dots]");
    if (dots && !dots.children.length) {
      const n = 250, hits = new Set();
      while (hits.size < Math.round(n * 0.38)) hits.add(Math.floor(Math.random() * n));
      const frag = document.createDocumentFragment();
      for (let i = 0; i < n; i++) {
        const d = document.createElement("i");
        if (hits.has(i)) { d.className = "hit"; d.style.setProperty("--dl", Math.round(Math.random() * 1500) + "ms"); }
        frag.append(d);
      }
      dots.append(frag);
    }

    function deposit(i) {
      const li = dbs[i];
      const n = li && li.querySelector("[data-dbn]");
      if (!n) return;
      n.textContent = String(Number(n.textContent) + 1);
      li.classList.remove("is-put");
      void li.offsetWidth;
      li.classList.add("is-put", "is-on");
    }
    function show(i, finished) {
      if (i === cur) return;
      if (finished && cur >= 0) deposit(cur);
      cur = i;
      steps.forEach((s, j) => s.classList.toggle("is-active", j === i));
      views.forEach((v, j) => v.classList.toggle("is-active", j === i));
      items.forEach((li, j) => li.classList.toggle("is-active", j === i));
      views[i].querySelectorAll("[data-count]").forEach(countUp);
    }
    function run() {
      clearInterval(timer);
      if (!visible || hovering) return;
      timer = setInterval(() => show((cur + 1) % views.length, true), VIEW_MS);
    }
    items.forEach((li, i) => {
      li.addEventListener("mouseenter", () => { hovering = true; show(i); run(); });
      li.addEventListener("mouseleave", () => { hovering = false; run(); });
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          visible = e.isIntersecting;
          if (visible && cur < 0) { list.setAttribute("data-cycling", ""); show(0); }
          run();
        });
      }, { threshold: 0.35 }).observe(win);
    } else {
      show(0);
    }
  }

  /* ---------------- 넘겨 보는 화면 (03 실제 화면 · 05 기획 시안) ----------------
     장이 멈춰 있는 동안 스크롤 위치가 몇 번째 칸인지만 정하고, 넘어가는 연출은 CSS 시간 기반으로 재생.
     (스크롤에 맞춰 조금씩 끌려가는 연출이 아니라서 버벅여 보이지 않음)
     - page: 넓은 화면, 장 전체가 활주로 안에서 멈춤
     - run: 좁은 화면, 무대(.st-stage)만 멈춤. 무대가 화면에 다 들어오지 않으면 list
     - list: 모든 항목을 차례로 펼침 (JS 없음과 같음) */
  const stepLayouts = [];
  function initSteppers() {
    const pageMode = window.matchMedia("(min-width: 960px) and (min-height: 620px)");
    const header = document.querySelector("[data-header]");
    const root = document.documentElement;
    const steppers = Array.from(document.querySelectorAll("[data-stepper]")).map((el) => ({
      el,
      runway: el.closest(".runway"),
      page: el.closest(".pg"),
      stage: el.querySelector(".st-stage"),
      items: Array.from(el.querySelectorAll("[data-step]")),
      btns: Array.from(el.querySelectorAll("[data-step-btn]")),
      n: 0, mode: "", step: -2, top: 0
    }));
    if (!steppers.length) return;
    steppers.forEach((s) => { s.n = s.btns.length || 1; });

    function setMode(s, mode) {
      if (s.mode === mode) return;
      s.mode = mode;
      s.el.dataset.mode = mode;
      s.el.classList.toggle("is-step", mode !== "list");
      s.step = -2;
    }
    function layout() {
      const vh = window.innerHeight;
      const hh = header ? header.offsetHeight : 0;
      root.style.setProperty("--hh", hh + "px");
      steppers.forEach((s) => {
        if (pageMode.matches) { setMode(s, "page"); return; }
        setMode(s, "run");
        const sh = s.stage.offsetHeight;
        // 무대를 헤더 아래 남은 화면의 가운데에 세움
        s.top = Math.max(hh + 12, Math.round((vh - sh + hh) / 2));
        s.stage.style.setProperty("--st-top", s.top + "px");
        setMode(s, sh + hh + 20 <= vh ? "run" : "list");
      });
      update();
    }
    function progress(s) {
      const vh = window.innerHeight;
      if (s.mode === "page") {
        const rr = s.runway.getBoundingClientRect();
        const ph = s.page.offsetHeight;
        const stick = Math.min(0, vh - ph);
        // 장이 화면에 절반쯤 들어오기 전에는 아무것도 켜지 않음 → 들어올 때 첫 장면이 재생됨
        if (rr.top > vh * 0.5) return -1;
        return clamp((stick - rr.top) / Math.max(1, rr.height - ph), 0, 1);
      }
      if (s.mode === "run") {
        const r = s.el.getBoundingClientRect();
        if (r.top > vh * 0.55) return -1;
        return clamp((s.top - r.top) / Math.max(1, r.height - s.stage.offsetHeight), 0, 1);
      }
      return -1;
    }
    function setStep(s, i, sub) {
      s.el.style.setProperty("--sp", sub.toFixed(3));
      if (s.step === i) return;
      s.step = i;
      const stepping = s.mode !== "list";
      s.items.forEach((it) => {
        const k = Number(it.dataset.step);
        it.classList.toggle("is-active", k === i);
        it.classList.toggle("is-past", i >= 0 && k < i);
        if (stepping && i >= 0 && k !== i) it.setAttribute("aria-hidden", "true");
        else it.removeAttribute("aria-hidden");
      });
      s.btns.forEach((b, k) => {
        b.classList.toggle("is-active", k === i);
        b.classList.toggle("is-past", i >= 0 && k < i);
        b.setAttribute("aria-pressed", String(k === i));
      });
    }
    function update() {
      steppers.forEach((s) => {
        const p = progress(s);
        if (p < 0) { setStep(s, -1, 0); return; }
        const x = p * s.n;
        const i = Math.min(s.n - 1, Math.floor(x));
        setStep(s, i, Math.min(1, x - i));
      });
    }
    // 칸 버튼: 그 칸의 가운데 스크롤 위치로 이동
    steppers.forEach((s) => s.btns.forEach((b, k) => b.addEventListener("click", () => {
      if (s.mode === "list") return;
      const vh = window.innerHeight;
      let y;
      if (s.mode === "page") {
        const ph = s.page.offsetHeight, stick = Math.min(0, vh - ph);
        const top = s.runway.getBoundingClientRect().top + window.scrollY;
        y = top - stick + ((k + 0.5) / s.n) * (s.runway.offsetHeight - ph);
      } else {
        const top = s.el.getBoundingClientRect().top + window.scrollY;
        y = top - s.top + ((k + 0.5) / s.n) * (s.el.offsetHeight - s.stage.offsetHeight);
      }
      window.scrollTo({ top: Math.round(y), behavior: reduced.matches ? "auto" : "smooth" });
    })));

    let ticking = false;
    window.addEventListener("scroll", () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { ticking = false; update(); });
    }, { passive: true });
    stepLayouts.push(layout);
    layout();
  }

  /* ---------------- partner form (정적 데모) ---------------- */
  function initPartnerForm() {
    const form = document.getElementById("partner-form");
    const feedback = form && form.querySelector("[data-feedback]");
    if (!form || !feedback) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const fields = ["org", "contact", "resource"].map((n) => form.elements[n]);
      const missing = fields.find((f) => !f.value.trim());
      feedback.hidden = false;
      feedback.classList.remove("is-error", "is-success");
      if (missing) {
        feedback.classList.add("is-error");
        feedback.textContent = "이름·사업장, 연락처, 가진 제품·설비·원물을 입력해 주세요.";
        missing.focus();
        return;
      }
      const type = form.elements.type.value;
      feedback.classList.add("is-success");
      feedback.textContent = `데모용 정적 문의 폼입니다. 최종 도메인 연결 후 실제 접수와 연동됩니다. (${fields[0].value.trim()} · ${type} 접수 시뮬레이션 완료)`;
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initCurtain();
    initSteppers();
    initChrome();
    initStory();
    initReveals();
    initLoop();
    initPartnerForm();
  });
})();
