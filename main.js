import { m1weapons , m2weapons , m3weapons } from './weapons.js';
import { m1bullets } from './bullet.js';
import { calcMaxBtk, rankLoadouts } from "./calc.js";

let currentmd = '';         //當前模式按鈕
let fctype = '';            //當前功能按鈕
let selectedtype = '';      //被選擇的武器種類
let selectedweapon = '';    //被選擇的武器
let selectedbullet = '';    //被選擇的子彈
let hpvalue = '';           //血量值
let selectedhml = '';       //被選擇的頭盔等級
let hmvalue = '';           //頭盔值
let selectedaml = '';       //被選擇的護甲等級
let amvalue = '';           //護甲值
let hrvalue = '';           //命中率

let weapons;        //武器物件的陣列
let weaponobj;      //武器物件
let bullets;        //子彈物件的陣列
let bulletObj;      //子彈物件

let lastRanking = [];

const mdbtns = document.querySelectorAll('.btn');       //模式按鈕
const fbar = document.getElementById('fbar');           //第[1]層
const fcbtns = document.querySelectorAll('.fbtn');      //功能按鈕
const sbar = document.getElementById('sbar');           //第[2]層
const tpselect = document.getElementById('tpselect');   //武器種類選單
const wpselect = document.getElementById('wpselect');   //武器選單
const blselect = document.getElementById('blselect');   //子彈選單
const result = document.getElementById('result');       //輸出框
const tbar = document.getElementById('tbar');           //第[3]層
const hpinput = document.getElementById('hpinput');     //血量輸入框
const hmselect = document.getElementById('hmselect');   //頭盔等級選單
const hminput = document.getElementById('hminput');     //頭盔值輸入框
const amselect = document.getElementById('amselect');   //護甲等級選單
const aminput = document.getElementById('aminput');     //護甲值輸入框
const hrinput = document.getElementById('hrinput');     //命中率輸入框
const cfbtn = document.getElementById('confirm');       //開始計算按鈕
const pntfilter = document.getElementById('pntfilter'); // pnt 範圍篩選列
const pntmin = document.getElementById('pntmin');       // 最低 pnt
const pntmax = document.getElementById('pntmax');       // 最高 pnt
const fresult = document.getElementById('fresult');     //輸出框

const level = ["無", "一", "二", "三", "四", "五", "六"];

mdbtns.forEach(btn => {
    btn.addEventListener('click', () => {
        mdbtns.forEach(b => b.classList.remove('on'));
        btn.classList.add('on');
        currentmd = btn.dataset.mode;

        fbar.classList.add('on');
        fcbtns.forEach(b => b.classList.remove('on'));
        fctype = '';

        sbar.classList.remove('on');
        const types = ["全部武器", ...Object.keys(getCurrentMd())];
        renderDropdown('tpselect', types, "預設顯示全部武器");
        selectedtype = '';
        weapons = Object.values(getCurrentMd()).flat();
        renderDropdown('wpselect', weapons, "請選擇武器");
        selectedweapon = '';
        renderDropdown('blselect', [], "請先選擇武器");
        selectedbullet = '';

        result.classList.remove('on');
        result.innerHTML = '';

        tbar.classList.remove('on');
        hpinput.value = '';
        hpvalue = '';
        renderDropdown('hmselect', level, "---預設無頭盔---");
        selectedhml = '';
        hminput.value = '';
        hmvalue = '';
        renderDropdown('amselect', level, "---預設無護甲---");
        selectedaml = '';
        aminput.value = '';
        amvalue = '';
        hrvalue = '';
        
        fresult.classList.remove('on');
        fresult.innerHTML = '';
    });
});

fcbtns.forEach(fbtn => {
    fbtn.addEventListener('click', () => {
        if (!currentmd) return;
        
        fcbtns.forEach(b => b.classList.remove('on'));
        fbtn.classList.add('on');
        fctype = fbtn.dataset.func;

        if (fctype === 'f1') {
            sbar.classList.add('on');

            pntfilter.classList.remove('on');

            result.classList.add('on');
        } else if (fctype === 'f2') {
            sbar.classList.remove('on');

            pntfilter.classList.add('on');

            result.classList.remove('on');
        }

        tbar.classList.add('on');

        fresult.innerHTML = '';
    });
});

tpselect.addEventListener('change', (e) => {
    selectedtype = e.target.value;

    weapons = (selectedtype === "全部武器")
        ? Object.values(getCurrentMd()).flat()
        : getCurrentMd()[selectedtype];
    renderDropdown('wpselect', weapons, "請選擇武器");

    renderDropdown('blselect', [], "請先選擇武器");

    result.innerHTML = '';

    fresult.innerHTML = '';
});

wpselect.addEventListener("change", (e) => {
  selectedweapon = e.target.value;
  weaponobj = weapons.find((w) => w.name === selectedweapon);
  bullets = weaponobj ? (m1bullets[weaponobj.calibar] || []) : [];

  if (weaponobj) {
    renderDropdown("blselect", bullets, `---子彈口徑：${weaponobj.calibar} ---`);
  } else {
    renderDropdown("blselect", [], "請先選擇武器");
  }

  result.innerHTML = `武器：${selectedweapon}<span style="margin: 0 16px;">|</span>子彈：<br>`;
  fresult.innerHTML = "";
});

blselect.addEventListener('change', (e) => {
    selectedbullet = e.target.value;
    bulletObj = bullets.find((b) => b.name === selectedbullet);

    result.innerHTML =
        `武器：${selectedweapon}<span style="margin: 0 16px;">|</span>子彈：${selectedbullet}<br>`;
    fresult.innerHTML = '';
});

hpinput.addEventListener('input', (e) => {
    hpvalue = e.target.value;
});

hmselect.addEventListener('change', (e) => {
    selectedhml = e.target.value;
});

hminput.addEventListener('input', (e) => {
    hmvalue = e.target.value;
});

amselect.addEventListener('change', (e) => {
    selectedaml = e.target.value;
});

aminput.addEventListener('input', (e) => {
    amvalue = e.target.value;
});

hrinput.addEventListener('input', (e) => {
    hrvalue = e.target.value;
});

cfbtn.addEventListener("click", () => {
    fresult.classList.add("on");
    fresult.innerHTML = '';

    const targetConfig = {
        hp: Number(hpvalue?.trim()) || 100,
        hmlevel: selectedhml || "無",
        hmval: Number(hmvalue?.trim()) || 0,
        amlevel: selectedaml || "無",
        amval: Number(amvalue?.trim()) || 0,
        hitrate: Number(hrvalue?.trim()) || 1,
    };

    if (fctype === "f1") {
        if (!weaponobj || !bulletObj) {
            fresult.innerHTML = "請先選擇武器與子彈。";
            return;
        }

        const res = calcMaxBtk({
            weapon: weaponobj,
            bullet: bulletObj,
            ...targetConfig,
        });

        for(let i = 0 ; i < res.shots ; i++){
            fresult.innerHTML += `${res.logs[i].part} | ${res.logs[i].bodydamage} | ${res.logs[i].armordamage}<br>`;
        }
        fresult.innerHTML += 
        res.killable
            ? `${res.weaponname} + ${res.bulletname}：擊殺所需最大子彈數為 ${res.shots} 發`
            : `${res.weaponname} + ${res.bulletname}：在設定上限內無法擊殺`;
    } else if (fctype === "f2") {
        const allWeapons = Object.values(getCurrentMd()).flat();
        lastRanking = rankLoadouts({
            weaponslist: allWeapons,
            bulletsbycaliber: m1bullets,
            targetconfig: targetConfig,
        });
        renderF2Ranking();

        /*
        const topList = ranking.slice(0, 500).map((item, idx) => {
            const shotText = Number.isFinite(item.shots) ? `${item.shots} 發 | ${item.ttk.toFixed(4)}s` : "無法擊殺";
            return `${idx + 1}. ${item.weaponname}(${item.bulletname}）— ${shotText}`;
        });

        fresult.innerHTML = topList.join("<br>") || "目前模式沒有可計算的武器組合。";
        */
    }
});

pntmin.addEventListener('change', renderF2Ranking);

pntmax.addEventListener('change', renderF2Ranking);

function renderDropdown(selectid, dtlist, dftext) {
    const select = document.getElementById(selectid);

    select.innerHTML = '';

    const dfoption = document.createElement('option');
    dfoption.value = "";
    dfoption.textContent = dftext;
    dfoption.disabled = true;
    dfoption.selected = true;
    select.appendChild(dfoption);

    dtlist.forEach(data => {
        const option = document.createElement('option');
        const label = typeof data === 'string' ? data : data.name;
        option.value = label;
        option.textContent = label;
        select.appendChild(option);
    });
}

function getCurrentMd() {
    if(currentmd === 'm1') return m1weapons;
    if(currentmd === 'm2') return m2weapons;
    if(currentmd === 'm3') return m3weapons;
}

function getPntRange() {
    let minPnt = Number(pntmin.value);
    let maxPnt = Number(pntmax.value);
    if (Number.isNaN(minPnt)) minPnt = 0;
    if (Number.isNaN(maxPnt)) maxPnt = 5;
    if (minPnt > maxPnt) {
        [minPnt, maxPnt] = [maxPnt, minPnt];
    }
    return { minPnt, maxPnt };
}

function renderF2Ranking() {
    if (fctype !== 'f2') return;

    fresult.classList.add('on');
    const { minPnt, maxPnt } = getPntRange();

    // 維持原本的排名結果，只在輸出時判斷 pnt 是否在範圍內
    const filteredList = lastRanking.filter(item => {
        const pnt = Number(item.bulletpnt ?? 0);
        return pnt >= minPnt && pnt <= maxPnt;
    });

    const topList = filteredList.slice(0, 500).map((item, idx) => {
        const shotText = Number.isFinite(item.shots) ? `${item.shots} 發 | ${item.ttk.toFixed(4)}s` : "無法擊殺";
        return `${idx + 1}. ${item.weaponname}(${item.bulletname}）— ${shotText}`;
    });

    fresult.innerHTML =
        `<div style="margin-bottom: 8px; font-size: 15px; color: #dddddd;">目前篩選 pnt：${minPnt} ～ ${maxPnt}（顯示 ${filteredList.length} 組）</div>` +
        (topList.join("<br>") || "此 pnt 範圍內沒有可顯示的武器子彈組合。");
}
