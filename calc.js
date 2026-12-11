
export function rankLoadouts({ weaponslist, bulletsbycaliber, targetconfig }) {
  const results = []; // 建立空陣列，用來收集每一組「武器 + 子彈」的模擬結果

  for (const weapon of weaponslist || []) { // 逐一走訪武器清單（若未傳入則用空陣列防呆）
    const caliberbullets = bulletsbycaliber[weapon.calibar] || []; // 依武器口徑取出對應子彈清單，找不到則給空陣列

    for (const bullet of caliberbullets) { // 逐一走訪該口徑底下的每一顆子彈
      const sim = calcMaxBtk({ // 呼叫單組最大 BTK 計算函式
        weapon, // 傳入目前武器物件
        bullet, // 傳入目前子彈物件
        ...targetconfig, // 展開並帶入目標設定（血量、頭盔與護甲等級/數值）
      }); // 結束 calcMaxBtk 呼叫
      results.push(sim); // 將這一組的模擬結果放進 results 陣列
    } // 結束子彈迴圈
  } // 結束武器迴圈

  results.sort((a, b) => a.ttk - b.ttk);
  return results; // 回傳排序完成的排行榜陣列
}

export function calcMaxBtk({
  weapon,
  bullet,
  hp = 100,
  hmlevel = "無",
  hmval = 0,
  amlevel = "無",
  amval = 0,
  maxshots = 200,
  hitrate = 1,
}) {
  let currenthp = Number(hp) > 0 ? Number(hp) : 100;
  let currenthm = Math.max(0, Number(hmval) || 0);
  let currentam = Math.max(0, Number(amval) || 0);
  const hmlevelnum = toLevelNum(hmlevel);
  const amlevelnum = toLevelNum(amlevel);
  let hr = Number(hitrate) < 1 ? Number(hitrate) : 1;

  const parts = ["head", "chest", "abdomen", "limbs"];

  let shots = 0;
  const logs = [];

  while (currenthp > 0 && shots < maxshots) {
    let lowestpart = null;

    for (const part of parts) {
      const basepartdamage = weapon[part];

      const ishead = part === "head";
      const isarmorpart = part === "chest" || part === "abdomen";

      const targetarmor = ishead ? currenthm : isarmorpart ? currentam : 0;
      const targetlevel = ishead ? hmlevelnum : isarmorpart ? amlevelnum : 0;

      const hit = calcSinglePartHit({
        basepartdamage,
        bullet,
        weaponarmordamage: weapon.armor,
        armorlevelnum: targetlevel,
        remainingarmor: targetarmor,
      });

      if (!lowestpart || hit.bodydamage < lowestpart.bodydamage) {
        lowestpart = { ...hit, part };
      }
    }

    if (lowestpart.part === "head") {
      currenthm = Math.max(0, currenthm - lowestpart.armordamage);
    } else if (lowestpart.part === "chest" || lowestpart.part === "abdomen") {
      currentam = Math.max(0, currentam - lowestpart.armordamage);
    }

    currenthp -= lowestpart.bodydamage;
    shots += 1;

    logs.push({
      shot: shots,
      part: lowestpart.part,
      bodydamage: lowestpart.bodydamage,
      armordamage: lowestpart.armordamage,
      isbreakarmor: lowestpart.isbreakarmor,
      remaininghp: Math.max(0, currenthp),
      remaininghm: currenthm,
      remainingam: currentam,
    });
  }

  const ttk = Math.round(shots / hr - 1) / weapon.firerate * 60;

  return {
    weaponname: weapon.name,
    bulletname: bullet.name,
    firerate: weapon.firerate,
    bulletpnt: bullet.pnt,
    ttk: ttk,
    killable: currenthp <= 0,
    shots: currenthp <= 0 ? shots : Infinity,
    logs,
  };
}

export function calcSinglePartHit({
  basepartdamage,
  bullet,
  weaponarmordamage,
  armorlevelnum,
  remainingarmor,
}) {
  const hasarmor = remainingarmor > 0;
  const effectivelevelnum = hasarmor ? armorlevelnum : 0;

  const { pencoeff, armorcoeff } = getDamageCoeffs(bullet.pnt, effectivelevelnum); 


  let bodydamage = basepartdamage * bullet.bdr;
  let armordamage = weaponarmordamage * armorcoeff;

  if (armordamage > remainingarmor) {
    return {
      bodydamage : bodydamage / armordamage * (armordamage - remainingarmor * (1 - pencoeff)),
      armordamage : remainingarmor,
      isbreakarmor: true
    }
  } else {
    return {
      bodydamage : bodydamage * pencoeff,
      armordamage : armordamage,
      isbreakarmor: false
    }
  }

}

export function toLevelNum(leveltext) {
  if (typeof leveltext === "number") return leveltext;
  return levelmap[leveltext] ?? 0;
} 

export function getDamageCoeffs(pnt, armorlevelnum) {
  const safepnt = pencoefftable[pnt] ? pnt : 0;
  const clampedlevel = Math.max(0, Math.min(6, Number(armorlevelnum) || 0));
  const colindex = 6 - clampedlevel;

  return {
    pencoeff: pencoefftable[safepnt][colindex],
    armorcoeff: armorcoefftable[safepnt][colindex],
  };
}

// 匯出中文等級與數字對照表（無=0, 一=1, ..., 六=6）
export const levelmap = {
  "無": 0,
  "一": 1,
  "二": 2,
  "三": 3,
  "四": 4,
  "五": 5,
  "六": 6
};

// 定義穿甲係數表：外層 key 為子彈穿透 pnt（5 ~ 0），內層陣列索引 0 ~ 6 對應防具等級 6, 5, 4, 3, 2, 1, 0
const pencoefftable = {
  5: [0.00, 0.50, 0.75, 1.00, 1.00, 1.00, 1.00],
  4: [0.00, 0.00, 0.50, 0.75, 1.00, 1.00, 1.00],
  3: [0.00, 0.00, 0.00, 0.50, 0.75, 1.00, 1.00],
  2: [0.00, 0.00, 0.00, 0.00, 0.50, 0.75, 1.00],
  1: [0.00, 0.00, 0.00, 0.00, 0.00, 0.50, 1.00],
  0: [0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 1.00],
};

// 定義甲傷係數表：外層 key 為子彈穿透 pnt（5 ~ 0），內層陣列索引 0 ~ 6 對應防具等級 6, 5, 4, 3, 2, 1, 0
const armorcoefftable = {
  5: [1.1, 1.1, 1.1, 1.1, 1.1, 1.1, 0.0],
  4: [0.6, 1.0, 1.0, 1.0, 1.0, 1.0, 0.0],
  3: [0.4, 0.5, 0.9, 0.9, 0.9, 0.9, 0.0],
  2: [0.3, 0.4, 0.5, 0.7, 0.7, 0.7, 0.0],
  1: [0.2, 0.2, 0.3, 0.4, 0.6, 0.6, 0.0],
  0: [0.2, 0.2, 0.2, 0.2, 0.3, 0.4, 0.0],
};
