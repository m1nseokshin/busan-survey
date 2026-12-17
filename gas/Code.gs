/** @OnlyCurrentDoc 이 시트 하나만 읽고 쓴다 */
/* 부산 동네 선택 A/B 예비 실험 응답을 '응답' 탭에 한 줄씩 저장한다.
   이름·학번·연락처·IP 주소는 받지 않는다.
   배포: 확장 프로그램 > Apps Script에 붙여 넣기 > 배포 > 새 배포 > 웹 앱(실행: 나, 액세스: 모든 사용자) */
const HEAD = [
  "받은 시각", "id", "event", "block", "order", "cond", "side",
  "c1", "c2", "c3", "c4", "c5", "c6",
  "t1", "t2", "t3", "t4", "t5", "t6",
  "h1", "h2", "h3", "h4", "h5", "h6",
  "avoid", "totalMs", "test", "ver"
];

const OK = {
  event: ["start", "complete"],
  block: ["", "1", "2"],
  c1: ["", "P", "Q"], c2: ["", "P", "Q"], c3: ["", "P", "Q"],
  c4: ["", "P", "Q"], c5: ["", "P", "Q"], c6: ["", "P", "Q"],
  h1: ["", "0", "1"], h2: ["", "0", "1"], h3: ["", "0", "1"],
  h4: ["", "0", "1"], h5: ["", "0", "1"], h6: ["", "0", "1"],
  avoid: ["", "1", "2", "3", "4", "5"]
};

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return out_({ ok: true });
}

function doPost(e) {
  let d;
  try {
    d = JSON.parse(e.postData.contents);
  } catch (err) {
    return out_({ ok: false, error: "json" });
  }
  if (!/^p[0-9a-f]{16}$/.test(String(d.id || ""))) return out_({ ok: false, error: "id" });
  for (const k in OK) {
    if (OK[k].indexOf(String(d[k] == null ? "" : d[k])) < 0) return out_({ ok: false, error: k });
  }
  if (!/^(|o[1-6]{6})$/.test(String(d.order || ""))) return out_({ ok: false, error: "order" });
  if (!/^(|[AB]{6})$/.test(String(d.cond || ""))) return out_({ ok: false, error: "cond" });
  if (!/^(|[LR]{6})$/.test(String(d.side || ""))) return out_({ ok: false, error: "side" });

  const num = (v) => (isFinite(v) && v !== "" && v != null ? Math.max(0, Math.min(86400000, Math.round(Number(v)))) : "");
  const clean = (v) => String(v || "").slice(0, 12).replace(/^[=+\-@]/, "");

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return out_({ ok: false, error: "busy" });
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName("응답");
    if (!sh) {
      sh = ss.insertSheet("응답");
      sh.appendRow(HEAD);
      sh.setFrozenRows(1);
    }
    // 다시 보내기로 같은 id + event가 두 번 오면 한 번만 적는다
    const n = sh.getLastRow() - 1;
    if (n > 0 && sh.getRange(2, 2, n, 2).getValues().some((r) => String(r[0]) === d.id && r[1] === d.event)) {
      return out_({ ok: true, dup: true });
    }
    sh.appendRow([
      new Date(), d.id, d.event, clean(d.block), clean(d.order), clean(d.cond), clean(d.side),
      d.c1 || "", d.c2 || "", d.c3 || "", d.c4 || "", d.c5 || "", d.c6 || "",
      num(d.t1), num(d.t2), num(d.t3), num(d.t4), num(d.t5), num(d.t6),
      d.h1 || "", d.h2 || "", d.h3 || "", d.h4 || "", d.h5 || "", d.h6 || "",
      d.avoid || "", num(d.totalMs), d.test ? 1 : 0, clean(d.ver)
    ]);
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: "sheet" });
  } finally {
    lock.releaseLock();
  }
}
