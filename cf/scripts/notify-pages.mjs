// Writes fidelio/notify/index.html and johnwilliams/notify/index.html ("tell me when tickets go on sale").
//   node cf/scripts/notify-pages.mjs           March 2027 · Bangkok only (hall contract not signed yet)
//   node cf/scripts/notify-pages.mjs --dates   full date, time and hall: only after the hall contract is signed
import { mkdirSync, writeFileSync } from 'node:fs';
const DATES = process.argv.includes('--dates'), ROOT = new URL('../../', import.meta.url).pathname;
const API = 'https://operasiam-tickets.maxproduction-co-ltd.workers.dev/n', SITE = 'https://tickets.maxproduction.co.th/';
const HALL = 'Main Hall, Thailand Cultural Centre · หอประชุมใหญ่ ศูนย์วัฒนธรรมแห่งประเทศไทย';
const PAGES = [
  { dir: 'johnwilliams', ev: 'jw2027', img: 'johnwilliams.jpg', w: 1200, h: 630, title: 'Infinite Worlds: The Music of John Williams', alt: 'Infinite Worlds, the music of John Williams, live in concert',
    en: 'A full orchestra plays the music of John Williams. Come in costume: prizes for the best.', th: 'วงออร์เคสตราเต็มวงบรรเลงเพลงของจอห์น วิลเลียมส์ แต่งคอสตูมมาได้เลย มีรางวัลสำหรับชุดที่ดีที่สุด',
    den: 'Sunday 21 March 2027, 6 pm', dth: 'วันอาทิตย์ที่ 21 มีนาคม 2570 เวลา 18:00 น.', other: 'Beethoven’s Fidelio', oth: 'โอเปร่า Fidelio ของเบโธเฟน', od: ', 4 March', odt: ' 4 มีนาคม',
    css: '--bg:#05060a;--ink:#fff;--mute:#b4b9c6;--line:#5a6072;--field:#12141c;--acc:#ffd60a;--on:#000' },
  { dir: 'fidelio', ev: 'fidelio2027', img: 'fidelio-notify.jpg', w: 1200, h: 1094, title: 'Beethoven’s Fidelio', alt: 'Fidelio by Ludwig van Beethoven, Opera Siam',
    en: 'Beethoven’s only opera, on stage in Southeast Asia for the first time. Sung in German with Thai and English surtitles.', th: 'โอเปร่าเรื่องเดียวของเบโธเฟน แสดงเป็นครั้งแรกในเอเชียตะวันออกเฉียงใต้ ร้องภาษาเยอรมัน มีคำแปลไทยและอังกฤษ',
    den: 'Thursday 4 March 2027, 7 pm', dth: 'วันพฤหัสบดีที่ 4 มีนาคม 2570 เวลา 19:00 น.', other: 'The Music of John Williams', oth: 'คอนเสิร์ตเพลงของจอห์น วิลเลียมส์', od: ', 21 March', odt: ' 21 มีนาคม',
    css: '--bg:#0d0b07;--ink:#f9f1d0;--mute:#c4b88f;--line:#7a6a40;--field:#1c1810;--acc:#f2c96a;--on:#14110b' },
];
const html = p => `<!DOCTYPE html>
<!-- made by cf/scripts/notify-pages.mjs: edit there, not here -->
<html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${p.title}</title>
<meta property="og:title" content="${p.title}"><meta property="og:description" content="Tell me when tickets go on sale · แจ้งฉันเมื่อเปิดขายบัตร"><meta property="og:image" content="${SITE}og/${p.img}"><meta property="og:url" content="${SITE}${p.dir}/notify/">
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700&family=Prompt:wght@400;600&display=swap" rel="stylesheet">
<style>:root{color-scheme:dark;${p.css}}*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.55 Montserrat,Prompt,sans-serif}
main{max-width:1120px;margin:auto}img{display:block;width:100%;height:auto}.c{padding:22px 20px 40px}
p{margin:0}h1{font-size:25px;line-height:1.3;margin:0 0 4px}.th{color:var(--mute)}.when{margin:0 0 20px}.when b{display:block}.about{margin-top:26px}.about p+p{margin-top:8px}
label{display:block;font-weight:600;margin:16px 0 6px}input[type=email]{width:100%;height:54px;border-radius:10px;border:1px solid var(--line);background:var(--field);color:var(--ink);font:inherit;padding:0 14px}
.ck{display:flex;gap:12px;font-weight:400;font-size:16px;align-items:flex-start}.ck input{width:22px;height:22px;flex:none;margin:2px 0 0;accent-color:var(--acc)}
button{width:100%;min-height:56px;margin-top:20px;border:0;border-radius:10px;background:var(--acc);color:var(--on);font:inherit;font-weight:700;cursor:pointer}button:disabled{opacity:.6;cursor:default}:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
.er{color:#ffb4a9;margin-top:8px}.sm{font-size:14px;color:var(--mute);margin-top:14px}
@media(min-width:860px){main{display:grid;grid-template-columns:1.1fr 1fr;gap:48px;align-items:center;min-height:100vh;padding:32px}.c{padding:0}h1{font-size:32px}}</style></head><body>
<main><img src="../../og/${p.img}" width="${p.w}" height="${p.h}" alt="${p.alt}"><div class="c">
<div class="when"><b>${DATES ? p.den : 'March 2027, Bangkok'}</b><span class="th">${DATES ? p.dth + '<br>' + HALL : 'มีนาคม 2570 กรุงเทพฯ'}</span></div>
<form id="f" novalidate><h1>Tell me when tickets go on sale</h1><p class="th">แจ้งฉันเมื่อเปิดขายบัตร</p>
<label for="e">Email · อีเมล</label><input id="e" type="email" maxlength="120" autocomplete="email" inputmode="email" aria-describedby="er"><p class="er" id="er" role="alert" hidden></p>
<label class="ck"><input type="checkbox" id="o"><span>Also tell me about ${p.other}${DATES ? p.od : ''}<br><span class="th">แจ้งงาน ${p.oth}${DATES ? p.odt : ''} ด้วย</span></span></label>
<label class="ck"><input type="checkbox" id="n"><span>Send me news of other Opera Siam concerts<br><span class="th">รับข่าวคอนเสิร์ตอื่นของ Opera Siam ด้วย</span></span></label>
<button id="b">Notify me · แจ้งฉัน</button><p class="sm">Opera Siam uses your email only for what you choose here. Every email has an unsubscribe link.<br>Opera Siam ใช้อีเมลเฉพาะเรื่องที่คุณเลือกไว้ และทุกอีเมลมีลิงก์ยกเลิก</p></form>
<div id="ok" tabindex="-1" hidden><h1>You’re on the list</h1><p>We’ll email you when tickets go on sale.</p><p class="th">ลงชื่อเรียบร้อย เราจะส่งอีเมลแจ้งเมื่อเปิดขายบัตร</p></div>
<div class="about"><p>${p.en}</p><p class="th">${p.th}</p></div></div></main>
<script>
const API='${API}',EV='${p.ev}',$=i=>document.getElementById(i);
const bad=m=>{$('er').textContent=m;$('er').hidden=!m};
// tickets on sale already: the same link and QR lead to the sales page, keeping ?src=
fetch(API+'?e='+EV).then(r=>r.json()).then(j=>{if(j.open&&!$('e').value)location.replace('../'+location.search)}).catch(()=>{});
$('f').onsubmit=async x=>{x.preventDefault();if($('b').disabled)return;
const v=$('e').value.trim(),ERR='Please check your email address · กรุณาตรวจอีเมลอีกครั้ง',good=/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(v);
$('e').setAttribute('aria-invalid',!good);bad(good?'':ERR);if(!good)return $('e').focus();
$('b').disabled=true;const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);let j={};
try{const r=await fetch(API,{method:'POST',signal:c.signal,body:JSON.stringify({e:EV,email:v,other:$('o').checked,news:$('n').checked,s:new URLSearchParams(location.search).get('src')||''})});j=await r.json()}catch(_){}
clearTimeout(t);$('b').disabled=false;
if(!j.ok){bad(j.error==='email'?ERR:'Not saved. Please try again. · ยังไม่ได้บันทึก กรุณากดอีกครั้ง');return}
$('f').hidden=true;$('ok').hidden=false;$('ok').focus()};
</script></body></html>
`;
for (const p of PAGES) {
  mkdirSync(`${ROOT}${p.dir}/notify`, { recursive: true });
  writeFileSync(`${ROOT}${p.dir}/notify/index.html`, html(p));
}
