/* 부산 동네 선택 A/B 실험 설문.
   참가자별로 A(여행지 정보) 또는 B(동일 정보와 추천 근거)를 무작위 배정하고 6쌍을 비교한다.
   시험 모드: ?test=1 (저장 시 test=1 표시), ?test=1&b=1 또는 ?test=1&b=2 로 블록 지정 가능. */
(() => {
  const VER = "2";
  // 원자료(부산광역시 빅데이터웨이브, 2025.8~2026.7 월별 일평균 20대 방문 인구) 기준
  const PAIRS = [
    {
      id: 1,
      theme: "골목 카페 · 상점",
      purpose: "골목 카페를 즐기기",
      match: "두 동네 모두 골목 카페를 즐길 수 있어요.",
      pDong: "부전2동",
      pName: "서면",
      pDesc: "골목 카페 · 맛집",
      pPop: 5994,
      qDong: "망미1동",
      qName: "망미단길",
      qDesc: "골목 카페 · 책방",
      qPop: 402,
    },
    {
      id: 2,
      theme: "로스터리 카페 · 골목",
      purpose: "골목 카페를 둘러보기",
      match: "두 동네 모두 골목을 걸으며 카페를 방문할 수 있어요.",
      pDong: "전포1동",
      pName: "전포카페거리",
      pDesc: "로스터리 카페 · 편집숍",
      pPop: 2398,
      qDong: "수영동",
      qName: "수영 골목",
      qDesc: "동네 카페 · 시장 골목",
      qPop: 433,
    },
    {
      id: 3,
      theme: "모래 해변 · 카페",
      purpose: "모래 해변을 거닐기",
      match: "두 해변 모두 모래사장을 따라 걸을 수 있어요.",
      pDong: "우1동",
      pName: "해운대",
      pDesc: "모래사장 · 산책로",
      pPop: 2215,
      qDong: "일광읍",
      qName: "일광해변",
      qDesc: "모래 해변 · 카페",
      qPop: 741,
    },
    {
      id: 4,
      theme: "바다 전망 · 해안 산책",
      purpose: "바다를 보며 산책하기",
      match: "두 곳 모두 바다를 보며 해안가를 산책할 수 있어요.",
      pDong: "민락동",
      pName: "민락수변",
      pDesc: "바다 야경 · 수변 산책",
      pPop: 2174,
      qDong: "암남동",
      qName: "송도해변",
      qDesc: "바다 전망 · 해안 산책",
      qPop: 733,
    },
    {
      id: 5,
      theme: "바다 풍경 · 노을",
      purpose: "바다에서 노을을 보기",
      match: "두 해변 모두 바다와 노을 풍경을 즐길 수 있어요.",
      pDong: "광안2동",
      pName: "광안리",
      pDesc: "바다 뷰 · 노을 산책",
      pPop: 1908,
      qDong: "다대1동",
      qName: "다대포",
      qDesc: "모래 해변 · 노을 풍경",
      qPop: 429,
    },
    {
      id: 6,
      theme: "원도심 골목 · 상점",
      purpose: "원도심 골목을 둘러보기",
      match: "두 동네 모두 원도심의 골목과 상점을 둘러볼 수 있어요.",
      pDong: "남포동",
      pName: "남포동",
      pDesc: "원도심 골목 · 상점",
      pPop: 834,
      qDong: "보수동",
      qName: "보수동 책방골목",
      qDesc: "헌책방 골목 · 카페",
      qPop: 220,
    },
  ];
  window.SURVEY_PAIRS = PAIRS;
  if (typeof document === "undefined") return;

  const q = new URLSearchParams(location.search);
  const TEST = q.get("test") === "1";
  const KEY = "dalmeungot.v" + VER + (TEST ? ".test" : "");
  const app = document.getElementById("app");
  const fmt = (n) => n.toLocaleString("ko-KR");
  const store = {
    get() {
      try {
        return JSON.parse(localStorage.getItem(KEY)) || {};
      } catch {
        return {};
      }
    },
    set(v) {
      try {
        localStorage.setItem(KEY, JSON.stringify(v));
      } catch {
        /* 저장이 막힌 브라우저 */
      }
    },
  };

  const randByte = () => crypto.getRandomValues(new Uint8Array(1))[0];
  const shuffle = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = randByte() % (i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const newId = () =>
    "p" +
    [...crypto.getRandomValues(new Uint8Array(8))]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

  let S = TEST ? {} : store.get();
  S.id ||= newId();
  S.c ||= {};
  S.t ||= {};
  S.h ||= {};
  const save = () => store.set(S);

  function buildPayload(event) {
    const out = {
      id: S.id,
      event,
      block: S.block || "",
      order: S.order || "",
      cond: S.cond || "",
      side: S.side || "",
      avoid: S.avoid || "",
      totalMs: S.t0 ? Date.now() - S.t0 : "",
      test: TEST ? 1 : 0,
      ver: VER,
    };
    for (let i = 1; i <= 6; i++) {
      out["c" + i] = S.c[i] || "";
      out["t" + i] = S.t[i] != null ? S.t[i] : "";
      out["h" + i] = S.h[i] != null ? S.h[i] : "";
    }
    return out;
  }

  async function send(event) {
    const url = window.SURVEY?.endpoint;
    if (!url) return true;
    const body = JSON.stringify(buildPayload(event));
    for (let i = 0; ; i++) {
      try {
        const c = new AbortController();
        const timer = setTimeout(() => c.abort(), 12000);
        // text/plain 으로 보내야 Apps Script가 사전 요청 없이 받는다
        const r = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body,
          signal: c.signal,
        });
        const j = await r.json();
        clearTimeout(timer);
        if (j.ok) return true;
        throw new Error(j.error || "rejected");
      } catch (e) {
        if (i >= 2) throw e;
        await new Promise((res) => setTimeout(res, 800 * (i + 1)));
      }
    }
  }

  const quiet = (event) => send(event).catch(() => {});

  function show(pct, html) {
    app.innerHTML = html;
    scrollTo(0, 0);
    const bar = document.getElementById("bar");
    bar.setAttribute("aria-valuenow", pct);
    bar.firstElementChild.style.width = pct + "%";
    const h = app.querySelector("h1");
    if (h) {
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
  }

  function initPlan() {
    if (S.block && S.order && S.cond && S.side) return;
    const forced = TEST && /^[12]$/.test(q.get("b") || "") ? q.get("b") : "";
    S.block = forced || (randByte() < 128 ? "1" : "2");
    S.cond = S.block === "1" ? "AAAAAA" : "BBBBBB";
    S.order = "o" + shuffle([1, 2, 3, 4, 5, 6]).join("");
    S.side = Array.from({ length: 6 }, () => (randByte() < 128 ? "L" : "R")).join("");
    S.t0 = Date.now();
    save();
  }

  function intro() {
    show(
      0,
      `<p class="who">1분 설문</p>
      <h1>부산 주말,<br>어느 동네로 갈까요?</h1>
      <p>데이터리터러시 수업 발표를 위한 20대 대학생 대상 설문이에요.</p>
      <p>여섯 가지 주말 여행 상황에서 이미 가려고 했던 동네와 다른 동네를 비교해 최종 목적지를 골라 주세요.</p>
      <p class="small">이름, 학번, 연락처는 받지 않고 합친 숫자로만 발표에 써요. 하다가 그만둬도 괜찮아요.</p>
      <div class="grow"></div>
      <button type="button" class="mainbtn" id="go">시작하기</button>`
    );
    document.getElementById("go").onclick = () => {
      initPlan();
      quiet("start");
      nextStep();
    };
  }

  function cardHtml(name, desc, pop, choiceCode) {
    return `<article class="pcard">
      <div>
        <h2>${name}</h2>
        <p class="desc">${desc}</p>
      </div>
      <div>
        <div class="meta">
          <span>20대 일평균 방문</span>
          <b>${fmt(pop)}명</b>
        </div>
        <button type="button" class="pick" data-choice="${choiceCode}">여기로 고르기</button>
      </div>
    </article>`;
  }

  function pairStep(stepIdx) {
    const pairId = Number(S.order[stepIdx + 1]);
    const pair = PAIRS[pairId - 1];
    const showMatch = S.cond[pairId - 1] === "B";
    const qOnLeft = S.side[pairId - 1] === "L";

    const preferredCard = cardHtml(pair.pName, pair.pDesc, pair.pPop, "P");
    const alternativeCard = cardHtml(pair.qName, pair.qDesc, pair.qPop, "Q");
    const cards = qOnLeft ? alternativeCard + preferredCard : preferredCard + alternativeCard;

    const pct = Math.round(((stepIdx + 1) / 7) * 90);
    show(
      pct,
      `<p class="step">${stepIdx + 1} / 6</p>
      <h1>이번 주말에<br>갈 곳을 하나 골라 주세요</h1>
      <div class="plan"><span>원래 여행 계획</span><b>${pair.pName} · ${pair.purpose}</b></div>
      <p class="sub">이동 시간과 비용은 같다고 생각해 주세요.</p>
      ${showMatch ? `<div class="match"><b>추천 근거</b><p>${pair.match}</p></div>` : ""}
      <div class="pairs">${cards}</div>
      <p class="small">방문 인구는 2025.8~2026.7 행정동 일평균 기준이에요.</p>`
    );

    let hiddenFlag = S.h[pairId] === "1" ? "1" : "0";
    const onVis = () => {
      if (document.hidden) hiddenFlag = "1";
    };
    document.addEventListener("visibilitychange", onVis);
    const tStart = performance.now();

    app.querySelectorAll(".pick").forEach((btn) => {
      btn.onclick = () => {
        document.removeEventListener("visibilitychange", onVis);
        S.c[pairId] = btn.dataset.choice;
        S.t[pairId] = Math.round(performance.now() - tStart);
        S.h[pairId] = hiddenFlag;
        save();
        nextStep();
      };
    });
  }

  const AVOID_OPTS = [
    [1, "전혀 아니에요"],
    [2, "별로 아니에요"],
    [3, "보통이에요"],
    [4, "약간 그래요"],
    [5, "매우 그래요"],
  ];

  function avoidStep() {
    show(
      90,
      `<p class="step">마지막 질문</p>
      <h1>평소 주말에 갈 곳을 고를 때,<br>사람 많은 곳을 피하는 편이에요.</h1>
      <fieldset>
        <legend class="sr">하나만 골라 주세요</legend>
        <div class="opts">
          ${AVOID_OPTS.map(
            ([v, t]) =>
              `<label><input type="radio" name="avoid" value="${v}"><b>${v}</b>${t}</label>`
          ).join("")}
        </div>
      </fieldset>
      <div class="grow"></div>
      <button type="button" class="mainbtn" id="donebtn" disabled>결과 보내기</button>`
    );
    const btn = document.getElementById("donebtn");
    app.onchange = () => {
      btn.disabled = !app.querySelector("input[name=avoid]:checked");
    };
    btn.onclick = () => {
      const checked = app.querySelector("input[name=avoid]:checked");
      if (!checked) return;
      app.onchange = null;
      S.avoid = checked.value;
      save();
      finish();
    };
  }

  async function finish() {
    show(96, `<h1>답변 보내는 중이에요</h1><p>잠깐만 기다려 주세요.</p>`);
    try {
      await send("complete");
      S.done = "yes";
      save();
      debrief();
    } catch {
      show(
        96,
        `<h1>답변이 안 보내졌어요</h1>
        <p class="err">인터넷 연결을 확인하고 다시 눌러 주세요.</p>
        <div class="grow"></div>
        <button type="button" class="mainbtn" id="retry">다시 보내기</button>`
      );
      document.getElementById("retry").onclick = finish;
    }
  }

  function debrief() {
    const listHtml = PAIRS.map((p) => {
      const pick = S.c[p.id];
      const cond = S.cond ? S.cond[p.id - 1] : "";
      return `<li>
        <div class="rhead">${p.id}번 쌍 · ${p.theme} · ${cond === "B" ? "추천 근거 표시" : "기본 여행지 정보"}</div>
        <div class="rrow">
          <span>${p.pName} (${p.pDong})${pick === "P" ? '<b class="mine">내 선택</b>' : ""}</span>
          <span class="pop">하루 ${fmt(p.pPop)}명</span>
        </div>
        <div class="rrow">
          <span>${p.qName} (${p.qDong})${pick === "Q" ? '<b class="mine">내 선택</b>' : ""}</span>
          <span class="pop">하루 ${fmt(p.qPop)}명</span>
        </div>
      </li>`;
    }).join("");

    show(
      100,
      `<h1>끝났어요!<br>참여해 주셔서 고마워요</h1>
      <p>이 설문은 두 여행지의 공통된 특징을 추천 근거로 설명했을 때, 방문 인구가 적은 동네를 더 고르는지 살펴보는 A/B 실험이에요. 아직 참여하지 않은 친구에게는 내용을 미리 말하지 말아 주세요.</p>
      <ul class="reveal">${listHtml}</ul>
      <p class="small">자료 출처: 부산광역시 빅데이터웨이브, 일별 행정동 연령 생활인구 월별 일평균 (2025.8~2026.7, 그 동네 거주·직장 인구를 뺀 20대 방문 인구).</p>`
    );
  }

  function nextStep() {
    if (!S.order) return intro();
    for (let i = 0; i < 6; i++) {
      const pairId = Number(S.order[i + 1]);
      if (!S.c[pairId]) return pairStep(i);
    }
    if (!S.avoid) return avoidStep();
    if (S.done !== "yes") return finish();
    debrief();
  }

  if (TEST) {
    document.body.insertAdjacentHTML("beforeend", '<span class="test">시험 중</span>');
  }
  if (!window.SURVEY?.endpoint && !TEST) {
    return show(
      0,
      `<h1>설문을<br>준비하고 있어요</h1><p>조금 있다가 다시 들어와 주세요.</p>`
    );
  }
  if (S.done === "yes") debrief();
  else if (!S.t0) intro();
  else nextStep();
})();
