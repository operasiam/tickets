// src/beam.js
var BASE = { live: "https://api.beamcheckout.com", playground: "https://playground.api.beamcheckout.com" };
function base(env) {
  return env.BEAM_API || BASE[env.BEAM_MODE] || BASE.playground;
}
var auth = (env) => "Basic " + btoa(`${env.BEAM_MERCHANT}:${env.BEAM_KEY}`);
async function beamCreate(env, { no, amt, exp, desc, redirect, origin, ev }) {
  if (env.BEAM_MODE === "mock") return { id: "mock_" + no, url: `${origin}/mock/pay?ev=${ev}&no=${encodeURIComponent(no)}` };
  if (!env.BEAM_MERCHANT || !env.BEAM_KEY) throw new Error("Beam keys not set");
  const unit = env.BEAM_UNIT === "baht" ? 1 : 100;
  const r = await fetch(base(env) + "/api/v1/payment-links", {
    method: "POST",
    headers: { authorization: auth(env), "content-type": "application/json" },
    body: JSON.stringify({
      order: { netAmount: amt * unit, currency: "THB", description: desc, referenceId: no },
      redirectUrl: redirect,
      expiresAt: new Date(exp).toISOString(),
      collectDeliveryAddress: false,
      linkSettings: {
        card: { isEnabled: true },
        qrPromptPay: { isEnabled: true },
        eWallets: { isEnabled: true },
        mobileBanking: { isEnabled: true }
      }
    })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.url) throw new Error(`Beam ${r.status} ${JSON.stringify(j).slice(0, 200)}`);
  return { id: j.id, url: j.url };
}
async function beamGet(env, id) {
  if (env.BEAM_MODE === "mock") return null;
  const r = await fetch(`${base(env)}/api/v1/payment-links/${encodeURIComponent(id)}`, { headers: { authorization: auth(env) } });
  if (!r.ok) throw new Error("Beam " + r.status);
  return await r.json();
}
async function beamVerify(env, raw, sig) {
  if (!env.BEAM_WEBHOOK_KEY || !sig) return false;
  return await beamSign(env.BEAM_WEBHOOK_KEY, raw) === sig.trim();
}
async function beamSign(keyB64, raw) {
  const keyBytes = Uint8Array.from(atob(keyB64), (c) => c.charCodeAt(0));
  const k = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(raw)));
  return btoa(String.fromCharCode(...mac));
}

// ../fidelio/index.html
var fidelio_default = `<!DOCTYPE html>
<html lang="th">
<head>
<script>/* in-app browser escape (LINE/FB/IG/Messenger/TikTok) */(function(){try{var u=navigator.userAgent||'',L=location,line=/\\bLine\\//i.test(u),fb=/FBAN|FBAV|FB_IAB|FBIOS|FB4A|Messenger|Orca-Android|Instagram/i.test(u),oth=/MicroMessenger|TikTok|musical_ly|Bytedance|KAKAOTALK/i.test(u);if(!(line||fb||oth))return;window.__IAB=line?'LINE':/Instagram/i.test(u)?'Instagram':/Messenger|Orca/i.test(u)?'Messenger':fb?'Facebook':'app';if(line&&!/[?&]openExternalBrowser=1/.test(L.search)){L.replace(L.pathname+(L.search?L.search+'&':'?')+'openExternalBrowser=1'+L.hash);return}if(/Android/i.test(u)&&!sessionStorage.getItem('iabTry')){sessionStorage.setItem('iabTry','1');L.href='intent://'+L.host+L.pathname+L.search+'#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent(L.href)+';end'}}catch(e){}})();<\/script>
<base target="_top">
<meta charset="utf-8">
<title>Fidelio \xB7 Opera Siam \xB7 4 March 2027 \u2014 Tickets</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta name="description" content="Fidelio by Beethoven \xB7 Opera Siam \xB7 Thursday 4 March 2027 \xB7 Main Hall, Thailand Cultural Centre. \u0E1C\u0E31\u0E07\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E41\u0E25\u0E30\u0E08\u0E2D\u0E07\u0E1A\u0E31\u0E15\u0E23">
<meta property="og:type" content="website">
<meta property="og:title" content="Fidelio \xB7 Opera Siam \xB7 4 March 2027">
<meta property="og:description" content="Beethoven's only opera \xB7 Main Hall, Thailand Cultural Centre">
<meta property="og:url" content="https://tickets.maxproduction.co.th/fidelio/">
<meta property="og:image" content="https://tickets.maxproduction.co.th/og/fidelio.jpg">
<meta name="twitter:card" content="summary_large_image">
<link href="https://fonts.googleapis.com/css2?family=GFS&#43;Didot&amp;family=Bodoni&#43;Moda:opsz,wght@6..96,400;6..96,500&amp;family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Montserrat:wght@300;400;500;600;700;800&amp;family=Prompt:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
<style>
:root{color-scheme:dark;--bg:#000;--card:#0b1119;--ink:#fff;--mute:#9eabbb;--line:#1f2c3d;--acc:#348dcc;--gold:#8fc8f2;--b1:#348dcc;--b2:#ff8a1f;--b3:#c9a24a;--sold:#1b2430;--held:#4d5968;--sel:#00e676;--serif:'Bodoni Moda','Didot','Bodoni 72',Georgia,serif}
html{overflow-x:clip}*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}
body{margin:0;background:radial-gradient(900px 520px at 12% -8%,#348dcc2e 0,transparent 62%),var(--bg);color:var(--ink);font:17px/1.6 "Montserrat","Prompt",system-ui,sans-serif;overflow-x:clip}
button,input{font:inherit}button{cursor:pointer;min-height:50px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:0 16px}
button:focus-visible,input:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
.pri{background:var(--acc);border-color:var(--acc);color:#fff;font-weight:600}.pri:disabled{opacity:.4;cursor:default}
.wrap{max-width:1240px;margin:0 auto;padding:0 16px}
header{position:relative;padding:34px 0 16px;text-align:start;isolation:isolate}.burst{position:absolute;z-index:-1;left:-40px;top:-60px;width:min(760px,130vw);height:auto;opacity:.95;pointer-events:none}.sslogo{position:absolute;right:0;top:22px;width:clamp(92px,17vw,170px);height:auto}.pre{color:#fff;font-size:clamp(11px,1.6vw,14px);letter-spacing:.06em;font-weight:600;margin-top:clamp(86px,16vw,150px);max-width:calc(100% - 110px)}h1{font-family:'GFS Didot','Didot','Bodoni 72',Georgia,serif;font-weight:400;font-size:clamp(44px,12vw,120px);line-height:.95;margin:10px 0 18px;letter-spacing:.01em;text-shadow:0 0 18px #000,0 0 36px #000,0 2px 6px #000;text-transform:uppercase;color:#fff;text-align:start}.top{justify-content:flex-start}.lede{font-weight:600;font-size:15px;letter-spacing:.02em;max-width:760px;margin:0 0 6px;color:#fff}.lede span{display:block;font-weight:400;color:var(--mute)}.cred{font-weight:700;font-size:clamp(16px,2.4vw,20px);margin:14px 0 4px}.cred span{font-weight:400;color:var(--mute)}.drk{color:var(--acc);font-size:14px;margin:8px 0 0}
.step{display:flex;align-items:center;gap:10px;font-size:20px;font-weight:700;margin:18px 4px 10px}.step b{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--gold);color:#03121f;font-size:17px;flex:none}
#zp svg{width:100%;height:auto;display:block}.zone{cursor:pointer;outline:none}.zone>path,.zone>rect{transition:filter .15s}.zone:hover>path,.zone:hover>rect,.zone:focus-visible>path,.zone:focus-visible>rect{filter:brightness(1.25) drop-shadow(0 0 14px #fff6)}
.prices{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:10px;margin-top:12px}.pc{display:flex;gap:12px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px;color:var(--ink);text-align:start;min-height:64px;width:100%}.pc i{width:18px;height:18px;border-radius:4px;flex:none}.pc{flex-wrap:wrap}.pc>span{flex:1 1 140px;font-size:18px;font-weight:600}.pp{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-inline-start:auto}.full{font-size:34px;font-weight:800;color:#fff;line-height:1;text-decoration:line-through;text-decoration-color:#ff2e63;text-decoration-thickness:5px}.ebp{display:flex;flex-direction:column;align-items:flex-start;font-size:30px;font-weight:800;color:var(--gold);line-height:1.05}.ebp em{font-style:normal;font-size:15px;font-weight:800;letter-spacing:.14em;background:linear-gradient(90deg,#8fc8f2,#348dcc);color:#03121f;border-radius:4px;padding:2px 7px;margin-bottom:4px}.pc small{display:block;color:var(--mute);font-size:14px}
.pm{margin-top:16px;border-top:1px solid var(--line);padding-top:12px}.pmh{font-weight:700;font-size:18px;margin-bottom:8px}.pmo{display:flex!important;align-items:center;gap:12px;border:2px solid var(--gold);border-radius:14px;padding:12px 14px;margin:0!important;color:var(--ink)!important;background:#348dcc1f}.pmo input{width:20px;height:20px;accent-color:var(--gold);flex:none}.pmo b{display:block;font-size:18px}.pmo small{color:var(--mute);font-size:14px}.qri{color:var(--gold);display:grid}.pmx{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;margin-top:10px}.pmb{display:grid;place-items:center;height:44px;border-radius:10px;background:#fff;font-weight:800;font-size:15px;opacity:.4;filter:grayscale(.3);cursor:not-allowed;user-select:none}.pmx.on .pmb{opacity:1;filter:none;cursor:default}.pmo2{margin-top:10px!important;border-color:var(--line)!important;background:transparent!important}.pmo2:has(input:checked){border-color:var(--gold)!important;background:#348dcc1f!important}.pmo.off{opacity:.5}.pmo:has(input:checked){border-color:var(--gold)}.pmo:not(:has(input:checked)){border-color:var(--line);background:transparent}a.pri{display:grid;place-items:center;text-align:center;padding:6px 14px;min-height:50px;border-radius:10px;text-decoration:none;color:#fff;font-weight:600}.pmb:first-child{font-style:italic;letter-spacing:.04em}.pmn{display:block;color:var(--mute);font-size:13px;margin-top:6px}
.zhead{display:flex;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap}.zhead strong{font-size:20px}
.top{display:flex;justify-content:center;align-items:flex-start;gap:12px}#lang{flex:none;font-weight:600}
.sub{color:var(--mute);margin:0;font-size:17px}.eb{display:inline-block;margin-top:10px;font-size:16px;font-weight:800;background:var(--acc);color:#fff;border-radius:12px;padding:6px 14px;line-height:1.35}.demo{display:inline-block;margin-top:8px;font-size:13px;color:var(--acc);border:1px solid var(--acc);border-radius:99px;padding:2px 10px}
.mapcard{background:#05080d;border:1px solid var(--line);border-radius:16px;padding:10px;overflow:hidden;position:relative}
#map{width:100%;height:auto;display:block;touch-action:manipulation}
.seat{cursor:pointer}.seat text{font-size:7px;fill:#fff;pointer-events:none;text-anchor:middle;dominant-baseline:central}
.seat.x{cursor:default}.seat.x .ch{opacity:.36}.seat.x text{display:none}.seat .xm{display:none;stroke:#ff3b3b;stroke-width:1.15;stroke-linecap:round;pointer-events:none}.seat.x .xm{display:inline}
.seat.h{cursor:default}.seat.h .ch{fill:var(--held)}.seat.s .ch{fill:var(--sel);stroke:#064d22;stroke-width:1.6;transform:scale(1.45);transform-box:fill-box;transform-origin:center}.seat.s text{fill:#032b13;font-weight:800}
.seat{outline:none;-webkit-tap-highlight-color:transparent}.seat:focus{outline:none}.seat:focus-visible .ch{stroke:#111;stroke-width:1.5}
.seat:not(.x):not(.h):hover .ch{opacity:.75}
.legend{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:16px;color:var(--mute);margin:10px 4px 0}.legend i{display:inline-block;width:14px;height:14px;border-radius:3px;vertical-align:-2px;margin-inline-end:6px}
.load{position:absolute;inset:0;display:grid;place-items:center;background:var(--card);color:var(--mute)}
.bar{position:static;background:var(--card);border-top:1px solid var(--line);margin-top:14px}
.bar .wrap{display:flex;gap:12px;align-items:center;justify-content:space-between;padding-block:10px}
.bar b{font-size:26px}.bar small{display:block;color:var(--mute);font-size:15px}
.scroller{overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch}.zoom{position:absolute;right:16px;top:16px;z-index:3;display:flex;flex-direction:column;gap:8px}.zoom button{width:56px;height:56px;padding:0;font-size:30px;font-weight:700;line-height:1;box-shadow:0 2px 8px rgb(0 0 0/.18)}.zoom button:disabled{opacity:.35}.hint{font-size:16px;color:var(--mute);margin:8px 4px 0}
.sheet{display:none;padding:0 16px 24px}
.sheet.on{display:block}.box{background:var(--card);width:min(560px,100%);margin:16px auto 0;border:1px solid var(--line);border-radius:18px;padding:20px}

.box h3{margin:0 0 4px;font-size:24px}.box label{display:block;font-size:16px;margin:10px 0 4px;color:var(--mute)}
.box input[type=text],.box input[type=email],.box input[type=tel]{width:100%;min-height:52px;font-size:18px;border:1px solid var(--line);border-radius:10px;padding:8px 12px;background:var(--bg);color:var(--ink)}
.chk{display:flex;gap:8px;align-items:center;margin-top:12px;font-size:15px}.chk input{width:20px;height:20px}
.acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.meta{font-size:16px;color:var(--mute)}
#qrb{background:#fff;padding:14px;border-radius:12px;width:max-content;margin:12px auto}
.big{text-align:center;font-size:36px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.1}.big em{font-style:normal;color:var(--acc)}
.spin{display:inline-block;width:18px;height:18px;border:3px solid rgba(215,190,130,.3);border-top-color:var(--gold);border-radius:50%;animation:sp .8s linear infinite;vertical-align:-4px;margin-right:8px}@keyframes sp{to{transform:rotate(360deg)}}.busy{position:fixed;inset:0;z-index:999;background:rgba(6,10,28,.75);display:flex;align-items:center;justify-content:center;padding:20px}.busy>div{background:var(--card);border:2px solid var(--gold);border-radius:18px;padding:28px 26px;text-align:center;color:#fff;font-size:18px;line-height:1.5;max-width:340px;box-shadow:0 10px 40px rgb(0 0 0/.5)}.busy .spin{display:block;width:54px;height:54px;border-width:6px;margin:0 auto 16px}.busy small{display:block;color:var(--mute);font-size:14px;margin-top:6px}
.cd{text-align:center;color:var(--mute);font-size:14px;margin:6px 0 12px}.err{color:var(--acc);font-size:14px;min-height:20px;margin-top:6px}
header .sub,.hint,.load,.err,.cd,#sl,.sheet h3,.sheet p,.sheet label{white-space:pre-line}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
.evi{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 4px;max-width:860px}.evi div{display:flex;flex-direction:column;align-items:flex-start;gap:2px;background:#0b1119cc;border:1px solid var(--line);border-radius:12px;padding:10px 16px;min-width:150px;flex:1 1 150px}.evi i{font-style:normal;font-size:18px}.evi b{color:#fff;font-size:15px;line-height:1.35;font-weight:600}.evi span{color:var(--mute);font-size:13px}.evi u{text-decoration:none;white-space:nowrap}.evi div:first-child{flex:1.4 1 205px}.evi div:nth-child(2){flex:.8 1 110px}.evi div:last-child{flex:2 1 320px}@media(max-width:520px){.evi div{padding:8px 12px}.evi div:first-child{flex:1.4 1 0}.evi div:nth-child(2){flex:1 1 0}.evi div:last-child{flex:1 1 100%}}
.seat.r .ch{fill:#a259ff}.seat.r text{display:inline}.seat.pr .ch{fill:#a259ff;stroke:#fff;stroke-width:1.8;transform:scale(1.35);transform-box:fill-box;transform-origin:center}.seat.pu .ch{fill:var(--sold);stroke:#a259ff;stroke-width:1.5;stroke-dasharray:2 1.5}.cdr{display:flex;gap:8px}.cdr input{flex:1}.cdr button{min-height:52px;font-weight:700;border-color:var(--gold);color:var(--gold);flex:none}.cdm{font-size:14px;min-height:20px;margin-top:6px;color:var(--mute);white-space:pre-line}.cdm.ok{color:#00e676}.cdm.bad{color:var(--acc)}.stf{text-align:center;padding:18px 0 28px}.stf button{min-height:36px;font-size:13px;background:none;border:1px dashed var(--line);color:var(--mute);padding:0 14px}.adm{border:2px solid #a259ff;background:#a259ff1a;border-radius:14px;padding:12px 14px;margin:0 0 12px}.adm b{color:#d6b8ff}.adm p{margin:4px 0 10px;color:var(--ink);font-size:14px}.adm .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.adm input{flex:1 1 180px;width:auto;height:auto;min-height:44px;font-size:16px;border:1px solid var(--line);border-radius:10px;padding:6px 10px;background:var(--bg);color:var(--ink)}.adm button{min-height:44px;font-weight:700}.adm .sv{background:#a259ff;border-color:#a259ff;color:#fff}.adm small{display:block;margin-top:8px;color:var(--mute);font-size:13px}
.ebp .reg{display:block;font-size:13px;font-weight:600;color:var(--mute);letter-spacing:0;margin-top:4px}.seat .sck{display:none}.seat.s .sck{display:inline}.seat .sck circle{fill:#16a34a;stroke:#fff;stroke-width:1.5}.seat .sck path{fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}.seat.s .ch{visibility:hidden}.seat.s text{display:none}.legend i.sck{border-radius:50%;background:#16a34a;color:#fff;font-style:normal;font-weight:900;font-size:11px;line-height:14px;text-align:center}.pmb{display:flex!important;gap:4px;align-items:center;justify-content:center;font-size:13px;font-weight:700;opacity:1!important;filter:none!important;cursor:default!important;padding:0 6px}.pmb svg{flex:none}.pmo2 .pmx{grid-template-columns:repeat(3,minmax(0,1fr))}.pmo2 .pmb{font-size:12px;gap:3px;padding:0 4px;overflow:hidden}.pmo2 .pmb svg{width:22px;height:22px}.pmo2 .pmb em{letter-spacing:-.3px}.pmo2 .pmb[title=Visa] svg{width:46px;height:30px}.pdp{margin-top:14px;border-top:1px solid var(--line);padding-top:12px;font-size:14px;line-height:1.5}.pdp label.ck{display:flex!important;gap:10px;align-items:flex-start;margin:0 0 10px!important;font-weight:400!important;color:var(--ink)!important;cursor:pointer}.pdp label.ck input{width:20px;height:20px;min-width:20px;margin:2px 0 0;accent-color:var(--gold)}.pdp small{display:block;color:var(--mute);font-size:12.5px}.pdp details{margin:0 0 6px 30px;color:var(--mute);font-size:13px}.pdp summary{cursor:pointer;color:var(--gold)}.pdp details p{margin:6px 0}
.evi i{color:var(--acc);line-height:0;margin-bottom:4px;font-style:normal}.evi div:nth-child(2) b{white-space:nowrap;font-size:32px;line-height:1.1;font-weight:700;color:#fff}.evi div:nth-child(2) span{font-size:17px;color:#fff;font-weight:600}.cond{display:block;margin-top:6px;font-size:1.3em;line-height:1.3}.cond .nm{white-space:nowrap;color:#fff;font-weight:700}.cond em{font-style:normal;font-weight:400;color:var(--mute);font-size:.72em;white-space:nowrap}
h1{letter-spacing:.03em;line-height:1.02;text-shadow:none;color:#5aa9e6!important}

/* Vienna design round 2 */
html,body{overflow-x:hidden}
header{margin:0 -16px;padding:34px 16px 16px!important;overflow:hidden;background:linear-gradient(180deg,rgba(0,0,0,.25) 0,rgba(0,0,0,.35) 45%,rgba(0,0,0,.8) 80%,#000 100%),url(https://raw.githubusercontent.com/operasiam/tickets/main/email/vienna-orch.jpg) center 60px/cover no-repeat}
.top{justify-content:flex-start!important}
.burst{left:-70px!important;top:-80px!important;width:min(360px,80vw)!important;opacity:.85!important}
.pre{margin-top:clamp(70px,14vw,130px)!important}
h1{font-family:'Bodoni 72','Bodoni Moda',Didot,'Didot LT STD',Georgia,serif!important;font-weight:500!important;font-variation-settings:'opsz' 28;color:#5aa9e6!important;letter-spacing:.005em!important;line-height:1!important;margin:10px 0 18px -2px!important;padding:0!important;text-indent:0!important;text-shadow:0 2px 10px #000!important}
.evi div:first-child b{font-size:20px!important;line-height:1.3}
.evi div:first-child span{font-size:20px!important;font-weight:400;color:var(--mute);line-height:1.3}
.evi div:nth-child(2) b{font-size:32px!important}
.evi div:nth-child(2) span{font-size:26px!important;font-weight:400!important;color:var(--mute)!important}
.evi div:last-child b{font-size:17px!important}
.evi div:last-child span{font-size:17px!important;font-weight:400;color:var(--mute)}
#go{flex-shrink:0;white-space:nowrap}
.btip{position:fixed;z-index:60;max-width:270px;background:#5aa9e6;color:#000;font-weight:700;font-size:15px;line-height:1.4;padding:10px 14px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.45);pointer-events:none;opacity:0;transform:translateY(6px) scale(.96);transition:opacity .25s,transform .25s}.btip.on{opacity:1;transform:none}

/* payment logos from Carols */
.pmb{display:flex!important;gap:4px;align-items:center;justify-content:center;font-size:13px;font-weight:700;opacity:1!important;filter:none!important;cursor:default!important;padding:0 6px}.pmb svg{flex:none}.pmo2 .pmx{grid-template-columns:repeat(3,minmax(0,1fr))}.pmo2 .pmb{font-size:12px;gap:3px;padding:0 4px;overflow:hidden}.pmo2 .pmb svg{width:22px;height:22px}.pmo2 .pmb em{letter-spacing:-.3px}.pmo2 .pmb[title=Visa] svg{width:46px;height:30px}.burst{display:none}.poster{width:clamp(110px,26vw,230px)!important;border-radius:10px;box-shadow:0 10px 30px #0009;border:1px solid #5aa9e655}.mapcard{background:#0a1029!important}.seat .ch{transition:none}.seat.h .ch{fill:var(--held)}.seat.s .ch{fill:var(--sel)}.seat:not(.x):not(.h):hover .ch{opacity:.75}.seat.r .ch{fill:#a259ff}.seat.pr .ch{fill:#a259ff;stroke:#fff;stroke-width:1.8}.seat.pu .ch{fill:var(--sold);stroke:#a259ff;stroke-width:1.5;stroke-dasharray:2 1.5}.seat .sck{display:none}.seat.s .sck{display:inline}.seat .sck circle{fill:#16a34a;stroke:#fff;stroke-width:1.5}.seat .sck path{fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}.seat.s text{display:none}
.pmo2 .pmb{height:56px!important}.pmo2 .pmb svg.mcl{width:auto!important;height:40px!important}.pmo2 .pmb[title=Visa] svg{width:84px!important;height:50px!important}.pmo2 .pmb em{font-size:14px}.pmo2 .pmb svg{width:26px;height:26px}
.pmo2 .pmb{background:transparent!important;height:50px!important}.pmb .bd{display:inline-flex;align-items:center;justify-content:center;gap:4px;background:#fff;border-radius:6px;padding:0 9px;height:34px;box-shadow:0 1px 3px rgb(0 0 0/.35);font-style:normal}.pmo2 .pmb[title=Visa] svg{width:56px!important;height:34px!important}.pmo2 .pmb svg.mcl{height:30px!important}.pmb[title="QR PromptPay"] .bd{background:#1a3c6e;padding:0}.pmb[title="QR PromptPay"] .bd em{background:transparent!important}
@media(max-width:520px){.pmo2 .pmb{padding:0 2px!important;gap:2px!important}.pmo2 .pmb em{font-size:10.5px!important;letter-spacing:-.4px}.pmo2 .pmb[title="QR PromptPay"] em{padding:3px 4px!important;font-size:9px!important;letter-spacing:-.5px!important}.pmo2 .pmb svg{width:18px!important;height:18px!important}.pmo2 .pmb svg.mcl{width:auto!important;height:34px!important}.pmo2 .pmb[title=Visa] svg{width:64px!important;height:40px!important}}
@media(max-width:520px){.pmb[title=ShopeePay] .bd{padding:0 7px;gap:3px}.pmb[title=ShopeePay] .bd em{font-size:9.5px!important;letter-spacing:-.3px!important}.pmb[title=ShopeePay] .bd svg{width:15px!important;height:15px!important}.pmb[title=TrueMoney] .bd{padding:0 7px}}

@media(max-width:520px){.pmb .bd{padding:0 5px;height:30px}.pmo2 .pmb[title=Visa] svg{width:46px!important;height:28px!important}.pmo2 .pmb svg.mcl{height:26px!important}}

/* about the concert (\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E04\u0E2D\u0E19\u0E40\u0E2A\u0E34\u0E23\u0E4C\u0E15\u0E41\u0E1A\u0E1A\u0E1E\u0E31\u0E1A\u0E44\u0E14\u0E49) */
.about{margin:14px 0 4px;max-width:860px;border:1px solid var(--line);border-radius:12px;background:#0b1119cc}
.about summary{cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;color:#fff;font-weight:600;font-size:15px}
.about summary::-webkit-details-marker{display:none}
.about summary span{font-weight:300;color:var(--mute)}
.about summary::after{content:'';width:9px;height:9px;border-right:2px solid var(--gold);border-bottom:2px solid var(--gold);transform:rotate(45deg);margin:-4px 4px 0 0;transition:transform .2s;flex:none}
.about[open] summary::after{transform:rotate(225deg);margin-top:4px}
.about .ab{padding:0 16px 16px;border-top:1px solid var(--line)}
.about h4{margin:16px 0 6px;color:var(--gold);font-size:13px;letter-spacing:.08em;text-transform:uppercase;font-weight:600}
.about p{margin:0 0 4px;font-size:15px;line-height:1.65;color:#fff}
.about p.en{color:var(--mute);font-weight:300;margin-bottom:12px}
.about .who{font-size:15px;line-height:1.7;color:#fff}
.about a{color:var(--gold)}

/* \u0E2B\u0E19\u0E49\u0E32\u0E41\u0E23\u0E01 = \u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E04\u0E2D\u0E19\u0E40\u0E2A\u0E34\u0E23\u0E4C\u0E15 \xB7 \u0E2B\u0E19\u0E49\u0E32 #book = \u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E41\u0E25\u0E30\u0E08\u0E48\u0E32\u0E22\u0E40\u0E07\u0E34\u0E19 */
body:not(.book) #zp,body:not(.book) #pr,body:not(.book) #mc,body:not(.book) .bar,body:not(.book) .sub,body:not(.book) #tst,body:not(.book) .bk{display:none!important}
body.book .about,body.book .cta{display:none!important}
body.book .lede,body.book .cred,body.book .pre,body.book .drk,body.book .sslogo{display:none!important}
body.book #ev{font-size:clamp(34px,7vw,56px)!important}
body:not(.book) .about{max-width:none;border:0;background:none;margin-top:22px}
body:not(.book) .about summary{display:none}
body:not(.book) .about .ab{padding:0;border-top:0}
body:not(.book) .about p,body:not(.book) .about .who{font-size:16px;max-width:none}
.cta{display:flex;justify-content:center;margin:30px 0 46px}
.cta.top{margin:18px 0 4px}
.cta button{font:inherit;font-size:18px;font-weight:700;line-height:1.3;padding:16px 28px;border:0;border-radius:999px;background:var(--acc);color:#fff;cursor:pointer;width:min(440px,100%)}
.cta button span{display:block;font-size:14px;font-weight:400;opacity:.85}
.bk{display:inline-flex;align-items:center;gap:6px;margin:6px 0 10px;color:var(--gold);font-size:15px;text-decoration:none}

/* \u0E15\u0E31\u0E4B\u0E27\u0E1A\u0E19\u0E08\u0E2D\u0E2B\u0E25\u0E31\u0E07\u0E08\u0E48\u0E32\u0E22\u0E40\u0E07\u0E34\u0E19 + \u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14 + \u0E41\u0E01\u0E49\u0E2D\u0E35\u0E40\u0E21\u0E25 */
.mytk{margin:10px 0 4px}.mytk .tkimg{width:100%;max-width:300px;display:block;margin:12px auto 6px;border-radius:12px;box-shadow:0 6px 24px rgb(0 0 0/.35)}
.mytk .tkdl{display:block;text-align:center;background:var(--gold);color:#16120c;border-radius:999px;padding:13px;font-weight:700;margin:6px 0 4px;text-decoration:none}
.mytk .tkh{text-align:center;font-size:13px;color:var(--mute);margin:0 0 14px}
.mytk .fxa{color:var(--gold)}.mytk .fxr{display:none;gap:8px;margin-top:8px}.mytk .fxr.on{display:flex}.mytk .fxr input{flex:1}

/* John design notes \xB7 Dec 2026 */
.sponsors{display:none!important}
.cred{margin-top:10px}
.evi{display:grid!important;grid-template-columns:1fr 1fr;gap:10px;max-width:860px}
.evi div{min-width:0!important;flex:none!important;padding:12px 16px!important}
.evi div:last-child{grid-column:1/-1}
.evi b,.evi div:first-child b,.evi div:nth-child(2) b,.evi div:last-child b{font-family:"Montserrat","Prompt",sans-serif!important;font-size:18px!important;font-weight:600!important;color:#fff!important;line-height:1.4!important;white-space:normal!important}
.evi span,.evi div:first-child span,.evi div:nth-child(2) span,.evi div:last-child span{font-family:"Prompt","Montserrat",sans-serif!important;font-size:14px!important;font-weight:400!important;color:var(--mute)!important;line-height:1.4!important}
@media(max-width:520px){.evi b,.evi div:first-child b,.evi div:nth-child(2) b,.evi div:last-child b{font-size:16px!important}.evi span,.evi div:first-child span,.evi div:nth-child(2) span,.evi div:last-child span{font-size:13px!important}}
.presby{margin:34px 0 10px;padding-top:14px;border-top:1px solid var(--line);font-size:12px;line-height:1.6;color:var(--mute);text-align:center}
body.book .presby{display:none}
.mbar{display:none}
@media(max-width:899px){body:not(.book) .mbar{display:block;position:fixed;left:0;right:0;bottom:0;z-index:50;padding:8px 12px calc(8px + env(safe-area-inset-bottom));background:rgba(0,0,0,.92);border-top:1px solid var(--line);backdrop-filter:blur(8px)}
.mbar button{width:100%;min-height:48px;border:0;border-radius:999px;background:var(--btn);color:var(--btnink);font-weight:700;font-size:16px}
body:not(.book){padding-bottom:76px}}
:root{--btn:var(--acc);--btnink:#fff}

/* Vienna follows the Carols template, blue accent from the poster */
:root{--bg:#000;--gold:#5aa9e6;--card:#0b1119;--line:#22324a;--mute:#a7b3c4}
body{background:radial-gradient(900px 520px at 12% -8%,#348dcc2e 0,transparent 62%),#000!important}
header{margin:0!important;padding:34px 0 16px!important;overflow:visible!important;background:none!important}
h1{font-family:var(--serif)!important;font-weight:400!important;font-optical-sizing:none;font-variation-settings:'opsz' 30!important;font-size:clamp(54px,15.5vw,150px)!important;line-height:.92!important;margin:10px 0 18px!important;letter-spacing:.005em!important;text-shadow:none!important;color:var(--gold)!important}
.evi i{color:var(--gold)!important}
.poster{width:clamp(110px,26vw,230px)!important;border-radius:10px;box-shadow:0 10px 30px #0009;border:1px solid #5aa9e655}
@media(min-width:900px){header{position:relative;padding-left:440px!important;min-height:640px;padding-top:28px!important}header .pre{margin-top:0!important}header h1{font-size:clamp(54px,7vw,112px)!important}.sslogo.poster{position:absolute!important;left:0!important;right:auto!important;top:34px!important;width:410px!important}}
@media(max-width:899px){.sslogo.poster{position:static!important;display:block;width:min(88vw,420px)!important;margin:16px auto 0}header .pre{margin-top:18px!important}}
@media(min-width:600px) and (max-width:899px){.sslogo.poster{width:min(76vw,600px)!important}}
.pwrap{display:block;position:relative;overflow:hidden}.pwrap .pin{display:block}.pwrap img{display:block;width:100%;height:auto}
body.book .pwrap{display:none!important}

.eb{margin:14px 0 4px!important}

/* John round 3: one column, solid background */
body:not(.book) .wrap{max-width:680px!important;padding:0 20px!important;margin:0 auto!important}
body:not(.book) header{padding:28px 0 16px!important;padding-left:0!important;margin:0!important;min-height:0!important;text-align:start}
body:not(.book) .sslogo.poster{position:static!important;display:block!important;width:100%!important;max-width:none!important;margin:0 0 24px!important;left:auto!important;top:auto!important}
body:not(.book) .pre{margin:0!important;max-width:none!important}
body:not(.book) h1{font-size:clamp(54px,13vw,96px)!important;margin:10px 0 18px!important;padding:0!important;text-indent:0!important}
body:not(.book) .lede,body:not(.book) .evi,body:not(.book) .about,body:not(.book) .drk,body:not(.book) .presby{max-width:none!important;margin-left:0!important;margin-right:0!important}
body:not(.book) .evi div{margin:0!important}
body:not(.book) .cta{display:block!important;margin:24px 0 8px!important}
body:not(.book) .cta button{display:block;width:100%!important;max-width:none!important;margin:0!important}
.mbar{padding-left:20px!important;padding-right:20px!important}
.mbar button{display:block;width:100%!important;max-width:640px!important;margin:0 auto!important}
body{background:#000!important}

/* From Vienna to Bangkok: title like the official poster */
h1#ev{color:#fff!important;font-family:var(--serif)!important;font-weight:400!important;letter-spacing:.01em!important}
.gala{font-family:var(--serif);font-weight:400;text-transform:uppercase;color:#fff;font-size:clamp(17px,4.6vw,30px);line-height:1.15;letter-spacing:.02em;margin:-10px 0 16px}
body.book .gala{display:none}
body:not(.book) h1#ev{font-size:clamp(40px,11.2vw,92px)!important}

/* ===== Fidelio \xB7 \u0E18\u0E35\u0E21\u0E2A\u0E35\u0E04\u0E23\u0E35\u0E21/\u0E17\u0E2D\u0E07\u0E2D\u0E48\u0E2D\u0E19 (\u0E44\u0E21\u0E48\u0E43\u0E2B\u0E49\u0E2A\u0E31\u0E1A\u0E2A\u0E19\u0E01\u0E31\u0E1A\u0E07\u0E32\u0E19\u0E2D\u0E37\u0E48\u0E19) ===== */
:root{color-scheme:light;--bg:#ecdcb2;--card:#f6ecd2;--ink:#2b2112;--mute:#6e5f40;--line:#cdb987;--acc:#8a671b;--gold:#8a671b;--sold:#cfc3a3;--held:#8d8678;--blk:#7a3fa6;--sel:#16a34a;--btn:#8a671b;--btnink:#fbf4e2;--serif:'Bodoni Moda','Didot','Bodoni 72',Georgia,serif}
html,body{background:#ecdcb2!important;color:var(--ink)}
body{background:radial-gradient(900px 520px at 12% -8%,#fbf4e3 0,transparent 62%),#ecdcb2!important}
header{padding-left:0!important;min-height:0!important}
.pre,.lede,.gala,h1#ev,.cred,.about summary,.about p,.about .who,.busy>div{color:var(--ink)!important}
h1#ev{color:#6b4f12!important}
.lede span,.about p.en{color:var(--mute)!important}
.evi div,.about{background:#f6ecd2cc!important}
.evi b,.evi div:first-child b,.evi div:nth-child(2) b,.evi div:last-child b{color:var(--ink)!important}
.mapcard{background:#fbf4e3!important}
.mbar{background:rgba(236,220,178,.95)!important}
.pri{color:#fbf4e2}.cta button{color:#fbf4e2}
.ebp em{background:linear-gradient(90deg,#d9b45a,#8a671b)!important;color:#fbf4e2!important}
.busy{background:rgba(60,45,15,.55)!important}
.soon{margin:14px 0 4px;padding:12px 16px;border:2px solid #8a671b;border-radius:12px;background:#fbf4e3;color:var(--ink);font-size:15px;line-height:1.5}
.pdraft{grid-column:1/-1;margin:2px 4px;color:var(--mute);font-size:14px}
.lvt{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}
.lvt button{flex:1 1 130px;min-height:54px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.25;font-weight:700;font-size:15px;background:var(--card);color:var(--ink)}
.lvt button small{font-weight:400;font-size:12.5px;color:var(--mute)}
.lvt button.on{background:var(--acc);border-color:var(--acc);color:#fbf4e2}.lvt button.on small{color:#f3e6c4}
#map .rl{font-size:10px;font-weight:700;fill:var(--mute)}
#map .lvb{fill:#f6ecd2;stroke:#cdb987;stroke-width:1.5}
#map .lvn{font-size:15px;font-weight:800;letter-spacing:2px;fill:#8a671b}
#map .blk{fill:var(--blk);opacity:.35}
.seat text{fill:#fff}
/* \u0E2B\u0E19\u0E49\u0E32\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E42\u0E0B\u0E19 */
#map.ov .seat,#map.ov .rl{display:none}#map.ov .blk{display:none}
#map:not(.ov) #zov{display:none}
#map .za{cursor:pointer;outline:none}#map .za>g{opacity:.92;transition:filter .15s}
#map .za:hover>g,#map .za:focus-visible>g{filter:brightness(1.15) drop-shadow(0 0 6px #0006)}
#map .za.full>g{opacity:.35}
#map .zt,#map .zs{text-anchor:middle;fill:#fff;paint-order:stroke;stroke:#0007;stroke-width:3px;pointer-events:none;font-weight:800}
#map .zt{font-size:22px}#map .zs{font-size:15px;font-weight:600}
#map .seat.dim,#map .rl[data-r],#map:not(.ov) .blk{display:none}
.zhead{margin:0 0 10px}.zhead button{min-height:44px;font-weight:700;background:var(--acc);border-color:var(--acc);color:#fbf4e2}.zhead strong{font-size:18px}
#map .zt.zw{font-size:17px}#map .zs.zw{font-size:12.5px}#map .zt.zc{font-size:15px}
#map .zx{text-decoration:line-through;text-decoration-thickness:3px;opacity:.85}#map .ze{fill:#fff6c8;font-size:.82em}
</style>
<!-- Meta Pixel: Opera Siam Tickets -->
<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','1147520791503390');fbq('track','PageView');
window.PX=function(ev,d,id){try{d=Object.assign({content_name:'Fidelio',content_category:'Opera',currency:'THB'},d||{});fbq('track',ev,d,id?{eventID:id}:undefined)}catch(e){}};<\/script>
<noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=1147520791503390&ev=PageView&noscript=1"/></noscript>
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzNzQgOTkzIj48cGF0aCBmaWxsPSIjOGE2NzFiIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGQ9Ik0xNzQuOCA5ODEuN0wxNjMuMCA5NzAuNUwxNjMuMCA4NzUuN0wxNjMuMCA3ODEuMEwxNTYuMCA3NzUuM0MxNTIuMCA3NzIuMCAxNDkuMCA3NjguOCAxNDkuMCA3NjcuOEMxNDkuMCA3NjUuNiAxNTYuMSA3NTcuNiAxNjAuMiA3NTUuMkwxNjMuMCA3NTMuNkwxNjMuMCA2MTYuNUMxNjMuMCA0NjkuNyAxNjMuMSA0NzIuNyAxNTguMCA0NjEuM0MxNTYuOSA0NTguNiAxNTMuNyA0NTMuMSAxNTEuMCA0NDguOUMxNDUuMyA0NDAuNCAxNDQuOSA0MzcuNCAxNDguNiA0MzMuOUMxNTMuNSA0MjkuNCAxNTYuMSA0MjMuNCAxNTguNyA0MTAuOEMxNjIuMiAzOTMuNSAxNjIuMyAzODUuMSAxNTguNyAzNzcuOUMxNTQuMSAzNjguNCAxNTMuMyAzNjguMiAxNDguMCAzNzQuOEMxMzQuMyAzOTEuOSAxMTMuOSA0MDEuMiA4OS41IDQwMS4yQzY1LjAgNDAxLjMgNDcuNiAzOTQuNSAzMS41IDM3OC41QzQuNyAzNTEuOCA3LjAgMzEyLjYgMzYuOSAyODcuM0M0MC41IDI4NC4yIDQzLjYgMjgxLjQgNDMuOCAyODEuMUM0My45IDI4MC43IDQxLjAgMjc4LjkgMzcuMyAyNzcuMUMxMC4yIDI2My44IC0zLjEgMjQxLjYgMC44IDIxNi4zQzQuMCAxOTUuNyAxNS4xIDE4My4zIDQ1LjkgMTY1LjlDNjQuMyAxNTUuNSA2OS4wIDE1MC4zIDY5LjAgMTQwLjNDNjkuMSAxMTguMyA4NC4wIDk0LjggMTA0LjcgODQuMkMxMTcuMCA3Ny44IDEyNS45IDc1LjggMTQxLjYgNzUuNkwxNTQuNyA3NS41TDE1Mi4yIDY5LjBDMTUwLjMgNjQuMCAxNDkuNyA2MC41IDE0OS42IDU0LjBDMTQ5LjUgNDEuNiAxNTEuNSAzOC4wIDE3MC43IDE3LjNDMTc5LjIgOC4xIDE4Ni40IDAuMyAxODYuNiAwLjFDMTg3LjIgLTAuNiAxODkuOSAyLjEgMjA1LjQgMTguNUMyMjMuOSAzOC4xIDIyNS40IDQwLjggMjI1LjQgNTMuNUMyMjUuMyA2Mi4xIDIyNC45IDY0LjAgMjIwLjYgNzQuMEMyMjAuMSA3NS4zIDIyMC44IDc1LjUgMjI0LjUgNzUuMkMyMzAuOSA3NC42IDI0Ny42IDc2LjcgMjU2LjIgNzkuMUMyODUuMSA4Ny4xIDMwNC45IDExMS4zIDMwNS4wIDEzOC45QzMwNS4wIDE0OS40IDMwOS43IDE1NS40IDMyNS4xIDE2NC40QzM1MS4xIDE3OS41IDM1OC44IDE4NS41IDM2NS4yIDE5NS40QzM3NS45IDIxMi4wIDM3Ni4yIDIzNi4xIDM2NS45IDI1Mi41QzM1OS42IDI2Mi42IDM0Ni4yIDI3My44IDMzNC44IDI3OC41TDMzMC41IDI4MC4zTDM0MS4wIDI5MC45QzM1Ni4yIDMwNi4yIDM2MS4wIDMxNi42IDM2MS4wIDMzNC41QzM2MS4wIDM3Mi4yIDMyOC42IDQwMS4wIDI4NS45IDQwMS4wQzI2NC4yIDQwMS4wIDI0Ni43IDM5NC4yIDIzMS41IDM3OS44TDIyMi45IDM3MS43TDIxOS44IDM3NC42QzIxMi4xIDM4MS45IDIxMC44IDM5My4wIDIxNi40IDQwNC43TDIxOS44IDQxMS44TDIxNy44IDQxNy41TDIxNS43IDQyMy4xTDIyMi4zIDQyOS44QzIzMS4zIDQzOC45IDIzMS4yIDQ0MC43IDIyMS4yIDQ1MS4yQzIxNi43IDQ1NS45IDIxNi43IDQ1NS45IDIxNC41IDQ2OS4yQzIxMi4yIDQ4Mi40IDIxMi4yIDQ4My4xIDIxMS45IDYxNS43TDIxMS41IDc0OC45TDIxOC4zIDc1OC4wTDIyNS4wIDc2Ny4wTDIyMS4xIDc3Mi4wQzIxNS41IDc3OS4xIDIxMi44IDc4Ni43IDIxMy4yIDc5NC45TDIxMy41IDgwMS41TDI2Mi42IDgwMi4wTDMxMS42IDgwMi41TDMxNS43IDgwNS4yQzMxOC4wIDgwNi43IDMyMS4wIDgwOS40IDMyMi40IDgxMS4zTDMyNS4wIDgxNC43TDMyNS4wIDg2My45QzMyNS4wIDkyMC4zIDMyNS42IDkxNi4zIDMxNS43IDkyMi4wTDMxMC41IDkyNS4wTDI2Mi4yIDkyNS4wQzIzNS43IDkyNS4wIDIxMy45IDkyNS4xIDIxMy45IDkyNS4yQzIxMy44IDkyNS40IDIxMy4yIDkzNS4zIDIxMi41IDk0Ny4yQzIxMS40IDk2Ni40IDIxMS4wIDk2OS4zIDIwOS4xIDk3Mi40QzIwNi41IDk3Ni41IDE4OS4zIDk5My4wIDE4Ny42IDk5Mi45QzE4Ny4wIDk5Mi45IDE4MS4yIDk4Ny45IDE3NC44IDk4MS43Wk0yODEuNCA4ODMuMkMyODEuNyA4ODEuMiAyODIuMCA4NzAuNiAyODIuMCA4NTkuOEwyODIuMCA4NDAuMEwyNzEuNSA4NDAuMEwyNjEuMCA4NDAuMEwyNjEuMCA4NjMuNUwyNjEuMCA4ODcuMEwyNzAuOSA4ODcuMEwyODAuNyA4ODcuMEwyODEuNCA4ODMuMlpNMTAxLjAgMzc5LjZDMTExLjEgMzc3LjQgMTI4LjkgMzY4LjMgMTI3LjUgMzY2LjFDMTI3LjMgMzY1LjcgMTI0LjUgMzY0LjggMTIxLjMgMzY0LjFDMTEyLjkgMzYyLjIgMTAyLjkgMzU4LjMgMTAwLjMgMzU1LjhDOTYuNSAzNTIuMiA5Ny42IDM0Mi4yIDEwMi42IDMzMy43QzEwMy42IDMzMS45IDEwNC4wIDMzMi4wIDEwOC43IDMzNC45QzEyNC40IDM0NC42IDEzNi43IDM0Mi4xIDE0Mi42IDMyOC4xQzE0NC44IDMyMi45IDE0NC4zIDMyMC4wIDE0MC4yIDMxMy4xQzEzMy4wIDMwMC45IDExOS41IDI5MS43IDEwNC4wIDI4OC40QzgwLjMgMjgzLjQgNTMuMCAyOTYuMCA0Mi45IDMxNi42QzM5LjcgMzIzLjEgMzkuNSAzMjQuMSAzOS41IDMzNC4wQzM5LjUgMzQ3LjIgNDIuMCAzNTMuMSA1Mi4wIDM2My4wQzYyLjggMzczLjggNzQuMiAzNzguNyA5My41IDM4MC45Qzk0LjAgMzgwLjkgOTcuNCAzODAuMyAxMDEuMCAzNzkuNlpNMjk4LjMgMzc3LjlDMzI0LjMgMzY5LjIgMzQwLjAgMzQ2LjMgMzM0LjYgMzI1LjBDMzI1LjEgMjg3LjkgMjcyLjggMjc0LjggMjQzLjUgMzAyLjJDMjMxLjYgMzEzLjIgMjI4LjggMzIyLjcgMjM0LjMgMzMyLjVDMjM5LjUgMzQxLjcgMjQ2LjIgMzQyLjggMjYyLjggMzM3LjVDMjY3LjQgMzM2LjEgMjcxLjggMzM1LjEgMjcyLjYgMzM1LjRDMjc2LjQgMzM2LjkgMjc4LjEgMzQ3LjQgMjc1LjYgMzUzLjNDMjc0LjQgMzU2LjIgMjczLjIgMzU2LjkgMjYwLjYgMzYxLjRDMjUzLjEgMzY0LjEgMjQ3LjAgMzY2LjUgMjQ3LjAgMzY2LjlDMjQ3LjAgMzY3LjggMjU2LjUgMzczLjUgMjYxLjMgMzc1LjVDMjczLjIgMzgwLjQgMjg3LjkgMzgxLjQgMjk4LjMgMzc3LjlaTTE5My40IDMwNy41QzIwMi44IDMwMy4wIDIwMS4zIDI5MS4wIDE5MC45IDI4OC4wQzE4Ni4wIDI4Ni42IDE4MS40IDI4Ny44IDE3Ny40IDI5MS41QzE2OC4wIDMwMC40IDE4MC45IDMxMy40IDE5My40IDMwNy41Wk0xNjUuNSAyNzIuMkMxNjUuNSAyNjAuNCAxNjMuMSAyNTQuNiAxNTQuOCAyNDYuMUMxNDguNiAyMzkuNyAxMzYuNCAyMzEuMCAxMzMuOCAyMzEuMEMxMzEuMiAyMzEuMCAxMjAuOSAyMzUuMyAxMTYuNSAyMzguM0wxMTIuOCAyNDAuOEwxMjUuMiAyNTEuM0MxNjAuMSAyODEuMCAxNjMuNSAyODMuOCAxNjQuNSAyODIuOEMxNjUuMSAyODIuMyAxNjUuNSAyNzcuNSAxNjUuNSAyNzIuMlpNMjM3LjUgMjYwLjVDMjUwLjIgMjQ5LjYgMjYwLjUgMjQwLjIgMjYwLjUgMjM5LjZDMjYwLjUgMjM3LjggMjQ5LjcgMjMzLjAgMjQ0LjIgMjMyLjNDMjM3LjQgMjMxLjUgMjMwLjMgMjM1LjAgMjIxLjQgMjQzLjJDMjEwLjUgMjUzLjUgMjA1LjYgMjY3LjYgMjA5LjAgMjc5LjlMMjEwLjEgMjg0LjJMMjEyLjMgMjgyLjNDMjEzLjUgMjgxLjIgMjI0LjggMjcxLjQgMjM3LjUgMjYwLjVaTTcxLjQgMjYzLjhDNzMuOCAyNjMuMSA3Ny4zIDI2MC44IDc5LjggMjU4LjNDODQuNyAyNTMuMyA4NS4yIDI1MS42IDgxLjIgMjUyLjdDNzkuNyAyNTMuMiA3NC45IDI1My41IDcwLjUgMjUzLjVDNjIuNyAyNTMuNSA2Mi41IDI1My40IDYxLjYgMjUwLjdDNjAuMiAyNDYuOSA2Mi40IDIzOS4zIDY1LjcgMjM1LjhMNjguNCAyMzMuMEw4MS4yIDIzMy43TDk0LjEgMjM0LjNMODYuNSAyMjYuOUM3Ny4xIDIxNy44IDcwLjcgMjA5LjQgNjQuOSAxOTguN0M1OS45IDE4OS4yIDU3LjEgMTg2LjAgNTMuNyAxODYuMEM1MC4xIDE4Ni4wIDM4LjAgMTkyLjQgMzQuMiAxOTYuM0wzMC45IDE5OS43TDM1LjAgMjA2LjdDMzcuMiAyMTAuNSAzOS4wIDIxNC4xIDM5LjAgMjE0LjVDMzkuMCAyMTUuMCAzNy4zIDIxNy42IDM1LjEgMjIwLjVDMzAuMiAyMjYuOSAyNi4wIDIzNS4yIDI2LjAgMjM4LjNDMjYuMCAyNDMuMyAzNC43IDI1My43IDQzLjcgMjU5LjNDNTIuMiAyNjQuNiA2Mi44IDI2Ni4zIDcxLjQgMjYzLjhaTTMyMS4xIDI2My4xQzMzNi45IDI1Ny43IDM0NS4zIDI0OS42IDM0Ny41IDIzNy44QzM0OC41IDIzMi43IDM0Ny42IDIzMC43IDM0MS40IDIyMy44QzMzOC40IDIyMC41IDMzNi4wIDIxNy4xIDMzNi4wIDIxNi4zQzMzNi4wIDIxNS41IDMzNy40IDIxMS44IDMzOS4wIDIwOC4wQzM0MC42IDIwNC4yIDM0Mi4wIDIwMC41IDM0Mi4wIDE5OS43QzM0Mi4wIDE5Ni4zIDMyOC4zIDE4Ny41IDMxOS45IDE4NS41QzMxNy41IDE4NC45IDMxNy4xIDE4NS40IDMxMy4xIDE5My42QzMwNy43IDIwNC45IDMwMi40IDIxMi4yIDI5MS4xIDIyNC4yTDI4Mi4wIDIzMy44TDI5NS42IDIzNC4yQzMwOC4yIDIzNC41IDMwOS4zIDIzNC43IDMxMS4wIDIzNi43QzMxMy4yIDIzOS40IDMxNC4zIDI0Ni42IDMxMy40IDI1MS42TDMxMi43IDI1NS4zTDMwMS43IDI1NC43TDI5MC43IDI1NC4wTDI5My41IDI1Ny4wQzMwMC42IDI2NC41IDMxMC44IDI2Ni43IDMyMS4xIDI2My4xWk0yMTcuNCAyMjUuOEMyMjUuNyAyMjAuMSAyMzMuMyAyMTYuOSAyNTEuMCAyMTEuNUMyNjguOSAyMDYuMSAyNzQuNyAyMDMuMyAyODAuMCAxOTcuM0MyODYuNCAxOTAuMCAyODcuNyAxNzkuMiAyODMuMiAxNzAuM0MyODAuNiAxNjUuMyAyNzguNyAxNjMuNiAyNzEuNSAxNjAuNEMyNjIuMCAxNTYuMCAyNTcuMSAxNTYuMCAyNTEuMyAxNjAuM0MyNDguNiAxNjIuMiAyNDUuNiAxNjQuOCAyNDQuNiAxNjUuOUwyNDIuNyAxNjguMEwyNTEuMiAxNjguMEMyNjEuOSAxNjguMCAyNjIuNSAxNjguNSAyNjEuNSAxNzcuNkMyNjAuNyAxODUuMiAyNTguNyAxODcuOSAyNTIuMiAxODkuOEMyNDQuMSAxOTIuMyAyMzkuOSAxOTEuNSAyMzEuMCAxODUuOEMyMjEuNCAxNzkuNyAyMjIuNyAxNzkuMSAyMTUuNiAxOTIuOUMyMTAuNCAyMDMuMSAyMDYuNiAyMTQuMCAyMDQuNSAyMjUuMUMyMDIuMSAyMzguMCAyMDIuMiAyMzguNCAyMDcuMiAyMzMuN0MyMDkuNiAyMzEuNiAyMTQuMSAyMjguMCAyMTcuNCAyMjUuOFpNMTcwLjUgMjI2LjhDMTY4LjEgMjE1LjIgMTYzLjAgMjAwLjAgMTU4LjAgMTg5LjdDMTU1LjcgMTg0LjkgMTUzLjUgMTgxLjAgMTUzLjIgMTgxLjBDMTUyLjkgMTgxLjAgMTQ3LjIgMTgzLjUgMTQwLjUgMTg2LjVDMTI2LjUgMTkyLjggMTI3LjIgMTkyLjYgMTIyLjEgMTkwLjFDMTEyLjkgMTg1LjQgMTEwLjMgMTgwLjIgMTEzLjEgMTcyLjNDMTE0LjAgMTY5LjYgMTE0LjcgMTY5LjIgMTE5LjMgMTY4LjZDMTIyLjIgMTY4LjMgMTI2LjAgMTY4LjAgMTI3LjggMTY4LjBDMTI5LjUgMTY4LjAgMTMxLjAgMTY3LjYgMTMxLjAgMTY3LjJDMTMxLjAgMTY2LjIgMTI1LjQgMTYwLjkgMTIyLjAgMTU4LjdDMTE2LjYgMTU1LjAgMTAzLjIgMTU4LjEgOTUuOSAxNjQuN0M4OS40IDE3MC42IDg2LjkgMTgzLjcgOTAuNyAxOTEuOEM5NS4wIDIwMC45IDEwMi45IDIwNS44IDEyMi4wIDIxMS41QzE0My44IDIxNy45IDE1NC44IDIyMy4xIDE2Ni4wIDIzMi40QzE2OS4wIDIzNS4wIDE3MS42IDIzNi42IDE3MS44IDIzNi4wQzE3Mi4wIDIzNS41IDE3MS40IDIzMS4zIDE3MC41IDIyNi44Wk0yMDEuMSAxODQuNUMyMDguMyAxNzIuNCAyMTUuMyAxNjAuOSAyMTYuNyAxNTkuMEMyMjAuOCAxNTMuMiAyMTguNiAxNDYuNSAyMTAuNyAxNDEuMEMyMDguOCAxMzkuNiAyMDIuNyAxMzUuMCAxOTcuMiAxMzAuOEwxODcuMiAxMjMuMUwxNzQuNyAxMzMuMEMxNTIuNCAxNTAuNiAxNTIuMSAxNTIuNiAxNjguOCAxNzUuN0MxNzYuMyAxODYuMiAxODQuMSAyMDAuMyAxODUuNiAyMDYuM0MxODYuMSAyMDguNCAxODYuNSAyMDguOCAxODcuMSAyMDcuOEMxODcuNiAyMDcuMSAxOTMuOSAxOTYuNiAyMDEuMSAxODQuNVpNMTM4LjUgMTQxLjlDMTM5LjcgMTM4LjIgMTQ1LjMgMTMyLjggMTU2LjYgMTI0LjRDMTcyLjUgMTEyLjcgMTc0LjAgMTA5LjggMTY3LjMgMTA0LjBDMTU1LjkgOTQuMCAxMzYuMiA5Mi4xIDEyMC4yIDk5LjVDMTA4LjMgMTA1LjAgOTguMCAxMTguOSA5OC4wIDEyOS42Qzk4LjAgMTQwLjEgOTYuOSAxMzkuNyAxMzYuNyAxNDMuOUMxMzcuMyAxNDMuOSAxMzguMiAxNDMuMSAxMzguNSAxNDEuOVpNMjU3LjcgMTQxLjNMMjc0LjAgMTM5LjZMMjc1LjYgMTM1LjNDMjgyLjUgMTE3LjQgMjU5LjQgOTUuMCAyMzQuMSA5NS4wQzIyMy4yIDk1LjAgMjA0LjAgMTAyLjEgMjA0LjAgMTA2LjJDMjA0LjAgMTEyLjQgMjA5LjQgMTE5LjEgMjIwLjUgMTI2LjVDMjI4LjYgMTMyLjAgMjM3LjAgMTM5LjggMjM3LjAgMTQyLjBDMjM3LjAgMTQzLjQgMjM5LjAgMTQzLjMgMjU3LjcgMTQxLjNaTTE5Mi44IDc3LjJDMTk4LjMgNjkuMiAyMDIuMCA2MS41IDIwMi4wIDU4LjRDMjAyLjAgNTQuOSAxOTguMyA1MC4xIDE5Mi4xIDQ1LjZDMTg2LjIgNDEuMiAxODUuNSA0MS40IDE3OC42IDQ5LjFDMTcyLjggNTUuNiAxNzEuMSA2MC41IDE3My40IDY0LjdDMTc1LjUgNjguOSAxODYuOCA4My4wIDE4OC4wIDgzLjBDMTg4LjUgODMuMCAxOTAuNyA4MC40IDE5Mi44IDc3LjJaIi8+PC9zdmc+">
<style id="kv">
/* ===== Fidelio key vision: Cormorant + Montserrat, key motif ===== */
:root{--kvd:#14110b;--kvc:#f9f1d0;--kvg:#f2c96a;--key:url("data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzNzQgOTkzIj48cGF0aCBmaWxsPSIjMDAwIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGQ9Ik0xNzQuOCA5ODEuN0wxNjMuMCA5NzAuNUwxNjMuMCA4NzUuN0wxNjMuMCA3ODEuMEwxNTYuMCA3NzUuM0MxNTIuMCA3NzIuMCAxNDkuMCA3NjguOCAxNDkuMCA3NjcuOEMxNDkuMCA3NjUuNiAxNTYuMSA3NTcuNiAxNjAuMiA3NTUuMkwxNjMuMCA3NTMuNkwxNjMuMCA2MTYuNUMxNjMuMCA0NjkuNyAxNjMuMSA0NzIuNyAxNTguMCA0NjEuM0MxNTYuOSA0NTguNiAxNTMuNyA0NTMuMSAxNTEuMCA0NDguOUMxNDUuMyA0NDAuNCAxNDQuOSA0MzcuNCAxNDguNiA0MzMuOUMxNTMuNSA0MjkuNCAxNTYuMSA0MjMuNCAxNTguNyA0MTAuOEMxNjIuMiAzOTMuNSAxNjIuMyAzODUuMSAxNTguNyAzNzcuOUMxNTQuMSAzNjguNCAxNTMuMyAzNjguMiAxNDguMCAzNzQuOEMxMzQuMyAzOTEuOSAxMTMuOSA0MDEuMiA4OS41IDQwMS4yQzY1LjAgNDAxLjMgNDcuNiAzOTQuNSAzMS41IDM3OC41QzQuNyAzNTEuOCA3LjAgMzEyLjYgMzYuOSAyODcuM0M0MC41IDI4NC4yIDQzLjYgMjgxLjQgNDMuOCAyODEuMUM0My45IDI4MC43IDQxLjAgMjc4LjkgMzcuMyAyNzcuMUMxMC4yIDI2My44IC0zLjEgMjQxLjYgMC44IDIxNi4zQzQuMCAxOTUuNyAxNS4xIDE4My4zIDQ1LjkgMTY1LjlDNjQuMyAxNTUuNSA2OS4wIDE1MC4zIDY5LjAgMTQwLjNDNjkuMSAxMTguMyA4NC4wIDk0LjggMTA0LjcgODQuMkMxMTcuMCA3Ny44IDEyNS45IDc1LjggMTQxLjYgNzUuNkwxNTQuNyA3NS41TDE1Mi4yIDY5LjBDMTUwLjMgNjQuMCAxNDkuNyA2MC41IDE0OS42IDU0LjBDMTQ5LjUgNDEuNiAxNTEuNSAzOC4wIDE3MC43IDE3LjNDMTc5LjIgOC4xIDE4Ni40IDAuMyAxODYuNiAwLjFDMTg3LjIgLTAuNiAxODkuOSAyLjEgMjA1LjQgMTguNUMyMjMuOSAzOC4xIDIyNS40IDQwLjggMjI1LjQgNTMuNUMyMjUuMyA2Mi4xIDIyNC45IDY0LjAgMjIwLjYgNzQuMEMyMjAuMSA3NS4zIDIyMC44IDc1LjUgMjI0LjUgNzUuMkMyMzAuOSA3NC42IDI0Ny42IDc2LjcgMjU2LjIgNzkuMUMyODUuMSA4Ny4xIDMwNC45IDExMS4zIDMwNS4wIDEzOC45QzMwNS4wIDE0OS40IDMwOS43IDE1NS40IDMyNS4xIDE2NC40QzM1MS4xIDE3OS41IDM1OC44IDE4NS41IDM2NS4yIDE5NS40QzM3NS45IDIxMi4wIDM3Ni4yIDIzNi4xIDM2NS45IDI1Mi41QzM1OS42IDI2Mi42IDM0Ni4yIDI3My44IDMzNC44IDI3OC41TDMzMC41IDI4MC4zTDM0MS4wIDI5MC45QzM1Ni4yIDMwNi4yIDM2MS4wIDMxNi42IDM2MS4wIDMzNC41QzM2MS4wIDM3Mi4yIDMyOC42IDQwMS4wIDI4NS45IDQwMS4wQzI2NC4yIDQwMS4wIDI0Ni43IDM5NC4yIDIzMS41IDM3OS44TDIyMi45IDM3MS43TDIxOS44IDM3NC42QzIxMi4xIDM4MS45IDIxMC44IDM5My4wIDIxNi40IDQwNC43TDIxOS44IDQxMS44TDIxNy44IDQxNy41TDIxNS43IDQyMy4xTDIyMi4zIDQyOS44QzIzMS4zIDQzOC45IDIzMS4yIDQ0MC43IDIyMS4yIDQ1MS4yQzIxNi43IDQ1NS45IDIxNi43IDQ1NS45IDIxNC41IDQ2OS4yQzIxMi4yIDQ4Mi40IDIxMi4yIDQ4My4xIDIxMS45IDYxNS43TDIxMS41IDc0OC45TDIxOC4zIDc1OC4wTDIyNS4wIDc2Ny4wTDIyMS4xIDc3Mi4wQzIxNS41IDc3OS4xIDIxMi44IDc4Ni43IDIxMy4yIDc5NC45TDIxMy41IDgwMS41TDI2Mi42IDgwMi4wTDMxMS42IDgwMi41TDMxNS43IDgwNS4yQzMxOC4wIDgwNi43IDMyMS4wIDgwOS40IDMyMi40IDgxMS4zTDMyNS4wIDgxNC43TDMyNS4wIDg2My45QzMyNS4wIDkyMC4zIDMyNS42IDkxNi4zIDMxNS43IDkyMi4wTDMxMC41IDkyNS4wTDI2Mi4yIDkyNS4wQzIzNS43IDkyNS4wIDIxMy45IDkyNS4xIDIxMy45IDkyNS4yQzIxMy44IDkyNS40IDIxMy4yIDkzNS4zIDIxMi41IDk0Ny4yQzIxMS40IDk2Ni40IDIxMS4wIDk2OS4zIDIwOS4xIDk3Mi40QzIwNi41IDk3Ni41IDE4OS4zIDk5My4wIDE4Ny42IDk5Mi45QzE4Ny4wIDk5Mi45IDE4MS4yIDk4Ny45IDE3NC44IDk4MS43Wk0yODEuNCA4ODMuMkMyODEuNyA4ODEuMiAyODIuMCA4NzAuNiAyODIuMCA4NTkuOEwyODIuMCA4NDAuMEwyNzEuNSA4NDAuMEwyNjEuMCA4NDAuMEwyNjEuMCA4NjMuNUwyNjEuMCA4ODcuMEwyNzAuOSA4ODcuMEwyODAuNyA4ODcuMEwyODEuNCA4ODMuMlpNMTAxLjAgMzc5LjZDMTExLjEgMzc3LjQgMTI4LjkgMzY4LjMgMTI3LjUgMzY2LjFDMTI3LjMgMzY1LjcgMTI0LjUgMzY0LjggMTIxLjMgMzY0LjFDMTEyLjkgMzYyLjIgMTAyLjkgMzU4LjMgMTAwLjMgMzU1LjhDOTYuNSAzNTIuMiA5Ny42IDM0Mi4yIDEwMi42IDMzMy43QzEwMy42IDMzMS45IDEwNC4wIDMzMi4wIDEwOC43IDMzNC45QzEyNC40IDM0NC42IDEzNi43IDM0Mi4xIDE0Mi42IDMyOC4xQzE0NC44IDMyMi45IDE0NC4zIDMyMC4wIDE0MC4yIDMxMy4xQzEzMy4wIDMwMC45IDExOS41IDI5MS43IDEwNC4wIDI4OC40QzgwLjMgMjgzLjQgNTMuMCAyOTYuMCA0Mi45IDMxNi42QzM5LjcgMzIzLjEgMzkuNSAzMjQuMSAzOS41IDMzNC4wQzM5LjUgMzQ3LjIgNDIuMCAzNTMuMSA1Mi4wIDM2My4wQzYyLjggMzczLjggNzQuMiAzNzguNyA5My41IDM4MC45Qzk0LjAgMzgwLjkgOTcuNCAzODAuMyAxMDEuMCAzNzkuNlpNMjk4LjMgMzc3LjlDMzI0LjMgMzY5LjIgMzQwLjAgMzQ2LjMgMzM0LjYgMzI1LjBDMzI1LjEgMjg3LjkgMjcyLjggMjc0LjggMjQzLjUgMzAyLjJDMjMxLjYgMzEzLjIgMjI4LjggMzIyLjcgMjM0LjMgMzMyLjVDMjM5LjUgMzQxLjcgMjQ2LjIgMzQyLjggMjYyLjggMzM3LjVDMjY3LjQgMzM2LjEgMjcxLjggMzM1LjEgMjcyLjYgMzM1LjRDMjc2LjQgMzM2LjkgMjc4LjEgMzQ3LjQgMjc1LjYgMzUzLjNDMjc0LjQgMzU2LjIgMjczLjIgMzU2LjkgMjYwLjYgMzYxLjRDMjUzLjEgMzY0LjEgMjQ3LjAgMzY2LjUgMjQ3LjAgMzY2LjlDMjQ3LjAgMzY3LjggMjU2LjUgMzczLjUgMjYxLjMgMzc1LjVDMjczLjIgMzgwLjQgMjg3LjkgMzgxLjQgMjk4LjMgMzc3LjlaTTE5My40IDMwNy41QzIwMi44IDMwMy4wIDIwMS4zIDI5MS4wIDE5MC45IDI4OC4wQzE4Ni4wIDI4Ni42IDE4MS40IDI4Ny44IDE3Ny40IDI5MS41QzE2OC4wIDMwMC40IDE4MC45IDMxMy40IDE5My40IDMwNy41Wk0xNjUuNSAyNzIuMkMxNjUuNSAyNjAuNCAxNjMuMSAyNTQuNiAxNTQuOCAyNDYuMUMxNDguNiAyMzkuNyAxMzYuNCAyMzEuMCAxMzMuOCAyMzEuMEMxMzEuMiAyMzEuMCAxMjAuOSAyMzUuMyAxMTYuNSAyMzguM0wxMTIuOCAyNDAuOEwxMjUuMiAyNTEuM0MxNjAuMSAyODEuMCAxNjMuNSAyODMuOCAxNjQuNSAyODIuOEMxNjUuMSAyODIuMyAxNjUuNSAyNzcuNSAxNjUuNSAyNzIuMlpNMjM3LjUgMjYwLjVDMjUwLjIgMjQ5LjYgMjYwLjUgMjQwLjIgMjYwLjUgMjM5LjZDMjYwLjUgMjM3LjggMjQ5LjcgMjMzLjAgMjQ0LjIgMjMyLjNDMjM3LjQgMjMxLjUgMjMwLjMgMjM1LjAgMjIxLjQgMjQzLjJDMjEwLjUgMjUzLjUgMjA1LjYgMjY3LjYgMjA5LjAgMjc5LjlMMjEwLjEgMjg0LjJMMjEyLjMgMjgyLjNDMjEzLjUgMjgxLjIgMjI0LjggMjcxLjQgMjM3LjUgMjYwLjVaTTcxLjQgMjYzLjhDNzMuOCAyNjMuMSA3Ny4zIDI2MC44IDc5LjggMjU4LjNDODQuNyAyNTMuMyA4NS4yIDI1MS42IDgxLjIgMjUyLjdDNzkuNyAyNTMuMiA3NC45IDI1My41IDcwLjUgMjUzLjVDNjIuNyAyNTMuNSA2Mi41IDI1My40IDYxLjYgMjUwLjdDNjAuMiAyNDYuOSA2Mi40IDIzOS4zIDY1LjcgMjM1LjhMNjguNCAyMzMuMEw4MS4yIDIzMy43TDk0LjEgMjM0LjNMODYuNSAyMjYuOUM3Ny4xIDIxNy44IDcwLjcgMjA5LjQgNjQuOSAxOTguN0M1OS45IDE4OS4yIDU3LjEgMTg2LjAgNTMuNyAxODYuMEM1MC4xIDE4Ni4wIDM4LjAgMTkyLjQgMzQuMiAxOTYuM0wzMC45IDE5OS43TDM1LjAgMjA2LjdDMzcuMiAyMTAuNSAzOS4wIDIxNC4xIDM5LjAgMjE0LjVDMzkuMCAyMTUuMCAzNy4zIDIxNy42IDM1LjEgMjIwLjVDMzAuMiAyMjYuOSAyNi4wIDIzNS4yIDI2LjAgMjM4LjNDMjYuMCAyNDMuMyAzNC43IDI1My43IDQzLjcgMjU5LjNDNTIuMiAyNjQuNiA2Mi44IDI2Ni4zIDcxLjQgMjYzLjhaTTMyMS4xIDI2My4xQzMzNi45IDI1Ny43IDM0NS4zIDI0OS42IDM0Ny41IDIzNy44QzM0OC41IDIzMi43IDM0Ny42IDIzMC43IDM0MS40IDIyMy44QzMzOC40IDIyMC41IDMzNi4wIDIxNy4xIDMzNi4wIDIxNi4zQzMzNi4wIDIxNS41IDMzNy40IDIxMS44IDMzOS4wIDIwOC4wQzM0MC42IDIwNC4yIDM0Mi4wIDIwMC41IDM0Mi4wIDE5OS43QzM0Mi4wIDE5Ni4zIDMyOC4zIDE4Ny41IDMxOS45IDE4NS41QzMxNy41IDE4NC45IDMxNy4xIDE4NS40IDMxMy4xIDE5My42QzMwNy43IDIwNC45IDMwMi40IDIxMi4yIDI5MS4xIDIyNC4yTDI4Mi4wIDIzMy44TDI5NS42IDIzNC4yQzMwOC4yIDIzNC41IDMwOS4zIDIzNC43IDMxMS4wIDIzNi43QzMxMy4yIDIzOS40IDMxNC4zIDI0Ni42IDMxMy40IDI1MS42TDMxMi43IDI1NS4zTDMwMS43IDI1NC43TDI5MC43IDI1NC4wTDI5My41IDI1Ny4wQzMwMC42IDI2NC41IDMxMC44IDI2Ni43IDMyMS4xIDI2My4xWk0yMTcuNCAyMjUuOEMyMjUuNyAyMjAuMSAyMzMuMyAyMTYuOSAyNTEuMCAyMTEuNUMyNjguOSAyMDYuMSAyNzQuNyAyMDMuMyAyODAuMCAxOTcuM0MyODYuNCAxOTAuMCAyODcuNyAxNzkuMiAyODMuMiAxNzAuM0MyODAuNiAxNjUuMyAyNzguNyAxNjMuNiAyNzEuNSAxNjAuNEMyNjIuMCAxNTYuMCAyNTcuMSAxNTYuMCAyNTEuMyAxNjAuM0MyNDguNiAxNjIuMiAyNDUuNiAxNjQuOCAyNDQuNiAxNjUuOUwyNDIuNyAxNjguMEwyNTEuMiAxNjguMEMyNjEuOSAxNjguMCAyNjIuNSAxNjguNSAyNjEuNSAxNzcuNkMyNjAuNyAxODUuMiAyNTguNyAxODcuOSAyNTIuMiAxODkuOEMyNDQuMSAxOTIuMyAyMzkuOSAxOTEuNSAyMzEuMCAxODUuOEMyMjEuNCAxNzkuNyAyMjIuNyAxNzkuMSAyMTUuNiAxOTIuOUMyMTAuNCAyMDMuMSAyMDYuNiAyMTQuMCAyMDQuNSAyMjUuMUMyMDIuMSAyMzguMCAyMDIuMiAyMzguNCAyMDcuMiAyMzMuN0MyMDkuNiAyMzEuNiAyMTQuMSAyMjguMCAyMTcuNCAyMjUuOFpNMTcwLjUgMjI2LjhDMTY4LjEgMjE1LjIgMTYzLjAgMjAwLjAgMTU4LjAgMTg5LjdDMTU1LjcgMTg0LjkgMTUzLjUgMTgxLjAgMTUzLjIgMTgxLjBDMTUyLjkgMTgxLjAgMTQ3LjIgMTgzLjUgMTQwLjUgMTg2LjVDMTI2LjUgMTkyLjggMTI3LjIgMTkyLjYgMTIyLjEgMTkwLjFDMTEyLjkgMTg1LjQgMTEwLjMgMTgwLjIgMTEzLjEgMTcyLjNDMTE0LjAgMTY5LjYgMTE0LjcgMTY5LjIgMTE5LjMgMTY4LjZDMTIyLjIgMTY4LjMgMTI2LjAgMTY4LjAgMTI3LjggMTY4LjBDMTI5LjUgMTY4LjAgMTMxLjAgMTY3LjYgMTMxLjAgMTY3LjJDMTMxLjAgMTY2LjIgMTI1LjQgMTYwLjkgMTIyLjAgMTU4LjdDMTE2LjYgMTU1LjAgMTAzLjIgMTU4LjEgOTUuOSAxNjQuN0M4OS40IDE3MC42IDg2LjkgMTgzLjcgOTAuNyAxOTEuOEM5NS4wIDIwMC45IDEwMi45IDIwNS44IDEyMi4wIDIxMS41QzE0My44IDIxNy45IDE1NC44IDIyMy4xIDE2Ni4wIDIzMi40QzE2OS4wIDIzNS4wIDE3MS42IDIzNi42IDE3MS44IDIzNi4wQzE3Mi4wIDIzNS41IDE3MS40IDIzMS4zIDE3MC41IDIyNi44Wk0yMDEuMSAxODQuNUMyMDguMyAxNzIuNCAyMTUuMyAxNjAuOSAyMTYuNyAxNTkuMEMyMjAuOCAxNTMuMiAyMTguNiAxNDYuNSAyMTAuNyAxNDEuMEMyMDguOCAxMzkuNiAyMDIuNyAxMzUuMCAxOTcuMiAxMzAuOEwxODcuMiAxMjMuMUwxNzQuNyAxMzMuMEMxNTIuNCAxNTAuNiAxNTIuMSAxNTIuNiAxNjguOCAxNzUuN0MxNzYuMyAxODYuMiAxODQuMSAyMDAuMyAxODUuNiAyMDYuM0MxODYuMSAyMDguNCAxODYuNSAyMDguOCAxODcuMSAyMDcuOEMxODcuNiAyMDcuMSAxOTMuOSAxOTYuNiAyMDEuMSAxODQuNVpNMTM4LjUgMTQxLjlDMTM5LjcgMTM4LjIgMTQ1LjMgMTMyLjggMTU2LjYgMTI0LjRDMTcyLjUgMTEyLjcgMTc0LjAgMTA5LjggMTY3LjMgMTA0LjBDMTU1LjkgOTQuMCAxMzYuMiA5Mi4xIDEyMC4yIDk5LjVDMTA4LjMgMTA1LjAgOTguMCAxMTguOSA5OC4wIDEyOS42Qzk4LjAgMTQwLjEgOTYuOSAxMzkuNyAxMzYuNyAxNDMuOUMxMzcuMyAxNDMuOSAxMzguMiAxNDMuMSAxMzguNSAxNDEuOVpNMjU3LjcgMTQxLjNMMjc0LjAgMTM5LjZMMjc1LjYgMTM1LjNDMjgyLjUgMTE3LjQgMjU5LjQgOTUuMCAyMzQuMSA5NS4wQzIyMy4yIDk1LjAgMjA0LjAgMTAyLjEgMjA0LjAgMTA2LjJDMjA0LjAgMTEyLjQgMjA5LjQgMTE5LjEgMjIwLjUgMTI2LjVDMjI4LjYgMTMyLjAgMjM3LjAgMTM5LjggMjM3LjAgMTQyLjBDMjM3LjAgMTQzLjQgMjM5LjAgMTQzLjMgMjU3LjcgMTQxLjNaTTE5Mi44IDc3LjJDMTk4LjMgNjkuMiAyMDIuMCA2MS41IDIwMi4wIDU4LjRDMjAyLjAgNTQuOSAxOTguMyA1MC4xIDE5Mi4xIDQ1LjZDMTg2LjIgNDEuMiAxODUuNSA0MS40IDE3OC42IDQ5LjFDMTcyLjggNTUuNiAxNzEuMSA2MC41IDE3My40IDY0LjdDMTc1LjUgNjguOSAxODYuOCA4My4wIDE4OC4wIDgzLjBDMTg4LjUgODMuMCAxOTAuNyA4MC40IDE5Mi44IDc3LjJaIi8+PC9zdmc+")}
header{padding-top:0!important}html body header,html body:not(.book) header{padding-top:0!important}
.kvh{margin:0 calc(50% - 50vw) 0;background:#0d0b07 url(../og/fidelio-hero.jpg) 72% 50%/cover no-repeat;color:var(--kvc)}
.kvin{max-width:1100px;margin:0 auto;padding:34px 20px 30px;background:linear-gradient(90deg,#000c 0,#0008 55%,#0000 85%)}
.kvh .pre{font:400 19px/1.3 'Cormorant Garamond',Georgia,serif!important;letter-spacing:.01em;color:var(--kvc)!important;text-transform:none;margin:0}
.kvh .pre span{display:block;font:300 13px/1.5 'Prompt',sans-serif;color:#d9cfa8;letter-spacing:0}
.kvh .comp{margin:18px 0 0;font:300 clamp(14px,2.6vw,22px)/1.2 'Montserrat',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--kvc)}
.kvh h1#ev{font-family:'Cormorant Garamond',Georgia,serif!important;font-weight:400!important;font-size:clamp(64px,16vw,150px)!important;letter-spacing:.035em!important;line-height:1!important;color:var(--kvc)!important;margin:.3em 0 .12em!important;display:flex;align-items:baseline;white-space:nowrap;text-transform:uppercase}
.kvh h1 .key{height:1.62em;width:.61em;margin:0 .02em 0 .01em;fill:var(--kvc);transform:translateY(.29em);flex:none}
.kvh .prem{margin:6px 0 0;font:600 clamp(15px,2.4vw,20px)/1.35 'Montserrat',sans-serif;color:var(--kvc)}
.kvh .prem span{display:block;font:400 14px/1.5 'Prompt',sans-serif;color:#d9cfa8}
.tag{margin:22px 0 6px;font:italic 500 clamp(22px,3.6vw,30px)/1.25 'Cormorant Garamond',Georgia,serif;color:var(--ink)}
.tag span{display:block;font:400 15px/1.6 'Prompt',sans-serif;font-style:normal;color:var(--mute);margin-top:4px}
.cta button{position:relative;padding-left:60px!important;padding-right:60px!important}
.cta button .ck{position:absolute;left:28px;top:50%;height:46px;width:18px;fill:currentColor;transform:translateY(-50%) rotate(-30deg)}
.step b.kb{background:none!important;width:32px}.step b.kb .sk{height:34px;width:13px;fill:var(--gold)}
.kdiv{display:flex;align-items:center;gap:14px;margin:26px 0 8px;color:var(--gold)}.kdiv i{flex:1;height:1px;background:linear-gradient(90deg,transparent,var(--gold) 30%,var(--gold) 70%,transparent)}
.kdiv .dk{height:40px;width:15px;fill:currentColor;transform:rotate(90deg);margin:0 12px}
.about summary{font-family:'Cormorant Garamond',Georgia,serif;font-size:22px!important;font-weight:600!important}
.about h4{display:flex;align-items:center;gap:8px;font-family:'Montserrat',sans-serif}
.about h4::before{content:'';width:7px;height:19px;background:currentColor;-webkit-mask:var(--key) center/contain no-repeat;mask:var(--key) center/contain no-repeat;flex:none}
.about .kq{font:italic 500 21px/1.35 'Cormorant Garamond',Georgia,serif;color:var(--gold)!important;margin:10px 0 6px}
.busy .spin{border:0!important;border-radius:0!important;width:24px!important;height:64px!important;background:var(--gold);-webkit-mask:var(--key) center/contain no-repeat;mask:var(--key) center/contain no-repeat;animation:kturn 1.3s ease-in-out infinite!important}
@keyframes kturn{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.12)}}
.bk{font-family:'Montserrat',sans-serif}
body.book .tag,body.book .prem,body.book .comp,body.book .kdiv{display:none!important}
html body.book .kvh h1#ev{font-size:clamp(46px,9vw,72px)!important;margin:.25em 0 .1em!important}body.book .kvin{padding:18px 20px 16px}
</style>
</head>
<body>
<div class="wrap">
<header>
<svg class="burst" id="burst" viewBox="0 0 760 560" aria-hidden="true"></svg><svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><path id="kpath" fill-rule="evenodd" d="M174.8 981.7L163.0 970.5L163.0 875.7L163.0 781.0L156.0 775.3C152.0 772.0 149.0 768.8 149.0 767.8C149.0 765.6 156.1 757.6 160.2 755.2L163.0 753.6L163.0 616.5C163.0 469.7 163.1 472.7 158.0 461.3C156.9 458.6 153.7 453.1 151.0 448.9C145.3 440.4 144.9 437.4 148.6 433.9C153.5 429.4 156.1 423.4 158.7 410.8C162.2 393.5 162.3 385.1 158.7 377.9C154.1 368.4 153.3 368.2 148.0 374.8C134.3 391.9 113.9 401.2 89.5 401.2C65.0 401.3 47.6 394.5 31.5 378.5C4.7 351.8 7.0 312.6 36.9 287.3C40.5 284.2 43.6 281.4 43.8 281.1C43.9 280.7 41.0 278.9 37.3 277.1C10.2 263.8 -3.1 241.6 0.8 216.3C4.0 195.7 15.1 183.3 45.9 165.9C64.3 155.5 69.0 150.3 69.0 140.3C69.1 118.3 84.0 94.8 104.7 84.2C117.0 77.8 125.9 75.8 141.6 75.6L154.7 75.5L152.2 69.0C150.3 64.0 149.7 60.5 149.6 54.0C149.5 41.6 151.5 38.0 170.7 17.3C179.2 8.1 186.4 0.3 186.6 0.1C187.2 -0.6 189.9 2.1 205.4 18.5C223.9 38.1 225.4 40.8 225.4 53.5C225.3 62.1 224.9 64.0 220.6 74.0C220.1 75.3 220.8 75.5 224.5 75.2C230.9 74.6 247.6 76.7 256.2 79.1C285.1 87.1 304.9 111.3 305.0 138.9C305.0 149.4 309.7 155.4 325.1 164.4C351.1 179.5 358.8 185.5 365.2 195.4C375.9 212.0 376.2 236.1 365.9 252.5C359.6 262.6 346.2 273.8 334.8 278.5L330.5 280.3L341.0 290.9C356.2 306.2 361.0 316.6 361.0 334.5C361.0 372.2 328.6 401.0 285.9 401.0C264.2 401.0 246.7 394.2 231.5 379.8L222.9 371.7L219.8 374.6C212.1 381.9 210.8 393.0 216.4 404.7L219.8 411.8L217.8 417.5L215.7 423.1L222.3 429.8C231.3 438.9 231.2 440.7 221.2 451.2C216.7 455.9 216.7 455.9 214.5 469.2C212.2 482.4 212.2 483.1 211.9 615.7L211.5 748.9L218.3 758.0L225.0 767.0L221.1 772.0C215.5 779.1 212.8 786.7 213.2 794.9L213.5 801.5L262.6 802.0L311.6 802.5L315.7 805.2C318.0 806.7 321.0 809.4 322.4 811.3L325.0 814.7L325.0 863.9C325.0 920.3 325.6 916.3 315.7 922.0L310.5 925.0L262.2 925.0C235.7 925.0 213.9 925.1 213.9 925.2C213.8 925.4 213.2 935.3 212.5 947.2C211.4 966.4 211.0 969.3 209.1 972.4C206.5 976.5 189.3 993.0 187.6 992.9C187.0 992.9 181.2 987.9 174.8 981.7ZM281.4 883.2C281.7 881.2 282.0 870.6 282.0 859.8L282.0 840.0L271.5 840.0L261.0 840.0L261.0 863.5L261.0 887.0L270.9 887.0L280.7 887.0L281.4 883.2ZM101.0 379.6C111.1 377.4 128.9 368.3 127.5 366.1C127.3 365.7 124.5 364.8 121.3 364.1C112.9 362.2 102.9 358.3 100.3 355.8C96.5 352.2 97.6 342.2 102.6 333.7C103.6 331.9 104.0 332.0 108.7 334.9C124.4 344.6 136.7 342.1 142.6 328.1C144.8 322.9 144.3 320.0 140.2 313.1C133.0 300.9 119.5 291.7 104.0 288.4C80.3 283.4 53.0 296.0 42.9 316.6C39.7 323.1 39.5 324.1 39.5 334.0C39.5 347.2 42.0 353.1 52.0 363.0C62.8 373.8 74.2 378.7 93.5 380.9C94.0 380.9 97.4 380.3 101.0 379.6ZM298.3 377.9C324.3 369.2 340.0 346.3 334.6 325.0C325.1 287.9 272.8 274.8 243.5 302.2C231.6 313.2 228.8 322.7 234.3 332.5C239.5 341.7 246.2 342.8 262.8 337.5C267.4 336.1 271.8 335.1 272.6 335.4C276.4 336.9 278.1 347.4 275.6 353.3C274.4 356.2 273.2 356.9 260.6 361.4C253.1 364.1 247.0 366.5 247.0 366.9C247.0 367.8 256.5 373.5 261.3 375.5C273.2 380.4 287.9 381.4 298.3 377.9ZM193.4 307.5C202.8 303.0 201.3 291.0 190.9 288.0C186.0 286.6 181.4 287.8 177.4 291.5C168.0 300.4 180.9 313.4 193.4 307.5ZM165.5 272.2C165.5 260.4 163.1 254.6 154.8 246.1C148.6 239.7 136.4 231.0 133.8 231.0C131.2 231.0 120.9 235.3 116.5 238.3L112.8 240.8L125.2 251.3C160.1 281.0 163.5 283.8 164.5 282.8C165.1 282.3 165.5 277.5 165.5 272.2ZM237.5 260.5C250.2 249.6 260.5 240.2 260.5 239.6C260.5 237.8 249.7 233.0 244.2 232.3C237.4 231.5 230.3 235.0 221.4 243.2C210.5 253.5 205.6 267.6 209.0 279.9L210.1 284.2L212.3 282.3C213.5 281.2 224.8 271.4 237.5 260.5ZM71.4 263.8C73.8 263.1 77.3 260.8 79.8 258.3C84.7 253.3 85.2 251.6 81.2 252.7C79.7 253.2 74.9 253.5 70.5 253.5C62.7 253.5 62.5 253.4 61.6 250.7C60.2 246.9 62.4 239.3 65.7 235.8L68.4 233.0L81.2 233.7L94.1 234.3L86.5 226.9C77.1 217.8 70.7 209.4 64.9 198.7C59.9 189.2 57.1 186.0 53.7 186.0C50.1 186.0 38.0 192.4 34.2 196.3L30.9 199.7L35.0 206.7C37.2 210.5 39.0 214.1 39.0 214.5C39.0 215.0 37.3 217.6 35.1 220.5C30.2 226.9 26.0 235.2 26.0 238.3C26.0 243.3 34.7 253.7 43.7 259.3C52.2 264.6 62.8 266.3 71.4 263.8ZM321.1 263.1C336.9 257.7 345.3 249.6 347.5 237.8C348.5 232.7 347.6 230.7 341.4 223.8C338.4 220.5 336.0 217.1 336.0 216.3C336.0 215.5 337.4 211.8 339.0 208.0C340.6 204.2 342.0 200.5 342.0 199.7C342.0 196.3 328.3 187.5 319.9 185.5C317.5 184.9 317.1 185.4 313.1 193.6C307.7 204.9 302.4 212.2 291.1 224.2L282.0 233.8L295.6 234.2C308.2 234.5 309.3 234.7 311.0 236.7C313.2 239.4 314.3 246.6 313.4 251.6L312.7 255.3L301.7 254.7L290.7 254.0L293.5 257.0C300.6 264.5 310.8 266.7 321.1 263.1ZM217.4 225.8C225.7 220.1 233.3 216.9 251.0 211.5C268.9 206.1 274.7 203.3 280.0 197.3C286.4 190.0 287.7 179.2 283.2 170.3C280.6 165.3 278.7 163.6 271.5 160.4C262.0 156.0 257.1 156.0 251.3 160.3C248.6 162.2 245.6 164.8 244.6 165.9L242.7 168.0L251.2 168.0C261.9 168.0 262.5 168.5 261.5 177.6C260.7 185.2 258.7 187.9 252.2 189.8C244.1 192.3 239.9 191.5 231.0 185.8C221.4 179.7 222.7 179.1 215.6 192.9C210.4 203.1 206.6 214.0 204.5 225.1C202.1 238.0 202.2 238.4 207.2 233.7C209.6 231.6 214.1 228.0 217.4 225.8ZM170.5 226.8C168.1 215.2 163.0 200.0 158.0 189.7C155.7 184.9 153.5 181.0 153.2 181.0C152.9 181.0 147.2 183.5 140.5 186.5C126.5 192.8 127.2 192.6 122.1 190.1C112.9 185.4 110.3 180.2 113.1 172.3C114.0 169.6 114.7 169.2 119.3 168.6C122.2 168.3 126.0 168.0 127.8 168.0C129.5 168.0 131.0 167.6 131.0 167.2C131.0 166.2 125.4 160.9 122.0 158.7C116.6 155.0 103.2 158.1 95.9 164.7C89.4 170.6 86.9 183.7 90.7 191.8C95.0 200.9 102.9 205.8 122.0 211.5C143.8 217.9 154.8 223.1 166.0 232.4C169.0 235.0 171.6 236.6 171.8 236.0C172.0 235.5 171.4 231.3 170.5 226.8ZM201.1 184.5C208.3 172.4 215.3 160.9 216.7 159.0C220.8 153.2 218.6 146.5 210.7 141.0C208.8 139.6 202.7 135.0 197.2 130.8L187.2 123.1L174.7 133.0C152.4 150.6 152.1 152.6 168.8 175.7C176.3 186.2 184.1 200.3 185.6 206.3C186.1 208.4 186.5 208.8 187.1 207.8C187.6 207.1 193.9 196.6 201.1 184.5ZM138.5 141.9C139.7 138.2 145.3 132.8 156.6 124.4C172.5 112.7 174.0 109.8 167.3 104.0C155.9 94.0 136.2 92.1 120.2 99.5C108.3 105.0 98.0 118.9 98.0 129.6C98.0 140.1 96.9 139.7 136.7 143.9C137.3 143.9 138.2 143.1 138.5 141.9ZM257.7 141.3L274.0 139.6L275.6 135.3C282.5 117.4 259.4 95.0 234.1 95.0C223.2 95.0 204.0 102.1 204.0 106.2C204.0 112.4 209.4 119.1 220.5 126.5C228.6 132.0 237.0 139.8 237.0 142.0C237.0 143.4 239.0 143.3 257.7 141.3ZM192.8 77.2C198.3 69.2 202.0 61.5 202.0 58.4C202.0 54.9 198.3 50.1 192.1 45.6C186.2 41.2 185.5 41.4 178.6 49.1C172.8 55.6 171.1 60.5 173.4 64.7C175.5 68.9 186.8 83.0 188.0 83.0C188.5 83.0 190.7 80.4 192.8 77.2Z"/></defs></svg><div class="kvh"><div class="kvin"><div class="pre">Opera Siam 2026/27 Season<span>\u0E42\u0E2D\u0E40\u0E1B\u0E23\u0E48\u0E32\u0E2A\u0E22\u0E32\u0E21 \u0E24\u0E14\u0E39\u0E01\u0E32\u0E25 2026/27</span></div><div class="comp">Ludwig van Beethoven</div><div class="top"><h1 id="ev" aria-label="Fidelio"><span aria-hidden="true">FIDEL</span><svg class="key" viewBox="0 0 374 993" aria-hidden="true"><use href="#kpath"/></svg><span aria-hidden="true">O</span></h1></div><p class="prem">Southeast Asian Premi\xE8re<span>\u0E23\u0E2D\u0E1A\u0E1B\u0E10\u0E21\u0E17\u0E31\u0E28\u0E19\u0E4C\u0E04\u0E23\u0E31\u0E49\u0E07\u0E41\u0E23\u0E01\u0E43\u0E19\u0E40\u0E2D\u0E40\u0E0A\u0E35\u0E22\u0E15\u0E30\u0E27\u0E31\u0E19\u0E2D\u0E2D\u0E01\u0E40\u0E09\u0E35\u0E22\u0E07\u0E43\u0E15\u0E49</span></p></div></div><p class="tag">A love that defies prison walls. A voice that will not be silenced.<span>\u0E04\u0E27\u0E32\u0E21\u0E23\u0E31\u0E01\u0E17\u0E35\u0E48\u0E44\u0E21\u0E48\u0E22\u0E2D\u0E21\u0E41\u0E1E\u0E49\u0E01\u0E33\u0E41\u0E1E\u0E07\u0E04\u0E38\u0E01 \u0E40\u0E2A\u0E35\u0E22\u0E07\u0E17\u0E35\u0E48\u0E44\u0E21\u0E48\u0E21\u0E35\u0E43\u0E04\u0E23\u0E1B\u0E34\u0E14\u0E01\u0E31\u0E49\u0E19\u0E44\u0E14\u0E49</span></p><span class="eb" id="eb" hidden><b>Early Bird</b></span>
<p class="soon" id="soon" hidden><b>\u0E40\u0E1B\u0E34\u0E14\u0E08\u0E33\u0E2B\u0E19\u0E48\u0E32\u0E22\u0E1A\u0E31\u0E15\u0E23 \u0E21\u0E01\u0E23\u0E32\u0E04\u0E21 2027 \xB7 Tickets on sale January 2027</b><br>\u0E1C\u0E31\u0E07\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E19\u0E35\u0E49\u0E40\u0E1B\u0E47\u0E19\u0E15\u0E31\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07 \u0E23\u0E32\u0E04\u0E32\u0E41\u0E25\u0E30\u0E42\u0E0B\u0E19\u0E2D\u0E32\u0E08\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19 \xB7 Seat map preview, prices and zones may change</p>
<div class="evi"><div><i><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/></svg></i><b>Thursday 4 March 2027</b><span><u>\u0E1E\u0E24\u0E2B\u0E31\u0E2A\u0E1A\u0E14\u0E35\u0E17\u0E35\u0E48 4</u> <u>\u0E21\u0E35\u0E19\u0E32\u0E04\u0E21 2570</u></span></div><div><i><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></i><b>7:00 PM</b><span>\u0E40\u0E27\u0E25\u0E32 19.00 \u0E19.</span></div><div><i><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg></i><b><u>Main Hall,</u> <u>Thailand Cultural Centre</u></b><span><u>\u0E2B\u0E2D\u0E1B\u0E23\u0E30\u0E0A\u0E38\u0E21\u0E43\u0E2B\u0E0D\u0E48</u> <u>\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E27\u0E31\u0E12\u0E19\u0E18\u0E23\u0E23\u0E21\u0E41\u0E2B\u0E48\u0E07\u0E1B\u0E23\u0E30\u0E40\u0E17\u0E28\u0E44\u0E17\u0E22</u></span></div></div>
<div class="cta top"><button type="button" onclick="location.hash='book'"><svg class="ck" viewBox="0 0 374 993" aria-hidden="true"><use href="#kpath"/></svg>Seat map \xB7 Choose your seats<span>\u0E1C\u0E31\u0E07\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 \xB7 \u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07</span></button></div>
<div class="kdiv" aria-hidden="true"><i></i><svg class="dk" viewBox="0 0 374 993" aria-hidden="true"><use href="#kpath"/></svg><i></i></div><details class="about" id="about" open><summary>About <span>\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14</span></summary><div class="ab"><h4>The opera \xB7 \u0E40\u0E01\u0E35\u0E48\u0E22\u0E27\u0E01\u0E31\u0E1A\u0E01\u0E32\u0E23\u0E41\u0E2A\u0E14\u0E07</h4><p>In 2027, Beethoven&rsquo;s anniversary year, Opera Siam brings <em>Fidelio</em> to the stage for the very first time in Southeast Asia. It is the only opera Beethoven ever wrote, and he poured into it everything he believed in: love and faithfulness, the dignity of the individual, the struggle against tyranny, and the overwhelming joy of freedom.</p><p class="en">\u0E43\u0E19\u0E1B\u0E35 2027 \u0E0B\u0E36\u0E48\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E1B\u0E35\u0E04\u0E23\u0E1A\u0E23\u0E2D\u0E1A\u0E02\u0E2D\u0E07\u0E40\u0E1A\u0E42\u0E18\u0E40\u0E1F\u0E19 \u0E42\u0E2D\u0E40\u0E1B\u0E23\u0E48\u0E32\u0E2A\u0E22\u0E32\u0E21\u0E19\u0E33 <em>Fidelio</em> \u0E02\u0E36\u0E49\u0E19\u0E41\u0E2A\u0E14\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E04\u0E23\u0E31\u0E49\u0E07\u0E41\u0E23\u0E01\u0E43\u0E19\u0E40\u0E2D\u0E40\u0E0A\u0E35\u0E22\u0E15\u0E30\u0E27\u0E31\u0E19\u0E2D\u0E2D\u0E01\u0E40\u0E09\u0E35\u0E22\u0E07\u0E43\u0E15\u0E49 \u0E19\u0E35\u0E48\u0E04\u0E37\u0E2D\u0E42\u0E2D\u0E40\u0E1B\u0E23\u0E48\u0E32\u0E40\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E40\u0E14\u0E35\u0E22\u0E27\u0E17\u0E35\u0E48\u0E40\u0E1A\u0E42\u0E18\u0E40\u0E1F\u0E19\u0E40\u0E04\u0E22\u0E1B\u0E23\u0E30\u0E1E\u0E31\u0E19\u0E18\u0E4C \u0E41\u0E25\u0E30\u0E40\u0E02\u0E32\u0E17\u0E38\u0E48\u0E21\u0E17\u0E38\u0E01\u0E2A\u0E34\u0E48\u0E07\u0E17\u0E35\u0E48\u0E40\u0E0A\u0E37\u0E48\u0E2D\u0E21\u0E31\u0E48\u0E19\u0E25\u0E07\u0E44\u0E1B\u0E43\u0E19\u0E07\u0E32\u0E19\u0E19\u0E35\u0E49 \u0E17\u0E31\u0E49\u0E07\u0E04\u0E27\u0E32\u0E21\u0E23\u0E31\u0E01\u0E41\u0E25\u0E30\u0E04\u0E27\u0E32\u0E21\u0E0B\u0E37\u0E48\u0E2D\u0E2A\u0E31\u0E15\u0E22\u0E4C \u0E28\u0E31\u0E01\u0E14\u0E34\u0E4C\u0E28\u0E23\u0E35\u0E02\u0E2D\u0E07\u0E21\u0E19\u0E38\u0E29\u0E22\u0E4C \u0E01\u0E32\u0E23\u0E15\u0E48\u0E2D\u0E2A\u0E39\u0E49\u0E01\u0E31\u0E1A\u0E40\u0E1C\u0E14\u0E47\u0E08\u0E01\u0E32\u0E23 \u0E41\u0E25\u0E30\u0E04\u0E27\u0E32\u0E21\u0E1B\u0E35\u0E15\u0E34\u0E41\u0E2B\u0E48\u0E07\u0E2D\u0E34\u0E2A\u0E23\u0E20\u0E32\u0E1E</p><p>Leonore&rsquo;s husband, Florestan, has vanished into the dungeons of a ruthless regime for daring to speak the truth. To find him, she cuts her hair, takes the name &ldquo;Fidelio,&rdquo; and lives as a young man among the jailers. Day after day she keeps her nerve, waiting for her chance, while the man who holds the keys plots her husband&rsquo;s death. What follows is one of the great journeys in all of music, from the silence of a sealed cell to a blaze of light and liberation.</p><p class="en">\u0E1F\u0E25\u0E2D\u0E40\u0E23\u0E2A\u0E15\u0E31\u0E19 \u0E2A\u0E32\u0E21\u0E35\u0E02\u0E2D\u0E07\u0E40\u0E25\u0E42\u0E2D\u0E42\u0E19\u0E40\u0E23 \u0E2B\u0E32\u0E22\u0E15\u0E31\u0E27\u0E44\u0E1B\u0E43\u0E19\u0E04\u0E38\u0E01\u0E43\u0E15\u0E49\u0E14\u0E34\u0E19\u0E02\u0E2D\u0E07\u0E23\u0E30\u0E1A\u0E2D\u0E1A\u0E2D\u0E31\u0E19\u0E42\u0E2B\u0E14\u0E23\u0E49\u0E32\u0E22\u0E40\u0E1E\u0E23\u0E32\u0E30\u0E01\u0E25\u0E49\u0E32\u0E1E\u0E39\u0E14\u0E04\u0E27\u0E32\u0E21\u0E08\u0E23\u0E34\u0E07 \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E15\u0E32\u0E21\u0E2B\u0E32\u0E40\u0E02\u0E32 \u0E40\u0E18\u0E2D\u0E15\u0E31\u0E14\u0E1C\u0E21 \u0E43\u0E0A\u0E49\u0E0A\u0E37\u0E48\u0E2D\u0E27\u0E48\u0E32 &ldquo;\u0E1F\u0E34\u0E40\u0E14\u0E25\u0E34\u0E42\u0E2D&rdquo; \u0E41\u0E25\u0E30\u0E43\u0E0A\u0E49\u0E0A\u0E35\u0E27\u0E34\u0E15\u0E40\u0E1B\u0E47\u0E19\u0E0A\u0E32\u0E22\u0E2B\u0E19\u0E38\u0E48\u0E21\u0E2D\u0E22\u0E39\u0E48\u0E17\u0E48\u0E32\u0E21\u0E01\u0E25\u0E32\u0E07\u0E1C\u0E39\u0E49\u0E04\u0E38\u0E21 \u0E27\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27\u0E27\u0E31\u0E19\u0E40\u0E25\u0E48\u0E32\u0E40\u0E18\u0E2D\u0E2D\u0E14\u0E17\u0E19\u0E23\u0E2D\u0E08\u0E31\u0E07\u0E2B\u0E27\u0E30 \u0E02\u0E13\u0E30\u0E17\u0E35\u0E48\u0E0A\u0E32\u0E22\u0E1C\u0E39\u0E49\u0E16\u0E37\u0E2D\u0E01\u0E38\u0E0D\u0E41\u0E08\u0E04\u0E38\u0E01\u0E27\u0E32\u0E07\u0E41\u0E1C\u0E19\u0E2A\u0E31\u0E07\u0E2B\u0E32\u0E23\u0E2A\u0E32\u0E21\u0E35\u0E02\u0E2D\u0E07\u0E40\u0E18\u0E2D \u0E08\u0E32\u0E01\u0E04\u0E27\u0E32\u0E21\u0E40\u0E07\u0E35\u0E22\u0E1A\u0E43\u0E19\u0E2B\u0E49\u0E2D\u0E07\u0E02\u0E31\u0E07\u0E17\u0E35\u0E48\u0E1B\u0E34\u0E14\u0E15\u0E32\u0E22 \u0E2A\u0E39\u0E48\u0E41\u0E2A\u0E07\u0E2A\u0E27\u0E48\u0E32\u0E07\u0E41\u0E2B\u0E48\u0E07\u0E2D\u0E34\u0E2A\u0E23\u0E20\u0E32\u0E1E \u0E19\u0E35\u0E48\u0E04\u0E37\u0E2D\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E43\u0E19\u0E01\u0E32\u0E23\u0E40\u0E14\u0E34\u0E19\u0E17\u0E32\u0E07\u0E17\u0E35\u0E48\u0E22\u0E34\u0E48\u0E07\u0E43\u0E2B\u0E0D\u0E48\u0E17\u0E35\u0E48\u0E2A\u0E38\u0E14\u0E43\u0E19\u0E42\u0E25\u0E01\u0E14\u0E19\u0E15\u0E23\u0E35</p><p>Somtow Sucharitkul&rsquo;s production sets the story in a modern totalitarian state. It is no single country, but its uniforms, its surveillance and its disappearances will feel uneasily familiar to audiences in this part of the world. In Thailand, Leonore&rsquo;s crossing between genders isn&rsquo;t a theatrical convenience. It is something people here understand and accept, and that lets her disguise ring truer than it does on most stages.</p><p class="en">\u0E01\u0E32\u0E23\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E02\u0E2D\u0E07\u0E2A\u0E21\u0E40\u0E16\u0E32 \u0E2A\u0E38\u0E08\u0E23\u0E34\u0E15\u0E01\u0E38\u0E25 \u0E22\u0E49\u0E32\u0E22\u0E40\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E21\u0E32\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E23\u0E31\u0E10\u0E40\u0E1C\u0E14\u0E47\u0E08\u0E01\u0E32\u0E23\u0E22\u0E38\u0E04\u0E43\u0E2B\u0E21\u0E48 \u0E44\u0E21\u0E48\u0E43\u0E0A\u0E48\u0E1B\u0E23\u0E30\u0E40\u0E17\u0E28\u0E43\u0E14\u0E1B\u0E23\u0E30\u0E40\u0E17\u0E28\u0E2B\u0E19\u0E36\u0E48\u0E07 \u0E41\u0E15\u0E48\u0E40\u0E04\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E41\u0E1A\u0E1A \u0E01\u0E32\u0E23\u0E2A\u0E2D\u0E14\u0E41\u0E19\u0E21 \u0E41\u0E25\u0E30\u0E01\u0E32\u0E23\u0E2B\u0E32\u0E22\u0E15\u0E31\u0E27\u0E44\u0E1B\u0E02\u0E2D\u0E07\u0E1C\u0E39\u0E49\u0E04\u0E19 \u0E08\u0E30\u0E14\u0E39\u0E04\u0E38\u0E49\u0E19\u0E40\u0E04\u0E22\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E48\u0E32\u0E2D\u0E36\u0E14\u0E2D\u0E31\u0E14\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E1C\u0E39\u0E49\u0E0A\u0E21\u0E43\u0E19\u0E20\u0E39\u0E21\u0E34\u0E20\u0E32\u0E04\u0E19\u0E35\u0E49 \u0E41\u0E25\u0E30\u0E43\u0E19\u0E1B\u0E23\u0E30\u0E40\u0E17\u0E28\u0E44\u0E17\u0E22 \u0E01\u0E32\u0E23\u0E02\u0E49\u0E32\u0E21\u0E40\u0E1E\u0E28\u0E02\u0E2D\u0E07\u0E40\u0E25\u0E42\u0E2D\u0E42\u0E19\u0E40\u0E23\u0E44\u0E21\u0E48\u0E43\u0E0A\u0E48\u0E41\u0E04\u0E48\u0E01\u0E25\u0E27\u0E34\u0E18\u0E35\u0E1A\u0E19\u0E40\u0E27\u0E17\u0E35 \u0E41\u0E15\u0E48\u0E40\u0E1B\u0E47\u0E19\u0E2A\u0E34\u0E48\u0E07\u0E17\u0E35\u0E48\u0E1C\u0E39\u0E49\u0E04\u0E19\u0E40\u0E02\u0E49\u0E32\u0E43\u0E08\u0E41\u0E25\u0E30\u0E22\u0E2D\u0E21\u0E23\u0E31\u0E1A \u0E17\u0E33\u0E43\u0E2B\u0E49\u0E01\u0E32\u0E23\u0E1B\u0E25\u0E2D\u0E21\u0E15\u0E31\u0E27\u0E02\u0E2D\u0E07\u0E40\u0E18\u0E2D\u0E2A\u0E21\u0E08\u0E23\u0E34\u0E07\u0E01\u0E27\u0E48\u0E32\u0E1A\u0E19\u0E40\u0E27\u0E17\u0E35\u0E2A\u0E48\u0E27\u0E19\u0E43\u0E2B\u0E0D\u0E48</p><h4>For the opera lover \xB7 \u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E04\u0E2D\u0E42\u0E2D\u0E40\u0E1B\u0E23\u0E48\u0E32</h4><p>Most productions open with the bright, almost comic <em>Fidelio</em> overture. This one opens with <strong><em>Leonore No. 1</em></strong>, the overture Beethoven wrote for a Prague staging that never happened. He never heard his opera begin this way.</p><p>The music is darker and more inward. From the first bars it shows us Leonore&rsquo;s anguish and the gloom of the prison, and it introduces themes that grow in meaning as the opera unfolds. The domestic lightness of the opening scenes then plays out under a tragedy the audience already feels coming, which gives the whole work a deeper layer of irony. The overture also becomes a visual prologue that sets the story in motion before a word is sung.</p><p>Somtow also leaves out the tradition, begun by Mahler, of inserting the mighty <em>Leonore No. 3</em> as an interlude in the second act. The result is a leaner, more symphonically unified <em>Fidelio</em>. Daniel Barenboim recorded the opera this way, but it has rarely, if ever, been heard in the theatre.</p><p class="en">\u0E42\u0E1B\u0E23\u0E14\u0E31\u0E01\u0E0A\u0E31\u0E19\u0E2A\u0E48\u0E27\u0E19\u0E43\u0E2B\u0E0D\u0E48\u0E40\u0E1B\u0E34\u0E14\u0E14\u0E49\u0E27\u0E22\u0E42\u0E2B\u0E21\u0E42\u0E23\u0E07 <em>Fidelio</em> \u0E17\u0E35\u0E48\u0E2A\u0E14\u0E43\u0E2A\u0E40\u0E01\u0E37\u0E2D\u0E1A\u0E08\u0E30\u0E02\u0E1A\u0E02\u0E31\u0E19 \u0E41\u0E15\u0E48\u0E04\u0E23\u0E31\u0E49\u0E07\u0E19\u0E35\u0E49\u0E40\u0E1B\u0E34\u0E14\u0E14\u0E49\u0E27\u0E22 <strong><em>Leonore No. 1</em></strong> \u0E42\u0E2B\u0E21\u0E42\u0E23\u0E07\u0E17\u0E35\u0E48\u0E40\u0E1A\u0E42\u0E18\u0E40\u0E1F\u0E19\u0E40\u0E02\u0E35\u0E22\u0E19\u0E44\u0E27\u0E49\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E01\u0E32\u0E23\u0E41\u0E2A\u0E14\u0E07\u0E17\u0E35\u0E48\u0E1B\u0E23\u0E32\u0E01\u0E0B\u0E36\u0E48\u0E07\u0E44\u0E21\u0E48\u0E40\u0E04\u0E22\u0E40\u0E01\u0E34\u0E14\u0E02\u0E36\u0E49\u0E19 \u0E40\u0E1A\u0E42\u0E18\u0E40\u0E1F\u0E19\u0E40\u0E2D\u0E07\u0E44\u0E21\u0E48\u0E40\u0E04\u0E22\u0E44\u0E14\u0E49\u0E22\u0E34\u0E19\u0E42\u0E2D\u0E40\u0E1B\u0E23\u0E48\u0E32\u0E02\u0E2D\u0E07\u0E40\u0E02\u0E32\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19\u0E41\u0E1A\u0E1A\u0E19\u0E35\u0E49 \u0E14\u0E19\u0E15\u0E23\u0E35\u0E21\u0E37\u0E14\u0E2B\u0E21\u0E48\u0E19\u0E41\u0E25\u0E30\u0E25\u0E36\u0E01\u0E01\u0E27\u0E48\u0E32 \u0E41\u0E25\u0E30\u0E22\u0E31\u0E07\u0E15\u0E31\u0E14 <em>Leonore No. 3</em> \u0E17\u0E35\u0E48\u0E19\u0E34\u0E22\u0E21\u0E41\u0E17\u0E23\u0E01\u0E43\u0E19\u0E2D\u0E07\u0E01\u0E4C\u0E2A\u0E2D\u0E07\u0E15\u0E32\u0E21\u0E18\u0E23\u0E23\u0E21\u0E40\u0E19\u0E35\u0E22\u0E21\u0E02\u0E2D\u0E07\u0E21\u0E32\u0E2B\u0E4C\u0E40\u0E25\u0E2D\u0E23\u0E4C\u0E2D\u0E2D\u0E01 \u0E44\u0E14\u0E49 <em>Fidelio</em> \u0E17\u0E35\u0E48\u0E01\u0E23\u0E30\u0E0A\u0E31\u0E1A\u0E41\u0E25\u0E30\u0E40\u0E1B\u0E47\u0E19\u0E40\u0E2D\u0E01\u0E20\u0E32\u0E1E\u0E41\u0E1A\u0E1A\u0E0B\u0E34\u0E21\u0E42\u0E1F\u0E19\u0E35 \u0E0B\u0E36\u0E48\u0E07\u0E41\u0E17\u0E1A\u0E44\u0E21\u0E48\u0E40\u0E04\u0E22\u0E44\u0E14\u0E49\u0E22\u0E34\u0E19\u0E43\u0E19\u0E42\u0E23\u0E07\u0E25\u0E30\u0E04\u0E23\u0E21\u0E32\u0E01\u0E48\u0E2D\u0E19</p><p class="kq">A first for Southeast Asia. A <em>Fidelio</em> for our time.</p><h4>Performance \xB7 \u0E01\u0E32\u0E23\u0E41\u0E2A\u0E14\u0E07</h4><p>Sung in German with Thai and English surtitles \xB7 Approx. 2 hours 30 minutes including interval</p><p class="en">\u0E23\u0E49\u0E2D\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E20\u0E32\u0E29\u0E32\u0E40\u0E22\u0E2D\u0E23\u0E21\u0E31\u0E19 \u0E21\u0E35\u0E04\u0E33\u0E1A\u0E23\u0E23\u0E22\u0E32\u0E22\u0E20\u0E32\u0E29\u0E32\u0E44\u0E17\u0E22\u0E41\u0E25\u0E30\u0E2D\u0E31\u0E07\u0E01\u0E24\u0E29 \xB7 \u0E04\u0E27\u0E32\u0E21\u0E22\u0E32\u0E27\u0E1B\u0E23\u0E30\u0E21\u0E32\u0E13 2 \u0E0A\u0E31\u0E48\u0E27\u0E42\u0E21\u0E07 30 \u0E19\u0E32\u0E17\u0E35 \u0E23\u0E27\u0E21\u0E1E\u0E31\u0E01\u0E04\u0E23\u0E36\u0E48\u0E07</p><h4>Contact \xB7 \u0E15\u0E34\u0E14\u0E15\u0E48\u0E2D</h4><p>For enquiries, write to us at <a href="mailto:contact@operasiam.com">contact@operasiam.com</a> \xB7 Instagram <a href="https://instagram.com/opera.siam" target="_blank" rel="noopener">@opera.siam</a> \xB7 <a href="https://www.operasiam.com" target="_blank" rel="noopener">www.operasiam.com</a></p><p class="en">\u0E2A\u0E2D\u0E1A\u0E16\u0E32\u0E21\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E40\u0E15\u0E34\u0E21 <a href="mailto:contact@operasiam.com">contact@operasiam.com</a> \xB7 \u0E15\u0E34\u0E14\u0E15\u0E32\u0E21\u0E40\u0E23\u0E32\u0E17\u0E32\u0E07\u0E2D\u0E34\u0E19\u0E2A\u0E15\u0E32\u0E41\u0E01\u0E23\u0E21 <a href="https://instagram.com/opera.siam" target="_blank" rel="noopener">@opera.siam</a></p></div></details><p class="presby">Presented by Opera Siam \xB7 \u0E19\u0E33\u0E40\u0E2A\u0E19\u0E2D\u0E42\u0E14\u0E22 \u0E42\u0E2D\u0E40\u0E1B\u0E23\u0E48\u0E32\u0E2A\u0E22\u0E32\u0E21</p>
<p class="sub" data-i="sub"></p>
<span class="demo" id="tst" data-i="test" hidden></span>
</header>
<div class="mbar"><button type="button" onclick="location.hash='book'">Book tickets \xB7 \u0E08\u0E2D\u0E07\u0E1A\u0E31\u0E15\u0E23</button></div>
<a class="bk" href="#" onclick="location.hash='';return false">&larr; About the opera \xB7 \u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14\u0E01\u0E32\u0E23\u0E41\u0E2A\u0E14\u0E07</a>
<div id="zp" hidden><div class="step"><b>1</b><span data-i="step1"></span></div><div class="mapcard"><svg id="zmap" viewBox="30 80 690 830" role="img" aria-label="Zones"></svg></div></div>
<div class="prices" id="pr"></div>
<div id="mc"><div class="step"><b class="kb"><svg class="sk" viewBox="0 0 374 993" aria-hidden="true"><use href="#kpath"/></svg></b><span data-i="step2"></span></div><div class="zhead" hidden><button id="zb" data-i="back"></button><strong id="zn"></strong></div><div class="adm" id="adm" hidden></div><div class="lvt" id="lvt" role="tablist"></div><div class="mapcard"><div class="zoom"><button id="zin" aria-label="Zoom in">+</button><button id="zout" aria-label="Zoom out">\u2212</button></div><div class="scroller" id="sc"><svg id="map" viewBox="0 184 592 800" role="img" aria-label="Seat map"></svg></div><div class="load" id="ld" data-i="loading"></div></div>
<p class="hint" data-i="zoomhint"></p>
<div class="legend" id="lg"></div>
</div></div>
<div class="bar"><div class="wrap"><div><b id="tot">\u0E3F0</b><small id="sl"></small></div><button class="pri" id="go" disabled data-i="checkout"></button></div></div>
<div class="sheet" id="sh" role="dialog" aria-modal="true"><div class="box" id="bx"></div></div>

<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script>
<script>
{
const T={
th:{sub:'\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 \u0E41\u0E25\u0E49\u0E27\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19\u0E2D\u0E2D\u0E19\u0E44\u0E25\u0E19\u0E4C\u0E14\u0E49\u0E27\u0E22\u0E1A\u0E31\u0E15\u0E23\u0E40\u0E04\u0E23\u0E14\u0E34\u0E15/\u0E40\u0E14\u0E1A\u0E34\u0E15 QR \u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E1E\u0E22\u0E4C \u0E2B\u0E23\u0E37\u0E2D e-Wallet',test:'\u0E42\u0E2B\u0E21\u0E14\u0E17\u0E14\u0E2A\u0E2D\u0E1A',loading:'\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14\u0E1C\u0E31\u0E07\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u2026',checkout:'\u0E44\u0E1B\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19',none:'\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 (\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14 {n} \u0E17\u0E35\u0E48)',
sel:'\u0E17\u0E35\u0E48\u0E04\u0E38\u0E13\u0E40\u0E25\u0E37\u0E2D\u0E01',held:'\u0E23\u0E2D\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19',sold:'\u0E02\u0E32\u0E22\u0E41\u0E25\u0E49\u0E27',stage:'\u0E40\u0E27\u0E17\u0E35',entry:'',blk:'\u0E44\u0E21\u0E48\u0E40\u0E1B\u0E34\u0E14\u0E02\u0E32\u0E22',
buyer:'\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E1C\u0E39\u0E49\u0E0B\u0E37\u0E49\u0E2D',total:'\u0E23\u0E27\u0E21',name:'\u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25',email:'\u0E2D\u0E35\u0E40\u0E21\u0E25 (\u0E43\u0E0A\u0E49\u0E23\u0E31\u0E1A\u0E1A\u0E31\u0E15\u0E23\u0E41\u0E25\u0E30\u0E43\u0E1A\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E20\u0E32\u0E29\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E22\u0E48\u0E2D)',email2:'\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07',phone:'\u0E40\u0E1A\u0E2D\u0E23\u0E4C\u0E42\u0E17\u0E23',
full:'\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E43\u0E1A\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E20\u0E32\u0E29\u0E35\u0E40\u0E15\u0E47\u0E21\u0E23\u0E39\u0E1B (\u0E43\u0E19\u0E19\u0E32\u0E21\u0E1A\u0E23\u0E34\u0E29\u0E31\u0E17)',fullinfo:'\u0E0A\u0E37\u0E48\u0E2D\u0E1A\u0E23\u0E34\u0E29\u0E31\u0E17 \u0E17\u0E35\u0E48\u0E2D\u0E22\u0E39\u0E48 \u0E41\u0E25\u0E30\u0E40\u0E25\u0E02\u0E1C\u0E39\u0E49\u0E40\u0E2A\u0E35\u0E22\u0E20\u0E32\u0E29\u0E35',cancel:'\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01',makeqr:'\u0E44\u0E1B\u0E2B\u0E19\u0E49\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19',
fill:'\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E0A\u0E37\u0E48\u0E2D \u0E2D\u0E35\u0E40\u0E21\u0E25 \u0E41\u0E25\u0E30\u0E40\u0E1A\u0E2D\u0E23\u0E4C\u0E42\u0E17\u0E23\u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A',mismatch:'\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E2A\u0E2D\u0E07\u0E0A\u0E48\u0E2D\u0E07\u0E44\u0E21\u0E48\u0E15\u0E23\u0E07\u0E01\u0E31\u0E19',locking:'\u0E01\u0E33\u0E25\u0E31\u0E07\u0E25\u0E47\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u2026',lockfail:'\u0E25\u0E47\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08',
scan:'\u0E2A\u0E41\u0E01\u0E19\u0E08\u0E48\u0E32\u0E22\u0E14\u0E49\u0E27\u0E22\u0E41\u0E2D\u0E1B\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23',order:'\u0E04\u0E33\u0E2A\u0E31\u0E48\u0E07\u0E0B\u0E37\u0E49\u0E2D',seats:'\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07',only:'\u0E22\u0E2D\u0E14\u0E19\u0E35\u0E49\u0E43\u0E0A\u0E49\u0E01\u0E31\u0E1A\u0E01\u0E32\u0E23\u0E08\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E04\u0E38\u0E13\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E2A\u0E41\u0E01\u0E19 QR \u0E44\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E22\u0E2D\u0E14\u0E40\u0E2D\u0E07',held2:'\u0E40\u0E27\u0E25\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E17\u0E35\u0E48\u0E40\u0E2B\u0E25\u0E37\u0E2D',min:'\u0E19\u0E32\u0E17\u0E35',
price:'\u0E23\u0E32\u0E04\u0E32\u0E1A\u0E31\u0E15\u0E23',disc:'Payment Gateway Discount',cancelbk:'\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E08\u0E2D\u0E07',paid:'\u0E09\u0E31\u0E19\u0E42\u0E2D\u0E19\u0E41\u0E25\u0E49\u0E27',qrfail:'\u0E42\u0E2B\u0E25\u0E14 QR \u0E44\u0E21\u0E48\u0E44\u0E14\u0E49 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E35\u0E40\u0E1F\u0E23\u0E0A',
got:'\u0E44\u0E14\u0E49\u0E23\u0E31\u0E1A\u0E41\u0E08\u0E49\u0E07\u0E01\u0E32\u0E23\u0E42\u0E2D\u0E19\u0E41\u0E25\u0E49\u0E27',gotmsg:'\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E08\u0E30\u0E15\u0E23\u0E27\u0E08\u0E22\u0E2D\u0E14 {a} \u0E01\u0E31\u0E1A\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23 \u0E41\u0E25\u0E49\u0E27\u0E2A\u0E48\u0E07\u0E1A\u0E31\u0E15\u0E23\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E43\u0E1A\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E20\u0E32\u0E29\u0E35\u0E44\u0E1B\u0E17\u0E35\u0E48 {e} \u0E20\u0E32\u0E22\u0E43\u0E19 30 \u0E19\u0E32\u0E17\u0E35',keep:'\u0E40\u0E01\u0E47\u0E1A\u0E40\u0E25\u0E02\u0E04\u0E33\u0E2A\u0E31\u0E48\u0E07\u0E0B\u0E37\u0E49\u0E2D {o} \u0E44\u0E27\u0E49\u0E43\u0E0A\u0E49\u0E2D\u0E49\u0E32\u0E07\u0E2D\u0E34\u0E07',ok:'\u0E15\u0E01\u0E25\u0E07',
sendfail:'\u0E2A\u0E48\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 \u0E25\u0E2D\u0E07\u0E01\u0E14\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07',expired:'\u0E2B\u0E21\u0E14\u0E40\u0E27\u0E25\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19',expmsg:'\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E16\u0E39\u0E01\u0E1B\u0E25\u0E48\u0E2D\u0E22\u0E04\u0E37\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E16\u0E49\u0E32\u0E42\u0E2D\u0E19\u0E40\u0E07\u0E34\u0E19\u0E44\u0E1B\u0E41\u0E25\u0E49\u0E27 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E15\u0E34\u0E14\u0E15\u0E48\u0E2D\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E25\u0E02\u0E04\u0E33\u0E2A\u0E31\u0E48\u0E07\u0E0B\u0E37\u0E49\u0E2D {o}',
mapfail:'\u0E42\u0E2B\u0E25\u0E14\u0E1C\u0E31\u0E07\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E35\u0E40\u0E1F\u0E23\u0E0A\u0E2B\u0E19\u0E49\u0E32',step1:'\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E42\u0E0B\u0E19',step2:'\u0E41\u0E15\u0E30\u0E42\u0E0B\u0E19\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23 \u0E41\u0E25\u0E49\u0E27\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07',back:'\u2190 \u0E40\u0E25\u0E37\u0E2D\u0E01\u0E42\u0E0B\u0E19\u0E2D\u0E37\u0E48\u0E19',paymethod:'\u0E27\u0E34\u0E18\u0E35\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19',pmqr:'\u0E2A\u0E41\u0E01\u0E19\u0E08\u0E48\u0E32\u0E22\u0E14\u0E49\u0E27\u0E22\u0E41\u0E2D\u0E1B\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23\u0E44\u0E2B\u0E19\u0E01\u0E47\u0E44\u0E14\u0E49',soon:'\u0E0A\u0E48\u0E2D\u0E07\u0E17\u0E32\u0E07\u0E2D\u0E37\u0E48\u0E19\u0E08\u0E30\u0E40\u0E1B\u0E34\u0E14\u0E43\u0E2B\u0E49\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23\u0E40\u0E23\u0E47\u0E27 \u0E46 \u0E19\u0E35\u0E49',left:'\u0E40\u0E2B\u0E25\u0E37\u0E2D {n} \u0E17\u0E35\u0E48',tapzone:'\u0E41\u0E15\u0E30\u0E42\u0E0B\u0E19\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23',zoomhint:'\u0E01\u0E14\u0E1B\u0E38\u0E48\u0E21 + \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E02\u0E22\u0E32\u0E22\u0E1C\u0E31\u0E07\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 \u0E41\u0E25\u0E49\u0E27\u0E43\u0E0A\u0E49\u0E19\u0E34\u0E49\u0E27\u0E40\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E14\u0E39\u0E44\u0E14\u0E49 \xB7 \u0E01\u0E14 \u2212 \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E22\u0E48\u0E2D',cfgfail:'\u0E42\u0E2B\u0E25\u0E14\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E35\u0E40\u0E1F\u0E23\u0E0A\u0E2B\u0E19\u0E49\u0E32',code:'\u0E42\u0E04\u0E49\u0E14\u0E2A\u0E48\u0E27\u0E19\u0E25\u0E14 (\u0E16\u0E49\u0E32\u0E21\u0E35)',apply:'\u0E43\u0E0A\u0E49\u0E42\u0E04\u0E49\u0E14',codeok:'\u0E43\u0E0A\u0E49\u0E42\u0E04\u0E49\u0E14 {c} \u0E41\u0E25\u0E49\u0E27 \u0E25\u0E14 {p}% (\u2212\u0E3F{d})',codedisc:'\u0E2A\u0E48\u0E27\u0E19\u0E25\u0E14\u0E42\u0E04\u0E49\u0E14 {c}'},
en:{sub:'Choose your seats, then pay online by credit/debit card, Thai QR PromptPay or e-Wallet',test:'Test mode',loading:'Loading seat map\u2026',checkout:'Checkout',none:'No seats selected (max {n})',
sel:'Your selection',held:'On Hold',sold:'Sold',stage:'STAGE',entry:'',blk:'Not for sale',
buyer:'Your details',total:'Total',name:'Full name',email:'Email (for your tickets and abbreviated tax invoice)',email2:'Confirm email',phone:'Phone',
full:'I need a full tax invoice (company name)',fullinfo:'Company name, address and tax ID',cancel:'Cancel',makeqr:'Continue to payment',
fill:'Please enter your name, email and phone',mismatch:'The two emails do not match',locking:'Holding your seats\u2026',lockfail:'Could not hold the seats',
scan:'Scan to pay with your banking app',order:'Order',seats:'seat(s)',only:'This amount is unique to your booking. Please scan the QR instead of typing the amount.',held2:'Time left',min:'min',
price:'Ticket price',disc:'Payment Gateway Discount',cancelbk:'Cancel booking',paid:'I have paid',qrfail:'QR failed to load, please refresh',
got:'Payment notice received',gotmsg:'Our staff will check {a} against our bank account and email your tickets and tax invoice to {e} within 30 minutes.',keep:'Please keep your order number {o} for reference.',ok:'OK',
sendfail:'Could not send, please try again',expired:'Payment time expired',expmsg:'Your seats have been released. If you already paid, please contact us with order number {o}.',
mapfail:'Could not load the seat map, please refresh',step1:'Choose a zone',step2:'Tap a zone, then pick your seats',back:'\u2190 Other zones',paymethod:'Payment method',pmqr:'Scan with any Thai banking app',soon:'More payment options coming soon',left:'{n} seats left',tapzone:'Tap a zone',zoomhint:'Tap + to enlarge the seat map, then swipe to look around \xB7 Tap \u2212 to zoom out',cfgfail:'Could not load, please refresh',code:'Discount code (optional)',apply:'Apply',codeok:'Code {c} applied: {p}% off (\u2212\u0E3F{d})',codedisc:'Code {c}'}};
const t=(k,p)=>{const f=l=>{let s=T[l][k]||k;if(p)for(const x in p)s=s.split('{'+x+'}').join(p[x]);return s};const a=f('en'),b=f('th');return a===b?a:a+((a+b).length>40?'\\n':' / ')+b};
/* =====================================================================
   FIDELIO \xB7 \u0E23\u0E32\u0E04\u0E32 \u0E42\u0E0B\u0E19 \u0E41\u0E25\u0E30\u0E2A\u0E48\u0E27\u0E19\u0E25\u0E14 (\u0E09\u0E1A\u0E31\u0E1A\u0E23\u0E48\u0E32\u0E07) \xB7 \u0E41\u0E01\u0E49\u0E15\u0E23\u0E07\u0E19\u0E35\u0E49\u0E17\u0E35\u0E48\u0E40\u0E14\u0E35\u0E22\u0E27
   - ZONES: \u0E0A\u0E37\u0E48\u0E2D\u0E42\u0E0B\u0E19\u0E41\u0E25\u0E30\u0E23\u0E32\u0E04\u0E32\u0E1B\u0E01\u0E15\u0E34 (\u0E1A\u0E32\u0E17) \xB7 id \u0E15\u0E49\u0E2D\u0E07\u0E15\u0E23\u0E07\u0E01\u0E31\u0E1A\u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23\u0E43\u0E19\u0E1C\u0E31\u0E07 LAYOUT \u0E14\u0E49\u0E32\u0E19\u0E25\u0E48\u0E32\u0E07
   - EARLY: \u0E2A\u0E48\u0E27\u0E19\u0E25\u0E14 Early Bird \u0E40\u0E1B\u0E47\u0E19 % \u0E17\u0E38\u0E01\u0E42\u0E0B\u0E19 (0 = \u0E44\u0E21\u0E48\u0E21\u0E35) \u0E23\u0E32\u0E04\u0E32\u0E1B\u0E31\u0E14\u0E40\u0E1B\u0E47\u0E19\u0E2B\u0E25\u0E31\u0E01\u0E2A\u0E34\u0E1A
   - GROUP: \u0E2A\u0E48\u0E27\u0E19\u0E25\u0E14\u0E15\u0E32\u0E21\u0E08\u0E33\u0E19\u0E27\u0E19\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E43\u0E19\u0E01\u0E32\u0E23\u0E08\u0E2D\u0E07\u0E04\u0E23\u0E31\u0E49\u0E07\u0E40\u0E14\u0E35\u0E22\u0E27 [\u0E08\u0E33\u0E19\u0E27\u0E19\u0E02\u0E31\u0E49\u0E19\u0E15\u0E48\u0E33, %] \u0E40\u0E23\u0E35\u0E22\u0E07\u0E08\u0E32\u0E01\u0E21\u0E32\u0E01\u0E44\u0E1B\u0E19\u0E49\u0E2D\u0E22 ([] = \u0E44\u0E21\u0E48\u0E21\u0E35)
   \u0E43\u0E0A\u0E49\u0E15\u0E2D\u0E19\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E15\u0E48\u0E2D\u0E2B\u0E25\u0E31\u0E07\u0E1A\u0E49\u0E32\u0E19 (API \u0E27\u0E48\u0E32\u0E07) \xB7 \u0E40\u0E21\u0E37\u0E48\u0E2D\u0E15\u0E48\u0E2D\u0E41\u0E25\u0E49\u0E27 \u0E23\u0E32\u0E04\u0E32\u0E08\u0E23\u0E34\u0E07\u0E21\u0E32\u0E08\u0E32\u0E01 getConfig \u0E02\u0E2D\u0E07 Apps Script
   ===================================================================== */
const ZONES={
  V:{name:'VIP',full:4000,color:'#a8790f'},
  P:{name:'Premium',  full:2000,color:'#d8423a'},
  G:{name:'Gold',     full:1500,color:'#e8900f'},
  S:{name:'Silver',   full:1000,color:'#2f86cf'},
  T:{name:'Standard', full:600, color:'#24a35a'}};
const EARLY=0;                  // Early Bird % \u0E17\u0E38\u0E01\u0E42\u0E0B\u0E19 \xB7 0 = \u0E1B\u0E34\u0E14 (\u0E1B\u0E49\u0E32\u0E22\u0E42\u0E0B\u0E19\u0E42\u0E0A\u0E27\u0E4C\u0E23\u0E32\u0E04\u0E32\u0E40\u0E15\u0E47\u0E21) \xB7 \u0E40\u0E1B\u0E34\u0E14\u0E40\u0E0A\u0E48\u0E19 20 = \u0E23\u0E32\u0E04\u0E32\u0E40\u0E15\u0E47\u0E21\u0E02\u0E35\u0E14\u0E06\u0E48\u0E32 + \u0E1A\u0E23\u0E23\u0E17\u0E31\u0E14\u0E23\u0E32\u0E04\u0E32 Early Bird
const EARLY_UNTIL='';           // \u0E27\u0E31\u0E19\u0E2B\u0E21\u0E14 Early Bird \u0E40\u0E0A\u0E48\u0E19 '2027-01-31T23:59:59+07:00' \xB7 \u0E40\u0E25\u0E22\u0E27\u0E31\u0E19\u0E19\u0E35\u0E49\u0E41\u0E25\u0E49\u0E27\u0E01\u0E25\u0E31\u0E1A\u0E40\u0E1B\u0E47\u0E19\u0E23\u0E32\u0E04\u0E32\u0E40\u0E15\u0E47\u0E21\u0E40\u0E2D\u0E07 \xB7 '' = \u0E44\u0E21\u0E48\u0E01\u0E33\u0E2B\u0E19\u0E14
const GROUP=[[5,30],[4,25]];     // Family 5 \u0E17\u0E35\u0E48\u0E02\u0E36\u0E49\u0E19\u0E44\u0E1B 30% \xB7 Family 4 \u0E17\u0E35\u0E48 25% (\u0E23\u0E48\u0E32\u0E07)
const MAXSEATS=10;               // \u0E08\u0E2D\u0E07\u0E44\u0E14\u0E49\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14\u0E15\u0E48\u0E2D\u0E04\u0E23\u0E31\u0E49\u0E07

/* \u0E1C\u0E31\u0E07\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 TCC Main Hall (\u0E08\u0E32\u0E01\u0E1C\u0E31\u0E07 Fidelio \u0E2A\u0E35\u0E04\u0E23\u0E35\u0E21 27 \u0E1E.\u0E22. 2026) \xB7 \u0E02\u0E32\u0E22\u0E44\u0E14\u0E49 1,612 \u0E17\u0E35\u0E48: \u0E0A\u0E31\u0E49\u0E19 1 = 1,092 \xB7 \u0E0A\u0E31\u0E49\u0E19 2 = 198 \xB7 \u0E0A\u0E31\u0E49\u0E19 3 = 322
   \u0E41\u0E15\u0E48\u0E25\u0E30\u0E41\u0E16\u0E27: [\u0E41\u0E16\u0E27, \u0E41\u0E1A\u0E1A, [[\u0E1D\u0E31\u0E48\u0E07 L/C/R, \u0E40\u0E25\u0E02\u0E41\u0E23\u0E01, \u0E40\u0E25\u0E02\u0E2A\u0E38\u0E14\u0E17\u0E49\u0E32\u0E22, \u0E42\u0E0B\u0E19], ...]] \xB7 \u0E42\u0E0B\u0E19 X = \u0E44\u0E21\u0E48\u0E40\u0E1B\u0E34\u0E14\u0E02\u0E32\u0E22 (\u0E01\u0E31\u0E19\u0E44\u0E27\u0E49)
   \u0E41\u0E1A\u0E1A u = \u0E0A\u0E31\u0E49\u0E19 1 \u0E41\u0E16\u0E27 A\u2013N, l = \u0E0A\u0E31\u0E49\u0E19 1 \u0E41\u0E16\u0E27 O\u2013Z, s = AA/AB, b = \u0E0A\u0E31\u0E49\u0E19 2\u20133 (\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E15\u0E33\u0E41\u0E2B\u0E19\u0E48\u0E07\u0E04\u0E2D\u0E25\u0E31\u0E21\u0E19\u0E4C\u0E43\u0E19\u0E1C\u0E31\u0E07) */
const COLS={
  u:{L:n=>n, C:n=>n-19, R:n=>n-34},
  l:{L:n=>n<=7?n-1:n, C:n=>n-19, R:n=>n<=44?n-34:n-33},
  s:{L:n=>n-1, C:n=>n-20, R:n=>n-35},
  b:{L:n=>n<=7?n-1:n, C:n=>n-19, R:n=>n<=45?n-35:n-34}};
const LAYOUT=[
 {z:1,name:'Level 1',th:'\u0E0A\u0E31\u0E49\u0E19 1',w:{L:19,C:15,R:19},aisle:'M',rows:[
  ["A","u",[["L",13,18,"P"],["C",19,33,"P"],["R",34,39,"P"]]],
  ["B","u",[["L",12,18,"P"],["C",19,33,"P"],["R",34,40,"P"]]],
  ["C","u",[["L",11,18,"P"],["C",19,33,"P"],["R",34,41,"P"]]],
  ["D","u",[["L",10,18,"P"],["C",19,33,"P"],["R",34,42,"P"]]],
  ["E","u",[["L",9,18,"G"],["C",19,33,"P"],["R",34,43,"G"]]],
  ["F","u",[["L",8,18,"G"],["C",19,33,"P"],["R",34,44,"G"]]],
  ["G","u",[["L",7,18,"G"],["C",19,33,"G"],["R",34,45,"G"]]],
  ["H","u",[["L",6,18,"G"],["C",19,33,"G"],["R",34,46,"G"]]],
  ["I","u",[["L",5,18,"G"],["C",19,33,"G"],["R",34,47,"G"]]],
  ["J","u",[["L",4,18,"G"],["C",19,33,"G"],["R",34,48,"G"]]],
  ["K","u",[["L",4,18,"S"],["C",19,33,"G"],["R",34,48,"S"]]],
  ["L","u",[["L",3,18,"S"],["C",19,33,"G"],["R",34,49,"S"]]],
  ["M","u",[["L",2,18,"S"],["C",19,33,"G"],["R",34,50,"S"]]],
  ["N","u",[["L",2,18,"X"],["C",19,33,"V"],["R",34,50,"X"]]],
  ["O","l",[["L",4,7,"T"],["L",8,18,"S"],["C",19,33,"V"],["R",34,44,"S"],["R",45,48,"T"]]],
  ["P","l",[["L",4,7,"T"],["L",8,18,"S"],["C",19,33,"V"],["R",34,44,"S"],["R",45,48,"T"]]],
  ["Q","l",[["L",4,7,"T"],["L",8,18,"S"],["C",19,33,"G"],["R",34,44,"S"],["R",45,48,"T"]]],
  ["R","l",[["L",3,7,"T"],["L",8,18,"S"],["C",19,33,"G"],["R",34,44,"S"],["R",45,49,"T"]]],
  ["S","l",[["L",3,7,"T"],["L",8,18,"S"],["C",19,33,"S"],["R",34,44,"S"],["R",45,49,"T"]]],
  ["T","l",[["L",3,7,"T"],["L",8,18,"S"],["C",19,33,"S"],["R",34,44,"S"],["R",45,49,"T"]]],
  ["U","l",[["L",3,7,"T"],["L",8,18,"T"],["C",19,33,"T"],["R",34,44,"T"],["R",45,49,"T"]]],
  ["V","l",[["L",2,7,"T"],["L",8,18,"T"],["C",19,33,"T"],["R",34,44,"T"],["R",45,50,"T"]]],
  ["W","l",[["L",1,7,"T"],["L",8,18,"T"],["C",19,33,"T"],["R",34,44,"T"],["R",45,51,"T"]]],
  ["X","l",[["L",1,7,"T"],["L",8,18,"T"],["C",19,33,"T"],["R",34,44,"T"],["R",45,51,"T"]]],
  ["Y","l",[["L",1,7,"T"],["L",8,18,"T"],["C",19,33,"T"],["R",34,44,"T"],["R",45,51,"T"]]],
  ["Z","l",[["L",1,7,"T"],["L",8,18,"T"],["C",19,33,"T"],["R",34,44,"T"],["R",45,51,"T"]]],
  ["AA","s",[["L",1,19,"X"],["C",20,34,"X"],["R",35,53,"X"]]],
  ["AB","s",[["L",1,19,"X"],["C",20,34,"X"],["R",35,53,"X"]]]]},
 {z:2,name:'Level 2',th:'\u0E0A\u0E31\u0E49\u0E19 2',w:{L:19,C:16,R:19},rows:[
  ["VIP","b",[["L",1,7,"G"],["L",8,18,"G"],["R",35,45,"X"],["R",46,52,"X"]]],
  ["AC","b",[["L",1,7,"G"],["L",8,18,"G"],["R",35,45,"X"],["R",46,52,"X"]]],
  ["AD","b",[["L",1,7,"T"],["L",8,9,"T"],["L",14,18,"T"],["C",19,34,"G"],["R",35,39,"T"],["R",44,45,"T"],["R",46,52,"T"]]],
  ["AE","b",[["L",1,7,"T"],["L",8,9,"T"],["L",14,18,"T"],["C",19,34,"G"],["R",35,39,"T"],["R",44,45,"T"],["R",46,52,"T"]]],
  ["AF","b",[["L",1,7,"T"],["L",8,9,"T"],["L",14,18,"T"],["C",19,34,"G"],["R",35,39,"T"],["R",44,45,"T"],["R",46,52,"T"]]],
  ["AG","b",[["L",1,7,"T"],["L",11,18,"T"],["R",35,42,"T"],["R",46,52,"T"]]]]},
 {z:3,name:'Level 3',th:'\u0E0A\u0E31\u0E49\u0E19 3',w:{L:19,C:16,R:19},rows:[
  ["AH","b",[["L",2,4,"T"],["R",49,51,"T"]]],
  ["AI","b",[["L",2,7,"T"],["L",8,12,"T"],["R",41,45,"T"],["R",46,51,"T"]]],
  ["AJ","b",[["L",2,7,"T"],["L",8,18,"T"],["C",19,34,"T"],["R",35,45,"T"],["R",46,51,"T"]]],
  ["AK","b",[["L",8,18,"T"],["C",19,34,"T"],["R",35,45,"T"]]],
  ["AL","b",[["L",4,7,"T"],["L",8,18,"T"],["C",19,34,"T"],["R",35,45,"T"],["R",46,49,"T"]]],
  ["AM","b",[["L",4,7,"T"],["L",8,18,"T"],["C",19,34,"T"],["R",35,45,"T"],["R",46,49,"T"]]],
  ["AN","b",[["L",4,7,"T"],["L",8,18,"T"],["C",19,34,"T"],["R",35,45,"T"],["R",46,49,"T"]]],
  ["AO","b",[["L",4,7,"T"],["R",46,49,"T"]]],
  ["AP","b",[["L",17,18,"T"],["C",19,34,"T"],["R",35,36,"T"]]],
  ["AQ","b",[["L",17,18,"T"],["C",19,34,"T"],["R",35,36,"T"]]],
  ["AR","b",[["L",17,18,"T"],["C",19,34,"T"],["R",35,36,"T"]]]]}];
/* ===================================================================== */

const ZORD=Object.keys(ZONES);
const COL=Object.fromEntries(ZORD.map(k=>[k,ZONES[k].color]));
const rnd10=v=>Math.round(v/10)*10;
const EBON=EARLY>0&&!(EARLY_UNTIL&&Date.now()>Date.parse(EARLY_UNTIL)),EBP=EBON?EARLY:0;
const DRAFT={max:MAXSEATS,bulk:GROUP,early:EBON,zones:Object.fromEntries(ZORD.map(k=>[k,{name:ZONES[k].name,full:ZONES[k].full,price:rnd10(ZONES[k].full*(1-EBP/100))}]))};
const PREVIEW=/[?&]preview\\b/.test(location.search);
const showP=()=>!!CF&&(!CF.closed||PREVIEW);
let CF=null,sel=[],cur=null,timer=null,view=null,CODE=null,ADM=null;const seats={};
// \u0E1C\u0E31\u0E07\u0E27\u0E32\u0E14\u0E08\u0E32\u0E01 LAYOUT \u0E43\u0E2B\u0E49\u0E41\u0E16\u0E27\u0E42\u0E04\u0E49\u0E07\u0E15\u0E32\u0E21\u0E1C\u0E31\u0E07\u0E08\u0E23\u0E34\u0E07\u0E2B\u0E2D\u0E1B\u0E23\u0E30\u0E0A\u0E38\u0E21\u0E43\u0E2B\u0E0D\u0E48 TCC \xB7 id \u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 = \u0E0A\u0E31\u0E49\u0E19+\u0E41\u0E16\u0E27+\u0E40\u0E25\u0E02 \u0E40\u0E0A\u0E48\u0E19 1A13, 2VIP5, 3AJ20
// ARC: \u0E41\u0E15\u0E48\u0E25\u0E30\u0E0A\u0E31\u0E49\u0E19\u0E21\u0E35\u0E08\u0E38\u0E14\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E01\u0E25\u0E32\u0E07\u0E42\u0E04\u0E49\u0E07\u0E02\u0E2D\u0E07\u0E15\u0E31\u0E27\u0E40\u0E2D\u0E07 r0 = \u0E23\u0E31\u0E28\u0E21\u0E35\u0E41\u0E16\u0E27\u0E41\u0E23\u0E01 (\u0E22\u0E34\u0E48\u0E07\u0E21\u0E32\u0E01\u0E22\u0E34\u0E48\u0E07\u0E42\u0E04\u0E49\u0E07\u0E19\u0E49\u0E2D\u0E22)
const RN={},VB={},SP=15,RH=18,GAP=1.6,CX=520;
const ARC={1:{r0:430,aisleGap:30},2:{r0:1000},3:{r0:1100}};
let MAPBG='',MY=0;
(()=>{let g='',Y=0;const f=v=>v.toFixed(1),bx=[];
function build(lv,top){const A=ARC[lv.z],W=lv.w,tot=(W.L+W.C+W.R+2*GAP)*SP,off={L:0,C:(W.L+GAP)*SP,R:(W.L+W.C+2*GAP)*SP},cy=top-A.r0,S=[];
  let R=A.r0,rows='',minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9;
  const pos=(xo,r)=>{const th=xo/r;return [CX+r*Math.sin(th),cy+r*Math.cos(th),-th*180/Math.PI]};
  lv.rows.forEach(([row,sty,segs])=>{let lo=1e9,hi=-1e9;
    segs.forEach(([b,a,e,tier])=>{for(let n=a;n<=e;n++){const xo=off[b]+COLS[sty][b](n)*SP+SP/2-tot/2;lo=Math.min(lo,xo);hi=Math.max(hi,xo);const [x,y,ang]=pos(xo,R);
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      if(tier==='X'){rows+='<rect class="blk" x="-5.5" y="-5.5" width="11" height="11" rx="2" transform="translate('+f(x)+' '+f(y)+') rotate('+f(ang)+')"/>';continue}
      S.push({id:lv.z+row+n,z:lv.z,r:row,n,x,y,a:+ang.toFixed(1),p:tier,st:0,R,xo,cy})}});
    [lo-SP*1.3,hi+SP*1.3].forEach(xo=>{const [x,y,ang]=pos(xo,R);rows+='<text class="rl" data-r="'+lv.z+row+'" text-anchor="middle" transform="translate('+f(x)+' '+f(y+3.5)+') rotate('+f(ang)+')">'+row+'</text>'});
    R+=RH;if(lv.aisle===row){const [x,y]=pos(0,R+A.aisleGap/2-RH/2);rows+='<text class="rl" x="'+f(x)+'" y="'+f(y+3)+'" text-anchor="middle" font-size="9" letter-spacing="3">AISLE \xB7 \u0E17\u0E32\u0E07\u0E40\u0E14\u0E34\u0E19</text>';R+=A.aisleGap}});
  return {rows,S,minX,maxX,minY,maxY}}
const ST=150;g+='<path d="M'+f(CX-330)+' 40 H'+f(CX+330)+' L'+f(CX+250)+' '+(ST-40)+' Q'+CX+' '+(ST+10)+' '+f(CX-250)+' '+(ST-40)+'Z" fill="#8a671b"/><text x="'+CX+'" y="'+(ST-62)+'" text-anchor="middle" font-size="24" font-weight="800" letter-spacing="8" fill="#fbf4e2">STAGE \xB7 \u0E40\u0E27\u0E17\u0E35</text>';
Y=ST;
LAYOUT.forEach((lv,i)=>{RN[lv.z]=lv.name;let top=Y+60,r=build(lv,top);top+=Math.max(0,top-r.minY)-(i?0:40);r=build(lv,top);
  r.S.forEach(s=>seats[s.id]=s);
  const bx0=r.minX-36,by0=Math.min(r.minY,top-28)-30,bw=r.maxX-r.minX+72,bh=r.maxY+26-by0;
  g+='<rect class="lvb" x="'+f(bx0)+'" y="'+f(by0)+'" width="'+f(bw)+'" height="'+f(bh)+'" rx="18"/><text class="lvn" x="'+CX+'" y="'+f(top-22)+'" text-anchor="middle">'+lv.name.toUpperCase()+' \xB7 '+lv.th+'</text>'+r.rows;
  VB[lv.z]=f(bx0-10)+' '+f(by0-10)+' '+f(bw+20)+' '+f(bh+20);bx.push([bx0,bw]);Y=by0+bh});
const X0=Math.min(...bx.map(b=>b[0]))-10,X1=Math.max(...bx.map(b=>b[0]+b[1]))+10;MY=Y;VB[0]=f(X0)+' 30 '+f(X1-X0)+' '+f(Y+10-30);
MAPBG=g+'<text id="entry" x="-999" y="-999"></text>'})();

const $=id=>document.getElementById(id);
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lab=s=>RN[s.z]+' '+s.r+s.n;
const fmt=v=>Number(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const amtH=v=>{const[b,c]=fmt(v).split('.');return b+'.<em>'+c+'</em>'};
const SRC=(()=>{try{const u=new URLSearchParams(location.search);let v=(u.get('src')||u.get('ref')||'').toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,20);if(v){localStorage.setItem('src',JSON.stringify({s:v,t:Date.now()}))}else{const o=JSON.parse(localStorage.getItem('src')||'null');if(o&&Date.now()-o.t<30*864e5)v=o.s}return v}catch(e){return ''}})();
const base=ids=>ids.reduce((tt,i)=>tt+CF.zones[seats[i].p].price,0);
const BK=()=>(CF&&CF.bulk)||[[8,20],[4,15]];
const bulkP=n=>{for(const b of BK())if(n>=b[0])return b[1];return 0};
const bulkNext=n=>{let nx=null;for(const b of BK())if(n<b[0])nx=b;return nx};
const bulkMsg=n=>{const p=bulkP(n),nx=bulkNext(n);let m=p?'\u2713 \u0E2A\u0E48\u0E27\u0E19\u0E25\u0E14\u0E01\u0E25\u0E38\u0E48\u0E21 / Group '+p+'% \u0E17\u0E38\u0E01\u0E43\u0E1A / '+p+'% off all seats':'';if(nx&&n>0&&nx[0]-n<=(nx[0]>=8?2:1)){const k=nx[0]-n;m+=(m?'<br>':'')+'\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E2D\u0E35\u0E01 '+k+' \u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 \u0E25\u0E14 '+nx[1]+'% \u0E17\u0E38\u0E01\u0E43\u0E1A / +'+k+' seat'+(k>1?'s':'')+' = '+nx[1]+'% off'}return m};
/* \u0E43\u0E2A\u0E48 URL /exec \u0E02\u0E2D\u0E07 Apps Script \u0E23\u0E30\u0E1A\u0E1A\u0E08\u0E2D\u0E07\u0E02\u0E2D\u0E07 Fidelio \u0E15\u0E23\u0E07\u0E19\u0E35\u0E49\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E1B\u0E34\u0E14\u0E02\u0E32\u0E22 \xB7 \u0E27\u0E48\u0E32\u0E07\u0E44\u0E27\u0E49 = \u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E40\u0E1B\u0E34\u0E14\u0E02\u0E32\u0E22 (\u0E14\u0E39\u0E1C\u0E31\u0E07\u0E44\u0E14\u0E49 \u0E08\u0E2D\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49) */
const API='';
const DASH='https://script.google.com/macros/s/AKfycbwSObzNcreDV9Mj5humnfDqxCDrqDakcO67QftVZsAdIV7RddjEcHN_kf9wqjtNpLb5/exec'; // \u0E41\u0E14\u0E0A\u0E1A\u0E2D\u0E23\u0E4C\u0E14: \u0E2D\u0E48\u0E32\u0E19\u0E23\u0E32\u0E04\u0E32\u0E23\u0E48\u0E32\u0E07 (pubPrices)
const run=async(fn,...a)=>{const r=await fetch(API+'?api='+fn+'&a='+encodeURIComponent(JSON.stringify(a))+'&_='+Date.now(),{credentials:'omit',cache:'no-store'});const j=await r.json();if(!j.ok)throw new Error(j.error);return j.result};

let h=MAPBG;
for(const s of Object.values(seats))h+='<g class="seat" id="s'+s.id+'" transform="translate('+s.x.toFixed(1)+' '+s.y.toFixed(1)+') rotate('+s.a+')" tabindex="0" role="button"><g transform="scale(.95 1)"><path class="ch" fill="'+COL[s.p]+'" d="M-2.3 -7H2.3A2.8 2.8 0 0 1 5.1 -4.2V-.9A2.8 2.8 0 0 1 2.3 1.9H-2.3A2.8 2.8 0 0 1 -5.1 -.9V-4.2A2.8 2.8 0 0 1 -2.3 -7ZM-4.2 .9H4.2A1.4 1.4 0 0 1 5.6 2.3V3.7A1.4 1.4 0 0 1 4.2 5.1H-4.2A1.4 1.4 0 0 1 -5.6 3.7V2.3A1.4 1.4 0 0 1 -4.2 .9ZM-5.8 -1.9A1.2 1.2 0 0 1 -4.6 -.7V4.4A1.2 1.2 0 0 1 -5.8 5.6A1.2 1.2 0 0 1 -7 4.4V-.7A1.2 1.2 0 0 1 -5.8 -1.9ZM5.8 -1.9A1.2 1.2 0 0 1 7 -.7V4.4A1.2 1.2 0 0 1 5.8 5.6A1.2 1.2 0 0 1 4.6 4.4V-.7A1.2 1.2 0 0 1 5.8 -1.9ZM-5 5H-3.6V7H-5ZM3.6 5H5V7H3.6Z"/><text y="-2.4">'+s.n+'</text><path class="xm" d="M-2.7 -3.4L2.7 2M2.7 -3.4L-2.7 2"/><g class="sck" transform="rotate('+(-s.a)+')"><circle r="8"/><path d="M-3.6 .2l2.4 2.5 4.6-5"/></g></g></g>';
const svg=$('map');svg.innerHTML=h;
let ZM=1;const setZ=z=>{const sc=$('sc');const cx=(sc.scrollLeft+sc.clientWidth/2)/(sc.scrollWidth||1),cy=(sc.scrollTop+sc.clientHeight/2)/(sc.scrollHeight||1);ZM=Math.max(1,Math.min(4,z));svg.style.width=(ZM*100)+'%';sc.scrollLeft=cx*sc.scrollWidth-sc.clientWidth/2;sc.scrollTop=cy*sc.scrollHeight-sc.clientHeight/2;$('zout').disabled=ZM<=1;$('zin').disabled=ZM>=4};
$('zin').onclick=()=>setZ(ZM+0.5);$('zout').onclick=()=>setZ(ZM-0.5);setZ(window.innerWidth<600?2:1);
/* \u0E2B\u0E19\u0E49\u0E32\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E42\u0E0B\u0E19: \u0E1C\u0E31\u0E07\u0E23\u0E27\u0E21\u0E41\u0E2A\u0E14\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E23\u0E39\u0E1B\u0E17\u0E23\u0E07\u0E02\u0E2D\u0E07\u0E41\u0E15\u0E48\u0E25\u0E30\u0E42\u0E0B\u0E19 (\u0E15\u0E32\u0E21\u0E2A\u0E35\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07) \xB7 \u0E01\u0E14\u0E42\u0E0B\u0E19\u0E41\u0E25\u0E49\u0E27\u0E0B\u0E39\u0E21\u0E40\u0E02\u0E49\u0E32\u0E44\u0E1B\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 */
const SEC=s=>s.z+'-'+(s.z===1?(/^[A-M]$/.test(s.r)?'f':'b'):'x')+'-'+s.p;
const AREAS={};Object.values(seats).forEach(s=>{const k=SEC(s);(AREAS[k]=AREAS[k]||{k,z:s.z,p:s.p,ids:[]}).ids.push(s.id)});
let AREA=null;
(()=>{let h='<g id="zov">';const P=(xo,r,cy)=>(CX+r*Math.sin(xo/r)).toFixed(1)+' '+(cy+r*Math.cos(xo/r)).toFixed(1);
function shape(S){// \u0E23\u0E27\u0E21\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E01\u0E49\u0E2D\u0E19: \u0E41\u0E16\u0E27\u0E25\u0E30\u0E0A\u0E48\u0E27\u0E07\u0E15\u0E48\u0E2D\u0E40\u0E19\u0E37\u0E48\u0E2D\u0E07 \u0E41\u0E25\u0E49\u0E27\u0E15\u0E48\u0E2D\u0E0A\u0E48\u0E27\u0E07\u0E17\u0E35\u0E48\u0E0B\u0E49\u0E2D\u0E19\u0E01\u0E31\u0E19\u0E43\u0E19\u0E41\u0E16\u0E27\u0E16\u0E31\u0E14\u0E44\u0E1B \u2192 \u0E27\u0E32\u0E14\u0E02\u0E2D\u0E1A\u0E40\u0E23\u0E35\u0E22\u0E1A
  const byR={};S.forEach(s=>{(byR[s.R]=byR[s.R]||[]).push(s)});const runs=[];
  Object.keys(byR).map(Number).sort((a,b)=>a-b).forEach(R=>{const L=byR[R].sort((a,b)=>a.xo-b.xo);let cur=null;L.forEach(s=>{if(cur&&s.xo-cur.b<SP*1.3)cur.b=s.xo;else{cur={R,a:s.xo,b:s.xo,cy:s.cy};runs.push(cur)}})});
  const used=new Set(),comps=[];runs.forEach((r0,i)=>{if(used.has(i))return;const c=[r0];used.add(i);let last=r0;
    for(;;){let nx=-1;runs.forEach((r,j)=>{if(nx<0&&!used.has(j)&&r.R>last.R&&r.R-last.R<RH*2.2&&r.a<=last.b+SP&&r.b>=last.a-SP)nx=j});if(nx<0)break;used.add(nx);last=runs[nx];c.push(last)}comps.push(c)});
  return comps.map(c=>{const cy=c[0].cy,f=c[0],l=c[c.length-1],hw=SP/2+1,hr=RH/2+1,pts=[],arc=(r,x1,x2)=>{const n=Math.max(2,Math.ceil(Math.abs(x2-x1)/20));for(let k=0;k<=n;k++)pts.push(P(x1+(x2-x1)*k/n,r,cy))};
    arc(f.R-hr,f.a-hw,f.b+hw);c.forEach(r=>pts.push(P(r.b+hw,r.R,cy)));arc(l.R+hr,l.b+hw,l.a-hw);c.slice().reverse().forEach(r=>pts.push(P(r.a-hw,r.R,cy)));
    return 'M'+pts.join(' L')+'Z'}).join('')}
Object.values(AREAS).forEach(A=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const S0=A.ids.map(i=>seats[i]);S0.forEach(s=>{x0=Math.min(x0,s.x);x1=Math.max(x1,s.x);y0=Math.min(y0,s.y);y1=Math.max(y1,s.y)});
  h+='<g class="za" data-a="'+A.k+'" tabindex="0" role="button"><g><path d="'+shape(S0)+'" fill="'+COL[A.p]+'" stroke="'+COL[A.p]+'" stroke-width="5" stroke-linejoin="round"/>';
  A.box=[x0,y0,x1,y1];h+='</g>';
  const S=A.ids.map(i=>seats[i]),C=S.filter(s=>Math.abs(s.x-CX)<126),Lw=S.filter(s=>s.x<CX-126),Rw=S.filter(s=>s.x>CX+126),avg=(a,k)=>a.reduce((t,s)=>t+s[k],0)/a.length,L=[];
  if(C.length>=40)L.push([CX,avg(C,'y'),0]);else if(Lw.length>=20){L.push([avg(Lw,'x'),avg(Lw,'y'),1]);if(Rw.length>=20)L.push([avg(Rw,'x'),avg(Rw,'y'),1])}else L.push([C.length?CX:avg(S,'x'),avg(C.length?C:S,'y'),2]);
  L.forEach(([x,y,m])=>{h+=m===2?'<text class="zt zc" x="'+x.toFixed(1)+'" y="'+(y+5).toFixed(1)+'"></text>':'<text class="zt'+(m?' zw':'')+'" x="'+x.toFixed(1)+'" y="'+(y+7).toFixed(1)+'"></text>'});h+='</g>'});
svg.insertAdjacentHTML('beforeend',h+'</g>');svg.classList.add('ov')})();
svg.setAttribute('viewBox',VB[0]);setZ(1);
function openArea(k){const A=AREAS[k];if(!A)return;AREA=k;const [x0,y0,x1,y1]=A.box,p=45;let w=x1-x0+2*p,hh=y1-y0+2*p;const mw=Math.max(w,hh*1.3,420);const cx=(x0+x1)/2;
  svg.setAttribute('viewBox',(cx-mw/2).toFixed(1)+' '+(y0-p).toFixed(1)+' '+mw.toFixed(1)+' '+hh.toFixed(1));svg.classList.remove('ov');
  Object.values(seats).forEach(s=>$('s'+s.id).classList.toggle('dim',SEC(s)!==k));{const old=$('arl');if(old)old.remove();const by={};A.ids.forEach(i=>{const s=seats[i];(by[s.r]=by[s.r]||[]).push(s)});let t='<g id="arl">';
  Object.values(by).forEach(L=>{L.sort((a,b)=>a.xo-b.xo);const runs=[];L.forEach(s=>{const r=runs[runs.length-1];if(r&&s.xo-r[1].xo<SP*1.3)r[1]=s;else runs.push([s,s])});const ends=[[runs[0][0],-1],[runs[runs.length-1][1],1]];runs.forEach(r=>{if(r[0].xo<SP*2&&r[1].xo>-SP*2){ends.push([r[0],-1],[r[1],1])}});const seen=new Set();ends.filter(([s,d])=>{const k=s.id+d;if(seen.has(k))return false;seen.add(k);return true}).forEach(([s,d])=>{const xo=s.xo+d*SP*1.3,th=xo/s.R,x=CX+s.R*Math.sin(th),y=s.cy+s.R*Math.cos(th);t+='<text class="rl" text-anchor="middle" transform="translate('+x.toFixed(1)+' '+(y+3.5).toFixed(1)+') rotate('+(-th*180/Math.PI).toFixed(1)+')">'+s.r+'</text>'})});
  svg.insertAdjacentHTML('beforeend',t+'</g>')}
  $('zn').textContent=RN[A.z]+' \xB7 '+CF.zones[A.p].name+(showP()?' \u0E3F'+CF.zones[A.p].price.toLocaleString():'');document.querySelector('.zhead').hidden=false;setZ(1);
  setTimeout(()=>{try{$('mc').scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}},30)}
function closeArea(){AREA=null;{const o=$('arl');if(o)o.remove()}svg.classList.add('ov');svg.setAttribute('viewBox',VB[0]);document.querySelector('.zhead').hidden=true;setZ(1);zones()}
svg.addEventListener('click',e=>{const g=e.target.closest('.za');if(g&&CF)openArea(g.dataset.a)});
svg.addEventListener('keydown',e=>{const g=e.target.closest('.za');if(g&&CF&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openArea(g.dataset.a)}});
$('zb').onclick=closeArea;
function zones(){if(!CF)return;Object.values(AREAS).forEach(A=>{const g=document.querySelector('.za[data-a="'+A.k+'"]');if(!g)return;const left=A.ids.filter(i=>!seats[i].st).length,Z=CF.zones[A.p];
  const eb=showP()&&Z.full>Z.price,fp=showP()?' <tspan class="'+(eb?'zx':'')+'">\u0E3F'+Z.full.toLocaleString()+'</tspan>':'',so=left?'':' \xB7 \u0E40\u0E15\u0E47\u0E21 / Sold out';
  g.querySelectorAll('.zt').forEach(t=>{const x=t.getAttribute('x');if(!t.dataset.y)t.dataset.y=t.getAttribute('y');t.setAttribute('y',eb&&!t.classList.contains('zc')?(+t.dataset.y-11).toFixed(1):t.dataset.y);t.innerHTML=t.classList.contains('zc')?esc(Z.name)+fp+(eb?' <tspan class="ze">EB \u0E3F'+Z.price.toLocaleString()+'</tspan>':'')+so:esc(Z.name)+fp+so+(eb?'<tspan class="ze" x="'+x+'" dy="1.15em">Early Bird \u0E3F'+Z.price.toLocaleString()+'</tspan>':'')});g.classList.toggle('full',!left)});
$('lvt').hidden=true;
$('pr').innerHTML=showP()?ZORD.filter(z=>CF.zones[z]).map(z=>{const Z=CF.zones[z];return '<div class="pc"><i style="background:'+COL[z]+'"></i><span>'+esc(Z.name)+'</span><div class="pp">'+(Z.full>Z.price?'<span class="ebp"><em>EARLY BIRD</em>\u0E3F'+Z.price.toLocaleString()+'<small class="reg">\u0E1B\u0E01\u0E15\u0E34 \u0E3F'+Z.full.toLocaleString()+' / Regular \u0E3F'+Z.full.toLocaleString()+'</small></span>':'<span class="ebp">\u0E3F'+Z.price.toLocaleString()+'</span>')+'</div></div>'}).join('')+(CF.closed?'<p class="pdraft">\u0E23\u0E32\u0E04\u0E32\u0E09\u0E1A\u0E31\u0E1A\u0E23\u0E48\u0E32\u0E07 \u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28 \xB7 Draft prices, not public</p>':''):'<p class="pdraft">\u0E23\u0E32\u0E04\u0E32\u0E1A\u0E31\u0E15\u0E23\u0E08\u0E30\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E40\u0E23\u0E47\u0E27 \u0E46 \u0E19\u0E35\u0E49 \xB7 Prices to be announced</p>'}


function legend(){if(!CF)return;$('lg').innerHTML=ZORD.filter(k=>CF.zones[k]).map(k=>'<span><i style="background:'+COL[k]+'"></i>'+esc(CF.zones[k].name)+(showP()?' \u0E3F'+CF.zones[k].price.toLocaleString()+(CF.zones[k].full>CF.zones[k].price?' <small style="opacity:.7">(\u0E1B\u0E01\u0E15\u0E34 / Regular \u0E3F'+CF.zones[k].full.toLocaleString()+')</small>':''):'')+'</span>').join('')+'<span><i class="sck">\u2713</i>'+t('sel')+'</span><span><i style="background:var(--held)"></i>'+t('held')+'</span><span><i style="background:#ff8a1f5c;color:#ff3b3b;font-style:normal;font-weight:500;font-size:11px;line-height:16px;text-align:center">\u2715</i>'+t('sold')+'</span><span><i style="background:var(--blk)"></i>'+t('blk')+'</span>'}
function applyLang(){document.querySelectorAll('[data-i]').forEach(el=>el.textContent=t(el.dataset.i));$('entry').textContent=t('entry');legend();zones();if(CF)bar();if(view)view()}

function paint(s){const g=$('s'+s.id);const A=ADM;g.classList.toggle('x',s.st===2||(s.st===3&&!A));g.classList.toggle('h',s.st===1);g.classList.toggle('s',sel.includes(s.id));g.classList.toggle('r',!!A&&s.st===3&&!A.rem.has(s.id));g.classList.toggle('pr',!!A&&A.add.has(s.id));g.classList.toggle('pu',!!A&&A.rem.has(s.id))}
const busy=(on,msg)=>{let b=$('busy');if(!on){if(b)b.remove();return}if(!b){b=document.createElement('div');b.id='busy';b.className='busy';document.body.appendChild(b)}b.innerHTML='<div><span class="spin"></span>'+msg+'</div>'};
function bar(){const b=base(sel),p=bulkP(sel.length),d=Math.round(b*p/100);$('tot').innerHTML=p?'<s style="opacity:.55;font-size:.7em">\u0E3F'+b.toLocaleString()+'</s> \u0E3F'+(b-d).toLocaleString():'\u0E3F'+b.toLocaleString();const bm=bulkMsg(sel.length);$('sl').innerHTML=(sel.length?esc(sel.map(i=>lab(seats[i])).join(', ')):esc(t('none',{n:CF.max})))+(bm?'<span style="display:block;margin-top:4px;color:var(--acc);font-size:14px;line-height:1.45;font-weight:700">'+bm+'</span>':'');$('go').disabled=!sel.length||!!CF.closed}
function tog(id){const s=seats[id];if(CF&&CF.closed&&!PREVIEW)return;if(ADM){if(s.st===0){ADM.add.has(id)?ADM.add.delete(id):ADM.add.add(id)}else if(s.st===3){ADM.rem.has(id)?ADM.rem.delete(id):ADM.rem.add(id)}else return;paint(s);admPanel();return}if(s.st)return;if(sel.includes(id))sel=sel.filter(x=>x!==id);else{if(sel.length>=CF.max)return;sel.push(id);if(!window.__vc){window.__vc=1;PX('ViewContent',{content_ids:[id]})}}paint(s);bar()}
svg.addEventListener('click',e=>{const g=e.target.closest('.seat');if(g&&CF){const n0=sel.length;tog(g.id.slice(1));if(sel.length>n0)tipAt(e.clientX,e.clientY)}});
function tipAt(x,y){const m=bulkMsg(sel.length);let d=$('btip');if(d)d.remove();if(!m)return;d=document.createElement('div');d.id='btip';d.className='btip';d.innerHTML=m;document.body.appendChild(d);const w=d.offsetWidth,h=d.offsetHeight,vw=innerWidth;let l=Math.min(Math.max(8,x-w/2),vw-w-8),tp=y-h-18;if(tp<8)tp=y+22;d.style.left=l+'px';d.style.top=tp+'px';requestAnimationFrame(()=>d.classList.add('on'));clearTimeout(tipAt.t);tipAt.t=setTimeout(()=>{d.classList.remove('on');setTimeout(()=>d.remove(),400)},2600)}
svg.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('seat')&&CF){e.preventDefault();tog(e.target.id.slice(1))}});

async function refresh(){try{const list=await run('getSeats');list.forEach(([id,st])=>{const s=seats[id];if(!s)return;s.st=st;if(st&&sel.includes(id))sel=sel.filter(x=>x!==id);if(ADM){if(st!==0)ADM.add.delete(id);if(st!==3)ADM.rem.delete(id)}paint(s)});if(ADM)admPanel();bar();zones();$('ld').hidden=true}catch(e){$('ld').textContent=t('mapfail')}}

const sh=$('sh'),bx=$('bx');const close=()=>{sh.classList.remove('on');view=null};
async function resumeBeam(){let p;try{p=JSON.parse(localStorage.getItem('pend_fidelio')||'null')}catch(e){}if(!p||!p.no||cur)return;if(Date.now()-p.__t>60*60e3){localStorage.removeItem('pend_fidelio');return}let st='';try{st=((await run('orderStatus',p.no,p.email))||{}).st}catch(e){}if(st!=='done'&&Date.now()>p.exp){localStorage.removeItem('pend_fidelio');return}cur=p;if(location.hash!=='#book')location.hash='#book';sh.classList.add('on');if(st==='done'){view=beamDone;beamDone()}else{view=beamView;beamView()}}
let form={};
function formView(){const keep=id=>{const el=$(id);return el?(el.type==='checkbox'?el.checked:el.value):undefined};
['fn','fe','fe2','fp'].forEach(id=>{const v=keep(id);if(v!==undefined)form[id]=v});
bx.innerHTML='<h3>'+t('buyer')+'</h3><p class="meta" id="sm"></p><form id="fm" novalidate><label for="fn">'+t('name')+'</label><input type="text" id="fn" autocomplete="name"><label for="fe">'+t('email')+'</label><input type="email" id="fe" autocomplete="email"><label for="fe2">'+t('email2')+'</label><input type="email" id="fe2" autocomplete="off"><label for="fp">'+t('phone')+'</label><input type="tel" id="fp" autocomplete="tel"><label for="fc">'+t('code')+'</label><div class="cdr"><input type="text" id="fc" autocomplete="off" autocapitalize="characters" spellcheck="false"><button type="button" id="fa">'+t('apply')+'</button></div><div class="cdm" id="cm"></div><div class="pm"><div class="pmh">'+t('paymethod')+'</div>'+(CF&&CF.beam?'':'<label class="pmo"><input type="radio" name="pm" value="qr" checked><span class="qri"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="currentColor" d="M3 3h8v8H3zm2 2v4h4V5zm8-2h8v8h-8zm2 2v4h4V5zM3 13h8v8H3zm2 2v4h4v-4zm8-2h2v2h-2zm2 2h2v2h-2zm-2 2h2v2h-2zm4-4h2v2h-2zm2 2h2v2h-2zm-2 2h2v2h-2zm2 2h2v2h-2zm-4 0h2v2h-2z"/></svg></span><span><b>Thai QR \xB7 PromptPay</b><small>'+t('pmqr')+'</small></span></label>')+'<label class="pmo pmo2'+(CF&&CF.beam?'':' off')+'"><input type="radio" name="pm" value="beam" style="position:absolute;opacity:0;pointer-events:none"'+(CF&&CF.beam?' checked':' disabled')+'><span style="flex:1"><b>\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19\u0E2D\u0E2D\u0E19\u0E44\u0E25\u0E19\u0E4C \xB7 Online payment</b><small>\u0E1A\u0E31\u0E15\u0E23\u0E40\u0E04\u0E23\u0E14\u0E34\u0E15/\u0E40\u0E14\u0E1A\u0E34\u0E15 \xB7 \u0E42\u0E2D\u0E19\u0E1C\u0E48\u0E32\u0E19\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23 (QR \u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E1E\u0E22\u0E4C) \xB7 e-Wallet<br>Credit/debit card \xB7 Bank transfer (Thai QR PromptPay) \xB7 e-Wallet</small><div class="pmx on"><span class="pmb" title="QR PromptPay"><i class="bd"><em style="font-style:normal;font-weight:800;color:#fff;background:#1a3c6e;border-radius:5px;padding:4px 6px;letter-spacing:0;white-space:nowrap"><span style="background:#fff;color:#1a3c6e;border-radius:3px;padding:0 3px;margin-right:4px;font-size:.85em">QR</span>Prompt<span style="color:#7fd3ff">Pay</span></em></i></span><span class="pmb" title="Visa"><i class="bd"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="#1A1F71" d="M9.112 8.262L5.97 15.758H3.92L2.374 9.775c-.094-.368-.175-.503-.461-.658C1.447 8.864.677 8.627 0 8.479l.046-.217h3.3a.904.904 0 01.894.764l.817 4.338 2.018-5.102zm8.033 5.049c.008-1.979-2.736-2.088-2.717-2.972.006-.269.262-.555.822-.628a3.66 3.66 0 011.913.336l.34-1.59a5.207 5.207 0 00-1.814-.333c-1.917 0-3.266 1.02-3.278 2.479-.012 1.079.963 1.68 1.698 2.04.756.367 1.01.603 1.006.931-.005.504-.602.725-1.16.734-.975.015-1.54-.263-1.992-.473l-.351 1.642c.453.208 1.289.39 2.156.398 2.037 0 3.37-1.006 3.377-2.564m5.061 2.447H24l-1.565-7.496h-1.656a.883.883 0 00-.826.55l-2.909 6.946h2.036l.405-1.12h2.488zm-2.163-2.656l1.02-2.815.588 2.815zm-8.16-4.84l-1.603 7.496H8.34l1.605-7.496z"/></svg></i></span><span class="pmb" title="Mastercard"><i class="bd"><svg class="mcl" viewBox="0 0 999.2 776" aria-hidden="true"><path d="M181.1,774.3v-51.5c0-19.7-12-32.6-32.6-32.6 c-10.3,0-21.5,3.4-29.2,14.6c-6-9.4-14.6-14.6-27.5-14.6c-8.6,0-17.2,2.6-24,12v-10.3h-18v82.4h18v-45.5c0-14.6,7.7-21.5,19.7-21.5 s18,7.7,18,21.5v45.5h18v-45.5c0-14.6,8.6-21.5,19.7-21.5c12,0,18,7.7,18,21.5v45.5H181.1z M448.1,691.9h-29.2V667h-18v24.9h-16.3 v16.3h16.3v37.8c0,18.9,7.7,30,28.3,30c7.7,0,16.3-2.6,22.3-6l-5.2-15.5c-5.2,3.4-11.2,4.3-15.5,4.3c-8.6,0-12-5.2-12-13.7v-36.9 h29.2V691.9z M600.9,690.1c-10.3,0-17.2,5.2-21.5,12v-10.3h-18v82.4h18v-46.4c0-13.7,6-21.5,17.2-21.5c3.4,0,7.7,0.9,11.2,1.7 l5.2-17.2C609.4,690.1,604.3,690.1,600.9,690.1L600.9,690.1z M370,698.7c-8.6-6-20.6-8.6-33.5-8.6c-20.6,0-34.3,10.3-34.3,26.6 c0,13.7,10.3,21.5,28.3,24l8.6,0.9c9.4,1.7,14.6,4.3,14.6,8.6c0,6-6.9,10.3-18.9,10.3c-12,0-21.5-4.3-27.5-8.6l-8.6,13.7 c9.4,6.9,22.3,10.3,35.2,10.3c24,0,37.8-11.2,37.8-26.6c0-14.6-11.2-22.3-28.3-24.9l-8.6-0.9c-7.7-0.9-13.7-2.6-13.7-7.7 c0-6,6-9.4,15.5-9.4c10.3,0,20.6,4.3,25.8,6.9L370,698.7L370,698.7z M848.9,690.1c-10.3,0-17.2,5.2-21.5,12v-10.3h-18v82.4h18v-46.4 c0-13.7,6-21.5,17.2-21.5c3.4,0,7.7,0.9,11.2,1.7L861,691C857.5,690.1,852.4,690.1,848.9,690.1L848.9,690.1z M618.9,733.1 c0,24.9,17.2,42.9,43.8,42.9c12,0,20.6-2.6,29.2-9.4l-8.6-14.6c-6.9,5.2-13.7,7.7-21.5,7.7c-14.6,0-24.9-10.3-24.9-26.6 c0-15.5,10.3-25.8,24.9-26.6c7.7,0,14.6,2.6,21.5,7.7l8.6-14.6c-8.6-6.9-17.2-9.4-29.2-9.4C636.1,690.1,618.9,708.2,618.9,733.1 L618.9,733.1L618.9,733.1z M785.4,733.1v-41.2h-18v10.3c-6-7.7-14.6-12-25.8-12c-23.2,0-41.2,18-41.2,42.9c0,24.9,18,42.9,41.2,42.9 c12,0,20.6-4.3,25.8-12v10.3h18V733.1L785.4,733.1z M719.3,733.1c0-14.6,9.4-26.6,24.9-26.6c14.6,0,24.9,11.2,24.9,26.6 c0,14.6-10.3,26.6-24.9,26.6C728.8,758.8,719.3,747.6,719.3,733.1L719.3,733.1z M503.9,690.1c-24,0-41.2,17.2-41.2,42.9 c0,25.8,17.2,42.9,42.1,42.9c12,0,24-3.4,33.5-11.2l-8.6-12.9c-6.9,5.2-15.5,8.6-24,8.6c-11.2,0-22.3-5.2-24.9-19.7h60.9 c0-2.6,0-4.3,0-6.9C542.5,707.3,527,690.1,503.9,690.1L503.9,690.1L503.9,690.1z M503.9,705.6c11.2,0,18.9,6.9,20.6,19.7h-42.9 C483.3,714.2,491,705.6,503.9,705.6L503.9,705.6z M951.1,733.1v-73.8h-18v42.9c-6-7.7-14.6-12-25.8-12c-23.2,0-41.2,18-41.2,42.9 c0,24.9,18,42.9,41.2,42.9c12,0,20.6-4.3,25.8-12v10.3h18V733.1L951.1,733.1z M885,733.1c0-14.6,9.4-26.6,24.9-26.6 c14.6,0,24.9,11.2,24.9,26.6c0,14.6-10.3,26.6-24.9,26.6C894.4,758.8,885,747.6,885,733.1L885,733.1z M282.4,733.1v-41.2h-18v10.3 c-6-7.7-14.6-12-25.8-12c-23.2,0-41.2,18-41.2,42.9c0,24.9,18,42.9,41.2,42.9c12,0,20.6-4.3,25.8-12v10.3h18V733.1L282.4,733.1z M215.5,733.1c0-14.6,9.4-26.6,24.9-26.6c14.6,0,24.9,11.2,24.9,26.6c0,14.6-10.3,26.6-24.9,26.6 C224.9,758.8,215.5,747.6,215.5,733.1z"/><rect x="364" y="66.1" fill="#FF5A00" width="270.4" height="485.8"/><path fill="#EB001B" d="M382,309c0-98.7,46.4-186.3,117.6-242.9 C447.2,24.9,381.1,0,309,0C138.2,0,0,138.2,0,309s138.2,309,309,309c72.1,0,138.2-24.9,190.6-66.1C428.3,496.1,382,407.7,382,309z" /><path fill="#F79E1B" d="M999.2,309c0,170.8-138.2,309-309,309 c-72.1,0-138.2-24.9-190.6-66.1c72.1-56.7,117.6-144.2,117.6-242.9S570.8,122.7,499.6,66.1C551.9,24.9,618,0,690.1,0 C861,0,999.2,139.1,999.2,309z"/></svg></i></span><span class="pmb" title="ShopeePay"><i class="bd"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="#EE4D2D" d="M15.9414 17.9633c.229-1.879-.981-3.077-4.1758-4.0969-1.548-.528-2.277-1.22-2.26-2.1719.065-1.056 1.048-1.825 2.352-1.85a5.2898 5.2898 0 0 1 2.8838.89c.116.072.197.06.263-.039.09-.145.315-.494.39-.62.051-.081.061-.187-.068-.281-.185-.1369-.704-.4149-.983-.5319a6.4697 6.4697 0 0 0-2.5118-.514c-1.909.008-3.4129 1.215-3.5389 2.826-.082 1.1629.494 2.1078 1.73 2.8278.262.152 1.6799.716 2.2438.892 1.774.552 2.695 1.5419 2.478 2.6969-.197 1.047-1.299 1.7239-2.818 1.7439-1.2039-.046-2.2878-.537-3.1278-1.19l-.141-.11c-.104-.08-.218-.075-.287.03-.05.077-.376.547-.458.67-.077.108-.035.168.045.234.35.293.817.613 1.134.775a6.7097 6.7097 0 0 0 2.8289.727 4.9048 4.9048 0 0 0 2.0759-.354c1.095-.465 1.8029-1.394 1.9449-2.554zM11.9986 1.4009c-2.068 0-3.7539 1.95-3.8329 4.3899h7.6657c-.08-2.44-1.765-4.3899-3.8328-4.3899zm7.8516 22.5981-.08.001-15.7843-.002c-1.074-.04-1.863-.91-1.971-1.991l-.01-.195L1.298 6.2858a.459.459 0 0 1 .45-.494h4.9748C6.8448 2.568 9.1607 0 11.9996 0c2.8388 0 5.1537 2.5689 5.2757 5.7898h4.9678a.459.459 0 0 1 .458.483l-.773 15.5883-.007.131c-.094 1.094-.979 1.9769-2.0709 2.0059z"/></svg><em style="font-style:normal;font-weight:700;color:#EE4D2D">ShopeePay</em></i></span><span class="pmb" title="TrueMoney"><i class="bd"><em style="font-style:normal;font-weight:700;color:#ff6b00">TrueMoney</em></i></span><span class="pmb" title="Alipay"><i class="bd"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="#1677FF" d="M19.695 15.07c3.426 1.158 4.203 1.22 4.203 1.22V3.846c0-2.124-1.705-3.845-3.81-3.845H3.914C1.808.001.102 1.722.102 3.846v16.31c0 2.123 1.706 3.845 3.813 3.845h16.173c2.105 0 3.81-1.722 3.81-3.845v-.157s-6.19-2.602-9.315-4.119c-2.096 2.602-4.8 4.181-7.607 4.181-4.75 0-6.361-4.19-4.112-6.949.49-.602 1.324-1.175 2.617-1.497 2.025-.502 5.247.313 8.266 1.317a16.796 16.796 0 0 0 1.341-3.302H5.781v-.952h4.799V6.975H4.77v-.953h5.81V3.591s0-.409.411-.409h2.347v2.84h5.744v.951h-5.744v1.704h4.69a19.453 19.453 0 0 1-1.986 5.06c1.424.52 2.702 1.011 3.654 1.333m-13.81-2.032c-.596.06-1.71.325-2.321.869-1.83 1.608-.735 4.55 2.968 4.55 2.151 0 4.301-1.388 5.99-3.61-2.403-1.182-4.438-2.028-6.637-1.809"/></svg><em style="font-style:normal;font-weight:700;color:#1677FF">Alipay</em></i></span></div></span></label>'+(CF&&CF.beam?'':'<small class="pmn">'+t('soon')+'</small>')+'</div><div class="pdp"><label class="ck"><input type="checkbox" id="pc"><span><b>\u0E02\u0E49\u0E32\u0E1E\u0E40\u0E08\u0E49\u0E32\u0E22\u0E34\u0E19\u0E22\u0E2D\u0E21\u0E43\u0E2B\u0E49\u0E1A\u0E23\u0E34\u0E29\u0E31\u0E17 \u0E41\u0E21\u0E47\u0E01\u0E0B\u0E4C \u0E42\u0E1B\u0E23\u0E14\u0E31\u0E01\u0E0A\u0E31\u0E48\u0E19 \u0E08\u0E33\u0E01\u0E31\u0E14 (\u0E1C\u0E39\u0E49\u0E08\u0E33\u0E2B\u0E19\u0E48\u0E32\u0E22\u0E1A\u0E31\u0E15\u0E23) \u0E40\u0E01\u0E47\u0E1A\u0E41\u0E25\u0E30\u0E43\u0E0A\u0E49\u0E0A\u0E37\u0E48\u0E2D \u0E2D\u0E35\u0E40\u0E21\u0E25 \u0E41\u0E25\u0E30\u0E40\u0E1A\u0E2D\u0E23\u0E4C\u0E42\u0E17\u0E23 \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E2D\u0E2D\u0E01\u0E1A\u0E31\u0E15\u0E23 \u0E2A\u0E48\u0E07\u0E43\u0E1A\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E20\u0E32\u0E29\u0E35 \u0E41\u0E25\u0E30\u0E15\u0E34\u0E14\u0E15\u0E48\u0E2D\u0E40\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E07\u0E32\u0E19\u0E19\u0E35\u0E49</b> <span style="color:var(--acc)">*</span><small>I consent to Max Production Co., Ltd. (the ticket seller) collecting and using my name, email and phone to issue my tickets and tax invoice and to contact me about this event.</small></span></label><details><summary>\u0E2D\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14 / Privacy details</summary><p>\u2022 \u0E43\u0E0A\u0E49\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E2D\u0E2D\u0E01\u0E1A\u0E31\u0E15\u0E23 \u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E01\u0E32\u0E23\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 \u0E2D\u0E2D\u0E01\u0E43\u0E1A\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E20\u0E32\u0E29\u0E35 \u0E41\u0E25\u0E30\u0E41\u0E08\u0E49\u0E07\u0E02\u0E48\u0E32\u0E27\u0E2A\u0E33\u0E04\u0E31\u0E0D\u0E02\u0E2D\u0E07\u0E07\u0E32\u0E19\u0E19\u0E35\u0E49\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19 \u0E44\u0E21\u0E48\u0E02\u0E32\u0E22\u0E2B\u0E23\u0E37\u0E2D\u0E2A\u0E48\u0E07\u0E15\u0E48\u0E2D\u0E43\u0E2B\u0E49\u0E1A\u0E38\u0E04\u0E04\u0E25\u0E2D\u0E37\u0E48\u0E19</p><p>\u2022 \u0E01\u0E32\u0E23\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19\u0E17\u0E33\u0E1C\u0E48\u0E32\u0E19 Beam \u0E23\u0E30\u0E1A\u0E1A\u0E02\u0E2D\u0E07\u0E40\u0E23\u0E32\u0E44\u0E21\u0E48\u0E40\u0E2B\u0E47\u0E19\u0E41\u0E25\u0E30\u0E44\u0E21\u0E48\u0E40\u0E01\u0E47\u0E1A\u0E40\u0E25\u0E02\u0E1A\u0E31\u0E15\u0E23\u0E40\u0E04\u0E23\u0E14\u0E34\u0E15</p><p>\u2022 \u0E40\u0E01\u0E47\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E27\u0E49\u0E15\u0E32\u0E21\u0E23\u0E30\u0E22\u0E30\u0E40\u0E27\u0E25\u0E32\u0E17\u0E35\u0E48\u0E01\u0E0E\u0E2B\u0E21\u0E32\u0E22\u0E20\u0E32\u0E29\u0E35\u0E01\u0E33\u0E2B\u0E19\u0E14 \u0E02\u0E2D\u0E14\u0E39 \u0E41\u0E01\u0E49\u0E44\u0E02 \u0E2B\u0E23\u0E37\u0E2D\u0E25\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E14\u0E49\u0E17\u0E35\u0E48 maxproduction.co.ltd@gmail.com</p><p>We use your details only for your tickets, payment, tax invoice and essential event updates, never sold or shared. Card payments are processed by Beam; we never see or store card numbers. Records are kept as required by tax law. To access, correct or delete your data, email maxproduction.co.ltd@gmail.com.</p></details><label class="ck"><input type="checkbox" id="pn"><span>\u0E23\u0E31\u0E1A\u0E02\u0E48\u0E32\u0E27\u0E04\u0E2D\u0E19\u0E40\u0E2A\u0E34\u0E23\u0E4C\u0E15\u0E04\u0E23\u0E31\u0E49\u0E07\u0E15\u0E48\u0E2D\u0E44\u0E1B\u0E17\u0E32\u0E07\u0E2D\u0E35\u0E40\u0E21\u0E25 (\u0E44\u0E21\u0E48\u0E1A\u0E31\u0E07\u0E04\u0E31\u0E1A \u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E44\u0E14\u0E49\u0E17\u0E38\u0E01\u0E40\u0E21\u0E37\u0E48\u0E2D)<small>Send me news about future concerts by email (optional, unsubscribe anytime).</small></span></label></div><div class="err" id="er"></div><div class="acts"><button type="button" id="cx">'+t('cancel')+'</button><button class="pri" type="submit" id="sb">'+t('makeqr')+'</button></div></form>';
['fn','fe','fe2','fp'].forEach(id=>{if(form[id])$(id).value=form[id]});
const sumUp=()=>{const b=base(sel),bp=bulkP(sel.length),useB=bp&&!(CODE&&CODE.pct>=bp),d=useB?Math.round(b*bp/100):CODE?Math.round(b*CODE.pct/100):0;$('sm').innerHTML=esc(sel.map(i=>lab(seats[i])).join(', '))+' \xB7 '+t('total')+' '+(d?'<s>\u0E3F'+b.toLocaleString()+'</s> <b style="color:var(--gold)">\u0E3F'+(b-d).toLocaleString()+'</b>':'\u0E3F'+b.toLocaleString());const m=$('cm');m.className='cdm'+(CODE||useB?' ok':'');m.textContent=useB?'\u0E2A\u0E48\u0E27\u0E19\u0E25\u0E14 Family '+sel.length+' \u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 \u0E25\u0E14 '+bp+'% / Family discount '+bp+'% off (\u2212\u0E3F'+d.toLocaleString()+')'+(CODE?' \xB7 \u0E14\u0E35\u0E01\u0E27\u0E48\u0E32\u0E42\u0E04\u0E49\u0E14\u0E17\u0E35\u0E48\u0E43\u0E2A\u0E48 / better than your code':''):CODE?t('codeok',{c:CODE.code,p:CODE.pct,d:d.toLocaleString()}):''};
if(CODE)$('fc').value=CODE.code;sumUp();
$('fc').oninput=()=>{if(CODE){CODE=null;sumUp()}};
$('fa').onclick=async()=>{const c=$('fc').value.trim().toUpperCase();$('fc').value=c;if(!c)return;const m=$('cm');m.className='cdm';m.innerHTML='<span class="spin"></span>\u0E01\u0E33\u0E25\u0E31\u0E07\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E42\u0E04\u0E49\u0E14\u2026 / Checking code\u2026';$('fa').disabled=true;try{CODE=await run('checkCode',c,sel.length);sumUp()}catch(err){CODE=null;sumUp();m.className='cdm bad';m.textContent=err.message}$('fa').disabled=false};
document.querySelectorAll('input[name=pm]').forEach(r=>r.onchange=()=>{$('sb').textContent=r.value==='beam'&&r.checked?'\u0E44\u0E1B\u0E2B\u0E19\u0E49\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 / Continue to payment':t('makeqr')});
$('cx').onclick=close;
$('fm').onsubmit=async e=>{e.preventDefault();const v=id=>$(id).value.trim(),er=$('er');
if(!v('fn')||!/^\\S+@\\S+\\.\\S+$/.test(v('fe'))||!v('fp')){er.textContent=t('fill');return}
if(v('fe')!==v('fe2')){er.textContent=t('mismatch');return}
if(!$('pc').checked){er.textContent='\u0E01\u0E23\u0E38\u0E13\u0E32\u0E15\u0E34\u0E4A\u0E01\u0E22\u0E34\u0E19\u0E22\u0E2D\u0E21\u0E01\u0E32\u0E23\u0E43\u0E0A\u0E49\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E48\u0E2D\u0E19\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 / Please tick the consent box to continue';return}
$('sb').disabled=true;er.textContent='';busy(true,'<b>\u0E01\u0E33\u0E25\u0E31\u0E07\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E41\u0E25\u0E30\u0E08\u0E2D\u0E07\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07</b><br>\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E2D\u0E2A\u0E31\u0E01\u0E04\u0E23\u0E39\u0E48 \u0E2D\u0E22\u0E48\u0E32\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49<small>Checking &amp; reserving your seats\u2026<br>Please wait a moment</small>');
try{const ids=sel.slice();const pm=(document.querySelector('input[name=pm]:checked')||{}).value||(CF&&CF.beam?'beam':'qr');const o=await run('hold',ids,{name:v('fn'),email:v('fe'),phone:v('fp'),full:'',code:CODE?CODE.code:'',method:pm,pdpa:1,news:$('pn').checked?1:0,src:SRC});o.ids=ids;o.email=v('fe');cur=o;PX('InitiateCheckout',{value:o.amt,num_items:ids.length,content_ids:ids},'ic-'+o.no);sel=[];form={};CODE=null;bar();busy(false);view=o.beam?beamView:payView;view();refresh()}
catch(err){busy(false);er.textContent=err.message||t('lockfail');$('sb').disabled=false;refresh()}}}
$('go').onclick=()=>{if(CF&&CF.closed)return;form={};CODE=null;view=formView;formView();sh.classList.add('on');setTimeout(()=>{try{bx.scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}},60)};

function payView(){const o=cur;bx.innerHTML='<h3>'+t('scan')+'</h3><p class="meta">'+t('order')+' '+esc(o.no)+' \xB7 '+o.ids.length+' '+t('seats')+'</p><div id="qrb"></div><div class="big">\u0E3F'+amtH(o.amt)+'</div><p class="cd">'+t('only')+'<br>'+t('held2')+' <b id="cd"></b></p><p class="meta" style="text-align:center">'+t('price')+' \u0E3F'+o.base.toLocaleString()+(o.disc?' \xB7 '+t('codedisc',{c:esc(o.code)}).replace('\\n',' ')+' \u2212\u0E3F'+o.disc.toLocaleString():'')+' \xB7 '+t('disc')+' \u0E3F'+fmt(o.base-(o.disc||0)-o.amt)+'</p><div class="err" id="er"></div><div class="acts"><button id="cc">'+t('cancelbk')+'</button><button class="pri" id="pd">'+t('paid')+'</button></div>';
const q=$('qrb');if(window.QRCode)new QRCode(q,{text:o.payload,width:220,height:220,correctLevel:QRCode.CorrectLevel.M});else q.textContent=t('qrfail');
clearInterval(timer);timer=setInterval(tick,1000);tick();
$('cc').onclick=async()=>{clearInterval(timer);try{await run('cancelByCustomer',o.no)}catch(e){}cur=null;close();refresh()};
$('pd').onclick=async()=>{$('pd').disabled=true;try{await run('markPaid',o.no);clearInterval(timer);view=doneView;doneView()}catch(e){$('er').textContent=e.message||t('sendfail');$('pd').disabled=false}}}
function beamView(){const o=cur;try{localStorage.setItem('pend_fidelio',JSON.stringify(Object.assign({__t:Date.now()},o)))}catch(e){}bx.innerHTML='<h3>\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 / Payment</h3><p class="meta">'+t('order')+' '+esc(o.no)+' \xB7 '+o.ids.length+' '+t('seats')+'</p><div class="big">\u0E3F'+amtH(o.amt)+'</div>'+(o.disc?'<p class="meta" style="text-align:center">'+t('price')+' \u0E3F'+o.base.toLocaleString()+' \xB7 '+t('codedisc',{c:esc(o.code)}).replace('\\n',' ')+' \u2212\u0E3F'+o.disc.toLocaleString()+'</p>':'')+'<p>\u0E01\u0E14\u0E1B\u0E38\u0E48\u0E21\u0E14\u0E49\u0E32\u0E19\u0E25\u0E48\u0E32\u0E07\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 (\u0E41\u0E17\u0E47\u0E1A\u0E43\u0E2B\u0E21\u0E48) \u0E08\u0E48\u0E32\u0E22\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E41\u0E25\u0E49\u0E27\u0E01\u0E25\u0E31\u0E1A\u0E21\u0E32\u0E17\u0E35\u0E48\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49 \u0E23\u0E30\u0E1A\u0E1A\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E43\u0E2B\u0E49\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34 \u0E41\u0E25\u0E30\u0E2A\u0E48\u0E07\u0E1A\u0E31\u0E15\u0E23\u0E40\u0E02\u0E49\u0E32\u0E2D\u0E35\u0E40\u0E21\u0E25 <b>'+esc(o.email)+'</b><br><span class="meta">Tap the button to open the payment page in a new tab. Once paid, your tickets are confirmed automatically and emailed to you.</span></p><p class="cd">'+t('held2')+' <b id="cd"></b></p><p class="meta" id="bst" style="text-align:center"><span class="spin"></span>\u0E23\u0E2D\u0E01\u0E32\u0E23\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19\u2026 / Waiting for payment\u2026</p><div class="err" id="er"></div><div class="acts"><button id="cc">'+t('cancelbk')+'</button><a class="pri" id="bo" href="'+esc(o.url)+'" '+(window.__IAB?'':'target="_blank" rel="noopener"')+'>\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 / Open payment page</a></div>';
clearInterval(timer);timer=setInterval(tick,1000);tick();
$('cc').onclick=async()=>{clearInterval(timer);clearInterval(window.__bp);try{localStorage.removeItem('pend_fidelio')}catch(e){}try{await run('cancelByCustomer',o.no)}catch(e){}cur=null;close();refresh()};
clearInterval(window.__bp);window.__bp=setInterval(async()=>{if(cur!==o){clearInterval(window.__bp);return}try{const r=await run('orderStatus',o.no,o.email);if(r.st==='done'){clearInterval(window.__bp);clearInterval(timer);view=beamDone;beamDone();refresh()}}catch(e){}},6000)}
async function addTk(o){if(!o)return;const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);const box=document.createElement('div');box.className='mytk';box.innerHTML='<p class="meta" style="text-align:center">\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14\u0E15\u0E31\u0E4B\u0E27\u2026 / Loading your tickets\u2026</p>';const acts=bx.querySelector('.acts');acts?bx.insertBefore(box,acts):bx.appendChild(box);let r;try{r=await run('myTickets',o.no,o.email)}catch(e){box.innerHTML='';return}box.innerHTML='';r.tickets.forEach(tk=>{const c=document.createElement('canvas');c.width=600;c.height=760;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,600,760);g.fillStyle='#14182f';g.fillRect(0,0,600,124);g.fillStyle='#d7be82';g.textAlign='left';g.font='700 32px Prompt, sans-serif';g.fillText(r.event,30,58);g.font='400 22px Prompt, sans-serif';g.fillText(r.when,30,98);const q=document.createElement('div');new QRCode(q,{text:tk.qr,width:340,height:340,correctLevel:QRCode.CorrectLevel.M});const qc=q.querySelector('canvas');if(qc)g.drawImage(qc,130,150,340,340);g.textAlign='center';g.fillStyle='#14182f';g.font='700 40px Prompt, sans-serif';g.fillText(tk.label,300,560);g.fillStyle='#555';g.font='400 24px Prompt, sans-serif';g.fillText(r.name+' \xB7 '+r.no,300,604);g.fillText('\u0E41\u0E2A\u0E14\u0E07 QR \u0E19\u0E35\u0E49\u0E17\u0E35\u0E48\u0E17\u0E32\u0E07\u0E40\u0E02\u0E49\u0E32 / Show this QR at the entrance',300,648);const src=c.toDataURL('image/png');const im=new Image();im.src=src;im.className='tkimg';im.alt='ticket '+tk.id;const a=document.createElement('a');a.href=src;a.download='ticket-'+r.no+'-'+tk.id+'.png';a.className='tkdl';a.textContent='\u2B07 \u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14\u0E15\u0E31\u0E4B\u0E27 \xB7 Download ('+tk.id.slice(1)+')';if(IOS){a.textContent='\u2B07 \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E15\u0E31\u0E4B\u0E27\u0E25\u0E07\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E \xB7 Save to Photos ('+tk.id.slice(1)+')';let fl=null;c.toBlob(b=>{if(b)fl=new File([b],a.download,{type:'image/png'})},'image/png');a.onclick=e=>{if(fl&&navigator.canShare&&navigator.canShare({files:[fl]})){e.preventDefault();navigator.share({files:[fl]}).catch(()=>{})}}}box.append(im,a)});const h=document.createElement('p');h.className='tkh';h.textContent=IOS?'\u0E41\u0E15\u0E30\u0E1B\u0E38\u0E48\u0E21\u0E14\u0E49\u0E32\u0E19\u0E1A\u0E19 \u0E41\u0E25\u0E49\u0E27\u0E40\u0E25\u0E37\u0E2D\u0E01 "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E20\u0E32\u0E1E" \xB7 Tap the button, then choose "Save Image"':'\u0E2B\u0E23\u0E37\u0E2D\u0E01\u0E14\u0E04\u0E49\u0E32\u0E07\u0E17\u0E35\u0E48\u0E23\u0E39\u0E1B\u0E15\u0E31\u0E4B\u0E27\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E25\u0E07\u0E21\u0E37\u0E2D\u0E16\u0E37\u0E2D \xB7 Or press and hold the ticket to save it';box.appendChild(h);const fx=document.createElement('div');fx.innerHTML='<p class="meta" style="text-align:center">\u0E2A\u0E48\u0E07\u0E15\u0E31\u0E4B\u0E27\u0E44\u0E1B\u0E17\u0E35\u0E48 <b class="fxe"></b> \xB7 \u0E2D\u0E35\u0E40\u0E21\u0E25\u0E1C\u0E34\u0E14? <a href="#" class="fxa">\u0E41\u0E01\u0E49\u0E41\u0E25\u0E49\u0E27\u0E2A\u0E48\u0E07\u0E43\u0E2B\u0E21\u0E48 / Fix &amp; resend</a></p><div class="fxr"><input type="email" class="fxi" placeholder="\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E17\u0E35\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 / Correct email"><button type="button" class="fxb">\u0E2A\u0E48\u0E07 / Send</button></div><p class="meta fxm" style="text-align:center"></p>';box.appendChild(fx);fx.querySelector('.fxe').textContent=o.email;fx.querySelector('.fxa').onclick=e=>{e.preventDefault();fx.querySelector('.fxr').classList.add('on');fx.querySelector('.fxi').focus()};fx.querySelector('.fxb').onclick=async()=>{const ne=fx.querySelector('.fxi').value.trim(),m=fx.querySelector('.fxm'),b=fx.querySelector('.fxb');if(!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(ne)){m.textContent='\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 / Invalid email';return}b.disabled=true;m.textContent='\u0E01\u0E33\u0E25\u0E31\u0E07\u0E2A\u0E48\u0E07\u2026 / Sending\u2026';try{await run('resendTo',o.no,o.email,ne);o.email=ne;fx.querySelector('.fxe').textContent=ne;fx.querySelector('.fxr').classList.remove('on');m.textContent='\u0E2A\u0E48\u0E07\u0E15\u0E31\u0E4B\u0E27\u0E44\u0E1B\u0E17\u0E35\u0E48\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E43\u0E2B\u0E21\u0E48\u0E41\u0E25\u0E49\u0E27 / Tickets sent to the new email'}catch(e){m.textContent=e.message;b.disabled=false}}}
function beamDone(){const o=cur;try{localStorage.removeItem('pend_fidelio')}catch(e){}if(!o.__px){o.__px=1;PX('Purchase',{value:o.amt,num_items:o.ids.length,content_ids:o.ids},'p-'+o.no)}bx.innerHTML='<h3>\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22 / Payment received</h3><p>\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E1A\u0E31\u0E15\u0E23\u0E41\u0E25\u0E49\u0E27 \u0E2A\u0E48\u0E07\u0E1A\u0E31\u0E15\u0E23\u0E41\u0E25\u0E30\u0E43\u0E1A\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E20\u0E32\u0E29\u0E35\u0E44\u0E1B\u0E17\u0E35\u0E48 <b>'+esc(o.email)+'</b> \u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22<br><span class="meta">Your tickets and tax invoice have been emailed to you.</span></p><p class="meta">'+t('keep',{o:esc(o.no)})+'</p><div class="acts"><button class="pri" id="ok">'+t('ok')+'</button></div>';$('ok').onclick=()=>{cur=null;close()};addTk(o)}
function doneView(){const o=cur;if(!o.__px){o.__px=1;PX('Purchase',{value:o.amt,num_items:o.ids.length,content_ids:o.ids},'p-'+o.no)}bx.innerHTML='<h3>'+t('got')+'</h3><p>'+t('gotmsg',{a:'\u0E3F'+amtH(o.amt),e:'<b>'+esc(o.email)+'</b>'})+'</p><p class="meta">'+t('keep',{o:esc(o.no)})+'</p><div class="acts"><button class="pri" id="ok">'+t('ok')+'</button></div>';$('ok').onclick=()=>{cur=null;close()};addTk(o)}
function expView(){bx.innerHTML='<h3>'+t('expired')+'</h3><p>'+t('expmsg',{o:esc(cur.no)})+'</p><div class="acts"><button class="pri" id="ok">'+t('ok')+'</button></div>';$('ok').onclick=()=>{cur=null;close();refresh()}}
function tick(){if(!cur)return;const s=Math.max(0,Math.round((cur.exp-Date.now())/1000));const el=$('cd');if(el)el.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+' '+t('min');
if(!s){clearInterval(timer);view=expView;expView()}}

function admPanel(){const p=$('adm');if(!ADM){p.hidden=true;p.innerHTML='';return}p.hidden=false;
if(!p.dataset.built){p.dataset.built=1;p.innerHTML='<b>\u0E42\u0E2B\u0E21\u0E14\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48 \xB7 \u0E01\u0E31\u0E19\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E41\u0E02\u0E01\u0E40\u0E0A\u0E34\u0E0D / Staff mode \xB7 Guest seat hold</b><p>\u0E41\u0E15\u0E30\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E27\u0E48\u0E32\u0E07\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E01\u0E31\u0E19\u0E44\u0E27\u0E49 (\u0E2A\u0E35\u0E21\u0E48\u0E27\u0E07) \xB7 \u0E41\u0E15\u0E30\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E2A\u0E35\u0E21\u0E48\u0E27\u0E07\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E1B\u0E25\u0E48\u0E2D\u0E22\u0E04\u0E37\u0E19 \u0E41\u0E25\u0E49\u0E27\u0E01\u0E14\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01<br>Tap free seats to hold them (purple) \xB7 tap a purple seat to release it, then Save.</p><div class="row"><input type="text" id="an" maxlength="60" placeholder="\u0E01\u0E31\u0E19\u0E44\u0E27\u0E49\u0E43\u0E2B\u0E49\u0E43\u0E04\u0E23 / For whom (e.g. VIP \u0E04\u0E38\u0E13\u2026)"><button class="sv" id="as">\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01 / Save</button><button id="ax">\u0E2D\u0E2D\u0E01 / Exit</button></div><small id="ai"></small>';
$('as').onclick=admSave;$('ax').onclick=()=>{ADM=null;delete p.dataset.built;admPanel();Object.values(seats).forEach(paint);$('go').hidden=false;bar()}}
const n=Object.values(seats).filter(s=>s.st===3).length;$('ai').textContent='\u0E01\u0E31\u0E19\u0E44\u0E27\u0E49\u0E41\u0E25\u0E49\u0E27 / Held: '+n+' \u0E17\u0E35\u0E48 \xB7 \u0E23\u0E2D\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01 / Pending: +'+ADM.add.size+' / \u2212'+ADM.rem.size}
async function admSave(){if(!ADM.add.size&&!ADM.rem.size)return;$('as').disabled=true;$('ai').textContent='\u0E01\u0E33\u0E25\u0E31\u0E07\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u2026 / Saving\u2026';
try{const r=await run('adminSave',ADM.pin,[...ADM.add],[...ADM.rem],$('an').value);ADM.add.clear();ADM.rem.clear();await refresh();$('ai').textContent='\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E41\u0E25\u0E49\u0E27 / Saved: +'+r.added+' / \u2212'+r.released+(r.skipped.length?' \xB7 \u0E02\u0E49\u0E32\u0E21 (\u0E44\u0E21\u0E48\u0E27\u0E48\u0E32\u0E07) / Skipped: '+r.skipped.join(', '):'')}
catch(e){$('ai').textContent=e.message}$('as').disabled=false}
if($('stf'))$('stf').onclick=()=>{view=null;bx.innerHTML='<h3>\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48 / Staff</h3><form id="pf"><label for="pp">PIN</label><input type="tel" id="pp" inputmode="numeric" autocomplete="off" style="width:100%;min-height:52px;font-size:22px;letter-spacing:.3em;border:1px solid var(--line);border-radius:10px;padding:8px 12px;background:var(--bg);color:var(--ink)"><div class="err" id="pe"></div><div class="acts"><button type="button" id="pc">'+t('cancel')+'</button><button class="pri" type="submit" id="pk">OK</button></div></form>';sh.classList.add('on');
$('pc').onclick=close;setTimeout(()=>{try{bx.scrollIntoView({block:'start',behavior:'smooth'});$('pp').focus()}catch(e){}},60);
$('pf').onsubmit=async e=>{e.preventDefault();const pin=$('pp').value.trim();$('pk').disabled=true;try{await run('adminSeats',pin);ADM={pin,add:new Set(),rem:new Set()};sel=[];close();$('go').hidden=true;Object.values(seats).forEach(paint);admPanel();bar();try{$('mc').scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}}catch(err){$('pe').textContent=err.message;$('pk').disabled=false}}};

(()=>{const g=document.getElementById('burst');if(!g)return;let h='',r=Math.random;const cx=300,cy=230;for(let i=0;i<120;i++){const a=2*Math.PI*i/120+(r()-.5)*.016,L=330+r()*230,r0=4+r()*10;h+='<line x1="'+(cx+r0*Math.cos(a)).toFixed(1)+'" y1="'+(cy+r0*Math.sin(a)).toFixed(1)+'" x2="'+(cx+L*Math.cos(a)).toFixed(1)+'" y2="'+(cy+L*Math.sin(a)).toFixed(1)+'" stroke="#348dcc" stroke-opacity=".45" stroke-width="'+(.45+r()*.35).toFixed(2)+'"/>'}g.innerHTML=h})();const fitL=()=>{const l=document.querySelector('.lede'),b=document.getElementById('burst');if(!l||!b)return;l.style.marginTop='';const m=parseFloat(getComputedStyle(l).marginTop)||0,d=b.getBoundingClientRect().bottom-l.getBoundingClientRect().top;if(d>0)l.style.marginTop=(m+d+12)+'px'};addEventListener('load',fitL);addEventListener('resize',fitL);document.fonts&&document.fonts.ready.then(fitL);fitL();
applyLang();
if(!API){CF=Object.assign({closed:true},DRAFT);$('soon').hidden=false;$('ld').hidden=true;$('go').disabled=true;$('go').textContent='\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E40\u0E1B\u0E34\u0E14\u0E02\u0E32\u0E22 / Not on sale yet';$('go').removeAttribute('data-i');applyLang();
  // \u0E23\u0E32\u0E04\u0E32\u0E23\u0E48\u0E32\u0E07\u0E25\u0E48\u0E32\u0E2A\u0E38\u0E14\u0E08\u0E32\u0E01\u0E2B\u0E19\u0E49\u0E32 "Ticket prices" \u0E43\u0E19\u0E41\u0E14\u0E0A\u0E1A\u0E2D\u0E23\u0E4C\u0E14 (\u0E41\u0E01\u0E49\u0E44\u0E14\u0E49\u0E15\u0E2D\u0E19\u0E22\u0E31\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E14\u0E23\u0E32\u0E1F) \xB7 \u0E16\u0E49\u0E32\u0E42\u0E2B\u0E25\u0E14\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E43\u0E0A\u0E49 ZONES \u0E14\u0E49\u0E32\u0E19\u0E1A\u0E19
  fetch(DASH,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({api:'pubPrices',a:['fidelio2027']})}).then(r=>r.json()).then(j=>{if(!j.ok||!CF||!CF.closed)return;
    const eo=j.result.ebUntil&&Date.now()<=Date.parse(j.result.ebUntil);let any=false;
    j.result.zones.forEach(z=>{const Z=CF.zones[z.id];if(!Z||!(z.full>0))return;const e=eo&&z.eb>0&&z.eb<z.full;any=any||e;CF.zones[z.id]={name:z.name||Z.name,full:z.full,price:e?z.eb:z.full}});
    CF.early=any;applyLang()}).catch(()=>{});}
else run('getConfig').then(c=>{CF=c;setTimeout(resumeBeam,300);$('tst').hidden=!c.test;$('eb').hidden=!c.early;applyLang();refresh();setInterval(refresh,15000)}).catch(()=>{$('ld').textContent=t('cfgfail')});
}
<\/script>
<script>(function(){var first=true;function set(){var b=location.hash==='#book';document.body.classList.toggle('book',b);var a=document.getElementById('about');if(a)a.open=true;if(!first)window.scrollTo(0,0);first=false;setTimeout(function(){window.dispatchEvent(new Event('resize'))},60);}window.addEventListener('hashchange',set);set();})();<\/script>
<script>/* in-app browser banner */(function(){if(!window.__IAB)return;var ios=/iPhone|iPad|iPod/.test(navigator.userAgent),a=window.__IAB==='app'?'':' '+window.__IAB,d=document.createElement('div');d.id='iab';d.style.cssText='position:fixed;left:0;right:0;top:0;z-index:99999;background:#b3261e;color:#fff;font:14px/1.45 system-ui,-apple-system,sans-serif;padding:10px 38px 10px 12px;box-shadow:0 2px 10px rgba(0,0,0,.35)';d.innerHTML='<b>\u0E04\u0E38\u0E13\u0E01\u0E33\u0E25\u0E31\u0E07\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49\u0E43\u0E19\u0E41\u0E2D\u0E1B'+a+'</b> \u0E0B\u0E36\u0E48\u0E07\u0E2D\u0E32\u0E08\u0E08\u0E48\u0E32\u0E22\u0E40\u0E07\u0E34\u0E19\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E14 <b>'+(ios?'\u22EF \u0E2B\u0E23\u0E37\u0E2D \u2197 \u0E21\u0E38\u0E21\u0E08\u0E2D \u0E41\u0E25\u0E49\u0E27\u0E40\u0E25\u0E37\u0E2D\u0E01 \u201C\u0E40\u0E1B\u0E34\u0E14\u0E43\u0E19 Safari\u201D':'\u22EE \u0E21\u0E38\u0E21\u0E02\u0E27\u0E32\u0E1A\u0E19 \u0E41\u0E25\u0E49\u0E27\u0E40\u0E25\u0E37\u0E2D\u0E01 \u201C\u0E40\u0E1B\u0E34\u0E14\u0E43\u0E19\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u201D')+'</b><br><small style="opacity:.9">You are in the'+a+' in-app browser and payment may fail. Tap '+(ios?'\u22EF or \u2197 \u2192 Open in Safari':'\u22EE \u2192 Open in browser')+'.</small><br><button id="iabc" style="margin-top:6px;background:#fff;color:#b3261e;border:0;border-radius:6px;padding:5px 10px;font-weight:700">\u0E04\u0E31\u0E14\u0E25\u0E2D\u0E01\u0E25\u0E34\u0E07\u0E01\u0E4C / Copy link</button><button id="iabx" aria-label="close" style="position:absolute;right:6px;top:4px;background:none;border:0;color:#fff;font-size:22px">\xD7</button>';document.body.appendChild(d);document.getElementById('iabx').onclick=function(){d.remove()};document.getElementById('iabc').onclick=function(){var x=location.href.replace(/([?&])openExternalBrowser=1&?/,'$1').replace(/[?&]$/,''),b=this;function ok(){b.textContent='\u0E04\u0E31\u0E14\u0E25\u0E2D\u0E01\u0E41\u0E25\u0E49\u0E27 \u0E27\u0E32\u0E07\u0E43\u0E19\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u0E44\u0E14\u0E49\u0E40\u0E25\u0E22 / Copied'}if(navigator.clipboard)navigator.clipboard.writeText(x).then(ok,function(){prompt('',x)});else prompt('',x)}})();<\/script>
</body>
</html>
`;

// ../johnwilliams/index.html
var johnwilliams_default = `<!DOCTYPE html>
<html lang="th">
<head>
<script>/* in-app browser escape (LINE/FB/IG/Messenger/TikTok) */(function(){try{var u=navigator.userAgent||'',L=location,line=/\\bLine\\//i.test(u),fb=/FBAN|FBAV|FB_IAB|FBIOS|FB4A|Messenger|Orca-Android|Instagram/i.test(u),oth=/MicroMessenger|TikTok|musical_ly|Bytedance|KAKAOTALK/i.test(u);if(!(line||fb||oth))return;window.__IAB=line?'LINE':/Instagram/i.test(u)?'Instagram':/Messenger|Orca/i.test(u)?'Messenger':fb?'Facebook':'app';if(line&&!/[?&]openExternalBrowser=1/.test(L.search)){L.replace(L.pathname+(L.search?L.search+'&':'?')+'openExternalBrowser=1'+L.hash);return}if(/Android/i.test(u)&&!sessionStorage.getItem('iabTry')){sessionStorage.setItem('iabTry','1');L.href='intent://'+L.host+L.pathname+L.search+'#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent(L.href)+';end'}}catch(e){}})();<\/script>
<base target="_top">
<meta charset="utf-8">
<title>Infinite Worlds: The Music of John Williams \xB7 21 March 2027 \u2014 Tickets</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta name="description" content="Infinite Worlds: The Music of John Williams, LIVE! in Concert \xB7 Siam Sinfonietta \xB7 Somtow Sucharitkul \xB7 Sunday 21 March 2027, 6:00 PM \xB7 Main Hall, Thailand Cultural Centre. \u0E1C\u0E31\u0E07\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E41\u0E25\u0E30\u0E08\u0E2D\u0E07\u0E1A\u0E31\u0E15\u0E23">
<meta property="og:type" content="website">
<meta property="og:title" content="Infinite Worlds: The Music of John Williams \xB7 21 March 2027">
<meta property="og:description" content="Siam Sinfonietta \xB7 Somtow Sucharitkul, conductor \xB7 Main Hall, Thailand Cultural Centre">
<meta property="og:url" content="https://tickets.maxproduction.co.th/johnwilliams/">
<meta property="og:image" content="https://tickets.maxproduction.co.th/og/johnwilliams.jpg">
<meta name="twitter:card" content="summary_large_image">
<link href="https://fonts.googleapis.com/css2?family=GFS&#43;Didot&amp;family=Bodoni&#43;Moda:opsz,wght@6..96,400;6..96,500&amp;family=Montserrat:wght@400;500;600;700;800&amp;family=Prompt:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
<style>
:root{color-scheme:dark;--bg:#000;--card:#0b1119;--ink:#fff;--mute:#9eabbb;--line:#1f2c3d;--acc:#348dcc;--gold:#8fc8f2;--b1:#348dcc;--b2:#ff8a1f;--b3:#c9a24a;--sold:#1b2430;--held:#4d5968;--sel:#00e676;--serif:'Bodoni Moda','Didot','Bodoni 72',Georgia,serif}
html{overflow-x:clip}*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}
body{margin:0;background:radial-gradient(900px 520px at 12% -8%,#348dcc2e 0,transparent 62%),var(--bg);color:var(--ink);font:17px/1.6 "Montserrat","Prompt",system-ui,sans-serif;overflow-x:clip}
button,input{font:inherit}button{cursor:pointer;min-height:50px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:0 16px}
button:focus-visible,input:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
.pri{background:var(--acc);border-color:var(--acc);color:#fff;font-weight:600}.pri:disabled{opacity:.4;cursor:default}
.wrap{max-width:1240px;margin:0 auto;padding:0 16px}
header{position:relative;padding:34px 0 16px;text-align:start;isolation:isolate}.burst{position:absolute;z-index:-1;left:-40px;top:-60px;width:min(760px,130vw);height:auto;opacity:.95;pointer-events:none}.sslogo{position:absolute;right:0;top:22px;width:clamp(92px,17vw,170px);height:auto}.pre{color:#fff;font-size:clamp(11px,1.6vw,14px);letter-spacing:.06em;font-weight:600;margin-top:clamp(86px,16vw,150px);max-width:calc(100% - 110px)}h1{font-family:'GFS Didot','Didot','Bodoni 72',Georgia,serif;font-weight:400;font-size:clamp(44px,12vw,120px);line-height:.95;margin:10px 0 18px;letter-spacing:.01em;text-shadow:0 0 18px #000,0 0 36px #000,0 2px 6px #000;text-transform:uppercase;color:#fff;text-align:start}.top{justify-content:flex-start}.lede{font-weight:600;font-size:15px;letter-spacing:.02em;max-width:760px;margin:0 0 6px;color:#fff}.lede span{display:block;font-weight:400;color:var(--mute)}.cred{font-weight:700;font-size:clamp(16px,2.4vw,20px);margin:14px 0 4px}.cred span{font-weight:400;color:var(--mute)}.drk{color:var(--acc);font-size:14px;margin:8px 0 0}
.step{display:flex;align-items:center;gap:10px;font-size:20px;font-weight:700;margin:18px 4px 10px}.step b{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--gold);color:#03121f;font-size:17px;flex:none}
#zp svg{width:100%;height:auto;display:block}.zone{cursor:pointer;outline:none}.zone>path,.zone>rect{transition:filter .15s}.zone:hover>path,.zone:hover>rect,.zone:focus-visible>path,.zone:focus-visible>rect{filter:brightness(1.25) drop-shadow(0 0 14px #fff6)}
.prices{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:10px;margin-top:12px}.pc{display:flex;gap:12px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px;color:var(--ink);text-align:start;min-height:64px;width:100%}.pc i{width:18px;height:18px;border-radius:4px;flex:none}.pc{flex-wrap:wrap}.pc>span{flex:1 1 140px;font-size:18px;font-weight:600}.pp{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-inline-start:auto}.full{font-size:34px;font-weight:800;color:#fff;line-height:1;text-decoration:line-through;text-decoration-color:#ff2e63;text-decoration-thickness:5px}.ebp{display:flex;flex-direction:column;align-items:flex-start;font-size:30px;font-weight:800;color:var(--gold);line-height:1.05}.ebp em{font-style:normal;font-size:15px;font-weight:800;letter-spacing:.14em;background:linear-gradient(90deg,#8fc8f2,#348dcc);color:#03121f;border-radius:4px;padding:2px 7px;margin-bottom:4px}.pc small{display:block;color:var(--mute);font-size:14px}
.pm{margin-top:16px;border-top:1px solid var(--line);padding-top:12px}.pmh{font-weight:700;font-size:18px;margin-bottom:8px}.pmo{display:flex!important;align-items:center;gap:12px;border:2px solid var(--gold);border-radius:14px;padding:12px 14px;margin:0!important;color:var(--ink)!important;background:#348dcc1f}.pmo input{width:20px;height:20px;accent-color:var(--gold);flex:none}.pmo b{display:block;font-size:18px}.pmo small{color:var(--mute);font-size:14px}.qri{color:var(--gold);display:grid}.pmx{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;margin-top:10px}.pmb{display:grid;place-items:center;height:44px;border-radius:10px;background:#fff;font-weight:800;font-size:15px;opacity:.4;filter:grayscale(.3);cursor:not-allowed;user-select:none}.pmx.on .pmb{opacity:1;filter:none;cursor:default}.pmo2{margin-top:10px!important;border-color:var(--line)!important;background:transparent!important}.pmo2:has(input:checked){border-color:var(--gold)!important;background:#348dcc1f!important}.pmo.off{opacity:.5}.pmo:has(input:checked){border-color:var(--gold)}.pmo:not(:has(input:checked)){border-color:var(--line);background:transparent}a.pri{display:grid;place-items:center;text-align:center;padding:6px 14px;min-height:50px;border-radius:10px;text-decoration:none;color:#fff;font-weight:600}.pmb:first-child{font-style:italic;letter-spacing:.04em}.pmn{display:block;color:var(--mute);font-size:13px;margin-top:6px}
.zhead{display:flex;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap}.zhead strong{font-size:20px}
.top{display:flex;justify-content:center;align-items:flex-start;gap:12px}#lang{flex:none;font-weight:600}
.sub{color:var(--mute);margin:0;font-size:17px}.eb{display:inline-block;margin-top:10px;font-size:16px;font-weight:800;background:var(--acc);color:#fff;border-radius:12px;padding:6px 14px;line-height:1.35}.demo{display:inline-block;margin-top:8px;font-size:13px;color:var(--acc);border:1px solid var(--acc);border-radius:99px;padding:2px 10px}
.mapcard{background:#05080d;border:1px solid var(--line);border-radius:16px;padding:10px;overflow:hidden;position:relative}
#map{width:100%;height:auto;display:block;touch-action:manipulation}
.seat{cursor:pointer}.seat text{font-size:7px;fill:#fff;pointer-events:none;text-anchor:middle;dominant-baseline:central}
.seat.x{cursor:default}.seat.x .ch{opacity:.36}.seat.x text{display:none}.seat .xm{display:none;stroke:#ff3b3b;stroke-width:1.15;stroke-linecap:round;pointer-events:none}.seat.x .xm{display:inline}
.seat.h{cursor:default}.seat.h .ch{fill:var(--held)}.seat.s .ch{fill:var(--sel);stroke:#064d22;stroke-width:1.6;transform:scale(1.45);transform-box:fill-box;transform-origin:center}.seat.s text{fill:#032b13;font-weight:800}
.seat{outline:none;-webkit-tap-highlight-color:transparent}.seat:focus{outline:none}.seat:focus-visible .ch{stroke:#111;stroke-width:1.5}
.seat:not(.x):not(.h):hover .ch{opacity:.75}
.legend{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:16px;color:var(--mute);margin:10px 4px 0}.legend i{display:inline-block;width:14px;height:14px;border-radius:3px;vertical-align:-2px;margin-inline-end:6px}
.load{position:absolute;inset:0;display:grid;place-items:center;background:var(--card);color:var(--mute)}
.bar{position:static;background:var(--card);border-top:1px solid var(--line);margin-top:14px}
.bar .wrap{display:flex;gap:12px;align-items:center;justify-content:space-between;padding-block:10px}
.bar b{font-size:26px}.bar small{display:block;color:var(--mute);font-size:15px}
.scroller{overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch}.zoom{position:absolute;right:16px;top:16px;z-index:3;display:flex;flex-direction:column;gap:8px}.zoom button{width:56px;height:56px;padding:0;font-size:30px;font-weight:700;line-height:1;box-shadow:0 2px 8px rgb(0 0 0/.18)}.zoom button:disabled{opacity:.35}.hint{font-size:16px;color:var(--mute);margin:8px 4px 0}
.sheet{display:none;padding:0 16px 24px}
.sheet.on{display:block}.box{background:var(--card);width:min(560px,100%);margin:16px auto 0;border:1px solid var(--line);border-radius:18px;padding:20px}

.box h3{margin:0 0 4px;font-size:24px}.box label{display:block;font-size:16px;margin:10px 0 4px;color:var(--mute)}
.box input[type=text],.box input[type=email],.box input[type=tel]{width:100%;min-height:52px;font-size:18px;border:1px solid var(--line);border-radius:10px;padding:8px 12px;background:var(--bg);color:var(--ink)}
.chk{display:flex;gap:8px;align-items:center;margin-top:12px;font-size:15px}.chk input{width:20px;height:20px}
.acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.meta{font-size:16px;color:var(--mute)}
#qrb{background:#fff;padding:14px;border-radius:12px;width:max-content;margin:12px auto}
.big{text-align:center;font-size:36px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.1}.big em{font-style:normal;color:var(--acc)}
.spin{display:inline-block;width:18px;height:18px;border:3px solid rgba(215,190,130,.3);border-top-color:var(--gold);border-radius:50%;animation:sp .8s linear infinite;vertical-align:-4px;margin-right:8px}@keyframes sp{to{transform:rotate(360deg)}}.busy{position:fixed;inset:0;z-index:999;background:rgba(6,10,28,.75);display:flex;align-items:center;justify-content:center;padding:20px}.busy>div{background:var(--card);border:2px solid var(--gold);border-radius:18px;padding:28px 26px;text-align:center;color:#fff;font-size:18px;line-height:1.5;max-width:340px;box-shadow:0 10px 40px rgb(0 0 0/.5)}.busy .spin{display:block;width:54px;height:54px;border-width:6px;margin:0 auto 16px}.busy small{display:block;color:var(--mute);font-size:14px;margin-top:6px}
.cd{text-align:center;color:var(--mute);font-size:14px;margin:6px 0 12px}.err{color:var(--acc);font-size:14px;min-height:20px;margin-top:6px}
header .sub,.hint,.load,.err,.cd,#sl,.sheet h3,.sheet p,.sheet label{white-space:pre-line}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
.evi{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 4px;max-width:860px}.evi div{display:flex;flex-direction:column;align-items:flex-start;gap:2px;background:#0b1119cc;border:1px solid var(--line);border-radius:12px;padding:10px 16px;min-width:150px;flex:1 1 150px}.evi i{font-style:normal;font-size:18px}.evi b{color:#fff;font-size:15px;line-height:1.35;font-weight:600}.evi span{color:var(--mute);font-size:13px}.evi u{text-decoration:none;white-space:nowrap}.evi div:first-child{flex:1.4 1 205px}.evi div:nth-child(2){flex:.8 1 110px}.evi div:last-child{flex:2 1 320px}@media(max-width:520px){.evi div{padding:8px 12px}.evi div:first-child{flex:1.4 1 0}.evi div:nth-child(2){flex:1 1 0}.evi div:last-child{flex:1 1 100%}}
.seat.r .ch{fill:#a259ff}.seat.r text{display:inline}.seat.pr .ch{fill:#a259ff;stroke:#fff;stroke-width:1.8;transform:scale(1.35);transform-box:fill-box;transform-origin:center}.seat.pu .ch{fill:var(--sold);stroke:#a259ff;stroke-width:1.5;stroke-dasharray:2 1.5}.cdr{display:flex;gap:8px}.cdr input{flex:1}.cdr button{min-height:52px;font-weight:700;border-color:var(--gold);color:var(--gold);flex:none}.cdm{font-size:14px;min-height:20px;margin-top:6px;color:var(--mute);white-space:pre-line}.cdm.ok{color:#00e676}.cdm.bad{color:var(--acc)}.stf{text-align:center;padding:18px 0 28px}.stf button{min-height:36px;font-size:13px;background:none;border:1px dashed var(--line);color:var(--mute);padding:0 14px}.adm{border:2px solid #a259ff;background:#a259ff1a;border-radius:14px;padding:12px 14px;margin:0 0 12px}.adm b{color:#d6b8ff}.adm p{margin:4px 0 10px;color:var(--ink);font-size:14px}.adm .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.adm input{flex:1 1 180px;width:auto;height:auto;min-height:44px;font-size:16px;border:1px solid var(--line);border-radius:10px;padding:6px 10px;background:var(--bg);color:var(--ink)}.adm button{min-height:44px;font-weight:700}.adm .sv{background:#a259ff;border-color:#a259ff;color:#fff}.adm small{display:block;margin-top:8px;color:var(--mute);font-size:13px}
.ebp .reg{display:block;font-size:13px;font-weight:600;color:var(--mute);letter-spacing:0;margin-top:4px}.seat .sck{display:none}.seat.s .sck{display:inline}.seat .sck circle{fill:#16a34a;stroke:#fff;stroke-width:1.5}.seat .sck path{fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}.seat.s .ch{visibility:hidden}.seat.s text{display:none}.legend i.sck{border-radius:50%;background:#16a34a;color:#fff;font-style:normal;font-weight:900;font-size:11px;line-height:14px;text-align:center}.pmb{display:flex!important;gap:4px;align-items:center;justify-content:center;font-size:13px;font-weight:700;opacity:1!important;filter:none!important;cursor:default!important;padding:0 6px}.pmb svg{flex:none}.pmo2 .pmx{grid-template-columns:repeat(3,minmax(0,1fr))}.pmo2 .pmb{font-size:12px;gap:3px;padding:0 4px;overflow:hidden}.pmo2 .pmb svg{width:22px;height:22px}.pmo2 .pmb em{letter-spacing:-.3px}.pmo2 .pmb[title=Visa] svg{width:46px;height:30px}.pdp{margin-top:14px;border-top:1px solid var(--line);padding-top:12px;font-size:14px;line-height:1.5}.pdp label.ck{display:flex!important;gap:10px;align-items:flex-start;margin:0 0 10px!important;font-weight:400!important;color:var(--ink)!important;cursor:pointer}.pdp label.ck input{width:20px;height:20px;min-width:20px;margin:2px 0 0;accent-color:var(--gold)}.pdp small{display:block;color:var(--mute);font-size:12.5px}.pdp details{margin:0 0 6px 30px;color:var(--mute);font-size:13px}.pdp summary{cursor:pointer;color:var(--gold)}.pdp details p{margin:6px 0}
.evi i{color:var(--acc);line-height:0;margin-bottom:4px;font-style:normal}.evi div:nth-child(2) b{white-space:nowrap;font-size:32px;line-height:1.1;font-weight:700;color:#fff}.evi div:nth-child(2) span{font-size:17px;color:#fff;font-weight:600}.cond{display:block;margin-top:6px;font-size:1.3em;line-height:1.3}.cond .nm{white-space:nowrap;color:#fff;font-weight:700}.cond em{font-style:normal;font-weight:400;color:var(--mute);font-size:.72em;white-space:nowrap}
h1{letter-spacing:.03em;line-height:1.02;text-shadow:none;color:#5aa9e6!important}

/* Vienna design round 2 */
html,body{overflow-x:hidden}
header{margin:0 -16px;padding:34px 16px 16px!important;overflow:hidden;background:linear-gradient(180deg,rgba(0,0,0,.25) 0,rgba(0,0,0,.35) 45%,rgba(0,0,0,.8) 80%,#000 100%),url(https://raw.githubusercontent.com/operasiam/tickets/main/email/vienna-orch.jpg) center 60px/cover no-repeat}
.top{justify-content:flex-start!important}
.burst{left:-70px!important;top:-80px!important;width:min(360px,80vw)!important;opacity:.85!important}
.pre{margin-top:clamp(70px,14vw,130px)!important}
h1{font-family:'Bodoni 72','Bodoni Moda',Didot,'Didot LT STD',Georgia,serif!important;font-weight:500!important;font-variation-settings:'opsz' 28;color:#5aa9e6!important;letter-spacing:.005em!important;line-height:1!important;margin:10px 0 18px -2px!important;padding:0!important;text-indent:0!important;text-shadow:0 2px 10px #000!important}
.evi div:first-child b{font-size:20px!important;line-height:1.3}
.evi div:first-child span{font-size:20px!important;font-weight:400;color:var(--mute);line-height:1.3}
.evi div:nth-child(2) b{font-size:32px!important}
.evi div:nth-child(2) span{font-size:26px!important;font-weight:400!important;color:var(--mute)!important}
.evi div:last-child b{font-size:17px!important}
.evi div:last-child span{font-size:17px!important;font-weight:400;color:var(--mute)}
#go{flex-shrink:0;white-space:nowrap}
.btip{position:fixed;z-index:60;max-width:270px;background:#5aa9e6;color:#000;font-weight:700;font-size:15px;line-height:1.4;padding:10px 14px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.45);pointer-events:none;opacity:0;transform:translateY(6px) scale(.96);transition:opacity .25s,transform .25s}.btip.on{opacity:1;transform:none}

/* payment logos from Carols */
.pmb{display:flex!important;gap:4px;align-items:center;justify-content:center;font-size:13px;font-weight:700;opacity:1!important;filter:none!important;cursor:default!important;padding:0 6px}.pmb svg{flex:none}.pmo2 .pmx{grid-template-columns:repeat(3,minmax(0,1fr))}.pmo2 .pmb{font-size:12px;gap:3px;padding:0 4px;overflow:hidden}.pmo2 .pmb svg{width:22px;height:22px}.pmo2 .pmb em{letter-spacing:-.3px}.pmo2 .pmb[title=Visa] svg{width:46px;height:30px}.burst{display:none}.poster{width:clamp(110px,26vw,230px)!important;border-radius:10px;box-shadow:0 10px 30px #0009;border:1px solid #5aa9e655}.mapcard{background:#0a1029!important}.seat .ch{transition:none}.seat.h .ch{fill:var(--held)}.seat.s .ch{fill:var(--sel)}.seat:not(.x):not(.h):hover .ch{opacity:.75}.seat.r .ch{fill:#a259ff}.seat.pr .ch{fill:#a259ff;stroke:#fff;stroke-width:1.8}.seat.pu .ch{fill:var(--sold);stroke:#a259ff;stroke-width:1.5;stroke-dasharray:2 1.5}.seat .sck{display:none}.seat.s .sck{display:inline}.seat .sck circle{fill:#16a34a;stroke:#fff;stroke-width:1.5}.seat .sck path{fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}.seat.s text{display:none}
.pmo2 .pmb{height:56px!important}.pmo2 .pmb svg.mcl{width:auto!important;height:40px!important}.pmo2 .pmb[title=Visa] svg{width:84px!important;height:50px!important}.pmo2 .pmb em{font-size:14px}.pmo2 .pmb svg{width:26px;height:26px}
.pmo2 .pmb{background:transparent!important;height:50px!important}.pmb .bd{display:inline-flex;align-items:center;justify-content:center;gap:4px;background:#fff;border-radius:6px;padding:0 9px;height:34px;box-shadow:0 1px 3px rgb(0 0 0/.35);font-style:normal}.pmo2 .pmb[title=Visa] svg{width:56px!important;height:34px!important}.pmo2 .pmb svg.mcl{height:30px!important}.pmb[title="QR PromptPay"] .bd{background:#1a3c6e;padding:0}.pmb[title="QR PromptPay"] .bd em{background:transparent!important}
@media(max-width:520px){.pmo2 .pmb{padding:0 2px!important;gap:2px!important}.pmo2 .pmb em{font-size:10.5px!important;letter-spacing:-.4px}.pmo2 .pmb[title="QR PromptPay"] em{padding:3px 4px!important;font-size:9px!important;letter-spacing:-.5px!important}.pmo2 .pmb svg{width:18px!important;height:18px!important}.pmo2 .pmb svg.mcl{width:auto!important;height:34px!important}.pmo2 .pmb[title=Visa] svg{width:64px!important;height:40px!important}}
@media(max-width:520px){.pmb[title=ShopeePay] .bd{padding:0 7px;gap:3px}.pmb[title=ShopeePay] .bd em{font-size:9.5px!important;letter-spacing:-.3px!important}.pmb[title=ShopeePay] .bd svg{width:15px!important;height:15px!important}.pmb[title=TrueMoney] .bd{padding:0 7px}}

@media(max-width:520px){.pmb .bd{padding:0 5px;height:30px}.pmo2 .pmb[title=Visa] svg{width:46px!important;height:28px!important}.pmo2 .pmb svg.mcl{height:26px!important}}

/* about the concert (\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E04\u0E2D\u0E19\u0E40\u0E2A\u0E34\u0E23\u0E4C\u0E15\u0E41\u0E1A\u0E1A\u0E1E\u0E31\u0E1A\u0E44\u0E14\u0E49) */
.about{margin:14px 0 4px;max-width:860px;border:1px solid var(--line);border-radius:12px;background:#0b1119cc}
.about summary{cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;color:#fff;font-weight:600;font-size:15px}
.about summary::-webkit-details-marker{display:none}
.about summary span{font-weight:300;color:var(--mute)}
.about summary::after{content:'';width:9px;height:9px;border-right:2px solid var(--gold);border-bottom:2px solid var(--gold);transform:rotate(45deg);margin:-4px 4px 0 0;transition:transform .2s;flex:none}
.about[open] summary::after{transform:rotate(225deg);margin-top:4px}
.about .ab{padding:0 16px 16px;border-top:1px solid var(--line)}
.about h4{margin:16px 0 6px;color:var(--gold);font-size:13px;letter-spacing:.08em;text-transform:uppercase;font-weight:600}
.about p{margin:0 0 4px;font-size:15px;line-height:1.65;color:#fff}
.about p.en{color:var(--mute);font-weight:300;margin-bottom:12px}
.about .who{font-size:15px;line-height:1.7;color:#fff}
.about a{color:var(--gold)}

/* \u0E2B\u0E19\u0E49\u0E32\u0E41\u0E23\u0E01 = \u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E04\u0E2D\u0E19\u0E40\u0E2A\u0E34\u0E23\u0E4C\u0E15 \xB7 \u0E2B\u0E19\u0E49\u0E32 #book = \u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E41\u0E25\u0E30\u0E08\u0E48\u0E32\u0E22\u0E40\u0E07\u0E34\u0E19 */
body:not(.book) #zp,body:not(.book) #pr,body:not(.book) #mc,body:not(.book) .bar,body:not(.book) .sub,body:not(.book) #tst,body:not(.book) .bk{display:none!important}
body.book .about,body.book .cta{display:none!important}
body.book .lede,body.book .cred,body.book .pre,body.book .drk,body.book .sslogo{display:none!important}
body.book #ev{font-size:clamp(34px,7vw,56px)!important}
body:not(.book) .about{max-width:none;border:0;background:none;margin-top:22px}
body:not(.book) .about summary{display:none}
body:not(.book) .about .ab{padding:0;border-top:0}
body:not(.book) .about p,body:not(.book) .about .who{font-size:16px;max-width:none}
.cta{display:flex;justify-content:center;margin:30px 0 46px}
.cta.top{margin:18px 0 4px}
.cta button{font:inherit;font-size:18px;font-weight:700;line-height:1.3;padding:16px 28px;border:0;border-radius:999px;background:var(--acc);color:#fff;cursor:pointer;width:min(440px,100%)}
.cta button span{display:block;font-size:14px;font-weight:400;opacity:.85}
.bk{display:inline-flex;align-items:center;gap:6px;margin:6px 0 10px;color:var(--gold);font-size:15px;text-decoration:none}

/* \u0E15\u0E31\u0E4B\u0E27\u0E1A\u0E19\u0E08\u0E2D\u0E2B\u0E25\u0E31\u0E07\u0E08\u0E48\u0E32\u0E22\u0E40\u0E07\u0E34\u0E19 + \u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14 + \u0E41\u0E01\u0E49\u0E2D\u0E35\u0E40\u0E21\u0E25 */
.mytk{margin:10px 0 4px}.mytk .tkimg{width:100%;max-width:300px;display:block;margin:12px auto 6px;border-radius:12px;box-shadow:0 6px 24px rgb(0 0 0/.35)}
.mytk .tkdl{display:block;text-align:center;background:var(--gold);color:#16120c;border-radius:999px;padding:13px;font-weight:700;margin:6px 0 4px;text-decoration:none}
.mytk .tkh{text-align:center;font-size:13px;color:var(--mute);margin:0 0 14px}
.mytk .fxa{color:var(--gold)}.mytk .fxr{display:none;gap:8px;margin-top:8px}.mytk .fxr.on{display:flex}.mytk .fxr input{flex:1}

/* John design notes \xB7 Dec 2026 */
.sponsors{display:none!important}
.cred{margin-top:10px}
.evi{display:grid!important;grid-template-columns:1fr 1fr;gap:10px;max-width:860px}
.evi div{min-width:0!important;flex:none!important;padding:12px 16px!important}
.evi div:last-child{grid-column:1/-1}
.evi b,.evi div:first-child b,.evi div:nth-child(2) b,.evi div:last-child b{font-family:"Montserrat","Prompt",sans-serif!important;font-size:18px!important;font-weight:600!important;color:#fff!important;line-height:1.4!important;white-space:normal!important}
.evi span,.evi div:first-child span,.evi div:nth-child(2) span,.evi div:last-child span{font-family:"Prompt","Montserrat",sans-serif!important;font-size:14px!important;font-weight:400!important;color:var(--mute)!important;line-height:1.4!important}
@media(max-width:520px){.evi b,.evi div:first-child b,.evi div:nth-child(2) b,.evi div:last-child b{font-size:16px!important}.evi span,.evi div:first-child span,.evi div:nth-child(2) span,.evi div:last-child span{font-size:13px!important}}
.presby{margin:34px 0 10px;padding-top:14px;border-top:1px solid var(--line);font-size:12px;line-height:1.6;color:var(--mute);text-align:center}
body.book .presby{display:none}
.mbar{display:none}
@media(max-width:899px){body:not(.book) .mbar{display:block;position:fixed;left:0;right:0;bottom:0;z-index:50;padding:8px 12px calc(8px + env(safe-area-inset-bottom));background:rgba(0,0,0,.92);border-top:1px solid var(--line);backdrop-filter:blur(8px)}
.mbar button{width:100%;min-height:48px;border:0;border-radius:999px;background:var(--btn);color:var(--btnink);font-weight:700;font-size:16px}
body:not(.book){padding-bottom:76px}}
:root{--btn:var(--acc);--btnink:#fff}

/* Vienna follows the Carols template, blue accent from the poster */
:root{--bg:#000;--gold:#5aa9e6;--card:#0b1119;--line:#22324a;--mute:#a7b3c4}
body{background:radial-gradient(900px 520px at 12% -8%,#348dcc2e 0,transparent 62%),#000!important}
header{margin:0!important;padding:34px 0 16px!important;overflow:visible!important;background:none!important}
h1{font-family:var(--serif)!important;font-weight:400!important;font-optical-sizing:none;font-variation-settings:'opsz' 30!important;font-size:clamp(54px,15.5vw,150px)!important;line-height:.92!important;margin:10px 0 18px!important;letter-spacing:.005em!important;text-shadow:none!important;color:var(--gold)!important}
.evi i{color:var(--gold)!important}
.poster{width:clamp(110px,26vw,230px)!important;border-radius:10px;box-shadow:0 10px 30px #0009;border:1px solid #5aa9e655}
@media(min-width:900px){header{position:relative;padding-left:440px!important;min-height:640px;padding-top:28px!important}header .pre{margin-top:0!important}header h1{font-size:clamp(54px,7vw,112px)!important}.sslogo.poster{position:absolute!important;left:0!important;right:auto!important;top:34px!important;width:410px!important}}
@media(max-width:899px){.sslogo.poster{position:static!important;display:block;width:min(88vw,420px)!important;margin:16px auto 0}header .pre{margin-top:18px!important}}
@media(min-width:600px) and (max-width:899px){.sslogo.poster{width:min(76vw,600px)!important}}
.pwrap{display:block;position:relative;overflow:hidden}.pwrap .pin{display:block}.pwrap img{display:block;width:100%;height:auto}
body.book .pwrap{display:none!important}

.eb{margin:14px 0 4px!important}

/* John round 3: one column, solid background */
body:not(.book) .wrap{max-width:680px!important;padding:0 20px!important;margin:0 auto!important}
body:not(.book) header{padding:28px 0 16px!important;padding-left:0!important;margin:0!important;min-height:0!important;text-align:start}
body:not(.book) .sslogo.poster{position:static!important;display:block!important;width:100%!important;max-width:none!important;margin:0 0 24px!important;left:auto!important;top:auto!important}
body:not(.book) .pre{margin:0!important;max-width:none!important}
body:not(.book) h1{font-size:clamp(54px,13vw,96px)!important;margin:10px 0 18px!important;padding:0!important;text-indent:0!important}
body:not(.book) .lede,body:not(.book) .evi,body:not(.book) .about,body:not(.book) .drk,body:not(.book) .presby{max-width:none!important;margin-left:0!important;margin-right:0!important}
body:not(.book) .evi div{margin:0!important}
body:not(.book) .cta{display:block!important;margin:24px 0 8px!important}
body:not(.book) .cta button{display:block;width:100%!important;max-width:none!important;margin:0!important}
.mbar{padding-left:20px!important;padding-right:20px!important}
.mbar button{display:block;width:100%!important;max-width:640px!important;margin:0 auto!important}
body{background:#000!important}

/* From Vienna to Bangkok: title like the official poster */
h1#ev{color:#fff!important;font-family:var(--serif)!important;font-weight:400!important;letter-spacing:.01em!important}
.gala{font-family:var(--serif);font-weight:400;text-transform:uppercase;color:#fff;font-size:clamp(17px,4.6vw,30px);line-height:1.15;letter-spacing:.02em;margin:-10px 0 16px}
body.book .gala{display:none}
body:not(.book) h1#ev{font-size:clamp(40px,11.2vw,92px)!important}

/* ===== Infinite Worlds (John Williams) \xB7 \u0E18\u0E35\u0E21\u0E14\u0E33 \u0E2D\u0E27\u0E01\u0E32\u0E28 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E07 (\u0E44\u0E21\u0E48\u0E43\u0E2B\u0E49\u0E2A\u0E31\u0E1A\u0E2A\u0E19\u0E01\u0E31\u0E1A Fidelio \u0E2A\u0E35\u0E17\u0E2D\u0E07\u0E2D\u0E48\u0E2D\u0E19) ===== */
:root{color-scheme:dark;--bg:#000;--card:#101014;--ink:#fff;--mute:#a7a9b4;--line:#2b2c35;--acc:#ffd60a;--gold:#ffd60a;--sold:#2a2b33;--held:#5d5f6b;--blk:#7a3fa6;--sel:#16a34a;--btn:#ffd60a;--btnink:#000;--serif:'Montserrat','Prompt',system-ui,sans-serif}
html,body{background:#000!important;color:var(--ink)}
body{background:#000!important}
header{padding-left:0!important;min-height:0!important;background:linear-gradient(180deg,transparent 60%,#000 100%),url(../og/johnwilliams-stars.jpg) center top/cover no-repeat!important}
.pre,.lede,.gala,.cred,.about summary,.about p,.about .who,.busy>div{color:var(--ink)!important}
h1#ev{color:transparent!important;-webkit-text-stroke:2px #ffd60a;font-family:'Montserrat',system-ui,sans-serif!important;font-weight:800!important;text-transform:uppercase;letter-spacing:.04em!important;line-height:.95!important;text-shadow:none!important}
body:not(.book) h1#ev{font-size:clamp(46px,12vw,110px)!important}
.gala{font-family:'Montserrat',system-ui,sans-serif!important;font-weight:700!important;color:#c9d3df!important;margin-top:4px!important}.gala b{color:#ffd60a;font-weight:700}
.lede span,.about p.en{color:var(--mute)!important}
.evi div,.about{background:#101014d9!important}
.evi i{color:#ffd60a!important}
.evi b,.evi div:first-child b,.evi div:nth-child(2) b,.evi div:last-child b{color:var(--ink)!important}
.mapcard{background:#07070a!important}
.mbar{background:rgba(0,0,0,.92)!important}
.pri,.cta button,.mbar button{background:#ffd60a!important;border-color:#ffd60a!important;color:#000!important}
.ebp em{background:linear-gradient(90deg,#ffe766,#ffd60a)!important;color:#000!important}
.busy{background:rgba(0,0,0,.7)!important}
.soon{margin:14px 0 4px;padding:12px 16px;border:2px solid #ffd60a;border-radius:12px;background:#101014;color:var(--ink);font-size:15px;line-height:1.5}
.pdraft{grid-column:1/-1;margin:2px 4px;color:var(--mute);font-size:14px}
.lvt{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}
.lvt button{flex:1 1 130px;min-height:54px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.25;font-weight:700;font-size:15px;background:var(--card);color:var(--ink)}
.lvt button small{font-weight:400;font-size:12.5px;color:var(--mute)}
.lvt button.on{background:#ffd60a;border-color:#ffd60a;color:#000}.lvt button.on small{color:#3a3200}
#map .rl{font-size:10px;font-weight:700;fill:var(--mute)}
#map .lvb{fill:#0d0d12;stroke:#33343f;stroke-width:1.5}
#map .lvn{font-size:15px;font-weight:800;letter-spacing:2px;fill:#ffd60a}
#map .blk{fill:var(--blk);opacity:.5}
.seat text{fill:#fff}
/* \u0E2B\u0E19\u0E49\u0E32\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E42\u0E0B\u0E19 */
#map.ov .seat,#map.ov .rl{display:none}#map.ov .blk{display:none}
#map:not(.ov) #zov{display:none}
#map .za{cursor:pointer;outline:none}#map .za>g{opacity:.92;transition:filter .15s}
#map .za:hover>g,#map .za:focus-visible>g{filter:brightness(1.15) drop-shadow(0 0 6px #0006)}
#map .za.full>g{opacity:.35}
#map .zt,#map .zs{text-anchor:middle;fill:#fff;paint-order:stroke;stroke:#0007;stroke-width:3px;pointer-events:none;font-weight:800}
#map .zt{font-size:22px}#map .zs{font-size:15px;font-weight:600}
#map .seat.dim,#map .rl[data-r],#map:not(.ov) .blk{display:none}
.zhead{margin:0 0 10px}.zhead button{min-height:44px;font-weight:700;background:#ffd60a;border-color:#ffd60a;color:#000}.zhead strong{font-size:18px}
#map .zt.zw{font-size:17px}#map .zs.zw{font-size:12.5px}#map .zt.zc{font-size:15px}
#map .zx{text-decoration:line-through;text-decoration-thickness:3px;opacity:.85}#map .ze{fill:#fff6c8;font-size:.82em}
</style>
<!-- Meta Pixel: Opera Siam Tickets -->
<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','1147520791503390');fbq('track','PageView');
window.PX=function(ev,d,id){try{d=Object.assign({content_name:'Infinite Worlds',content_category:'Concert',currency:'THB'},d||{});fbq('track',ev,d,id?{eventID:id}:undefined)}catch(e){}};<\/script>
<noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=1147520791503390&ev=PageView&noscript=1"/></noscript>
</head>
<body>
<div class="wrap">
<header>
<svg class="burst" id="burst" viewBox="0 0 760 560" aria-hidden="true"></svg><div class="pre">THE BANGKOK OPERA FOUNDATION AND SIAM SINFONIETTA PRESENT \xB7 \u0E21\u0E39\u0E25\u0E19\u0E34\u0E18\u0E34\u0E21\u0E2B\u0E32\u0E2D\u0E38\u0E1B\u0E23\u0E32\u0E01\u0E23\u0E01\u0E23\u0E38\u0E07\u0E40\u0E17\u0E1E \u0E41\u0E25\u0E30\u0E27\u0E07\u0E2A\u0E22\u0E32\u0E21\u0E0B\u0E34\u0E19\u0E42\u0E1F\u0E19\u0E34\u0E40\u0E2D\u0E15\u0E15\u0E49\u0E32 \u0E40\u0E2A\u0E19\u0E2D</div><div class="top"><h1 id="ev">Infinite Worlds</h1></div><p class="gala">The Music of John Williams <b>LIVE! in Concert</b></p><p class="lede">Siam Sinfonietta \xB7 Somtow Sucharitkul, conductor. A 95th-birthday tribute to John Williams.<span>\u0E27\u0E07\u0E2A\u0E22\u0E32\u0E21\u0E0B\u0E34\u0E19\u0E42\u0E1F\u0E19\u0E34\u0E40\u0E2D\u0E15\u0E15\u0E49\u0E32 \u0E2D\u0E33\u0E19\u0E27\u0E22\u0E40\u0E1E\u0E25\u0E07\u0E42\u0E14\u0E22 \u0E2A\u0E21\u0E40\u0E16\u0E32 \u0E2A\u0E38\u0E08\u0E23\u0E34\u0E15\u0E01\u0E38\u0E25 \xB7 \u0E04\u0E2D\u0E19\u0E40\u0E2A\u0E34\u0E23\u0E4C\u0E15\u0E09\u0E25\u0E2D\u0E07\u0E27\u0E31\u0E19\u0E40\u0E01\u0E34\u0E14\u0E04\u0E23\u0E1A 95 \u0E1B\u0E35 \u0E08\u0E2D\u0E2B\u0E4C\u0E19 \u0E27\u0E34\u0E25\u0E40\u0E25\u0E35\u0E22\u0E21\u0E2A\u0E4C</span></p><span class="eb" id="eb" hidden><b>Early Bird</b></span>
<p class="soon" id="soon" hidden><b>\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E40\u0E1B\u0E34\u0E14\u0E08\u0E33\u0E2B\u0E19\u0E48\u0E32\u0E22\u0E1A\u0E31\u0E15\u0E23 \xB7 Tickets not on sale yet</b><br>\u0E1C\u0E31\u0E07\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E19\u0E35\u0E49\u0E40\u0E1B\u0E47\u0E19\u0E15\u0E31\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07 \u0E23\u0E32\u0E04\u0E32\u0E41\u0E25\u0E30\u0E42\u0E0B\u0E19\u0E2D\u0E32\u0E08\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19 \xB7 Seat map preview, prices and zones may change</p>
<div class="evi"><div><i><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/></svg></i><b>Sunday 21 March 2027</b><span><u>\u0E27\u0E31\u0E19\u0E2D\u0E32\u0E17\u0E34\u0E15\u0E22\u0E4C\u0E17\u0E35\u0E48 21</u> <u>\u0E21\u0E35\u0E19\u0E32\u0E04\u0E21 2570</u></span></div><div><i><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></i><b>6:00 PM</b><span>\u0E40\u0E27\u0E25\u0E32 18.00 \u0E19.</span></div><div><i><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg></i><b><u>Main Hall,</u> <u>Thailand Cultural Centre</u></b><span><u>\u0E2B\u0E2D\u0E1B\u0E23\u0E30\u0E0A\u0E38\u0E21\u0E43\u0E2B\u0E0D\u0E48</u> <u>\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E27\u0E31\u0E12\u0E19\u0E18\u0E23\u0E23\u0E21\u0E41\u0E2B\u0E48\u0E07\u0E1B\u0E23\u0E30\u0E40\u0E17\u0E28\u0E44\u0E17\u0E22</u></span></div></div>
<div class="cta top"><button type="button" onclick="location.hash='book'">Seat map \xB7 Choose your seats<span>\u0E1C\u0E31\u0E07\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 \xB7 \u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07</span></button></div>
<details class="about" id="about" open><summary>About <span>\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14</span></summary><div class="ab">
<p>By popular demand, Siam Sinfonietta returns to the music that brought Bangkok audiences to their feet, and this time the universe is bigger.</p>
<p>Some music needs no introduction. A few notes, and you are somewhere else entirely. For more than half a century, John Williams has written exactly that kind of music, and become one of the most celebrated composers of our time. On 8 February 2027 he turns 95, and we&rsquo;re throwing him a birthday celebration the only way we know how: with a full orchestra.</p>
<p>No other orchestra in Thailand comes to this music with Hollywood in its blood. Siam Sinfonietta&rsquo;s founder and conductor, Somtow Sucharitkul, spent years working in the American film industry as a screenwriter, director and composer, writing for some of its best-known producers and studios. Under his baton, the orchestra has taken Gold in Los Angeles and become Thailand&rsquo;s leading champion of John Williams&rsquo; music. It is the only Thai orchestra to have played music from STAR WARS at Carnegie Hall. Somtow is also an award-winning science-fiction author who knows a thing or two about building worlds.</p>
<p><b>INFINITE WORLDS: THE MUSIC OF JOHN WILLIAMS</b> is a 95th-birthday tribute to the worlds he brought to life in sound: enchanted halls where magic is real, moonlit castles and shadowed legends, moments of history that still echo with courage, and the open sky beyond, where adventure waits among the stars. Brass that shakes the hall, strings that lift you out of your seat, and themes you already know by heart, all live, all in one night.</p>
<p><b>COSTUME CONTEST:</b> Step into your favourite world! Come dressed as a hero, a wizard, an explorer, a creature from another planet, or anything your imagination can dream up. Prizes for the best costumes!</p>
<p>95 years. One orchestra. Infinite worlds. Happy birthday, maestro.</p>
<p class="en">\u0E15\u0E32\u0E21\u0E40\u0E2A\u0E35\u0E22\u0E07\u0E40\u0E23\u0E35\u0E22\u0E01\u0E23\u0E49\u0E2D\u0E07! \u0E2A\u0E22\u0E32\u0E21\u0E0B\u0E34\u0E19\u0E42\u0E1F\u0E19\u0E34\u0E40\u0E2D\u0E15\u0E15\u0E49\u0E32\u0E01\u0E25\u0E31\u0E1A\u0E21\u0E32\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E1A\u0E17\u0E40\u0E1E\u0E25\u0E07\u0E17\u0E35\u0E48\u0E40\u0E04\u0E22\u0E17\u0E33\u0E43\u0E2B\u0E49\u0E1C\u0E39\u0E49\u0E0A\u0E21\u0E0A\u0E32\u0E27\u0E01\u0E23\u0E38\u0E07\u0E40\u0E17\u0E1E\u0E2F \u0E25\u0E38\u0E01\u0E02\u0E36\u0E49\u0E19\u0E1B\u0E23\u0E1A\u0E21\u0E37\u0E2D \u0E41\u0E25\u0E30\u0E04\u0E23\u0E31\u0E49\u0E07\u0E19\u0E35\u0E49\u0E08\u0E31\u0E01\u0E23\u0E27\u0E32\u0E25\u0E08\u0E30\u0E22\u0E34\u0E48\u0E07\u0E43\u0E2B\u0E0D\u0E48\u0E01\u0E27\u0E48\u0E32\u0E40\u0E14\u0E34\u0E21</p>
<p class="en">\u0E14\u0E19\u0E15\u0E23\u0E35\u0E1A\u0E32\u0E07\u0E1A\u0E17\u0E44\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E04\u0E33\u0E41\u0E19\u0E30\u0E19\u0E33\u0E43\u0E14\u0E46 \u0E40\u0E1E\u0E35\u0E22\u0E07\u0E44\u0E21\u0E48\u0E01\u0E35\u0E48\u0E42\u0E19\u0E49\u0E15 \u0E04\u0E38\u0E13\u0E01\u0E47\u0E08\u0E30\u0E16\u0E39\u0E01\u0E1E\u0E32\u0E44\u0E1B\u0E2A\u0E39\u0E48\u0E2D\u0E35\u0E01\u0E42\u0E25\u0E01\u0E2B\u0E19\u0E36\u0E48\u0E07 \u0E01\u0E27\u0E48\u0E32\u0E04\u0E23\u0E36\u0E48\u0E07\u0E28\u0E15\u0E27\u0E23\u0E23\u0E29\u0E17\u0E35\u0E48\u0E08\u0E2D\u0E2B\u0E4C\u0E19 \u0E27\u0E34\u0E25\u0E40\u0E25\u0E35\u0E22\u0E21\u0E2A\u0E4C\u0E44\u0E14\u0E49\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E2A\u0E23\u0E23\u0E04\u0E4C\u0E14\u0E19\u0E15\u0E23\u0E35\u0E40\u0E0A\u0E48\u0E19\u0E19\u0E31\u0E49\u0E19 \u0E08\u0E19\u0E01\u0E25\u0E32\u0E22\u0E40\u0E1B\u0E47\u0E19\u0E2B\u0E19\u0E36\u0E48\u0E07\u0E43\u0E19\u0E19\u0E31\u0E01\u0E1B\u0E23\u0E30\u0E1E\u0E31\u0E19\u0E18\u0E4C\u0E40\u0E1E\u0E25\u0E07\u0E17\u0E35\u0E48\u0E44\u0E14\u0E49\u0E23\u0E31\u0E1A\u0E01\u0E32\u0E23\u0E22\u0E01\u0E22\u0E48\u0E2D\u0E07\u0E21\u0E32\u0E01\u0E17\u0E35\u0E48\u0E2A\u0E38\u0E14\u0E43\u0E19\u0E22\u0E38\u0E04\u0E02\u0E2D\u0E07\u0E40\u0E23\u0E32 \u0E43\u0E19\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48 8 \u0E01\u0E38\u0E21\u0E20\u0E32\u0E1E\u0E31\u0E19\u0E18\u0E4C 2570 \u0E40\u0E02\u0E32\u0E08\u0E30\u0E21\u0E35\u0E2D\u0E32\u0E22\u0E38\u0E04\u0E23\u0E1A 95 \u0E1B\u0E35 \u0E41\u0E25\u0E30\u0E40\u0E23\u0E32\u0E02\u0E2D\u0E23\u0E48\u0E27\u0E21\u0E09\u0E25\u0E2D\u0E07\u0E27\u0E31\u0E19\u0E40\u0E01\u0E34\u0E14\u0E43\u0E2B\u0E49\u0E40\u0E02\u0E32\u0E43\u0E19\u0E41\u0E1A\u0E1A\u0E17\u0E35\u0E48\u0E40\u0E23\u0E32\u0E16\u0E19\u0E31\u0E14\u0E17\u0E35\u0E48\u0E2A\u0E38\u0E14 \u0E19\u0E31\u0E48\u0E19\u0E04\u0E37\u0E2D\u0E14\u0E49\u0E27\u0E22\u0E27\u0E07\u0E2D\u0E2D\u0E23\u0E4C\u0E40\u0E04\u0E2A\u0E15\u0E23\u0E32\u0E40\u0E15\u0E47\u0E21\u0E27\u0E07</p>
<p class="en">\u0E44\u0E21\u0E48\u0E21\u0E35\u0E27\u0E07\u0E2D\u0E2D\u0E23\u0E4C\u0E40\u0E04\u0E2A\u0E15\u0E23\u0E32\u0E43\u0E14\u0E43\u0E19\u0E1B\u0E23\u0E30\u0E40\u0E17\u0E28\u0E44\u0E17\u0E22\u0E17\u0E35\u0E48\u0E40\u0E02\u0E49\u0E32\u0E16\u0E36\u0E07\u0E14\u0E19\u0E15\u0E23\u0E35\u0E19\u0E35\u0E49\u0E14\u0E49\u0E27\u0E22\u0E2A\u0E32\u0E22\u0E40\u0E25\u0E37\u0E2D\u0E14\u0E2E\u0E2D\u0E25\u0E25\u0E35\u0E27\u0E39\u0E14\u0E40\u0E0A\u0E48\u0E19\u0E40\u0E23\u0E32 \u0E2A\u0E21\u0E40\u0E16\u0E32 \u0E2A\u0E38\u0E08\u0E23\u0E34\u0E15\u0E01\u0E38\u0E25 \u0E1C\u0E39\u0E49\u0E01\u0E48\u0E2D\u0E15\u0E31\u0E49\u0E07\u0E41\u0E25\u0E30\u0E27\u0E32\u0E17\u0E22\u0E01\u0E23\u0E02\u0E2D\u0E07\u0E2A\u0E22\u0E32\u0E21\u0E0B\u0E34\u0E19\u0E42\u0E1F\u0E19\u0E34\u0E40\u0E2D\u0E15\u0E15\u0E49\u0E32 \u0E40\u0E04\u0E22\u0E17\u0E33\u0E07\u0E32\u0E19\u0E43\u0E19\u0E27\u0E07\u0E01\u0E32\u0E23\u0E20\u0E32\u0E1E\u0E22\u0E19\u0E15\u0E23\u0E4C\u0E2D\u0E40\u0E21\u0E23\u0E34\u0E01\u0E31\u0E19\u0E2B\u0E25\u0E32\u0E22\u0E1B\u0E35 \u0E17\u0E31\u0E49\u0E07\u0E43\u0E19\u0E10\u0E32\u0E19\u0E30\u0E19\u0E31\u0E01\u0E40\u0E02\u0E35\u0E22\u0E19\u0E1A\u0E17 \u0E1C\u0E39\u0E49\u0E01\u0E33\u0E01\u0E31\u0E1A \u0E41\u0E25\u0E30\u0E19\u0E31\u0E01\u0E1B\u0E23\u0E30\u0E1E\u0E31\u0E19\u0E18\u0E4C\u0E40\u0E1E\u0E25\u0E07 \u0E23\u0E48\u0E27\u0E21\u0E07\u0E32\u0E19\u0E01\u0E31\u0E1A\u0E1C\u0E39\u0E49\u0E2D\u0E33\u0E19\u0E27\u0E22\u0E01\u0E32\u0E23\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E41\u0E25\u0E30\u0E2A\u0E15\u0E39\u0E14\u0E34\u0E42\u0E2D\u0E0A\u0E37\u0E48\u0E2D\u0E14\u0E31\u0E07\u0E21\u0E32\u0E01\u0E21\u0E32\u0E22 \u0E20\u0E32\u0E22\u0E43\u0E15\u0E49\u0E01\u0E32\u0E23\u0E2D\u0E33\u0E19\u0E27\u0E22\u0E40\u0E1E\u0E25\u0E07\u0E02\u0E2D\u0E07\u0E40\u0E02\u0E32 \u0E27\u0E07\u0E44\u0E14\u0E49\u0E23\u0E31\u0E1A\u0E23\u0E32\u0E07\u0E27\u0E31\u0E25\u0E40\u0E2B\u0E23\u0E35\u0E22\u0E0D\u0E17\u0E2D\u0E07\u0E17\u0E35\u0E48\u0E25\u0E2D\u0E2A\u0E41\u0E2D\u0E19\u0E40\u0E08\u0E25\u0E34\u0E2A \u0E41\u0E25\u0E30\u0E01\u0E25\u0E32\u0E22\u0E40\u0E1B\u0E47\u0E19\u0E1C\u0E39\u0E49\u0E19\u0E33\u0E14\u0E49\u0E32\u0E19\u0E14\u0E19\u0E15\u0E23\u0E35\u0E02\u0E2D\u0E07\u0E08\u0E2D\u0E2B\u0E4C\u0E19 \u0E27\u0E34\u0E25\u0E40\u0E25\u0E35\u0E22\u0E21\u0E2A\u0E4C\u0E43\u0E19\u0E1B\u0E23\u0E30\u0E40\u0E17\u0E28\u0E44\u0E17\u0E22 \u0E2D\u0E35\u0E01\u0E17\u0E31\u0E49\u0E07\u0E22\u0E31\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E27\u0E07\u0E2D\u0E2D\u0E23\u0E4C\u0E40\u0E04\u0E2A\u0E15\u0E23\u0E32\u0E44\u0E17\u0E22\u0E27\u0E07\u0E40\u0E14\u0E35\u0E22\u0E27\u0E17\u0E35\u0E48\u0E40\u0E04\u0E22\u0E1A\u0E23\u0E23\u0E40\u0E25\u0E07\u0E14\u0E19\u0E15\u0E23\u0E35\u0E08\u0E32\u0E01 STAR WARS \u0E17\u0E35\u0E48\u0E04\u0E32\u0E23\u0E4C\u0E40\u0E19\u0E01\u0E35\u0E2E\u0E2D\u0E25\u0E25\u0E4C \u0E19\u0E2D\u0E01\u0E08\u0E32\u0E01\u0E19\u0E35\u0E49 \u0E2A\u0E21\u0E40\u0E16\u0E32\u0E22\u0E31\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E19\u0E31\u0E01\u0E40\u0E02\u0E35\u0E22\u0E19\u0E19\u0E34\u0E22\u0E32\u0E22\u0E27\u0E34\u0E17\u0E22\u0E32\u0E28\u0E32\u0E2A\u0E15\u0E23\u0E4C\u0E17\u0E35\u0E48\u0E44\u0E14\u0E49\u0E23\u0E31\u0E1A\u0E23\u0E32\u0E07\u0E27\u0E31\u0E25 \u0E1C\u0E39\u0E49\u0E23\u0E39\u0E49\u0E14\u0E35\u0E27\u0E48\u0E32\u0E01\u0E32\u0E23\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E42\u0E25\u0E01\u0E19\u0E31\u0E49\u0E19\u0E40\u0E1B\u0E47\u0E19\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E44\u0E23</p>
<p class="en"><b>INFINITE WORLDS \u2013 THE MUSIC OF JOHN WILLIAMS</b> \u0E04\u0E37\u0E2D\u0E04\u0E2D\u0E19\u0E40\u0E2A\u0E34\u0E23\u0E4C\u0E15\u0E40\u0E09\u0E25\u0E34\u0E21\u0E09\u0E25\u0E2D\u0E07\u0E27\u0E31\u0E19\u0E40\u0E01\u0E34\u0E14\u0E04\u0E23\u0E1A 95 \u0E1B\u0E35 \u0E41\u0E14\u0E48\u0E42\u0E25\u0E01\u0E15\u0E48\u0E32\u0E07\u0E46 \u0E17\u0E35\u0E48\u0E40\u0E02\u0E32\u0E40\u0E19\u0E23\u0E21\u0E34\u0E15\u0E02\u0E36\u0E49\u0E19\u0E14\u0E49\u0E27\u0E22\u0E40\u0E2A\u0E35\u0E22\u0E07\u0E14\u0E19\u0E15\u0E23\u0E35 \u0E17\u0E31\u0E49\u0E07\u0E2B\u0E49\u0E2D\u0E07\u0E42\u0E16\u0E07\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E19\u0E15\u0E23\u0E4C\u0E17\u0E35\u0E48\u0E40\u0E27\u0E17\u0E21\u0E19\u0E15\u0E23\u0E4C\u0E21\u0E35\u0E2D\u0E22\u0E39\u0E48\u0E08\u0E23\u0E34\u0E07 \u0E1B\u0E23\u0E32\u0E2A\u0E32\u0E17\u0E43\u0E15\u0E49\u0E41\u0E2A\u0E07\u0E08\u0E31\u0E19\u0E17\u0E23\u0E4C\u0E41\u0E25\u0E30\u0E15\u0E33\u0E19\u0E32\u0E19\u0E43\u0E19\u0E40\u0E07\u0E32\u0E21\u0E37\u0E14 \u0E0A\u0E48\u0E27\u0E07\u0E40\u0E27\u0E25\u0E32\u0E41\u0E2B\u0E48\u0E07\u0E1B\u0E23\u0E30\u0E27\u0E31\u0E15\u0E34\u0E28\u0E32\u0E2A\u0E15\u0E23\u0E4C\u0E17\u0E35\u0E48\u0E22\u0E31\u0E07\u0E04\u0E07\u0E01\u0E49\u0E2D\u0E07\u0E01\u0E31\u0E07\u0E27\u0E32\u0E19\u0E14\u0E49\u0E27\u0E22\u0E04\u0E27\u0E32\u0E21\u0E01\u0E25\u0E49\u0E32\u0E2B\u0E32\u0E0D \u0E41\u0E25\u0E30\u0E17\u0E49\u0E2D\u0E07\u0E1F\u0E49\u0E32\u0E01\u0E27\u0E49\u0E32\u0E07\u0E44\u0E01\u0E25\u0E17\u0E35\u0E48\u0E01\u0E32\u0E23\u0E1C\u0E08\u0E0D\u0E20\u0E31\u0E22\u0E23\u0E2D\u0E2D\u0E22\u0E39\u0E48\u0E17\u0E48\u0E32\u0E21\u0E01\u0E25\u0E32\u0E07\u0E14\u0E27\u0E07\u0E14\u0E32\u0E27 \u0E40\u0E2A\u0E35\u0E22\u0E07\u0E40\u0E04\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E17\u0E2D\u0E07\u0E40\u0E2B\u0E25\u0E37\u0E2D\u0E07\u0E17\u0E35\u0E48\u0E2A\u0E31\u0E48\u0E19\u0E2A\u0E30\u0E40\u0E17\u0E37\u0E2D\u0E19\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E49\u0E2D\u0E07\u0E42\u0E16\u0E07 \u0E40\u0E2A\u0E35\u0E22\u0E07\u0E40\u0E04\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E2A\u0E32\u0E22\u0E17\u0E35\u0E48\u0E22\u0E01\u0E04\u0E38\u0E13\u0E25\u0E2D\u0E22\u0E08\u0E32\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 \u0E41\u0E25\u0E30\u0E17\u0E33\u0E19\u0E2D\u0E07\u0E17\u0E35\u0E48\u0E04\u0E38\u0E13\u0E08\u0E33\u0E44\u0E14\u0E49\u0E02\u0E36\u0E49\u0E19\u0E43\u0E08 \u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14\u0E1A\u0E23\u0E23\u0E40\u0E25\u0E07\u0E2A\u0E14 \u0E43\u0E19\u0E04\u0E48\u0E33\u0E04\u0E37\u0E19\u0E40\u0E14\u0E35\u0E22\u0E27</p>
<p class="en"><b>\u0E1B\u0E23\u0E30\u0E01\u0E27\u0E14\u0E41\u0E15\u0E48\u0E07\u0E01\u0E32\u0E22:</b> \u0E01\u0E49\u0E32\u0E27\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E42\u0E25\u0E01\u0E17\u0E35\u0E48\u0E04\u0E38\u0E13\u0E0A\u0E37\u0E48\u0E19\u0E0A\u0E2D\u0E1A! \u0E41\u0E15\u0E48\u0E07\u0E01\u0E32\u0E22\u0E21\u0E32\u0E40\u0E1B\u0E47\u0E19\u0E2E\u0E35\u0E42\u0E23\u0E48 \u0E1E\u0E48\u0E2D\u0E21\u0E14 \u0E19\u0E31\u0E01\u0E2A\u0E33\u0E23\u0E27\u0E08 \u0E2A\u0E34\u0E48\u0E07\u0E21\u0E35\u0E0A\u0E35\u0E27\u0E34\u0E15\u0E08\u0E32\u0E01\u0E15\u0E48\u0E32\u0E07\u0E14\u0E32\u0E27 \u0E2B\u0E23\u0E37\u0E2D\u0E2D\u0E30\u0E44\u0E23\u0E01\u0E47\u0E44\u0E14\u0E49\u0E17\u0E35\u0E48\u0E08\u0E34\u0E19\u0E15\u0E19\u0E32\u0E01\u0E32\u0E23\u0E02\u0E2D\u0E07\u0E04\u0E38\u0E13\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E2A\u0E23\u0E23\u0E04\u0E4C \u0E21\u0E35\u0E23\u0E32\u0E07\u0E27\u0E31\u0E25\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E0A\u0E38\u0E14\u0E17\u0E35\u0E48\u0E14\u0E35\u0E17\u0E35\u0E48\u0E2A\u0E38\u0E14!</p>
<p class="en">95 \u0E1B\u0E35 \u0E2B\u0E19\u0E36\u0E48\u0E07\u0E27\u0E07\u0E2D\u0E2D\u0E23\u0E4C\u0E40\u0E04\u0E2A\u0E15\u0E23\u0E32 \u0E2D\u0E19\u0E31\u0E19\u0E15\u0E20\u0E1E \u0E2A\u0E38\u0E02\u0E2A\u0E31\u0E19\u0E15\u0E4C\u0E27\u0E31\u0E19\u0E40\u0E01\u0E34\u0E14 \u0E21\u0E32\u0E40\u0E2D\u0E2A\u0E42\u0E15\u0E23</p>
<p>Approx. 2 hours including interval \xB7 \u0E04\u0E27\u0E32\u0E21\u0E22\u0E32\u0E27\u0E1B\u0E23\u0E30\u0E21\u0E32\u0E13 2 \u0E0A\u0E31\u0E48\u0E27\u0E42\u0E21\u0E07 \u0E23\u0E27\u0E21\u0E0A\u0E48\u0E27\u0E07\u0E1E\u0E31\u0E01\u0E04\u0E23\u0E36\u0E48\u0E07</p>
<p><em>All income from this concert goes to the Bangkok Opera Foundation in support of its educational and cultural programmes.</em><br><em>\u0E23\u0E32\u0E22\u0E44\u0E14\u0E49\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14\u0E08\u0E32\u0E01\u0E04\u0E2D\u0E19\u0E40\u0E2A\u0E34\u0E23\u0E4C\u0E15\u0E04\u0E23\u0E31\u0E49\u0E07\u0E19\u0E35\u0E49\u0E21\u0E2D\u0E1A\u0E43\u0E2B\u0E49\u0E41\u0E01\u0E48\u0E21\u0E39\u0E25\u0E19\u0E34\u0E18\u0E34\u0E21\u0E2B\u0E32\u0E2D\u0E38\u0E1B\u0E23\u0E32\u0E01\u0E23\u0E01\u0E23\u0E38\u0E07\u0E40\u0E17\u0E1E \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E2A\u0E19\u0E31\u0E1A\u0E2A\u0E19\u0E38\u0E19\u0E07\u0E32\u0E19\u0E14\u0E49\u0E32\u0E19\u0E01\u0E32\u0E23\u0E28\u0E36\u0E01\u0E29\u0E32\u0E41\u0E25\u0E30\u0E27\u0E31\u0E12\u0E19\u0E18\u0E23\u0E23\u0E21</em></p>
<h4>Contact \xB7 \u0E15\u0E34\u0E14\u0E15\u0E48\u0E2D</h4><p>For enquiries, write to us at <a href="mailto:contact@operasiam.com">contact@operasiam.com</a> \xB7 Instagram <a href="https://instagram.com/opera.siam" target="_blank" rel="noopener">@opera.siam</a> \xB7 <a href="https://www.operasiam.com" target="_blank" rel="noopener">www.operasiam.com</a></p><p class="en">\u0E2A\u0E2D\u0E1A\u0E16\u0E32\u0E21\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E40\u0E15\u0E34\u0E21 <a href="mailto:contact@operasiam.com">contact@operasiam.com</a> \xB7 \u0E15\u0E34\u0E14\u0E15\u0E32\u0E21\u0E40\u0E23\u0E32\u0E17\u0E32\u0E07\u0E2D\u0E34\u0E19\u0E2A\u0E15\u0E32\u0E41\u0E01\u0E23\u0E21 <a href="https://instagram.com/opera.siam" target="_blank" rel="noopener">@opera.siam</a></p></div></details><p class="presby">Presented by the Bangkok Opera Foundation and Siam Sinfonietta \xB7 \u0E19\u0E33\u0E40\u0E2A\u0E19\u0E2D\u0E42\u0E14\u0E22 \u0E21\u0E39\u0E25\u0E19\u0E34\u0E18\u0E34\u0E21\u0E2B\u0E32\u0E2D\u0E38\u0E1B\u0E23\u0E32\u0E01\u0E23\u0E01\u0E23\u0E38\u0E07\u0E40\u0E17\u0E1E \u0E41\u0E25\u0E30\u0E27\u0E07\u0E2A\u0E22\u0E32\u0E21\u0E0B\u0E34\u0E19\u0E42\u0E1F\u0E19\u0E34\u0E40\u0E2D\u0E15\u0E15\u0E49\u0E32</p>
<p class="sub" data-i="sub"></p>
<span class="demo" id="tst" data-i="test" hidden></span>
</header>
<div class="mbar"><button type="button" onclick="location.hash='book'">Book tickets \xB7 \u0E08\u0E2D\u0E07\u0E1A\u0E31\u0E15\u0E23</button></div>
<a class="bk" href="#" onclick="location.hash='';return false">&larr; About the concert \xB7 \u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14\u0E04\u0E2D\u0E19\u0E40\u0E2A\u0E34\u0E23\u0E4C\u0E15</a>
<div id="zp" hidden><div class="step"><b>1</b><span data-i="step1"></span></div><div class="mapcard"><svg id="zmap" viewBox="30 80 690 830" role="img" aria-label="Zones"></svg></div></div>
<div class="prices" id="pr"></div>
<div id="mc"><div class="step"><b>\u2726</b><span data-i="step2"></span></div><div class="zhead" hidden><button id="zb" data-i="back"></button><strong id="zn"></strong></div><div class="adm" id="adm" hidden></div><div class="lvt" id="lvt" role="tablist"></div><div class="mapcard"><div class="zoom"><button id="zin" aria-label="Zoom in">+</button><button id="zout" aria-label="Zoom out">\u2212</button></div><div class="scroller" id="sc"><svg id="map" viewBox="0 184 592 800" role="img" aria-label="Seat map"></svg></div><div class="load" id="ld" data-i="loading"></div></div>
<p class="hint" data-i="zoomhint"></p>
<div class="legend" id="lg"></div>
</div></div>
<div class="bar"><div class="wrap"><div><b id="tot">\u0E3F0</b><small id="sl"></small></div><button class="pri" id="go" disabled data-i="checkout"></button></div></div>
<div class="sheet" id="sh" role="dialog" aria-modal="true"><div class="box" id="bx"></div></div>

<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script>
<script>
{
const T={
th:{sub:'\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 \u0E41\u0E25\u0E49\u0E27\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19\u0E2D\u0E2D\u0E19\u0E44\u0E25\u0E19\u0E4C\u0E14\u0E49\u0E27\u0E22\u0E1A\u0E31\u0E15\u0E23\u0E40\u0E04\u0E23\u0E14\u0E34\u0E15/\u0E40\u0E14\u0E1A\u0E34\u0E15 QR \u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E1E\u0E22\u0E4C \u0E2B\u0E23\u0E37\u0E2D e-Wallet',test:'\u0E42\u0E2B\u0E21\u0E14\u0E17\u0E14\u0E2A\u0E2D\u0E1A',loading:'\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14\u0E1C\u0E31\u0E07\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u2026',checkout:'\u0E44\u0E1B\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19',none:'\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 (\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14 {n} \u0E17\u0E35\u0E48)',
sel:'\u0E17\u0E35\u0E48\u0E04\u0E38\u0E13\u0E40\u0E25\u0E37\u0E2D\u0E01',held:'\u0E23\u0E2D\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19',sold:'\u0E02\u0E32\u0E22\u0E41\u0E25\u0E49\u0E27',stage:'\u0E40\u0E27\u0E17\u0E35',entry:'',blk:'\u0E44\u0E21\u0E48\u0E40\u0E1B\u0E34\u0E14\u0E02\u0E32\u0E22',
buyer:'\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E1C\u0E39\u0E49\u0E0B\u0E37\u0E49\u0E2D',total:'\u0E23\u0E27\u0E21',name:'\u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25',email:'\u0E2D\u0E35\u0E40\u0E21\u0E25 (\u0E43\u0E0A\u0E49\u0E23\u0E31\u0E1A\u0E1A\u0E31\u0E15\u0E23\u0E41\u0E25\u0E30\u0E43\u0E1A\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E20\u0E32\u0E29\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E22\u0E48\u0E2D)',email2:'\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07',phone:'\u0E40\u0E1A\u0E2D\u0E23\u0E4C\u0E42\u0E17\u0E23',
full:'\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E43\u0E1A\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E20\u0E32\u0E29\u0E35\u0E40\u0E15\u0E47\u0E21\u0E23\u0E39\u0E1B (\u0E43\u0E19\u0E19\u0E32\u0E21\u0E1A\u0E23\u0E34\u0E29\u0E31\u0E17)',fullinfo:'\u0E0A\u0E37\u0E48\u0E2D\u0E1A\u0E23\u0E34\u0E29\u0E31\u0E17 \u0E17\u0E35\u0E48\u0E2D\u0E22\u0E39\u0E48 \u0E41\u0E25\u0E30\u0E40\u0E25\u0E02\u0E1C\u0E39\u0E49\u0E40\u0E2A\u0E35\u0E22\u0E20\u0E32\u0E29\u0E35',cancel:'\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01',makeqr:'\u0E44\u0E1B\u0E2B\u0E19\u0E49\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19',
fill:'\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E0A\u0E37\u0E48\u0E2D \u0E2D\u0E35\u0E40\u0E21\u0E25 \u0E41\u0E25\u0E30\u0E40\u0E1A\u0E2D\u0E23\u0E4C\u0E42\u0E17\u0E23\u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A',mismatch:'\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E2A\u0E2D\u0E07\u0E0A\u0E48\u0E2D\u0E07\u0E44\u0E21\u0E48\u0E15\u0E23\u0E07\u0E01\u0E31\u0E19',locking:'\u0E01\u0E33\u0E25\u0E31\u0E07\u0E25\u0E47\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u2026',lockfail:'\u0E25\u0E47\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08',
scan:'\u0E2A\u0E41\u0E01\u0E19\u0E08\u0E48\u0E32\u0E22\u0E14\u0E49\u0E27\u0E22\u0E41\u0E2D\u0E1B\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23',order:'\u0E04\u0E33\u0E2A\u0E31\u0E48\u0E07\u0E0B\u0E37\u0E49\u0E2D',seats:'\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07',only:'\u0E22\u0E2D\u0E14\u0E19\u0E35\u0E49\u0E43\u0E0A\u0E49\u0E01\u0E31\u0E1A\u0E01\u0E32\u0E23\u0E08\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E04\u0E38\u0E13\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E2A\u0E41\u0E01\u0E19 QR \u0E44\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E22\u0E2D\u0E14\u0E40\u0E2D\u0E07',held2:'\u0E40\u0E27\u0E25\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E17\u0E35\u0E48\u0E40\u0E2B\u0E25\u0E37\u0E2D',min:'\u0E19\u0E32\u0E17\u0E35',
price:'\u0E23\u0E32\u0E04\u0E32\u0E1A\u0E31\u0E15\u0E23',disc:'Payment Gateway Discount',cancelbk:'\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E08\u0E2D\u0E07',paid:'\u0E09\u0E31\u0E19\u0E42\u0E2D\u0E19\u0E41\u0E25\u0E49\u0E27',qrfail:'\u0E42\u0E2B\u0E25\u0E14 QR \u0E44\u0E21\u0E48\u0E44\u0E14\u0E49 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E35\u0E40\u0E1F\u0E23\u0E0A',
got:'\u0E44\u0E14\u0E49\u0E23\u0E31\u0E1A\u0E41\u0E08\u0E49\u0E07\u0E01\u0E32\u0E23\u0E42\u0E2D\u0E19\u0E41\u0E25\u0E49\u0E27',gotmsg:'\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E08\u0E30\u0E15\u0E23\u0E27\u0E08\u0E22\u0E2D\u0E14 {a} \u0E01\u0E31\u0E1A\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23 \u0E41\u0E25\u0E49\u0E27\u0E2A\u0E48\u0E07\u0E1A\u0E31\u0E15\u0E23\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E43\u0E1A\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E20\u0E32\u0E29\u0E35\u0E44\u0E1B\u0E17\u0E35\u0E48 {e} \u0E20\u0E32\u0E22\u0E43\u0E19 30 \u0E19\u0E32\u0E17\u0E35',keep:'\u0E40\u0E01\u0E47\u0E1A\u0E40\u0E25\u0E02\u0E04\u0E33\u0E2A\u0E31\u0E48\u0E07\u0E0B\u0E37\u0E49\u0E2D {o} \u0E44\u0E27\u0E49\u0E43\u0E0A\u0E49\u0E2D\u0E49\u0E32\u0E07\u0E2D\u0E34\u0E07',ok:'\u0E15\u0E01\u0E25\u0E07',
sendfail:'\u0E2A\u0E48\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 \u0E25\u0E2D\u0E07\u0E01\u0E14\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07',expired:'\u0E2B\u0E21\u0E14\u0E40\u0E27\u0E25\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19',expmsg:'\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E16\u0E39\u0E01\u0E1B\u0E25\u0E48\u0E2D\u0E22\u0E04\u0E37\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E16\u0E49\u0E32\u0E42\u0E2D\u0E19\u0E40\u0E07\u0E34\u0E19\u0E44\u0E1B\u0E41\u0E25\u0E49\u0E27 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E15\u0E34\u0E14\u0E15\u0E48\u0E2D\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E25\u0E02\u0E04\u0E33\u0E2A\u0E31\u0E48\u0E07\u0E0B\u0E37\u0E49\u0E2D {o}',
mapfail:'\u0E42\u0E2B\u0E25\u0E14\u0E1C\u0E31\u0E07\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E35\u0E40\u0E1F\u0E23\u0E0A\u0E2B\u0E19\u0E49\u0E32',step1:'\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E42\u0E0B\u0E19',step2:'\u0E41\u0E15\u0E30\u0E42\u0E0B\u0E19\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23 \u0E41\u0E25\u0E49\u0E27\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07',back:'\u2190 \u0E40\u0E25\u0E37\u0E2D\u0E01\u0E42\u0E0B\u0E19\u0E2D\u0E37\u0E48\u0E19',paymethod:'\u0E27\u0E34\u0E18\u0E35\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19',pmqr:'\u0E2A\u0E41\u0E01\u0E19\u0E08\u0E48\u0E32\u0E22\u0E14\u0E49\u0E27\u0E22\u0E41\u0E2D\u0E1B\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23\u0E44\u0E2B\u0E19\u0E01\u0E47\u0E44\u0E14\u0E49',soon:'\u0E0A\u0E48\u0E2D\u0E07\u0E17\u0E32\u0E07\u0E2D\u0E37\u0E48\u0E19\u0E08\u0E30\u0E40\u0E1B\u0E34\u0E14\u0E43\u0E2B\u0E49\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23\u0E40\u0E23\u0E47\u0E27 \u0E46 \u0E19\u0E35\u0E49',left:'\u0E40\u0E2B\u0E25\u0E37\u0E2D {n} \u0E17\u0E35\u0E48',tapzone:'\u0E41\u0E15\u0E30\u0E42\u0E0B\u0E19\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23',zoomhint:'\u0E01\u0E14\u0E1B\u0E38\u0E48\u0E21 + \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E02\u0E22\u0E32\u0E22\u0E1C\u0E31\u0E07\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 \u0E41\u0E25\u0E49\u0E27\u0E43\u0E0A\u0E49\u0E19\u0E34\u0E49\u0E27\u0E40\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E14\u0E39\u0E44\u0E14\u0E49 \xB7 \u0E01\u0E14 \u2212 \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E22\u0E48\u0E2D',cfgfail:'\u0E42\u0E2B\u0E25\u0E14\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E35\u0E40\u0E1F\u0E23\u0E0A\u0E2B\u0E19\u0E49\u0E32',code:'\u0E42\u0E04\u0E49\u0E14\u0E2A\u0E48\u0E27\u0E19\u0E25\u0E14 (\u0E16\u0E49\u0E32\u0E21\u0E35)',apply:'\u0E43\u0E0A\u0E49\u0E42\u0E04\u0E49\u0E14',codeok:'\u0E43\u0E0A\u0E49\u0E42\u0E04\u0E49\u0E14 {c} \u0E41\u0E25\u0E49\u0E27 \u0E25\u0E14 {p}% (\u2212\u0E3F{d})',codedisc:'\u0E2A\u0E48\u0E27\u0E19\u0E25\u0E14\u0E42\u0E04\u0E49\u0E14 {c}'},
en:{sub:'Choose your seats, then pay online by credit/debit card, Thai QR PromptPay or e-Wallet',test:'Test mode',loading:'Loading seat map\u2026',checkout:'Checkout',none:'No seats selected (max {n})',
sel:'Your selection',held:'On Hold',sold:'Sold',stage:'STAGE',entry:'',blk:'Not for sale',
buyer:'Your details',total:'Total',name:'Full name',email:'Email (for your tickets and abbreviated tax invoice)',email2:'Confirm email',phone:'Phone',
full:'I need a full tax invoice (company name)',fullinfo:'Company name, address and tax ID',cancel:'Cancel',makeqr:'Continue to payment',
fill:'Please enter your name, email and phone',mismatch:'The two emails do not match',locking:'Holding your seats\u2026',lockfail:'Could not hold the seats',
scan:'Scan to pay with your banking app',order:'Order',seats:'seat(s)',only:'This amount is unique to your booking. Please scan the QR instead of typing the amount.',held2:'Time left',min:'min',
price:'Ticket price',disc:'Payment Gateway Discount',cancelbk:'Cancel booking',paid:'I have paid',qrfail:'QR failed to load, please refresh',
got:'Payment notice received',gotmsg:'Our staff will check {a} against our bank account and email your tickets and tax invoice to {e} within 30 minutes.',keep:'Please keep your order number {o} for reference.',ok:'OK',
sendfail:'Could not send, please try again',expired:'Payment time expired',expmsg:'Your seats have been released. If you already paid, please contact us with order number {o}.',
mapfail:'Could not load the seat map, please refresh',step1:'Choose a zone',step2:'Tap a zone, then pick your seats',back:'\u2190 Other zones',paymethod:'Payment method',pmqr:'Scan with any Thai banking app',soon:'More payment options coming soon',left:'{n} seats left',tapzone:'Tap a zone',zoomhint:'Tap + to enlarge the seat map, then swipe to look around \xB7 Tap \u2212 to zoom out',cfgfail:'Could not load, please refresh',code:'Discount code (optional)',apply:'Apply',codeok:'Code {c} applied: {p}% off (\u2212\u0E3F{d})',codedisc:'Code {c}'}};
const t=(k,p)=>{const f=l=>{let s=T[l][k]||k;if(p)for(const x in p)s=s.split('{'+x+'}').join(p[x]);return s};const a=f('en'),b=f('th');return a===b?a:a+((a+b).length>40?'\\n':' / ')+b};
/* =====================================================================
   INFINITE WORLDS (JOHN WILLIAMS) \xB7 \u0E23\u0E32\u0E04\u0E32 \u0E42\u0E0B\u0E19 \u0E41\u0E25\u0E30\u0E2A\u0E48\u0E27\u0E19\u0E25\u0E14 (\u0E23\u0E32\u0E04\u0E32\u0E17\u0E35\u0E48\u0E04\u0E38\u0E13\u0E19\u0E32\u0E16\u0E40\u0E25\u0E37\u0E2D\u0E01 19 \u0E18.\u0E04. 2026) \xB7 \u0E41\u0E01\u0E49\u0E15\u0E23\u0E07\u0E19\u0E35\u0E49\u0E17\u0E35\u0E48\u0E40\u0E14\u0E35\u0E22\u0E27
   - ZONES: \u0E0A\u0E37\u0E48\u0E2D\u0E42\u0E0B\u0E19\u0E41\u0E25\u0E30\u0E23\u0E32\u0E04\u0E32\u0E1B\u0E01\u0E15\u0E34 (\u0E1A\u0E32\u0E17) \xB7 id \u0E15\u0E49\u0E2D\u0E07\u0E15\u0E23\u0E07\u0E01\u0E31\u0E1A\u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23\u0E43\u0E19\u0E1C\u0E31\u0E07 LAYOUT \u0E14\u0E49\u0E32\u0E19\u0E25\u0E48\u0E32\u0E07
   - EARLY: \u0E2A\u0E48\u0E27\u0E19\u0E25\u0E14 Early Bird \u0E40\u0E1B\u0E47\u0E19 % \u0E17\u0E38\u0E01\u0E42\u0E0B\u0E19 (0 = \u0E44\u0E21\u0E48\u0E21\u0E35) \u0E23\u0E32\u0E04\u0E32\u0E1B\u0E31\u0E14\u0E40\u0E1B\u0E47\u0E19\u0E2B\u0E25\u0E31\u0E01\u0E2A\u0E34\u0E1A
   - GROUP: \u0E2A\u0E48\u0E27\u0E19\u0E25\u0E14\u0E15\u0E32\u0E21\u0E08\u0E33\u0E19\u0E27\u0E19\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E43\u0E19\u0E01\u0E32\u0E23\u0E08\u0E2D\u0E07\u0E04\u0E23\u0E31\u0E49\u0E07\u0E40\u0E14\u0E35\u0E22\u0E27 [\u0E08\u0E33\u0E19\u0E27\u0E19\u0E02\u0E31\u0E49\u0E19\u0E15\u0E48\u0E33, %] \u0E40\u0E23\u0E35\u0E22\u0E07\u0E08\u0E32\u0E01\u0E21\u0E32\u0E01\u0E44\u0E1B\u0E19\u0E49\u0E2D\u0E22 ([] = \u0E44\u0E21\u0E48\u0E21\u0E35)
   \u0E43\u0E0A\u0E49\u0E15\u0E2D\u0E19\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E15\u0E48\u0E2D\u0E2B\u0E25\u0E31\u0E07\u0E1A\u0E49\u0E32\u0E19 (API \u0E27\u0E48\u0E32\u0E07) \xB7 \u0E40\u0E21\u0E37\u0E48\u0E2D\u0E15\u0E48\u0E2D\u0E41\u0E25\u0E49\u0E27 \u0E23\u0E32\u0E04\u0E32\u0E08\u0E23\u0E34\u0E07\u0E21\u0E32\u0E08\u0E32\u0E01 getConfig \u0E02\u0E2D\u0E07 Apps Script
   ===================================================================== */
const ZONES={
  V:{name:'Super VIP',full:4900,color:'#c9a227'},
  P:{name:'Premium',  full:2900,color:'#e0514a'},
  G:{name:'Gold',     full:1900,color:'#ef9a1a'},
  S:{name:'Silver',   full:1500,color:'#3a97de'},
  T:{name:'Standard', full:900, color:'#2fb56a'}};
const EARLY=0;                  // Early Bird % \u0E17\u0E38\u0E01\u0E42\u0E0B\u0E19 \xB7 0 = \u0E1B\u0E34\u0E14 (\u0E1B\u0E49\u0E32\u0E22\u0E42\u0E0B\u0E19\u0E42\u0E0A\u0E27\u0E4C\u0E23\u0E32\u0E04\u0E32\u0E40\u0E15\u0E47\u0E21) \xB7 \u0E40\u0E1B\u0E34\u0E14\u0E40\u0E0A\u0E48\u0E19 20 = \u0E23\u0E32\u0E04\u0E32\u0E40\u0E15\u0E47\u0E21\u0E02\u0E35\u0E14\u0E06\u0E48\u0E32 + \u0E1A\u0E23\u0E23\u0E17\u0E31\u0E14\u0E23\u0E32\u0E04\u0E32 Early Bird
const EARLY_UNTIL='';           // \u0E27\u0E31\u0E19\u0E2B\u0E21\u0E14 Early Bird \u0E40\u0E0A\u0E48\u0E19 '2027-01-31T23:59:59+07:00' \xB7 \u0E40\u0E25\u0E22\u0E27\u0E31\u0E19\u0E19\u0E35\u0E49\u0E41\u0E25\u0E49\u0E27\u0E01\u0E25\u0E31\u0E1A\u0E40\u0E1B\u0E47\u0E19\u0E23\u0E32\u0E04\u0E32\u0E40\u0E15\u0E47\u0E21\u0E40\u0E2D\u0E07 \xB7 '' = \u0E44\u0E21\u0E48\u0E01\u0E33\u0E2B\u0E19\u0E14
const GROUP=[[5,30],[4,25]];     // Family 5 \u0E17\u0E35\u0E48\u0E02\u0E36\u0E49\u0E19\u0E44\u0E1B 30% \xB7 Family 4 \u0E17\u0E35\u0E48 25% (\u0E23\u0E48\u0E32\u0E07)
const MAXSEATS=10;               // \u0E08\u0E2D\u0E07\u0E44\u0E14\u0E49\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14\u0E15\u0E48\u0E2D\u0E04\u0E23\u0E31\u0E49\u0E07

/* \u0E1C\u0E31\u0E07\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 TCC Main Hall (\u0E42\u0E0B\u0E19\u0E15\u0E32\u0E21\u0E1C\u0E31\u0E07\u0E14\u0E33 John Williams 21 \u0E21\u0E35.\u0E04. 2026 \u0E17\u0E35\u0E48\u0E04\u0E38\u0E13\u0E19\u0E32\u0E16\u0E2A\u0E48\u0E07\u0E21\u0E32 27 \u0E1E.\u0E22. 2026) \xB7 \u0E02\u0E32\u0E22\u0E44\u0E14\u0E49 1,612 \u0E17\u0E35\u0E48: \u0E0A\u0E31\u0E49\u0E19 1 = 1,092 \xB7 \u0E0A\u0E31\u0E49\u0E19 2 = 198 \xB7 \u0E0A\u0E31\u0E49\u0E19 3 = 322
   \u0E41\u0E15\u0E48\u0E25\u0E30\u0E41\u0E16\u0E27: [\u0E41\u0E16\u0E27, \u0E41\u0E1A\u0E1A, [[\u0E1D\u0E31\u0E48\u0E07 L/C/R, \u0E40\u0E25\u0E02\u0E41\u0E23\u0E01, \u0E40\u0E25\u0E02\u0E2A\u0E38\u0E14\u0E17\u0E49\u0E32\u0E22, \u0E42\u0E0B\u0E19], ...]] \xB7 \u0E42\u0E0B\u0E19 X = \u0E44\u0E21\u0E48\u0E40\u0E1B\u0E34\u0E14\u0E02\u0E32\u0E22 (\u0E01\u0E31\u0E19\u0E44\u0E27\u0E49)
   \u0E41\u0E1A\u0E1A u = \u0E0A\u0E31\u0E49\u0E19 1 \u0E41\u0E16\u0E27 A\u2013N, l = \u0E0A\u0E31\u0E49\u0E19 1 \u0E41\u0E16\u0E27 O\u2013Z, s = AA/AB, b = \u0E0A\u0E31\u0E49\u0E19 2\u20133 (\u0E01\u0E33\u0E2B\u0E19\u0E14\u0E15\u0E33\u0E41\u0E2B\u0E19\u0E48\u0E07\u0E04\u0E2D\u0E25\u0E31\u0E21\u0E19\u0E4C\u0E43\u0E19\u0E1C\u0E31\u0E07) */
const COLS={
  u:{L:n=>n, C:n=>n-19, R:n=>n-34},
  l:{L:n=>n<=7?n-1:n, C:n=>n-19, R:n=>n<=44?n-34:n-33},
  s:{L:n=>n-1, C:n=>n-20, R:n=>n-35},
  b:{L:n=>n<=7?n-1:n, C:n=>n-19, R:n=>n<=45?n-35:n-34}};
const LAYOUT=[
 {z:1,name:'Level 1',th:'\u0E0A\u0E31\u0E49\u0E19 1',w:{L:19,C:15,R:19},aisle:'M',rows:[
  ["A","u",[["L",13,18,"G"],["C",19,33,"P"],["R",34,39,"G"]]],
  ["B","u",[["L",12,18,"G"],["C",19,33,"P"],["R",34,40,"G"]]],
  ["C","u",[["L",11,18,"G"],["C",19,33,"G"],["R",34,41,"G"]]],
  ["D","u",[["L",10,18,"G"],["C",19,33,"G"],["R",34,42,"G"]]],
  ["E","u",[["L",9,18,"S"],["C",19,33,"G"],["R",34,43,"S"]]],
  ["F","u",[["L",8,18,"S"],["C",19,33,"G"],["R",34,44,"S"]]],
  ["G","u",[["L",7,18,"S"],["C",19,33,"G"],["R",34,45,"S"]]],
  ["H","u",[["L",6,18,"S"],["C",19,33,"G"],["R",34,46,"S"]]],
  ["I","u",[["L",5,18,"S"],["C",19,33,"G"],["R",34,47,"S"]]],
  ["J","u",[["L",4,18,"S"],["C",19,33,"G"],["R",34,48,"S"]]],
  ["K","u",[["L",4,18,"S"],["C",19,33,"P"],["R",34,48,"S"]]],
  ["L","u",[["L",3,18,"S"],["C",19,33,"P"],["R",34,49,"S"]]],
  ["M","u",[["L",2,18,"S"],["C",19,33,"P"],["R",34,50,"S"]]],
  ["N","u",[["L",2,18,"X"],["C",19,33,"V"],["R",34,50,"X"]]],
  ["O","l",[["L",4,7,"T"],["L",8,18,"G"],["C",19,33,"V"],["R",34,44,"G"],["R",45,48,"T"]]],
  ["P","l",[["L",4,7,"T"],["L",8,18,"G"],["C",19,33,"V"],["R",34,44,"G"],["R",45,48,"T"]]],
  ["Q","l",[["L",4,7,"T"],["L",8,18,"G"],["C",19,33,"G"],["R",34,44,"G"],["R",45,48,"T"]]],
  ["R","l",[["L",3,7,"T"],["L",8,18,"G"],["C",19,33,"G"],["R",34,44,"G"],["R",45,49,"T"]]],
  ["S","l",[["L",3,7,"T"],["L",8,18,"S"],["C",19,33,"G"],["R",34,44,"S"],["R",45,49,"T"]]],
  ["T","l",[["L",3,7,"T"],["L",8,18,"S"],["C",19,33,"S"],["R",34,44,"S"],["R",45,49,"T"]]],
  ["U","l",[["L",3,7,"T"],["L",8,18,"T"],["C",19,33,"T"],["R",34,44,"T"],["R",45,49,"T"]]],
  ["V","l",[["L",2,7,"T"],["L",8,18,"T"],["C",19,33,"T"],["R",34,44,"T"],["R",45,50,"T"]]],
  ["W","l",[["L",1,7,"T"],["L",8,18,"T"],["C",19,33,"T"],["R",34,44,"T"],["R",45,51,"T"]]],
  ["X","l",[["L",1,7,"T"],["L",8,18,"T"],["C",19,33,"T"],["R",34,44,"T"],["R",45,51,"T"]]],
  ["Y","l",[["L",1,7,"T"],["L",8,18,"T"],["C",19,33,"T"],["R",34,44,"T"],["R",45,51,"T"]]],
  ["Z","l",[["L",1,7,"T"],["L",8,18,"T"],["C",19,33,"T"],["R",34,44,"T"],["R",45,51,"T"]]],
  ["AA","s",[["L",1,19,"X"],["C",20,34,"X"],["R",35,53,"X"]]],
  ["AB","s",[["L",1,19,"X"],["C",20,34,"X"],["R",35,53,"X"]]]]},
 {z:2,name:'Level 2',th:'\u0E0A\u0E31\u0E49\u0E19 2',w:{L:19,C:16,R:19},rows:[
  ["VIP","b",[["L",1,7,"G"],["L",8,18,"G"],["R",35,45,"X"],["R",46,52,"X"]]],
  ["AC","b",[["L",1,7,"G"],["L",8,18,"G"],["R",35,45,"X"],["R",46,52,"X"]]],
  ["AD","b",[["L",1,7,"T"],["L",8,9,"T"],["L",14,18,"T"],["C",19,34,"G"],["R",35,39,"T"],["R",44,45,"T"],["R",46,52,"T"]]],
  ["AE","b",[["L",1,7,"T"],["L",8,9,"T"],["L",14,18,"T"],["C",19,34,"G"],["R",35,39,"T"],["R",44,45,"T"],["R",46,52,"T"]]],
  ["AF","b",[["L",1,7,"T"],["L",8,9,"T"],["L",14,18,"T"],["C",19,34,"G"],["R",35,39,"T"],["R",44,45,"T"],["R",46,52,"T"]]],
  ["AG","b",[["L",1,7,"T"],["L",11,18,"T"],["R",35,42,"T"],["R",46,52,"T"]]]]},
 {z:3,name:'Level 3',th:'\u0E0A\u0E31\u0E49\u0E19 3',w:{L:19,C:16,R:19},rows:[
  ["AH","b",[["L",2,4,"T"],["R",49,51,"T"]]],
  ["AI","b",[["L",2,7,"T"],["L",8,12,"T"],["R",41,45,"T"],["R",46,51,"T"]]],
  ["AJ","b",[["L",2,7,"T"],["L",8,18,"T"],["C",19,34,"T"],["R",35,45,"T"],["R",46,51,"T"]]],
  ["AK","b",[["L",8,18,"T"],["C",19,34,"T"],["R",35,45,"T"]]],
  ["AL","b",[["L",4,7,"T"],["L",8,18,"T"],["C",19,34,"T"],["R",35,45,"T"],["R",46,49,"T"]]],
  ["AM","b",[["L",4,7,"T"],["L",8,18,"T"],["C",19,34,"T"],["R",35,45,"T"],["R",46,49,"T"]]],
  ["AN","b",[["L",4,7,"T"],["L",8,18,"T"],["C",19,34,"T"],["R",35,45,"T"],["R",46,49,"T"]]],
  ["AO","b",[["L",4,7,"T"],["R",46,49,"T"]]],
  ["AP","b",[["L",17,18,"T"],["C",19,34,"T"],["R",35,36,"T"]]],
  ["AQ","b",[["L",17,18,"T"],["C",19,34,"T"],["R",35,36,"T"]]],
  ["AR","b",[["L",17,18,"T"],["C",19,34,"T"],["R",35,36,"T"]]]]}];
/* ===================================================================== */

const ZORD=Object.keys(ZONES);
const COL=Object.fromEntries(ZORD.map(k=>[k,ZONES[k].color]));
const rnd10=v=>Math.round(v/10)*10;
const EBON=EARLY>0&&!(EARLY_UNTIL&&Date.now()>Date.parse(EARLY_UNTIL)),EBP=EBON?EARLY:0;
const DRAFT={max:MAXSEATS,bulk:GROUP,early:EBON,zones:Object.fromEntries(ZORD.map(k=>[k,{name:ZONES[k].name,full:ZONES[k].full,price:rnd10(ZONES[k].full*(1-EBP/100))}]))};
const PREVIEW=/[?&]preview\\b/.test(location.search);
const showP=()=>!!CF&&(!CF.closed||PREVIEW);
let CF=null,sel=[],cur=null,timer=null,view=null,CODE=null,ADM=null;const seats={};
// \u0E1C\u0E31\u0E07\u0E27\u0E32\u0E14\u0E08\u0E32\u0E01 LAYOUT \u0E43\u0E2B\u0E49\u0E41\u0E16\u0E27\u0E42\u0E04\u0E49\u0E07\u0E15\u0E32\u0E21\u0E1C\u0E31\u0E07\u0E08\u0E23\u0E34\u0E07\u0E2B\u0E2D\u0E1B\u0E23\u0E30\u0E0A\u0E38\u0E21\u0E43\u0E2B\u0E0D\u0E48 TCC \xB7 id \u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 = \u0E0A\u0E31\u0E49\u0E19+\u0E41\u0E16\u0E27+\u0E40\u0E25\u0E02 \u0E40\u0E0A\u0E48\u0E19 1A13, 2VIP5, 3AJ20
// ARC: \u0E41\u0E15\u0E48\u0E25\u0E30\u0E0A\u0E31\u0E49\u0E19\u0E21\u0E35\u0E08\u0E38\u0E14\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E01\u0E25\u0E32\u0E07\u0E42\u0E04\u0E49\u0E07\u0E02\u0E2D\u0E07\u0E15\u0E31\u0E27\u0E40\u0E2D\u0E07 r0 = \u0E23\u0E31\u0E28\u0E21\u0E35\u0E41\u0E16\u0E27\u0E41\u0E23\u0E01 (\u0E22\u0E34\u0E48\u0E07\u0E21\u0E32\u0E01\u0E22\u0E34\u0E48\u0E07\u0E42\u0E04\u0E49\u0E07\u0E19\u0E49\u0E2D\u0E22)
const RN={},VB={},SP=15,RH=18,GAP=1.6,CX=520;
const ARC={1:{r0:430,aisleGap:30},2:{r0:1000},3:{r0:1100}};
let MAPBG='',MY=0;
(()=>{let g='',Y=0;const f=v=>v.toFixed(1),bx=[];
function build(lv,top){const A=ARC[lv.z],W=lv.w,tot=(W.L+W.C+W.R+2*GAP)*SP,off={L:0,C:(W.L+GAP)*SP,R:(W.L+W.C+2*GAP)*SP},cy=top-A.r0,S=[];
  let R=A.r0,rows='',minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9;
  const pos=(xo,r)=>{const th=xo/r;return [CX+r*Math.sin(th),cy+r*Math.cos(th),-th*180/Math.PI]};
  lv.rows.forEach(([row,sty,segs])=>{let lo=1e9,hi=-1e9;
    segs.forEach(([b,a,e,tier])=>{for(let n=a;n<=e;n++){const xo=off[b]+COLS[sty][b](n)*SP+SP/2-tot/2;lo=Math.min(lo,xo);hi=Math.max(hi,xo);const [x,y,ang]=pos(xo,R);
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
      if(tier==='X'){rows+='<rect class="blk" x="-5.5" y="-5.5" width="11" height="11" rx="2" transform="translate('+f(x)+' '+f(y)+') rotate('+f(ang)+')"/>';continue}
      S.push({id:lv.z+row+n,z:lv.z,r:row,n,x,y,a:+ang.toFixed(1),p:tier,st:0,R,xo,cy})}});
    [lo-SP*1.3,hi+SP*1.3].forEach(xo=>{const [x,y,ang]=pos(xo,R);rows+='<text class="rl" data-r="'+lv.z+row+'" text-anchor="middle" transform="translate('+f(x)+' '+f(y+3.5)+') rotate('+f(ang)+')">'+row+'</text>'});
    R+=RH;if(lv.aisle===row){const [x,y]=pos(0,R+A.aisleGap/2-RH/2);rows+='<text class="rl" x="'+f(x)+'" y="'+f(y+3)+'" text-anchor="middle" font-size="9" letter-spacing="3">AISLE \xB7 \u0E17\u0E32\u0E07\u0E40\u0E14\u0E34\u0E19</text>';R+=A.aisleGap}});
  return {rows,S,minX,maxX,minY,maxY}}
const ST=150;g+='<path d="M'+f(CX-330)+' 40 H'+f(CX+330)+' L'+f(CX+250)+' '+(ST-40)+' Q'+CX+' '+(ST+10)+' '+f(CX-250)+' '+(ST-40)+'Z" fill="#ffd60a"/><text x="'+CX+'" y="'+(ST-62)+'" text-anchor="middle" font-size="24" font-weight="800" letter-spacing="8" fill="#000">STAGE \xB7 \u0E40\u0E27\u0E17\u0E35</text>';
Y=ST;
LAYOUT.forEach((lv,i)=>{RN[lv.z]=lv.name;let top=Y+60,r=build(lv,top);top+=Math.max(0,top-r.minY)-(i?0:40);r=build(lv,top);
  r.S.forEach(s=>seats[s.id]=s);
  const bx0=r.minX-36,by0=Math.min(r.minY,top-28)-30,bw=r.maxX-r.minX+72,bh=r.maxY+26-by0;
  g+='<rect class="lvb" x="'+f(bx0)+'" y="'+f(by0)+'" width="'+f(bw)+'" height="'+f(bh)+'" rx="18"/><text class="lvn" x="'+CX+'" y="'+f(top-22)+'" text-anchor="middle">'+lv.name.toUpperCase()+' \xB7 '+lv.th+'</text>'+r.rows;
  VB[lv.z]=f(bx0-10)+' '+f(by0-10)+' '+f(bw+20)+' '+f(bh+20);bx.push([bx0,bw]);Y=by0+bh});
const X0=Math.min(...bx.map(b=>b[0]))-10,X1=Math.max(...bx.map(b=>b[0]+b[1]))+10;MY=Y;VB[0]=f(X0)+' 30 '+f(X1-X0)+' '+f(Y+10-30);
MAPBG=g+'<text id="entry" x="-999" y="-999"></text>'})();

const $=id=>document.getElementById(id);
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lab=s=>RN[s.z]+' '+s.r+s.n;
const fmt=v=>Number(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const amtH=v=>{const[b,c]=fmt(v).split('.');return b+'.<em>'+c+'</em>'};
const SRC=(()=>{try{const u=new URLSearchParams(location.search);let v=(u.get('src')||u.get('ref')||'').toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,20);if(v){localStorage.setItem('src',JSON.stringify({s:v,t:Date.now()}))}else{const o=JSON.parse(localStorage.getItem('src')||'null');if(o&&Date.now()-o.t<30*864e5)v=o.s}return v}catch(e){return ''}})();
const base=ids=>ids.reduce((tt,i)=>tt+CF.zones[seats[i].p].price,0);
const BK=()=>(CF&&CF.bulk)||[[8,20],[4,15]];
const bulkP=n=>{for(const b of BK())if(n>=b[0])return b[1];return 0};
const bulkNext=n=>{let nx=null;for(const b of BK())if(n<b[0])nx=b;return nx};
const bulkMsg=n=>{const p=bulkP(n),nx=bulkNext(n);let m=p?'\u2713 \u0E2A\u0E48\u0E27\u0E19\u0E25\u0E14\u0E01\u0E25\u0E38\u0E48\u0E21 / Group '+p+'% \u0E17\u0E38\u0E01\u0E43\u0E1A / '+p+'% off all seats':'';if(nx&&n>0&&nx[0]-n<=(nx[0]>=8?2:1)){const k=nx[0]-n;m+=(m?'<br>':'')+'\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E2D\u0E35\u0E01 '+k+' \u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 \u0E25\u0E14 '+nx[1]+'% \u0E17\u0E38\u0E01\u0E43\u0E1A / +'+k+' seat'+(k>1?'s':'')+' = '+nx[1]+'% off'}return m};
/* \u0E43\u0E2A\u0E48 URL /exec \u0E02\u0E2D\u0E07 Apps Script \u0E23\u0E30\u0E1A\u0E1A\u0E08\u0E2D\u0E07\u0E02\u0E2D\u0E07 Infinite Worlds (John Williams) \u0E15\u0E23\u0E07\u0E19\u0E35\u0E49\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E1B\u0E34\u0E14\u0E02\u0E32\u0E22 \xB7 \u0E27\u0E48\u0E32\u0E07\u0E44\u0E27\u0E49 = \u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E40\u0E1B\u0E34\u0E14\u0E02\u0E32\u0E22 (\u0E14\u0E39\u0E1C\u0E31\u0E07\u0E44\u0E14\u0E49 \u0E08\u0E2D\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49) */
const API='';
const DASH='https://script.google.com/macros/s/AKfycbwSObzNcreDV9Mj5humnfDqxCDrqDakcO67QftVZsAdIV7RddjEcHN_kf9wqjtNpLb5/exec'; // \u0E41\u0E14\u0E0A\u0E1A\u0E2D\u0E23\u0E4C\u0E14: \u0E2D\u0E48\u0E32\u0E19\u0E23\u0E32\u0E04\u0E32\u0E23\u0E48\u0E32\u0E07 (pubPrices)
const run=async(fn,...a)=>{const r=await fetch(API+'?api='+fn+'&a='+encodeURIComponent(JSON.stringify(a))+'&_='+Date.now(),{credentials:'omit',cache:'no-store'});const j=await r.json();if(!j.ok)throw new Error(j.error);return j.result};

let h=MAPBG;
for(const s of Object.values(seats))h+='<g class="seat" id="s'+s.id+'" transform="translate('+s.x.toFixed(1)+' '+s.y.toFixed(1)+') rotate('+s.a+')" tabindex="0" role="button"><g transform="scale(.95 1)"><path class="ch" fill="'+COL[s.p]+'" d="M-2.3 -7H2.3A2.8 2.8 0 0 1 5.1 -4.2V-.9A2.8 2.8 0 0 1 2.3 1.9H-2.3A2.8 2.8 0 0 1 -5.1 -.9V-4.2A2.8 2.8 0 0 1 -2.3 -7ZM-4.2 .9H4.2A1.4 1.4 0 0 1 5.6 2.3V3.7A1.4 1.4 0 0 1 4.2 5.1H-4.2A1.4 1.4 0 0 1 -5.6 3.7V2.3A1.4 1.4 0 0 1 -4.2 .9ZM-5.8 -1.9A1.2 1.2 0 0 1 -4.6 -.7V4.4A1.2 1.2 0 0 1 -5.8 5.6A1.2 1.2 0 0 1 -7 4.4V-.7A1.2 1.2 0 0 1 -5.8 -1.9ZM5.8 -1.9A1.2 1.2 0 0 1 7 -.7V4.4A1.2 1.2 0 0 1 5.8 5.6A1.2 1.2 0 0 1 4.6 4.4V-.7A1.2 1.2 0 0 1 5.8 -1.9ZM-5 5H-3.6V7H-5ZM3.6 5H5V7H3.6Z"/><text y="-2.4">'+s.n+'</text><path class="xm" d="M-2.7 -3.4L2.7 2M2.7 -3.4L-2.7 2"/><g class="sck" transform="rotate('+(-s.a)+')"><circle r="8"/><path d="M-3.6 .2l2.4 2.5 4.6-5"/></g></g></g>';
const svg=$('map');svg.innerHTML=h;
let ZM=1;const setZ=z=>{const sc=$('sc');const cx=(sc.scrollLeft+sc.clientWidth/2)/(sc.scrollWidth||1),cy=(sc.scrollTop+sc.clientHeight/2)/(sc.scrollHeight||1);ZM=Math.max(1,Math.min(4,z));svg.style.width=(ZM*100)+'%';sc.scrollLeft=cx*sc.scrollWidth-sc.clientWidth/2;sc.scrollTop=cy*sc.scrollHeight-sc.clientHeight/2;$('zout').disabled=ZM<=1;$('zin').disabled=ZM>=4};
$('zin').onclick=()=>setZ(ZM+0.5);$('zout').onclick=()=>setZ(ZM-0.5);setZ(window.innerWidth<600?2:1);
/* \u0E2B\u0E19\u0E49\u0E32\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E42\u0E0B\u0E19: \u0E1C\u0E31\u0E07\u0E23\u0E27\u0E21\u0E41\u0E2A\u0E14\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E23\u0E39\u0E1B\u0E17\u0E23\u0E07\u0E02\u0E2D\u0E07\u0E41\u0E15\u0E48\u0E25\u0E30\u0E42\u0E0B\u0E19 (\u0E15\u0E32\u0E21\u0E2A\u0E35\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07) \xB7 \u0E01\u0E14\u0E42\u0E0B\u0E19\u0E41\u0E25\u0E49\u0E27\u0E0B\u0E39\u0E21\u0E40\u0E02\u0E49\u0E32\u0E44\u0E1B\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 */
const SEC=s=>s.z+'-'+(s.z===1?(/^[A-M]$/.test(s.r)?'f':'b'):'x')+'-'+s.p;
const AREAS={};Object.values(seats).forEach(s=>{const k=SEC(s);(AREAS[k]=AREAS[k]||{k,z:s.z,p:s.p,ids:[]}).ids.push(s.id)});
let AREA=null;
(()=>{let h='<g id="zov">';const P=(xo,r,cy)=>(CX+r*Math.sin(xo/r)).toFixed(1)+' '+(cy+r*Math.cos(xo/r)).toFixed(1);
function shape(S){// \u0E23\u0E27\u0E21\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E01\u0E49\u0E2D\u0E19: \u0E41\u0E16\u0E27\u0E25\u0E30\u0E0A\u0E48\u0E27\u0E07\u0E15\u0E48\u0E2D\u0E40\u0E19\u0E37\u0E48\u0E2D\u0E07 \u0E41\u0E25\u0E49\u0E27\u0E15\u0E48\u0E2D\u0E0A\u0E48\u0E27\u0E07\u0E17\u0E35\u0E48\u0E0B\u0E49\u0E2D\u0E19\u0E01\u0E31\u0E19\u0E43\u0E19\u0E41\u0E16\u0E27\u0E16\u0E31\u0E14\u0E44\u0E1B \u2192 \u0E27\u0E32\u0E14\u0E02\u0E2D\u0E1A\u0E40\u0E23\u0E35\u0E22\u0E1A
  const byR={};S.forEach(s=>{(byR[s.R]=byR[s.R]||[]).push(s)});const runs=[];
  Object.keys(byR).map(Number).sort((a,b)=>a-b).forEach(R=>{const L=byR[R].sort((a,b)=>a.xo-b.xo);let cur=null;L.forEach(s=>{if(cur&&s.xo-cur.b<SP*1.3)cur.b=s.xo;else{cur={R,a:s.xo,b:s.xo,cy:s.cy};runs.push(cur)}})});
  const used=new Set(),comps=[];runs.forEach((r0,i)=>{if(used.has(i))return;const c=[r0];used.add(i);let last=r0;
    for(;;){let nx=-1;runs.forEach((r,j)=>{if(nx<0&&!used.has(j)&&r.R>last.R&&r.R-last.R<RH*2.2&&r.a<=last.b+SP&&r.b>=last.a-SP)nx=j});if(nx<0)break;used.add(nx);last=runs[nx];c.push(last)}comps.push(c)});
  return comps.map(c=>{const cy=c[0].cy,f=c[0],l=c[c.length-1],hw=SP/2+1,hr=RH/2+1,pts=[],arc=(r,x1,x2)=>{const n=Math.max(2,Math.ceil(Math.abs(x2-x1)/20));for(let k=0;k<=n;k++)pts.push(P(x1+(x2-x1)*k/n,r,cy))};
    arc(f.R-hr,f.a-hw,f.b+hw);c.forEach(r=>pts.push(P(r.b+hw,r.R,cy)));arc(l.R+hr,l.b+hw,l.a-hw);c.slice().reverse().forEach(r=>pts.push(P(r.a-hw,r.R,cy)));
    return 'M'+pts.join(' L')+'Z'}).join('')}
Object.values(AREAS).forEach(A=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const S0=A.ids.map(i=>seats[i]);S0.forEach(s=>{x0=Math.min(x0,s.x);x1=Math.max(x1,s.x);y0=Math.min(y0,s.y);y1=Math.max(y1,s.y)});
  h+='<g class="za" data-a="'+A.k+'" tabindex="0" role="button"><g><path d="'+shape(S0)+'" fill="'+COL[A.p]+'" stroke="'+COL[A.p]+'" stroke-width="5" stroke-linejoin="round"/>';
  A.box=[x0,y0,x1,y1];h+='</g>';
  const S=A.ids.map(i=>seats[i]),C=(a=>{a.sort((p,q)=>p.y-q.y);const g=[];a.forEach(s=>{const l=g[g.length-1];if(l&&s.y-l[l.length-1].y<40)l.push(s);else g.push([s])});return g.sort((p,q)=>q.length-p.length)[0]||[]})(S.filter(s=>Math.abs(s.x-CX)<126)),Lw=S.filter(s=>s.x<CX-126),Rw=S.filter(s=>s.x>CX+126),avg=(a,k)=>a.reduce((t,s)=>t+s[k],0)/a.length,L=[];
  if(C.length>=40||(C.length>=30&&!S.some(s=>Math.abs(s.x-CX)>=126)))L.push([CX,avg(C,'y'),0]);else if(Lw.length>=20){L.push([avg(Lw,'x'),avg(Lw,'y'),1]);if(Rw.length>=20)L.push([avg(Rw,'x'),avg(Rw,'y'),1])}else L.push([C.length?CX:avg(S,'x'),avg(C.length?C:S,'y'),2]);
  L.forEach(([x,y,m])=>{h+=m===2?'<text class="zt zc" x="'+x.toFixed(1)+'" y="'+(y+5).toFixed(1)+'"></text>':'<text class="zt'+(m?' zw':'')+'" x="'+x.toFixed(1)+'" y="'+(y+7).toFixed(1)+'"></text>'});h+='</g>'});
svg.insertAdjacentHTML('beforeend',h+'</g>');svg.classList.add('ov')})();
svg.setAttribute('viewBox',VB[0]);setZ(1);
function openArea(k){const A=AREAS[k];if(!A)return;AREA=k;const [x0,y0,x1,y1]=A.box,p=45;let w=x1-x0+2*p,hh=y1-y0+2*p;const mw=Math.max(w,hh*1.3,420);const cx=(x0+x1)/2;
  svg.setAttribute('viewBox',(cx-mw/2).toFixed(1)+' '+(y0-p).toFixed(1)+' '+mw.toFixed(1)+' '+hh.toFixed(1));svg.classList.remove('ov');
  Object.values(seats).forEach(s=>$('s'+s.id).classList.toggle('dim',SEC(s)!==k));{const old=$('arl');if(old)old.remove();const by={};A.ids.forEach(i=>{const s=seats[i];(by[s.r]=by[s.r]||[]).push(s)});let t='<g id="arl">';
  Object.values(by).forEach(L=>{L.sort((a,b)=>a.xo-b.xo);const runs=[];L.forEach(s=>{const r=runs[runs.length-1];if(r&&s.xo-r[1].xo<SP*1.3)r[1]=s;else runs.push([s,s])});const ends=[[runs[0][0],-1],[runs[runs.length-1][1],1]];runs.forEach(r=>{if(r[0].xo<SP*2&&r[1].xo>-SP*2){ends.push([r[0],-1],[r[1],1])}});const seen=new Set();ends.filter(([s,d])=>{const k=s.id+d;if(seen.has(k))return false;seen.add(k);return true}).forEach(([s,d])=>{const xo=s.xo+d*SP*1.3,th=xo/s.R,x=CX+s.R*Math.sin(th),y=s.cy+s.R*Math.cos(th);t+='<text class="rl" text-anchor="middle" transform="translate('+x.toFixed(1)+' '+(y+3.5).toFixed(1)+') rotate('+(-th*180/Math.PI).toFixed(1)+')">'+s.r+'</text>'})});
  svg.insertAdjacentHTML('beforeend',t+'</g>')}
  $('zn').textContent=RN[A.z]+' \xB7 '+CF.zones[A.p].name+(showP()?' \u0E3F'+CF.zones[A.p].price.toLocaleString():'');document.querySelector('.zhead').hidden=false;setZ(1);
  setTimeout(()=>{try{$('mc').scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}},30)}
function closeArea(){AREA=null;{const o=$('arl');if(o)o.remove()}svg.classList.add('ov');svg.setAttribute('viewBox',VB[0]);document.querySelector('.zhead').hidden=true;setZ(1);zones()}
svg.addEventListener('click',e=>{const g=e.target.closest('.za');if(g&&CF)openArea(g.dataset.a)});
svg.addEventListener('keydown',e=>{const g=e.target.closest('.za');if(g&&CF&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openArea(g.dataset.a)}});
$('zb').onclick=closeArea;
function zones(){if(!CF)return;Object.values(AREAS).forEach(A=>{const g=document.querySelector('.za[data-a="'+A.k+'"]');if(!g)return;const left=A.ids.filter(i=>!seats[i].st).length,Z=CF.zones[A.p];
  const eb=showP()&&Z.full>Z.price,fp=showP()?' <tspan class="'+(eb?'zx':'')+'">\u0E3F'+Z.full.toLocaleString()+'</tspan>':'',so=left?'':' \xB7 \u0E40\u0E15\u0E47\u0E21 / Sold out';
  g.querySelectorAll('.zt').forEach(t=>{const x=t.getAttribute('x');if(!t.dataset.y)t.dataset.y=t.getAttribute('y');t.setAttribute('y',eb&&!t.classList.contains('zc')?(+t.dataset.y-11).toFixed(1):t.dataset.y);t.innerHTML=t.classList.contains('zc')?esc(Z.name)+fp+(eb?' <tspan class="ze">EB \u0E3F'+Z.price.toLocaleString()+'</tspan>':'')+so:esc(Z.name)+fp+so+(eb?'<tspan class="ze" x="'+x+'" dy="1.15em">Early Bird \u0E3F'+Z.price.toLocaleString()+'</tspan>':'')});g.classList.toggle('full',!left)});
$('lvt').hidden=true;
$('pr').innerHTML=showP()?ZORD.filter(z=>CF.zones[z]).map(z=>{const Z=CF.zones[z];return '<div class="pc"><i style="background:'+COL[z]+'"></i><span>'+esc(Z.name)+'</span><div class="pp">'+(Z.full>Z.price?'<span class="ebp"><em>EARLY BIRD</em>\u0E3F'+Z.price.toLocaleString()+'<small class="reg">\u0E1B\u0E01\u0E15\u0E34 \u0E3F'+Z.full.toLocaleString()+' / Regular \u0E3F'+Z.full.toLocaleString()+'</small></span>':'<span class="ebp">\u0E3F'+Z.price.toLocaleString()+'</span>')+'</div></div>'}).join('')+(CF.closed?'<p class="pdraft">\u0E23\u0E32\u0E04\u0E32\u0E09\u0E1A\u0E31\u0E1A\u0E23\u0E48\u0E32\u0E07 \u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28 \xB7 Draft prices, not public</p>':''):'<p class="pdraft">\u0E23\u0E32\u0E04\u0E32\u0E1A\u0E31\u0E15\u0E23\u0E08\u0E30\u0E1B\u0E23\u0E30\u0E01\u0E32\u0E28\u0E40\u0E23\u0E47\u0E27 \u0E46 \u0E19\u0E35\u0E49 \xB7 Prices to be announced</p>'}


function legend(){if(!CF)return;$('lg').innerHTML=ZORD.filter(k=>CF.zones[k]).map(k=>'<span><i style="background:'+COL[k]+'"></i>'+esc(CF.zones[k].name)+(showP()?' \u0E3F'+CF.zones[k].price.toLocaleString()+(CF.zones[k].full>CF.zones[k].price?' <small style="opacity:.7">(\u0E1B\u0E01\u0E15\u0E34 / Regular \u0E3F'+CF.zones[k].full.toLocaleString()+')</small>':''):'')+'</span>').join('')+'<span><i class="sck">\u2713</i>'+t('sel')+'</span><span><i style="background:var(--held)"></i>'+t('held')+'</span><span><i style="background:#ff8a1f5c;color:#ff3b3b;font-style:normal;font-weight:500;font-size:11px;line-height:16px;text-align:center">\u2715</i>'+t('sold')+'</span><span><i style="background:var(--blk)"></i>'+t('blk')+'</span>'}
function applyLang(){document.querySelectorAll('[data-i]').forEach(el=>el.textContent=t(el.dataset.i));$('entry').textContent=t('entry');legend();zones();if(CF)bar();if(view)view()}

function paint(s){const g=$('s'+s.id);const A=ADM;g.classList.toggle('x',s.st===2||(s.st===3&&!A));g.classList.toggle('h',s.st===1);g.classList.toggle('s',sel.includes(s.id));g.classList.toggle('r',!!A&&s.st===3&&!A.rem.has(s.id));g.classList.toggle('pr',!!A&&A.add.has(s.id));g.classList.toggle('pu',!!A&&A.rem.has(s.id))}
const busy=(on,msg)=>{let b=$('busy');if(!on){if(b)b.remove();return}if(!b){b=document.createElement('div');b.id='busy';b.className='busy';document.body.appendChild(b)}b.innerHTML='<div><span class="spin"></span>'+msg+'</div>'};
function bar(){const b=base(sel),p=bulkP(sel.length),d=Math.round(b*p/100);$('tot').innerHTML=p?'<s style="opacity:.55;font-size:.7em">\u0E3F'+b.toLocaleString()+'</s> \u0E3F'+(b-d).toLocaleString():'\u0E3F'+b.toLocaleString();const bm=bulkMsg(sel.length);$('sl').innerHTML=(sel.length?esc(sel.map(i=>lab(seats[i])).join(', ')):esc(t('none',{n:CF.max})))+(bm?'<span style="display:block;margin-top:4px;color:var(--acc);font-size:14px;line-height:1.45;font-weight:700">'+bm+'</span>':'');$('go').disabled=!sel.length||!!CF.closed}
function tog(id){const s=seats[id];if(CF&&CF.closed&&!PREVIEW)return;if(ADM){if(s.st===0){ADM.add.has(id)?ADM.add.delete(id):ADM.add.add(id)}else if(s.st===3){ADM.rem.has(id)?ADM.rem.delete(id):ADM.rem.add(id)}else return;paint(s);admPanel();return}if(s.st)return;if(sel.includes(id))sel=sel.filter(x=>x!==id);else{if(sel.length>=CF.max)return;sel.push(id);if(!window.__vc){window.__vc=1;PX('ViewContent',{content_ids:[id]})}}paint(s);bar()}
svg.addEventListener('click',e=>{const g=e.target.closest('.seat');if(g&&CF){const n0=sel.length;tog(g.id.slice(1));if(sel.length>n0)tipAt(e.clientX,e.clientY)}});
function tipAt(x,y){const m=bulkMsg(sel.length);let d=$('btip');if(d)d.remove();if(!m)return;d=document.createElement('div');d.id='btip';d.className='btip';d.innerHTML=m;document.body.appendChild(d);const w=d.offsetWidth,h=d.offsetHeight,vw=innerWidth;let l=Math.min(Math.max(8,x-w/2),vw-w-8),tp=y-h-18;if(tp<8)tp=y+22;d.style.left=l+'px';d.style.top=tp+'px';requestAnimationFrame(()=>d.classList.add('on'));clearTimeout(tipAt.t);tipAt.t=setTimeout(()=>{d.classList.remove('on');setTimeout(()=>d.remove(),400)},2600)}
svg.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('seat')&&CF){e.preventDefault();tog(e.target.id.slice(1))}});

async function refresh(){try{const list=await run('getSeats');list.forEach(([id,st])=>{const s=seats[id];if(!s)return;s.st=st;if(st&&sel.includes(id))sel=sel.filter(x=>x!==id);if(ADM){if(st!==0)ADM.add.delete(id);if(st!==3)ADM.rem.delete(id)}paint(s)});if(ADM)admPanel();bar();zones();$('ld').hidden=true}catch(e){$('ld').textContent=t('mapfail')}}

const sh=$('sh'),bx=$('bx');const close=()=>{sh.classList.remove('on');view=null};
async function resumeBeam(){let p;try{p=JSON.parse(localStorage.getItem('pend_jw')||'null')}catch(e){}if(!p||!p.no||cur)return;if(Date.now()-p.__t>60*60e3){localStorage.removeItem('pend_jw');return}let st='';try{st=((await run('orderStatus',p.no,p.email))||{}).st}catch(e){}if(st!=='done'&&Date.now()>p.exp){localStorage.removeItem('pend_jw');return}cur=p;if(location.hash!=='#book')location.hash='#book';sh.classList.add('on');if(st==='done'){view=beamDone;beamDone()}else{view=beamView;beamView()}}
let form={};
function formView(){const keep=id=>{const el=$(id);return el?(el.type==='checkbox'?el.checked:el.value):undefined};
['fn','fe','fe2','fp'].forEach(id=>{const v=keep(id);if(v!==undefined)form[id]=v});
bx.innerHTML='<h3>'+t('buyer')+'</h3><p class="meta" id="sm"></p><form id="fm" novalidate><label for="fn">'+t('name')+'</label><input type="text" id="fn" autocomplete="name"><label for="fe">'+t('email')+'</label><input type="email" id="fe" autocomplete="email"><label for="fe2">'+t('email2')+'</label><input type="email" id="fe2" autocomplete="off"><label for="fp">'+t('phone')+'</label><input type="tel" id="fp" autocomplete="tel"><label for="fc">'+t('code')+'</label><div class="cdr"><input type="text" id="fc" autocomplete="off" autocapitalize="characters" spellcheck="false"><button type="button" id="fa">'+t('apply')+'</button></div><div class="cdm" id="cm"></div><div class="pm"><div class="pmh">'+t('paymethod')+'</div>'+(CF&&CF.beam?'':'<label class="pmo"><input type="radio" name="pm" value="qr" checked><span class="qri"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="currentColor" d="M3 3h8v8H3zm2 2v4h4V5zm8-2h8v8h-8zm2 2v4h4V5zM3 13h8v8H3zm2 2v4h4v-4zm8-2h2v2h-2zm2 2h2v2h-2zm-2 2h2v2h-2zm4-4h2v2h-2zm2 2h2v2h-2zm-2 2h2v2h-2zm2 2h2v2h-2zm-4 0h2v2h-2z"/></svg></span><span><b>Thai QR \xB7 PromptPay</b><small>'+t('pmqr')+'</small></span></label>')+'<label class="pmo pmo2'+(CF&&CF.beam?'':' off')+'"><input type="radio" name="pm" value="beam" style="position:absolute;opacity:0;pointer-events:none"'+(CF&&CF.beam?' checked':' disabled')+'><span style="flex:1"><b>\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19\u0E2D\u0E2D\u0E19\u0E44\u0E25\u0E19\u0E4C \xB7 Online payment</b><small>\u0E1A\u0E31\u0E15\u0E23\u0E40\u0E04\u0E23\u0E14\u0E34\u0E15/\u0E40\u0E14\u0E1A\u0E34\u0E15 \xB7 \u0E42\u0E2D\u0E19\u0E1C\u0E48\u0E32\u0E19\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23 (QR \u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E1E\u0E22\u0E4C) \xB7 e-Wallet<br>Credit/debit card \xB7 Bank transfer (Thai QR PromptPay) \xB7 e-Wallet</small><div class="pmx on"><span class="pmb" title="QR PromptPay"><i class="bd"><em style="font-style:normal;font-weight:800;color:#fff;background:#1a3c6e;border-radius:5px;padding:4px 6px;letter-spacing:0;white-space:nowrap"><span style="background:#fff;color:#1a3c6e;border-radius:3px;padding:0 3px;margin-right:4px;font-size:.85em">QR</span>Prompt<span style="color:#7fd3ff">Pay</span></em></i></span><span class="pmb" title="Visa"><i class="bd"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="#1A1F71" d="M9.112 8.262L5.97 15.758H3.92L2.374 9.775c-.094-.368-.175-.503-.461-.658C1.447 8.864.677 8.627 0 8.479l.046-.217h3.3a.904.904 0 01.894.764l.817 4.338 2.018-5.102zm8.033 5.049c.008-1.979-2.736-2.088-2.717-2.972.006-.269.262-.555.822-.628a3.66 3.66 0 011.913.336l.34-1.59a5.207 5.207 0 00-1.814-.333c-1.917 0-3.266 1.02-3.278 2.479-.012 1.079.963 1.68 1.698 2.04.756.367 1.01.603 1.006.931-.005.504-.602.725-1.16.734-.975.015-1.54-.263-1.992-.473l-.351 1.642c.453.208 1.289.39 2.156.398 2.037 0 3.37-1.006 3.377-2.564m5.061 2.447H24l-1.565-7.496h-1.656a.883.883 0 00-.826.55l-2.909 6.946h2.036l.405-1.12h2.488zm-2.163-2.656l1.02-2.815.588 2.815zm-8.16-4.84l-1.603 7.496H8.34l1.605-7.496z"/></svg></i></span><span class="pmb" title="Mastercard"><i class="bd"><svg class="mcl" viewBox="0 0 999.2 776" aria-hidden="true"><path d="M181.1,774.3v-51.5c0-19.7-12-32.6-32.6-32.6 c-10.3,0-21.5,3.4-29.2,14.6c-6-9.4-14.6-14.6-27.5-14.6c-8.6,0-17.2,2.6-24,12v-10.3h-18v82.4h18v-45.5c0-14.6,7.7-21.5,19.7-21.5 s18,7.7,18,21.5v45.5h18v-45.5c0-14.6,8.6-21.5,19.7-21.5c12,0,18,7.7,18,21.5v45.5H181.1z M448.1,691.9h-29.2V667h-18v24.9h-16.3 v16.3h16.3v37.8c0,18.9,7.7,30,28.3,30c7.7,0,16.3-2.6,22.3-6l-5.2-15.5c-5.2,3.4-11.2,4.3-15.5,4.3c-8.6,0-12-5.2-12-13.7v-36.9 h29.2V691.9z M600.9,690.1c-10.3,0-17.2,5.2-21.5,12v-10.3h-18v82.4h18v-46.4c0-13.7,6-21.5,17.2-21.5c3.4,0,7.7,0.9,11.2,1.7 l5.2-17.2C609.4,690.1,604.3,690.1,600.9,690.1L600.9,690.1z M370,698.7c-8.6-6-20.6-8.6-33.5-8.6c-20.6,0-34.3,10.3-34.3,26.6 c0,13.7,10.3,21.5,28.3,24l8.6,0.9c9.4,1.7,14.6,4.3,14.6,8.6c0,6-6.9,10.3-18.9,10.3c-12,0-21.5-4.3-27.5-8.6l-8.6,13.7 c9.4,6.9,22.3,10.3,35.2,10.3c24,0,37.8-11.2,37.8-26.6c0-14.6-11.2-22.3-28.3-24.9l-8.6-0.9c-7.7-0.9-13.7-2.6-13.7-7.7 c0-6,6-9.4,15.5-9.4c10.3,0,20.6,4.3,25.8,6.9L370,698.7L370,698.7z M848.9,690.1c-10.3,0-17.2,5.2-21.5,12v-10.3h-18v82.4h18v-46.4 c0-13.7,6-21.5,17.2-21.5c3.4,0,7.7,0.9,11.2,1.7L861,691C857.5,690.1,852.4,690.1,848.9,690.1L848.9,690.1z M618.9,733.1 c0,24.9,17.2,42.9,43.8,42.9c12,0,20.6-2.6,29.2-9.4l-8.6-14.6c-6.9,5.2-13.7,7.7-21.5,7.7c-14.6,0-24.9-10.3-24.9-26.6 c0-15.5,10.3-25.8,24.9-26.6c7.7,0,14.6,2.6,21.5,7.7l8.6-14.6c-8.6-6.9-17.2-9.4-29.2-9.4C636.1,690.1,618.9,708.2,618.9,733.1 L618.9,733.1L618.9,733.1z M785.4,733.1v-41.2h-18v10.3c-6-7.7-14.6-12-25.8-12c-23.2,0-41.2,18-41.2,42.9c0,24.9,18,42.9,41.2,42.9 c12,0,20.6-4.3,25.8-12v10.3h18V733.1L785.4,733.1z M719.3,733.1c0-14.6,9.4-26.6,24.9-26.6c14.6,0,24.9,11.2,24.9,26.6 c0,14.6-10.3,26.6-24.9,26.6C728.8,758.8,719.3,747.6,719.3,733.1L719.3,733.1z M503.9,690.1c-24,0-41.2,17.2-41.2,42.9 c0,25.8,17.2,42.9,42.1,42.9c12,0,24-3.4,33.5-11.2l-8.6-12.9c-6.9,5.2-15.5,8.6-24,8.6c-11.2,0-22.3-5.2-24.9-19.7h60.9 c0-2.6,0-4.3,0-6.9C542.5,707.3,527,690.1,503.9,690.1L503.9,690.1L503.9,690.1z M503.9,705.6c11.2,0,18.9,6.9,20.6,19.7h-42.9 C483.3,714.2,491,705.6,503.9,705.6L503.9,705.6z M951.1,733.1v-73.8h-18v42.9c-6-7.7-14.6-12-25.8-12c-23.2,0-41.2,18-41.2,42.9 c0,24.9,18,42.9,41.2,42.9c12,0,20.6-4.3,25.8-12v10.3h18V733.1L951.1,733.1z M885,733.1c0-14.6,9.4-26.6,24.9-26.6 c14.6,0,24.9,11.2,24.9,26.6c0,14.6-10.3,26.6-24.9,26.6C894.4,758.8,885,747.6,885,733.1L885,733.1z M282.4,733.1v-41.2h-18v10.3 c-6-7.7-14.6-12-25.8-12c-23.2,0-41.2,18-41.2,42.9c0,24.9,18,42.9,41.2,42.9c12,0,20.6-4.3,25.8-12v10.3h18V733.1L282.4,733.1z M215.5,733.1c0-14.6,9.4-26.6,24.9-26.6c14.6,0,24.9,11.2,24.9,26.6c0,14.6-10.3,26.6-24.9,26.6 C224.9,758.8,215.5,747.6,215.5,733.1z"/><rect x="364" y="66.1" fill="#FF5A00" width="270.4" height="485.8"/><path fill="#EB001B" d="M382,309c0-98.7,46.4-186.3,117.6-242.9 C447.2,24.9,381.1,0,309,0C138.2,0,0,138.2,0,309s138.2,309,309,309c72.1,0,138.2-24.9,190.6-66.1C428.3,496.1,382,407.7,382,309z" /><path fill="#F79E1B" d="M999.2,309c0,170.8-138.2,309-309,309 c-72.1,0-138.2-24.9-190.6-66.1c72.1-56.7,117.6-144.2,117.6-242.9S570.8,122.7,499.6,66.1C551.9,24.9,618,0,690.1,0 C861,0,999.2,139.1,999.2,309z"/></svg></i></span><span class="pmb" title="ShopeePay"><i class="bd"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="#EE4D2D" d="M15.9414 17.9633c.229-1.879-.981-3.077-4.1758-4.0969-1.548-.528-2.277-1.22-2.26-2.1719.065-1.056 1.048-1.825 2.352-1.85a5.2898 5.2898 0 0 1 2.8838.89c.116.072.197.06.263-.039.09-.145.315-.494.39-.62.051-.081.061-.187-.068-.281-.185-.1369-.704-.4149-.983-.5319a6.4697 6.4697 0 0 0-2.5118-.514c-1.909.008-3.4129 1.215-3.5389 2.826-.082 1.1629.494 2.1078 1.73 2.8278.262.152 1.6799.716 2.2438.892 1.774.552 2.695 1.5419 2.478 2.6969-.197 1.047-1.299 1.7239-2.818 1.7439-1.2039-.046-2.2878-.537-3.1278-1.19l-.141-.11c-.104-.08-.218-.075-.287.03-.05.077-.376.547-.458.67-.077.108-.035.168.045.234.35.293.817.613 1.134.775a6.7097 6.7097 0 0 0 2.8289.727 4.9048 4.9048 0 0 0 2.0759-.354c1.095-.465 1.8029-1.394 1.9449-2.554zM11.9986 1.4009c-2.068 0-3.7539 1.95-3.8329 4.3899h7.6657c-.08-2.44-1.765-4.3899-3.8328-4.3899zm7.8516 22.5981-.08.001-15.7843-.002c-1.074-.04-1.863-.91-1.971-1.991l-.01-.195L1.298 6.2858a.459.459 0 0 1 .45-.494h4.9748C6.8448 2.568 9.1607 0 11.9996 0c2.8388 0 5.1537 2.5689 5.2757 5.7898h4.9678a.459.459 0 0 1 .458.483l-.773 15.5883-.007.131c-.094 1.094-.979 1.9769-2.0709 2.0059z"/></svg><em style="font-style:normal;font-weight:700;color:#EE4D2D">ShopeePay</em></i></span><span class="pmb" title="TrueMoney"><i class="bd"><em style="font-style:normal;font-weight:700;color:#ff6b00">TrueMoney</em></i></span><span class="pmb" title="Alipay"><i class="bd"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="#1677FF" d="M19.695 15.07c3.426 1.158 4.203 1.22 4.203 1.22V3.846c0-2.124-1.705-3.845-3.81-3.845H3.914C1.808.001.102 1.722.102 3.846v16.31c0 2.123 1.706 3.845 3.813 3.845h16.173c2.105 0 3.81-1.722 3.81-3.845v-.157s-6.19-2.602-9.315-4.119c-2.096 2.602-4.8 4.181-7.607 4.181-4.75 0-6.361-4.19-4.112-6.949.49-.602 1.324-1.175 2.617-1.497 2.025-.502 5.247.313 8.266 1.317a16.796 16.796 0 0 0 1.341-3.302H5.781v-.952h4.799V6.975H4.77v-.953h5.81V3.591s0-.409.411-.409h2.347v2.84h5.744v.951h-5.744v1.704h4.69a19.453 19.453 0 0 1-1.986 5.06c1.424.52 2.702 1.011 3.654 1.333m-13.81-2.032c-.596.06-1.71.325-2.321.869-1.83 1.608-.735 4.55 2.968 4.55 2.151 0 4.301-1.388 5.99-3.61-2.403-1.182-4.438-2.028-6.637-1.809"/></svg><em style="font-style:normal;font-weight:700;color:#1677FF">Alipay</em></i></span></div></span></label>'+(CF&&CF.beam?'':'<small class="pmn">'+t('soon')+'</small>')+'</div><div class="pdp"><label class="ck"><input type="checkbox" id="pc"><span><b>\u0E02\u0E49\u0E32\u0E1E\u0E40\u0E08\u0E49\u0E32\u0E22\u0E34\u0E19\u0E22\u0E2D\u0E21\u0E43\u0E2B\u0E49\u0E1A\u0E23\u0E34\u0E29\u0E31\u0E17 \u0E41\u0E21\u0E47\u0E01\u0E0B\u0E4C \u0E42\u0E1B\u0E23\u0E14\u0E31\u0E01\u0E0A\u0E31\u0E48\u0E19 \u0E08\u0E33\u0E01\u0E31\u0E14 (\u0E1C\u0E39\u0E49\u0E08\u0E33\u0E2B\u0E19\u0E48\u0E32\u0E22\u0E1A\u0E31\u0E15\u0E23) \u0E40\u0E01\u0E47\u0E1A\u0E41\u0E25\u0E30\u0E43\u0E0A\u0E49\u0E0A\u0E37\u0E48\u0E2D \u0E2D\u0E35\u0E40\u0E21\u0E25 \u0E41\u0E25\u0E30\u0E40\u0E1A\u0E2D\u0E23\u0E4C\u0E42\u0E17\u0E23 \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E2D\u0E2D\u0E01\u0E1A\u0E31\u0E15\u0E23 \u0E2A\u0E48\u0E07\u0E43\u0E1A\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E20\u0E32\u0E29\u0E35 \u0E41\u0E25\u0E30\u0E15\u0E34\u0E14\u0E15\u0E48\u0E2D\u0E40\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E07\u0E32\u0E19\u0E19\u0E35\u0E49</b> <span style="color:var(--acc)">*</span><small>I consent to Max Production Co., Ltd. (the ticket seller) collecting and using my name, email and phone to issue my tickets and tax invoice and to contact me about this event.</small></span></label><details><summary>\u0E2D\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14 / Privacy details</summary><p>\u2022 \u0E43\u0E0A\u0E49\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E2D\u0E2D\u0E01\u0E1A\u0E31\u0E15\u0E23 \u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E01\u0E32\u0E23\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 \u0E2D\u0E2D\u0E01\u0E43\u0E1A\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E20\u0E32\u0E29\u0E35 \u0E41\u0E25\u0E30\u0E41\u0E08\u0E49\u0E07\u0E02\u0E48\u0E32\u0E27\u0E2A\u0E33\u0E04\u0E31\u0E0D\u0E02\u0E2D\u0E07\u0E07\u0E32\u0E19\u0E19\u0E35\u0E49\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19 \u0E44\u0E21\u0E48\u0E02\u0E32\u0E22\u0E2B\u0E23\u0E37\u0E2D\u0E2A\u0E48\u0E07\u0E15\u0E48\u0E2D\u0E43\u0E2B\u0E49\u0E1A\u0E38\u0E04\u0E04\u0E25\u0E2D\u0E37\u0E48\u0E19</p><p>\u2022 \u0E01\u0E32\u0E23\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19\u0E17\u0E33\u0E1C\u0E48\u0E32\u0E19 Beam \u0E23\u0E30\u0E1A\u0E1A\u0E02\u0E2D\u0E07\u0E40\u0E23\u0E32\u0E44\u0E21\u0E48\u0E40\u0E2B\u0E47\u0E19\u0E41\u0E25\u0E30\u0E44\u0E21\u0E48\u0E40\u0E01\u0E47\u0E1A\u0E40\u0E25\u0E02\u0E1A\u0E31\u0E15\u0E23\u0E40\u0E04\u0E23\u0E14\u0E34\u0E15</p><p>\u2022 \u0E40\u0E01\u0E47\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E27\u0E49\u0E15\u0E32\u0E21\u0E23\u0E30\u0E22\u0E30\u0E40\u0E27\u0E25\u0E32\u0E17\u0E35\u0E48\u0E01\u0E0E\u0E2B\u0E21\u0E32\u0E22\u0E20\u0E32\u0E29\u0E35\u0E01\u0E33\u0E2B\u0E19\u0E14 \u0E02\u0E2D\u0E14\u0E39 \u0E41\u0E01\u0E49\u0E44\u0E02 \u0E2B\u0E23\u0E37\u0E2D\u0E25\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E14\u0E49\u0E17\u0E35\u0E48 maxproduction.co.ltd@gmail.com</p><p>We use your details only for your tickets, payment, tax invoice and essential event updates, never sold or shared. Card payments are processed by Beam; we never see or store card numbers. Records are kept as required by tax law. To access, correct or delete your data, email maxproduction.co.ltd@gmail.com.</p></details><label class="ck"><input type="checkbox" id="pn"><span>\u0E23\u0E31\u0E1A\u0E02\u0E48\u0E32\u0E27\u0E04\u0E2D\u0E19\u0E40\u0E2A\u0E34\u0E23\u0E4C\u0E15\u0E04\u0E23\u0E31\u0E49\u0E07\u0E15\u0E48\u0E2D\u0E44\u0E1B\u0E17\u0E32\u0E07\u0E2D\u0E35\u0E40\u0E21\u0E25 (\u0E44\u0E21\u0E48\u0E1A\u0E31\u0E07\u0E04\u0E31\u0E1A \u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E44\u0E14\u0E49\u0E17\u0E38\u0E01\u0E40\u0E21\u0E37\u0E48\u0E2D)<small>Send me news about future concerts by email (optional, unsubscribe anytime).</small></span></label></div><div class="err" id="er"></div><div class="acts"><button type="button" id="cx">'+t('cancel')+'</button><button class="pri" type="submit" id="sb">'+t('makeqr')+'</button></div></form>';
['fn','fe','fe2','fp'].forEach(id=>{if(form[id])$(id).value=form[id]});
const sumUp=()=>{const b=base(sel),bp=bulkP(sel.length),useB=bp&&!(CODE&&CODE.pct>=bp),d=useB?Math.round(b*bp/100):CODE?Math.round(b*CODE.pct/100):0;$('sm').innerHTML=esc(sel.map(i=>lab(seats[i])).join(', '))+' \xB7 '+t('total')+' '+(d?'<s>\u0E3F'+b.toLocaleString()+'</s> <b style="color:var(--gold)">\u0E3F'+(b-d).toLocaleString()+'</b>':'\u0E3F'+b.toLocaleString());const m=$('cm');m.className='cdm'+(CODE||useB?' ok':'');m.textContent=useB?'\u0E2A\u0E48\u0E27\u0E19\u0E25\u0E14 Family '+sel.length+' \u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 \u0E25\u0E14 '+bp+'% / Family discount '+bp+'% off (\u2212\u0E3F'+d.toLocaleString()+')'+(CODE?' \xB7 \u0E14\u0E35\u0E01\u0E27\u0E48\u0E32\u0E42\u0E04\u0E49\u0E14\u0E17\u0E35\u0E48\u0E43\u0E2A\u0E48 / better than your code':''):CODE?t('codeok',{c:CODE.code,p:CODE.pct,d:d.toLocaleString()}):''};
if(CODE)$('fc').value=CODE.code;sumUp();
$('fc').oninput=()=>{if(CODE){CODE=null;sumUp()}};
$('fa').onclick=async()=>{const c=$('fc').value.trim().toUpperCase();$('fc').value=c;if(!c)return;const m=$('cm');m.className='cdm';m.innerHTML='<span class="spin"></span>\u0E01\u0E33\u0E25\u0E31\u0E07\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E42\u0E04\u0E49\u0E14\u2026 / Checking code\u2026';$('fa').disabled=true;try{CODE=await run('checkCode',c,sel.length);sumUp()}catch(err){CODE=null;sumUp();m.className='cdm bad';m.textContent=err.message}$('fa').disabled=false};
document.querySelectorAll('input[name=pm]').forEach(r=>r.onchange=()=>{$('sb').textContent=r.value==='beam'&&r.checked?'\u0E44\u0E1B\u0E2B\u0E19\u0E49\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 / Continue to payment':t('makeqr')});
$('cx').onclick=close;
$('fm').onsubmit=async e=>{e.preventDefault();const v=id=>$(id).value.trim(),er=$('er');
if(!v('fn')||!/^\\S+@\\S+\\.\\S+$/.test(v('fe'))||!v('fp')){er.textContent=t('fill');return}
if(v('fe')!==v('fe2')){er.textContent=t('mismatch');return}
if(!$('pc').checked){er.textContent='\u0E01\u0E23\u0E38\u0E13\u0E32\u0E15\u0E34\u0E4A\u0E01\u0E22\u0E34\u0E19\u0E22\u0E2D\u0E21\u0E01\u0E32\u0E23\u0E43\u0E0A\u0E49\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E48\u0E2D\u0E19\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 / Please tick the consent box to continue';return}
$('sb').disabled=true;er.textContent='';busy(true,'<b>\u0E01\u0E33\u0E25\u0E31\u0E07\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E41\u0E25\u0E30\u0E08\u0E2D\u0E07\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07</b><br>\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E2D\u0E2A\u0E31\u0E01\u0E04\u0E23\u0E39\u0E48 \u0E2D\u0E22\u0E48\u0E32\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49<small>Checking &amp; reserving your seats\u2026<br>Please wait a moment</small>');
try{const ids=sel.slice();const pm=(document.querySelector('input[name=pm]:checked')||{}).value||(CF&&CF.beam?'beam':'qr');const o=await run('hold',ids,{name:v('fn'),email:v('fe'),phone:v('fp'),full:'',code:CODE?CODE.code:'',method:pm,pdpa:1,news:$('pn').checked?1:0,src:SRC});o.ids=ids;o.email=v('fe');cur=o;PX('InitiateCheckout',{value:o.amt,num_items:ids.length,content_ids:ids},'ic-'+o.no);sel=[];form={};CODE=null;bar();busy(false);view=o.beam?beamView:payView;view();refresh()}
catch(err){busy(false);er.textContent=err.message||t('lockfail');$('sb').disabled=false;refresh()}}}
$('go').onclick=()=>{if(CF&&CF.closed)return;form={};CODE=null;view=formView;formView();sh.classList.add('on');setTimeout(()=>{try{bx.scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}},60)};

function payView(){const o=cur;bx.innerHTML='<h3>'+t('scan')+'</h3><p class="meta">'+t('order')+' '+esc(o.no)+' \xB7 '+o.ids.length+' '+t('seats')+'</p><div id="qrb"></div><div class="big">\u0E3F'+amtH(o.amt)+'</div><p class="cd">'+t('only')+'<br>'+t('held2')+' <b id="cd"></b></p><p class="meta" style="text-align:center">'+t('price')+' \u0E3F'+o.base.toLocaleString()+(o.disc?' \xB7 '+t('codedisc',{c:esc(o.code)}).replace('\\n',' ')+' \u2212\u0E3F'+o.disc.toLocaleString():'')+' \xB7 '+t('disc')+' \u0E3F'+fmt(o.base-(o.disc||0)-o.amt)+'</p><div class="err" id="er"></div><div class="acts"><button id="cc">'+t('cancelbk')+'</button><button class="pri" id="pd">'+t('paid')+'</button></div>';
const q=$('qrb');if(window.QRCode)new QRCode(q,{text:o.payload,width:220,height:220,correctLevel:QRCode.CorrectLevel.M});else q.textContent=t('qrfail');
clearInterval(timer);timer=setInterval(tick,1000);tick();
$('cc').onclick=async()=>{clearInterval(timer);try{await run('cancelByCustomer',o.no)}catch(e){}cur=null;close();refresh()};
$('pd').onclick=async()=>{$('pd').disabled=true;try{await run('markPaid',o.no);clearInterval(timer);view=doneView;doneView()}catch(e){$('er').textContent=e.message||t('sendfail');$('pd').disabled=false}}}
function beamView(){const o=cur;try{localStorage.setItem('pend_jw',JSON.stringify(Object.assign({__t:Date.now()},o)))}catch(e){}bx.innerHTML='<h3>\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 / Payment</h3><p class="meta">'+t('order')+' '+esc(o.no)+' \xB7 '+o.ids.length+' '+t('seats')+'</p><div class="big">\u0E3F'+amtH(o.amt)+'</div>'+(o.disc?'<p class="meta" style="text-align:center">'+t('price')+' \u0E3F'+o.base.toLocaleString()+' \xB7 '+t('codedisc',{c:esc(o.code)}).replace('\\n',' ')+' \u2212\u0E3F'+o.disc.toLocaleString()+'</p>':'')+'<p>\u0E01\u0E14\u0E1B\u0E38\u0E48\u0E21\u0E14\u0E49\u0E32\u0E19\u0E25\u0E48\u0E32\u0E07\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 (\u0E41\u0E17\u0E47\u0E1A\u0E43\u0E2B\u0E21\u0E48) \u0E08\u0E48\u0E32\u0E22\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E41\u0E25\u0E49\u0E27\u0E01\u0E25\u0E31\u0E1A\u0E21\u0E32\u0E17\u0E35\u0E48\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49 \u0E23\u0E30\u0E1A\u0E1A\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E43\u0E2B\u0E49\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34 \u0E41\u0E25\u0E30\u0E2A\u0E48\u0E07\u0E1A\u0E31\u0E15\u0E23\u0E40\u0E02\u0E49\u0E32\u0E2D\u0E35\u0E40\u0E21\u0E25 <b>'+esc(o.email)+'</b><br><span class="meta">Tap the button to open the payment page in a new tab. Once paid, your tickets are confirmed automatically and emailed to you.</span></p><p class="cd">'+t('held2')+' <b id="cd"></b></p><p class="meta" id="bst" style="text-align:center"><span class="spin"></span>\u0E23\u0E2D\u0E01\u0E32\u0E23\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19\u2026 / Waiting for payment\u2026</p><div class="err" id="er"></div><div class="acts"><button id="cc">'+t('cancelbk')+'</button><a class="pri" id="bo" href="'+esc(o.url)+'" '+(window.__IAB?'':'target="_blank" rel="noopener"')+'>\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 / Open payment page</a></div>';
clearInterval(timer);timer=setInterval(tick,1000);tick();
$('cc').onclick=async()=>{clearInterval(timer);clearInterval(window.__bp);try{localStorage.removeItem('pend_jw')}catch(e){}try{await run('cancelByCustomer',o.no)}catch(e){}cur=null;close();refresh()};
clearInterval(window.__bp);window.__bp=setInterval(async()=>{if(cur!==o){clearInterval(window.__bp);return}try{const r=await run('orderStatus',o.no,o.email);if(r.st==='done'){clearInterval(window.__bp);clearInterval(timer);view=beamDone;beamDone();refresh()}}catch(e){}},6000)}
async function addTk(o){if(!o)return;const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);const box=document.createElement('div');box.className='mytk';box.innerHTML='<p class="meta" style="text-align:center">\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14\u0E15\u0E31\u0E4B\u0E27\u2026 / Loading your tickets\u2026</p>';const acts=bx.querySelector('.acts');acts?bx.insertBefore(box,acts):bx.appendChild(box);let r;try{r=await run('myTickets',o.no,o.email)}catch(e){box.innerHTML='';return}box.innerHTML='';r.tickets.forEach(tk=>{const c=document.createElement('canvas');c.width=600;c.height=760;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,600,760);g.fillStyle='#14182f';g.fillRect(0,0,600,124);g.fillStyle='#d7be82';g.textAlign='left';g.font='700 32px Prompt, sans-serif';g.fillText(r.event,30,58);g.font='400 22px Prompt, sans-serif';g.fillText(r.when,30,98);const q=document.createElement('div');new QRCode(q,{text:tk.qr,width:340,height:340,correctLevel:QRCode.CorrectLevel.M});const qc=q.querySelector('canvas');if(qc)g.drawImage(qc,130,150,340,340);g.textAlign='center';g.fillStyle='#14182f';g.font='700 40px Prompt, sans-serif';g.fillText(tk.label,300,560);g.fillStyle='#555';g.font='400 24px Prompt, sans-serif';g.fillText(r.name+' \xB7 '+r.no,300,604);g.fillText('\u0E41\u0E2A\u0E14\u0E07 QR \u0E19\u0E35\u0E49\u0E17\u0E35\u0E48\u0E17\u0E32\u0E07\u0E40\u0E02\u0E49\u0E32 / Show this QR at the entrance',300,648);const src=c.toDataURL('image/png');const im=new Image();im.src=src;im.className='tkimg';im.alt='ticket '+tk.id;const a=document.createElement('a');a.href=src;a.download='ticket-'+r.no+'-'+tk.id+'.png';a.className='tkdl';a.textContent='\u2B07 \u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14\u0E15\u0E31\u0E4B\u0E27 \xB7 Download ('+tk.id.slice(1)+')';if(IOS){a.textContent='\u2B07 \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E15\u0E31\u0E4B\u0E27\u0E25\u0E07\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E \xB7 Save to Photos ('+tk.id.slice(1)+')';let fl=null;c.toBlob(b=>{if(b)fl=new File([b],a.download,{type:'image/png'})},'image/png');a.onclick=e=>{if(fl&&navigator.canShare&&navigator.canShare({files:[fl]})){e.preventDefault();navigator.share({files:[fl]}).catch(()=>{})}}}box.append(im,a)});const h=document.createElement('p');h.className='tkh';h.textContent=IOS?'\u0E41\u0E15\u0E30\u0E1B\u0E38\u0E48\u0E21\u0E14\u0E49\u0E32\u0E19\u0E1A\u0E19 \u0E41\u0E25\u0E49\u0E27\u0E40\u0E25\u0E37\u0E2D\u0E01 "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E20\u0E32\u0E1E" \xB7 Tap the button, then choose "Save Image"':'\u0E2B\u0E23\u0E37\u0E2D\u0E01\u0E14\u0E04\u0E49\u0E32\u0E07\u0E17\u0E35\u0E48\u0E23\u0E39\u0E1B\u0E15\u0E31\u0E4B\u0E27\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E25\u0E07\u0E21\u0E37\u0E2D\u0E16\u0E37\u0E2D \xB7 Or press and hold the ticket to save it';box.appendChild(h);const fx=document.createElement('div');fx.innerHTML='<p class="meta" style="text-align:center">\u0E2A\u0E48\u0E07\u0E15\u0E31\u0E4B\u0E27\u0E44\u0E1B\u0E17\u0E35\u0E48 <b class="fxe"></b> \xB7 \u0E2D\u0E35\u0E40\u0E21\u0E25\u0E1C\u0E34\u0E14? <a href="#" class="fxa">\u0E41\u0E01\u0E49\u0E41\u0E25\u0E49\u0E27\u0E2A\u0E48\u0E07\u0E43\u0E2B\u0E21\u0E48 / Fix &amp; resend</a></p><div class="fxr"><input type="email" class="fxi" placeholder="\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E17\u0E35\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 / Correct email"><button type="button" class="fxb">\u0E2A\u0E48\u0E07 / Send</button></div><p class="meta fxm" style="text-align:center"></p>';box.appendChild(fx);fx.querySelector('.fxe').textContent=o.email;fx.querySelector('.fxa').onclick=e=>{e.preventDefault();fx.querySelector('.fxr').classList.add('on');fx.querySelector('.fxi').focus()};fx.querySelector('.fxb').onclick=async()=>{const ne=fx.querySelector('.fxi').value.trim(),m=fx.querySelector('.fxm'),b=fx.querySelector('.fxb');if(!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(ne)){m.textContent='\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 / Invalid email';return}b.disabled=true;m.textContent='\u0E01\u0E33\u0E25\u0E31\u0E07\u0E2A\u0E48\u0E07\u2026 / Sending\u2026';try{await run('resendTo',o.no,o.email,ne);o.email=ne;fx.querySelector('.fxe').textContent=ne;fx.querySelector('.fxr').classList.remove('on');m.textContent='\u0E2A\u0E48\u0E07\u0E15\u0E31\u0E4B\u0E27\u0E44\u0E1B\u0E17\u0E35\u0E48\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E43\u0E2B\u0E21\u0E48\u0E41\u0E25\u0E49\u0E27 / Tickets sent to the new email'}catch(e){m.textContent=e.message;b.disabled=false}}}
function beamDone(){const o=cur;try{localStorage.removeItem('pend_jw')}catch(e){}if(!o.__px){o.__px=1;PX('Purchase',{value:o.amt,num_items:o.ids.length,content_ids:o.ids},'p-'+o.no)}bx.innerHTML='<h3>\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22 / Payment received</h3><p>\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E1A\u0E31\u0E15\u0E23\u0E41\u0E25\u0E49\u0E27 \u0E2A\u0E48\u0E07\u0E1A\u0E31\u0E15\u0E23\u0E41\u0E25\u0E30\u0E43\u0E1A\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E20\u0E32\u0E29\u0E35\u0E44\u0E1B\u0E17\u0E35\u0E48 <b>'+esc(o.email)+'</b> \u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22<br><span class="meta">Your tickets and tax invoice have been emailed to you.</span></p><p class="meta">'+t('keep',{o:esc(o.no)})+'</p><div class="acts"><button class="pri" id="ok">'+t('ok')+'</button></div>';$('ok').onclick=()=>{cur=null;close()};addTk(o)}
function doneView(){const o=cur;if(!o.__px){o.__px=1;PX('Purchase',{value:o.amt,num_items:o.ids.length,content_ids:o.ids},'p-'+o.no)}bx.innerHTML='<h3>'+t('got')+'</h3><p>'+t('gotmsg',{a:'\u0E3F'+amtH(o.amt),e:'<b>'+esc(o.email)+'</b>'})+'</p><p class="meta">'+t('keep',{o:esc(o.no)})+'</p><div class="acts"><button class="pri" id="ok">'+t('ok')+'</button></div>';$('ok').onclick=()=>{cur=null;close()};addTk(o)}
function expView(){bx.innerHTML='<h3>'+t('expired')+'</h3><p>'+t('expmsg',{o:esc(cur.no)})+'</p><div class="acts"><button class="pri" id="ok">'+t('ok')+'</button></div>';$('ok').onclick=()=>{cur=null;close();refresh()}}
function tick(){if(!cur)return;const s=Math.max(0,Math.round((cur.exp-Date.now())/1000));const el=$('cd');if(el)el.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+' '+t('min');
if(!s){clearInterval(timer);view=expView;expView()}}

function admPanel(){const p=$('adm');if(!ADM){p.hidden=true;p.innerHTML='';return}p.hidden=false;
if(!p.dataset.built){p.dataset.built=1;p.innerHTML='<b>\u0E42\u0E2B\u0E21\u0E14\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48 \xB7 \u0E01\u0E31\u0E19\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E41\u0E02\u0E01\u0E40\u0E0A\u0E34\u0E0D / Staff mode \xB7 Guest seat hold</b><p>\u0E41\u0E15\u0E30\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E27\u0E48\u0E32\u0E07\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E01\u0E31\u0E19\u0E44\u0E27\u0E49 (\u0E2A\u0E35\u0E21\u0E48\u0E27\u0E07) \xB7 \u0E41\u0E15\u0E30\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E2A\u0E35\u0E21\u0E48\u0E27\u0E07\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E1B\u0E25\u0E48\u0E2D\u0E22\u0E04\u0E37\u0E19 \u0E41\u0E25\u0E49\u0E27\u0E01\u0E14\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01<br>Tap free seats to hold them (purple) \xB7 tap a purple seat to release it, then Save.</p><div class="row"><input type="text" id="an" maxlength="60" placeholder="\u0E01\u0E31\u0E19\u0E44\u0E27\u0E49\u0E43\u0E2B\u0E49\u0E43\u0E04\u0E23 / For whom (e.g. VIP \u0E04\u0E38\u0E13\u2026)"><button class="sv" id="as">\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01 / Save</button><button id="ax">\u0E2D\u0E2D\u0E01 / Exit</button></div><small id="ai"></small>';
$('as').onclick=admSave;$('ax').onclick=()=>{ADM=null;delete p.dataset.built;admPanel();Object.values(seats).forEach(paint);$('go').hidden=false;bar()}}
const n=Object.values(seats).filter(s=>s.st===3).length;$('ai').textContent='\u0E01\u0E31\u0E19\u0E44\u0E27\u0E49\u0E41\u0E25\u0E49\u0E27 / Held: '+n+' \u0E17\u0E35\u0E48 \xB7 \u0E23\u0E2D\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01 / Pending: +'+ADM.add.size+' / \u2212'+ADM.rem.size}
async function admSave(){if(!ADM.add.size&&!ADM.rem.size)return;$('as').disabled=true;$('ai').textContent='\u0E01\u0E33\u0E25\u0E31\u0E07\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u2026 / Saving\u2026';
try{const r=await run('adminSave',ADM.pin,[...ADM.add],[...ADM.rem],$('an').value);ADM.add.clear();ADM.rem.clear();await refresh();$('ai').textContent='\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E41\u0E25\u0E49\u0E27 / Saved: +'+r.added+' / \u2212'+r.released+(r.skipped.length?' \xB7 \u0E02\u0E49\u0E32\u0E21 (\u0E44\u0E21\u0E48\u0E27\u0E48\u0E32\u0E07) / Skipped: '+r.skipped.join(', '):'')}
catch(e){$('ai').textContent=e.message}$('as').disabled=false}
if($('stf'))$('stf').onclick=()=>{view=null;bx.innerHTML='<h3>\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48 / Staff</h3><form id="pf"><label for="pp">PIN</label><input type="tel" id="pp" inputmode="numeric" autocomplete="off" style="width:100%;min-height:52px;font-size:22px;letter-spacing:.3em;border:1px solid var(--line);border-radius:10px;padding:8px 12px;background:var(--bg);color:var(--ink)"><div class="err" id="pe"></div><div class="acts"><button type="button" id="pc">'+t('cancel')+'</button><button class="pri" type="submit" id="pk">OK</button></div></form>';sh.classList.add('on');
$('pc').onclick=close;setTimeout(()=>{try{bx.scrollIntoView({block:'start',behavior:'smooth'});$('pp').focus()}catch(e){}},60);
$('pf').onsubmit=async e=>{e.preventDefault();const pin=$('pp').value.trim();$('pk').disabled=true;try{await run('adminSeats',pin);ADM={pin,add:new Set(),rem:new Set()};sel=[];close();$('go').hidden=true;Object.values(seats).forEach(paint);admPanel();bar();try{$('mc').scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}}catch(err){$('pe').textContent=err.message;$('pk').disabled=false}}};

(()=>{const g=document.getElementById('burst');if(!g)return;let h='',r=Math.random;const cx=300,cy=230;for(let i=0;i<120;i++){const a=2*Math.PI*i/120+(r()-.5)*.016,L=330+r()*230,r0=4+r()*10;h+='<line x1="'+(cx+r0*Math.cos(a)).toFixed(1)+'" y1="'+(cy+r0*Math.sin(a)).toFixed(1)+'" x2="'+(cx+L*Math.cos(a)).toFixed(1)+'" y2="'+(cy+L*Math.sin(a)).toFixed(1)+'" stroke="#348dcc" stroke-opacity=".45" stroke-width="'+(.45+r()*.35).toFixed(2)+'"/>'}g.innerHTML=h})();const fitL=()=>{const l=document.querySelector('.lede'),b=document.getElementById('burst');if(!l||!b)return;l.style.marginTop='';const m=parseFloat(getComputedStyle(l).marginTop)||0,d=b.getBoundingClientRect().bottom-l.getBoundingClientRect().top;if(d>0)l.style.marginTop=(m+d+12)+'px'};addEventListener('load',fitL);addEventListener('resize',fitL);document.fonts&&document.fonts.ready.then(fitL);fitL();
applyLang();
if(!API){CF=Object.assign({closed:true},DRAFT);$('soon').hidden=false;$('ld').hidden=true;$('go').disabled=true;$('go').textContent='\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E40\u0E1B\u0E34\u0E14\u0E02\u0E32\u0E22 / Not on sale yet';$('go').removeAttribute('data-i');applyLang();
  // \u0E23\u0E32\u0E04\u0E32\u0E23\u0E48\u0E32\u0E07\u0E25\u0E48\u0E32\u0E2A\u0E38\u0E14\u0E08\u0E32\u0E01\u0E2B\u0E19\u0E49\u0E32 "Ticket prices" \u0E43\u0E19\u0E41\u0E14\u0E0A\u0E1A\u0E2D\u0E23\u0E4C\u0E14 (\u0E41\u0E01\u0E49\u0E44\u0E14\u0E49\u0E15\u0E2D\u0E19\u0E22\u0E31\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E14\u0E23\u0E32\u0E1F) \xB7 \u0E16\u0E49\u0E32\u0E42\u0E2B\u0E25\u0E14\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E43\u0E0A\u0E49 ZONES \u0E14\u0E49\u0E32\u0E19\u0E1A\u0E19
  fetch(DASH,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({api:'pubPrices',a:['jw2027']})}).then(r=>r.json()).then(j=>{if(!j.ok||!CF||!CF.closed)return;
    const eo=j.result.ebUntil&&Date.now()<=Date.parse(j.result.ebUntil);let any=false;
    j.result.zones.forEach(z=>{const Z=CF.zones[z.id];if(!Z||!(z.full>0))return;const e=eo&&z.eb>0&&z.eb<z.full;any=any||e;CF.zones[z.id]={name:z.name||Z.name,full:z.full,price:e?z.eb:z.full}});
    CF.early=any;applyLang()}).catch(()=>{});}
else run('getConfig').then(c=>{CF=c;setTimeout(resumeBeam,300);$('tst').hidden=!c.test;$('eb').hidden=!c.early;applyLang();refresh();setInterval(refresh,15000)}).catch(()=>{$('ld').textContent=t('cfgfail')});
}
<\/script>
<script>(function(){var first=true;function set(){var b=location.hash==='#book';document.body.classList.toggle('book',b);var a=document.getElementById('about');if(a)a.open=true;if(!first)window.scrollTo(0,0);first=false;setTimeout(function(){window.dispatchEvent(new Event('resize'))},60);}window.addEventListener('hashchange',set);set();})();<\/script>
<script>/* in-app browser banner */(function(){if(!window.__IAB)return;var ios=/iPhone|iPad|iPod/.test(navigator.userAgent),a=window.__IAB==='app'?'':' '+window.__IAB,d=document.createElement('div');d.id='iab';d.style.cssText='position:fixed;left:0;right:0;top:0;z-index:99999;background:#b3261e;color:#fff;font:14px/1.45 system-ui,-apple-system,sans-serif;padding:10px 38px 10px 12px;box-shadow:0 2px 10px rgba(0,0,0,.35)';d.innerHTML='<b>\u0E04\u0E38\u0E13\u0E01\u0E33\u0E25\u0E31\u0E07\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49\u0E43\u0E19\u0E41\u0E2D\u0E1B'+a+'</b> \u0E0B\u0E36\u0E48\u0E07\u0E2D\u0E32\u0E08\u0E08\u0E48\u0E32\u0E22\u0E40\u0E07\u0E34\u0E19\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E14 <b>'+(ios?'\u22EF \u0E2B\u0E23\u0E37\u0E2D \u2197 \u0E21\u0E38\u0E21\u0E08\u0E2D \u0E41\u0E25\u0E49\u0E27\u0E40\u0E25\u0E37\u0E2D\u0E01 \u201C\u0E40\u0E1B\u0E34\u0E14\u0E43\u0E19 Safari\u201D':'\u22EE \u0E21\u0E38\u0E21\u0E02\u0E27\u0E32\u0E1A\u0E19 \u0E41\u0E25\u0E49\u0E27\u0E40\u0E25\u0E37\u0E2D\u0E01 \u201C\u0E40\u0E1B\u0E34\u0E14\u0E43\u0E19\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u201D')+'</b><br><small style="opacity:.9">You are in the'+a+' in-app browser and payment may fail. Tap '+(ios?'\u22EF or \u2197 \u2192 Open in Safari':'\u22EE \u2192 Open in browser')+'.</small><br><button id="iabc" style="margin-top:6px;background:#fff;color:#b3261e;border:0;border-radius:6px;padding:5px 10px;font-weight:700">\u0E04\u0E31\u0E14\u0E25\u0E2D\u0E01\u0E25\u0E34\u0E07\u0E01\u0E4C / Copy link</button><button id="iabx" aria-label="close" style="position:absolute;right:6px;top:4px;background:none;border:0;color:#fff;font-size:22px">\xD7</button>';document.body.appendChild(d);document.getElementById('iabx').onclick=function(){d.remove()};document.getElementById('iabc').onclick=function(){var x=location.href.replace(/([?&])openExternalBrowser=1&?/,'$1').replace(/[?&]$/,''),b=this;function ok(){b.textContent='\u0E04\u0E31\u0E14\u0E25\u0E2D\u0E01\u0E41\u0E25\u0E49\u0E27 \u0E27\u0E32\u0E07\u0E43\u0E19\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u0E44\u0E14\u0E49\u0E40\u0E25\u0E22 / Copied'}if(navigator.clipboard)navigator.clipboard.writeText(x).then(ok,function(){prompt('',x)});else prompt('',x)}})();<\/script>
</body>
</html>
`;

// ../love/index.html
var love_default = `<!DOCTYPE html>
<html lang="th">
<head>
<meta name="robots" content="noindex,nofollow">
<script>/* in-app browser escape (LINE/FB/IG/Messenger/TikTok) */(function(){try{var u=navigator.userAgent||'',L=location,line=/\\bLine\\//i.test(u),fb=/FBAN|FBAV|FB_IAB|FBIOS|FB4A|Messenger|Orca-Android|Instagram/i.test(u),oth=/MicroMessenger|TikTok|musical_ly|Bytedance|KAKAOTALK/i.test(u);if(!(line||fb||oth))return;window.__IAB=line?'LINE':/Instagram/i.test(u)?'Instagram':/Messenger|Orca/i.test(u)?'Messenger':fb?'Facebook':'app';if(line&&!/[?&]openExternalBrowser=1/.test(L.search)){L.replace(L.pathname+(L.search?L.search+'&':'?')+'openExternalBrowser=1'+L.hash);return}if(/Android/i.test(u)&&!sessionStorage.getItem('iabTry')){sessionStorage.setItem('iabTry','1');L.href='intent://'+L.host+L.pathname+L.search+'#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent(L.href)+';end'}}catch(e){}})();<\/script>
<base target="_top">
<meta charset="utf-8">
<title>Valentine Gala: WEST SIDE STORY in Concert \xB7 13 &amp; 14 February 2027 \u2014 Tickets (test)</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="Valentine Gala: WEST SIDE STORY in Concert \xB7 Sat 13 &amp; Sun 14 February 2027 \xB7 Banyan Ballroom, Banyan Tree Bangkok">
<meta property="og:type" content="website">
<meta property="og:title" content="Valentine Gala: WEST SIDE STORY in Concert \xB7 13 &amp; 14 February 2027">
<meta property="og:description" content="Valentine Gala: WEST SIDE STORY in Concert \xB7 Sat 13 &amp; Sun 14 February 2027 \xB7 Banyan Ballroom, Banyan Tree Bangkok">
<meta property="og:url" content="https://tickets.maxproduction.co.th/vienna/">

<meta name="twitter:card" content="summary_large_image">
<link href="https://fonts.googleapis.com/css2?family=GFS&#43;Didot&amp;family=Bodoni&#43;Moda:opsz,wght@6..96,400;6..96,500&amp;family=Montserrat:wght@400;500;600;700;800&amp;family=Prompt:wght@400;500;600;700&amp;family=Great+Vibes&amp;family=Bebas+Neue&amp;family=Kanit:wght@400;500;600&amp;display=swap" rel="stylesheet">
<style>
:root{color-scheme:dark;--bg:#000;--card:#0b1119;--ink:#fff;--mute:#9eabbb;--line:#1f2c3d;--acc:#348dcc;--gold:#8fc8f2;--b1:#348dcc;--b2:#ff8a1f;--b3:#c9a24a;--sold:#1b2430;--held:#4d5968;--sel:#00e676;--serif:'Bodoni Moda','Didot','Bodoni 72',Georgia,serif}
html{overflow-x:clip}*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}
body{margin:0;background:radial-gradient(900px 520px at 12% -8%,#348dcc2e 0,transparent 62%),var(--bg);color:var(--ink);font:17px/1.6 "Montserrat","Prompt",system-ui,sans-serif;overflow-x:clip}
button,input{font:inherit}button{cursor:pointer;min-height:50px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:0 16px}
button:focus-visible,input:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
.pri{background:var(--acc);border-color:var(--acc);color:#fff;font-weight:600}.pri:disabled{opacity:.4;cursor:default}
.wrap{max-width:1240px;margin:0 auto;padding:0 16px}
header{position:relative;padding:34px 0 16px;text-align:start;isolation:isolate}.burst{position:absolute;z-index:-1;left:-40px;top:-60px;width:min(760px,130vw);height:auto;opacity:.95;pointer-events:none}.sslogo{position:absolute;right:0;top:22px;width:clamp(92px,17vw,170px);height:auto}.pre{color:#fff;font-size:clamp(11px,1.6vw,14px);letter-spacing:.06em;font-weight:600;margin-top:clamp(86px,16vw,150px);max-width:calc(100% - 110px)}h1{font-family:'GFS Didot','Didot','Bodoni 72',Georgia,serif;font-weight:400;font-size:clamp(44px,12vw,120px);line-height:.95;margin:10px 0 18px;letter-spacing:.01em;text-shadow:0 0 18px #000,0 0 36px #000,0 2px 6px #000;text-transform:uppercase;color:#fff;text-align:start}.top{justify-content:flex-start}.lede{font-weight:600;font-size:15px;letter-spacing:.02em;max-width:760px;margin:0 0 6px;color:#fff}.lede span{display:block;font-weight:400;color:var(--mute)}.cred{font-weight:700;font-size:clamp(16px,2.4vw,20px);margin:14px 0 4px}.cred span{font-weight:400;color:var(--mute)}.drk{color:var(--acc);font-size:14px;margin:8px 0 0}
.step{display:flex;align-items:center;gap:10px;font-size:20px;font-weight:700;margin:18px 4px 10px}.step b{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--gold);color:#03121f;font-size:17px;flex:none}
#zp svg{width:100%;height:auto;display:block}.zone{cursor:pointer;outline:none}.zone>path,.zone>rect{transition:filter .15s}.zone:hover>path,.zone:hover>rect,.zone:focus-visible>path,.zone:focus-visible>rect{filter:brightness(1.25) drop-shadow(0 0 14px #fff6)}
.prices{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:10px;margin-top:12px}.pc{display:flex;gap:12px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px;color:var(--ink);text-align:start;min-height:64px;width:100%}.pc i{width:18px;height:18px;border-radius:4px;flex:none}.pc{flex-wrap:wrap}.pc>span{flex:1 1 140px;font-size:18px;font-weight:600}.pp{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-inline-start:auto}.full{font-size:34px;font-weight:800;color:#fff;line-height:1;text-decoration:line-through;text-decoration-color:#ff2e63;text-decoration-thickness:5px}.ebp{display:flex;flex-direction:column;align-items:flex-start;font-size:30px;font-weight:800;color:var(--gold);line-height:1.05}.ebp em{font-style:normal;font-size:15px;font-weight:800;letter-spacing:.14em;background:linear-gradient(90deg,#8fc8f2,#348dcc);color:#03121f;border-radius:4px;padding:2px 7px;margin-bottom:4px}.pc small{display:block;color:var(--mute);font-size:14px}
.pm{margin-top:16px;border-top:1px solid var(--line);padding-top:12px}.pmh{font-weight:700;font-size:18px;margin-bottom:8px}.pmo{display:flex!important;align-items:center;gap:12px;border:2px solid var(--gold);border-radius:14px;padding:12px 14px;margin:0!important;color:var(--ink)!important;background:#348dcc1f}.pmo input{width:20px;height:20px;accent-color:var(--gold);flex:none}.pmo b{display:block;font-size:18px}.pmo small{color:var(--mute);font-size:14px}.qri{color:var(--gold);display:grid}.pmx{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;margin-top:10px}.pmb{display:grid;place-items:center;height:44px;border-radius:10px;background:#fff;font-weight:800;font-size:15px;opacity:.4;filter:grayscale(.3);cursor:not-allowed;user-select:none}.pmx.on .pmb{opacity:1;filter:none;cursor:default}.pmo2{margin-top:10px!important;border-color:var(--line)!important;background:transparent!important}.pmo2:has(input:checked){border-color:var(--gold)!important;background:#348dcc1f!important}.pmo.off{opacity:.5}.pmo:has(input:checked){border-color:var(--gold)}.pmo:not(:has(input:checked)){border-color:var(--line);background:transparent}a.pri{display:grid;place-items:center;text-align:center;padding:6px 14px;min-height:50px;border-radius:10px;text-decoration:none;color:#fff;font-weight:600}.pmb:first-child{font-style:italic;letter-spacing:.04em}.pmn{display:block;color:var(--mute);font-size:13px;margin-top:6px}
.zhead{display:flex;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap}.zhead strong{font-size:20px}
.top{display:flex;justify-content:center;align-items:flex-start;gap:12px}#lang{flex:none;font-weight:600}
.sub{color:var(--mute);margin:0;font-size:17px}.eb{display:inline-block;margin-top:10px;font-size:16px;font-weight:800;background:var(--acc);color:#fff;border-radius:12px;padding:6px 14px;line-height:1.35}.demo{display:inline-block;margin-top:8px;font-size:13px;color:var(--acc);border:1px solid var(--acc);border-radius:99px;padding:2px 10px}
.mapcard{background:#05080d;border:1px solid var(--line);border-radius:16px;padding:10px;overflow:hidden;position:relative}
#map{width:100%;height:auto;display:block;touch-action:manipulation}
.seat{cursor:pointer}.seat text{font-size:7px;fill:#fff;pointer-events:none;text-anchor:middle;dominant-baseline:central}
.seat.x{cursor:default}.seat.x .ch{opacity:.36}.seat.x text{display:none}.seat .xm{display:none;stroke:#ff3b3b;stroke-width:1.15;stroke-linecap:round;pointer-events:none}.seat.x .xm{display:inline}
.seat.h{cursor:default}.seat.h .ch{fill:var(--held)}.seat.s .ch{fill:var(--sel);stroke:#064d22;stroke-width:1.6;transform:scale(1.45);transform-box:fill-box;transform-origin:center}.seat.s text{fill:#032b13;font-weight:800}
.seat{outline:none;-webkit-tap-highlight-color:transparent}.seat:focus{outline:none}.seat:focus-visible .ch{stroke:#111;stroke-width:1.5}
.seat:not(.x):not(.h):hover .ch{opacity:.75}
.legend{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:16px;color:var(--mute);margin:10px 4px 0}.legend i{display:inline-block;width:14px;height:14px;border-radius:3px;vertical-align:-2px;margin-inline-end:6px}
.load{position:absolute;inset:0;display:grid;place-items:center;background:var(--card);color:var(--mute)}
.bar{position:static;background:var(--card);border-top:1px solid var(--line);margin-top:14px}
.bar .wrap{display:flex;gap:12px;align-items:center;justify-content:space-between;padding-block:10px}
.bar b{font-size:26px}.bar small{display:block;color:var(--mute);font-size:15px}
.scroller{overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch}.zoom{position:absolute;right:16px;top:16px;z-index:3;display:flex;flex-direction:column;gap:8px}.zoom button{width:56px;height:56px;padding:0;font-size:30px;font-weight:700;line-height:1;box-shadow:0 2px 8px rgb(0 0 0/.18)}.zoom button:disabled{opacity:.35}.hint{font-size:16px;color:var(--mute);margin:8px 4px 0}
.sheet{display:none;padding:0 16px 24px}
.sheet.on{display:block}.box{background:var(--card);width:min(560px,100%);margin:16px auto 0;border:1px solid var(--line);border-radius:18px;padding:20px}

.box h3{margin:0 0 4px;font-size:24px}.box label{display:block;font-size:16px;margin:10px 0 4px;color:var(--mute)}
.box input[type=text],.box input[type=email],.box input[type=tel]{width:100%;min-height:52px;font-size:18px;border:1px solid var(--line);border-radius:10px;padding:8px 12px;background:var(--bg);color:var(--ink)}
.chk{display:flex;gap:8px;align-items:center;margin-top:12px;font-size:15px}.chk input{width:20px;height:20px}
.acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.meta{font-size:16px;color:var(--mute)}
#qrb{background:#fff;padding:14px;border-radius:12px;width:max-content;margin:12px auto}
.big{text-align:center;font-size:36px;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.1}.big em{font-style:normal;color:var(--acc)}
.spin{display:inline-block;width:18px;height:18px;border:3px solid rgba(215,190,130,.3);border-top-color:var(--gold);border-radius:50%;animation:sp .8s linear infinite;vertical-align:-4px;margin-right:8px}@keyframes sp{to{transform:rotate(360deg)}}.busy{position:fixed;inset:0;z-index:999;background:rgba(6,10,28,.75);display:flex;align-items:center;justify-content:center;padding:20px}.busy>div{background:var(--card);border:2px solid var(--gold);border-radius:18px;padding:28px 26px;text-align:center;color:#fff;font-size:18px;line-height:1.5;max-width:340px;box-shadow:0 10px 40px rgb(0 0 0/.5)}.busy .spin{display:block;width:54px;height:54px;border-width:6px;margin:0 auto 16px}.busy small{display:block;color:var(--mute);font-size:14px;margin-top:6px}
.cd{text-align:center;color:var(--mute);font-size:14px;margin:6px 0 12px}.err{color:var(--acc);font-size:14px;min-height:20px;margin-top:6px}
header .sub,.hint,.load,.err,.cd,#sl,.sheet h3,.sheet p,.sheet label{white-space:pre-line}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
.evi{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 4px;max-width:860px}.evi div{display:flex;flex-direction:column;align-items:flex-start;gap:2px;background:#0b1119cc;border:1px solid var(--line);border-radius:12px;padding:10px 16px;min-width:150px;flex:1 1 150px}.evi i{font-style:normal;font-size:18px}.evi b{color:#fff;font-size:15px;line-height:1.35;font-weight:600}.evi span{color:var(--mute);font-size:13px}.evi u{text-decoration:none;white-space:nowrap}.evi div:first-child{flex:1.4 1 205px}.evi div:nth-child(2){flex:.8 1 110px}.evi div:last-child{flex:2 1 320px}@media(max-width:520px){.evi div{padding:8px 12px}.evi div:first-child{flex:1.4 1 0}.evi div:nth-child(2){flex:1 1 0}.evi div:last-child{flex:1 1 100%}}
.seat.r .ch{fill:#a259ff}.seat.r text{display:inline}.seat.pr .ch{fill:#a259ff;stroke:#fff;stroke-width:1.8;transform:scale(1.35);transform-box:fill-box;transform-origin:center}.seat.pu .ch{fill:var(--sold);stroke:#a259ff;stroke-width:1.5;stroke-dasharray:2 1.5}.cdr{display:flex;gap:8px}.cdr input{flex:1}.cdr button{min-height:52px;font-weight:700;border-color:var(--gold);color:var(--gold);flex:none}.cdm{font-size:14px;min-height:20px;margin-top:6px;color:var(--mute);white-space:pre-line}.cdm.ok{color:#00e676}.cdm.bad{color:var(--acc)}.stf{text-align:center;padding:18px 0 28px}.stf button{min-height:36px;font-size:13px;background:none;border:1px dashed var(--line);color:var(--mute);padding:0 14px}.adm{border:2px solid #a259ff;background:#a259ff1a;border-radius:14px;padding:12px 14px;margin:0 0 12px}.adm b{color:#d6b8ff}.adm p{margin:4px 0 10px;color:var(--ink);font-size:14px}.adm .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.adm input{flex:1 1 180px;width:auto;height:auto;min-height:44px;font-size:16px;border:1px solid var(--line);border-radius:10px;padding:6px 10px;background:var(--bg);color:var(--ink)}.adm button{min-height:44px;font-weight:700}.adm .sv{background:#a259ff;border-color:#a259ff;color:#fff}.adm small{display:block;margin-top:8px;color:var(--mute);font-size:13px}
.ebp .reg{display:block;font-size:13px;font-weight:600;color:var(--mute);letter-spacing:0;margin-top:4px}.seat .sck{display:none}.seat.s .sck{display:inline}.seat .sck circle{fill:#16a34a;stroke:#fff;stroke-width:1.5}.seat .sck path{fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}.seat.s .ch{visibility:hidden}.seat.s text{display:none}.legend i.sck{border-radius:50%;background:#16a34a;color:#fff;font-style:normal;font-weight:900;font-size:11px;line-height:14px;text-align:center}.pmb{display:flex!important;gap:4px;align-items:center;justify-content:center;font-size:13px;font-weight:700;opacity:1!important;filter:none!important;cursor:default!important;padding:0 6px}.pmb svg{flex:none}.pmo2 .pmx{grid-template-columns:repeat(3,minmax(0,1fr))}.pmo2 .pmb{font-size:12px;gap:3px;padding:0 4px;overflow:hidden}.pmo2 .pmb svg{width:22px;height:22px}.pmo2 .pmb em{letter-spacing:-.3px}.pmo2 .pmb[title=Visa] svg{width:46px;height:30px}.pdp{margin-top:14px;border-top:1px solid var(--line);padding-top:12px;font-size:14px;line-height:1.5}.pdp label.ck{display:flex!important;gap:10px;align-items:flex-start;margin:0 0 10px!important;font-weight:400!important;color:var(--ink)!important;cursor:pointer}.pdp label.ck input{width:20px;height:20px;min-width:20px;margin:2px 0 0;accent-color:var(--gold)}.pdp small{display:block;color:var(--mute);font-size:12.5px}.pdp details{margin:0 0 6px 30px;color:var(--mute);font-size:13px}.pdp summary{cursor:pointer;color:var(--gold)}.pdp details p{margin:6px 0}
.evi i{color:var(--acc);line-height:0;margin-bottom:4px;font-style:normal}.evi div:nth-child(2) b{white-space:nowrap;font-size:32px;line-height:1.1;font-weight:700;color:#fff}.evi div:nth-child(2) span{font-size:17px;color:#fff;font-weight:600}.cond{display:block;margin-top:6px;font-size:1.3em;line-height:1.3}.cond .nm{white-space:nowrap;color:#fff;font-weight:700}.cond em{font-style:normal;font-weight:400;color:var(--mute);font-size:.72em;white-space:nowrap}
h1{letter-spacing:.03em;line-height:1.02;text-shadow:none;color:#5aa9e6!important}

/* Vienna design round 2 */
html,body{overflow-x:hidden}
header{margin:0 -16px;padding:34px 16px 16px!important;overflow:hidden;background:linear-gradient(180deg,rgba(0,0,0,.25) 0,rgba(0,0,0,.35) 45%,rgba(0,0,0,.8) 80%,#000 100%),url(https://raw.githubusercontent.com/operasiam/tickets/main/email/vienna-orch.jpg) center 60px/cover no-repeat}
.top{justify-content:flex-start!important}
.burst{left:-70px!important;top:-80px!important;width:min(360px,80vw)!important;opacity:.85!important}
.pre{margin-top:clamp(70px,14vw,130px)!important}
h1{font-family:'Bodoni 72','Bodoni Moda',Didot,'Didot LT STD',Georgia,serif!important;font-weight:500!important;font-variation-settings:'opsz' 28;color:#5aa9e6!important;letter-spacing:.005em!important;line-height:1!important;margin:10px 0 18px -2px!important;padding:0!important;text-indent:0!important;text-shadow:0 2px 10px #000!important}
.evi div:first-child b{font-size:20px!important;line-height:1.3}
.evi div:first-child span{font-size:20px!important;font-weight:400;color:var(--mute);line-height:1.3}
.evi div:nth-child(2) b{font-size:32px!important}
.evi div:nth-child(2) span{font-size:26px!important;font-weight:400!important;color:var(--mute)!important}
.evi div:last-child b{font-size:17px!important}
.evi div:last-child span{font-size:17px!important;font-weight:400;color:var(--mute)}
#go{flex-shrink:0;white-space:nowrap}
.btip{position:fixed;z-index:60;max-width:270px;background:#5aa9e6;color:#000;font-weight:700;font-size:15px;line-height:1.4;padding:10px 14px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.45);pointer-events:none;opacity:0;transform:translateY(6px) scale(.96);transition:opacity .25s,transform .25s}.btip.on{opacity:1;transform:none}

/* payment logos from Carols */
.pmb{display:flex!important;gap:4px;align-items:center;justify-content:center;font-size:13px;font-weight:700;opacity:1!important;filter:none!important;cursor:default!important;padding:0 6px}.pmb svg{flex:none}.pmo2 .pmx{grid-template-columns:repeat(3,minmax(0,1fr))}.pmo2 .pmb{font-size:12px;gap:3px;padding:0 4px;overflow:hidden}.pmo2 .pmb svg{width:22px;height:22px}.pmo2 .pmb em{letter-spacing:-.3px}.pmo2 .pmb[title=Visa] svg{width:46px;height:30px}.burst{display:none}.poster{width:clamp(110px,26vw,230px)!important;border-radius:10px;box-shadow:0 10px 30px #0009;border:1px solid #5aa9e655}.mapcard{background:#0a1029!important}.seat .ch{transition:none}.seat.h .ch{fill:var(--held)}.seat.s .ch{fill:var(--sel)}.seat:not(.x):not(.h):hover .ch{opacity:.75}.seat.r .ch{fill:#a259ff}.seat.pr .ch{fill:#a259ff;stroke:#fff;stroke-width:1.8}.seat.pu .ch{fill:var(--sold);stroke:#a259ff;stroke-width:1.5;stroke-dasharray:2 1.5}.seat .sck{display:none}.seat.s .sck{display:inline}.seat .sck circle{fill:#16a34a;stroke:#fff;stroke-width:1.5}.seat .sck path{fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}.seat.s text{display:none}
.pmo2 .pmb{height:56px!important}.pmo2 .pmb svg.mcl{width:auto!important;height:40px!important}.pmo2 .pmb[title=Visa] svg{width:84px!important;height:50px!important}.pmo2 .pmb em{font-size:14px}.pmo2 .pmb svg{width:26px;height:26px}
.pmo2 .pmb{background:transparent!important;height:50px!important}.pmb .bd{display:inline-flex;align-items:center;justify-content:center;gap:4px;background:#fff;border-radius:6px;padding:0 9px;height:34px;box-shadow:0 1px 3px rgb(0 0 0/.35);font-style:normal}.pmo2 .pmb[title=Visa] svg{width:56px!important;height:34px!important}.pmo2 .pmb svg.mcl{height:30px!important}.pmb[title="QR PromptPay"] .bd{background:#1a3c6e;padding:0}.pmb[title="QR PromptPay"] .bd em{background:transparent!important}
@media(max-width:520px){.pmo2 .pmb{padding:0 2px!important;gap:2px!important}.pmo2 .pmb em{font-size:10.5px!important;letter-spacing:-.4px}.pmo2 .pmb[title="QR PromptPay"] em{padding:3px 4px!important;font-size:9px!important;letter-spacing:-.5px!important}.pmo2 .pmb svg{width:18px!important;height:18px!important}.pmo2 .pmb svg.mcl{width:auto!important;height:34px!important}.pmo2 .pmb[title=Visa] svg{width:64px!important;height:40px!important}}
@media(max-width:520px){.pmb[title=ShopeePay] .bd{padding:0 7px;gap:3px}.pmb[title=ShopeePay] .bd em{font-size:9.5px!important;letter-spacing:-.3px!important}.pmb[title=ShopeePay] .bd svg{width:15px!important;height:15px!important}.pmb[title=TrueMoney] .bd{padding:0 7px}}

@media(max-width:520px){.pmb .bd{padding:0 5px;height:30px}.pmo2 .pmb[title=Visa] svg{width:46px!important;height:28px!important}.pmo2 .pmb svg.mcl{height:26px!important}}

/* about the concert (\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E04\u0E2D\u0E19\u0E40\u0E2A\u0E34\u0E23\u0E4C\u0E15\u0E41\u0E1A\u0E1A\u0E1E\u0E31\u0E1A\u0E44\u0E14\u0E49) */
.about{margin:14px 0 4px;max-width:860px;border:1px solid var(--line);border-radius:12px;background:#0b1119cc}
.about summary{cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;color:#fff;font-weight:600;font-size:15px}
.about summary::-webkit-details-marker{display:none}
.about summary span{font-weight:300;color:var(--mute)}
.about summary::after{content:'';width:9px;height:9px;border-right:2px solid var(--gold);border-bottom:2px solid var(--gold);transform:rotate(45deg);margin:-4px 4px 0 0;transition:transform .2s;flex:none}
.about[open] summary::after{transform:rotate(225deg);margin-top:4px}
.about .ab{padding:0 16px 16px;border-top:1px solid var(--line)}
.about h4{margin:16px 0 6px;color:var(--gold);font-size:13px;letter-spacing:.08em;text-transform:uppercase;font-weight:600}
.about p{margin:0 0 4px;font-size:15px;line-height:1.65;color:#fff}
.about p.en{color:var(--mute);font-weight:300;margin-bottom:12px}
.about .who{font-size:15px;line-height:1.7;color:#fff}
.about a{color:var(--gold)}

/* \u0E2B\u0E19\u0E49\u0E32\u0E41\u0E23\u0E01 = \u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E04\u0E2D\u0E19\u0E40\u0E2A\u0E34\u0E23\u0E4C\u0E15 \xB7 \u0E2B\u0E19\u0E49\u0E32 #book = \u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E41\u0E25\u0E30\u0E08\u0E48\u0E32\u0E22\u0E40\u0E07\u0E34\u0E19 */
body:not(.book) #zp,body:not(.book) #pr,body:not(.book) #mc,body:not(.book) .bar,body:not(.book) .sub,body:not(.book) #tst,body:not(.book) .bk{display:none!important}
body.book .about,body.book .cta{display:none!important}
body.book .lede,body.book .cred,body.book .pre,body.book .drk,body.book .sslogo{display:none!important}
body.book #ev{font-size:clamp(34px,7vw,56px)!important}
body:not(.book) .about{max-width:none;border:0;background:none;margin-top:22px}
body:not(.book) .about summary{display:none}
body:not(.book) .about .ab{padding:0;border-top:0}
body:not(.book) .about p,body:not(.book) .about .who{font-size:16px;max-width:none}
.cta{display:flex;justify-content:center;margin:30px 0 46px}
.cta.top{margin:18px 0 4px}
.cta button{font:inherit;font-size:18px;font-weight:700;line-height:1.3;padding:16px 28px;border:0;border-radius:999px;background:var(--acc);color:#fff;cursor:pointer;width:min(440px,100%)}
.cta button span{display:block;font-size:14px;font-weight:400;opacity:.85}
.bk{display:inline-flex;align-items:center;gap:6px;margin:6px 0 10px;color:var(--gold);font-size:15px;text-decoration:none}

/* \u0E15\u0E31\u0E4B\u0E27\u0E1A\u0E19\u0E08\u0E2D\u0E2B\u0E25\u0E31\u0E07\u0E08\u0E48\u0E32\u0E22\u0E40\u0E07\u0E34\u0E19 + \u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14 + \u0E41\u0E01\u0E49\u0E2D\u0E35\u0E40\u0E21\u0E25 */
.mytk{margin:10px 0 4px}.mytk .tkimg{width:100%;max-width:300px;display:block;margin:12px auto 6px;border-radius:12px;box-shadow:0 6px 24px rgb(0 0 0/.35)}
.mytk .tkdl{display:block;text-align:center;background:var(--gold);color:#16120c;border-radius:999px;padding:13px;font-weight:700;margin:6px 0 4px;text-decoration:none}
.mytk .tkh{text-align:center;font-size:13px;color:var(--mute);margin:0 0 14px}
.mytk .fxa{color:var(--gold)}.mytk .fxr{display:none;gap:8px;margin-top:8px}.mytk .fxr.on{display:flex}.mytk .fxr input{flex:1}

/* John design notes \xB7 Dec 2026 */
.sponsors{display:none!important}
.cred{margin-top:10px}
.evi{display:grid!important;grid-template-columns:1fr 1fr;gap:10px;max-width:860px}
.evi div{min-width:0!important;flex:none!important;padding:12px 16px!important}
.evi div:last-child{grid-column:1/-1}
.evi b,.evi div:first-child b,.evi div:nth-child(2) b,.evi div:last-child b{font-family:"Montserrat","Prompt",sans-serif!important;font-size:18px!important;font-weight:600!important;color:#fff!important;line-height:1.4!important;white-space:normal!important}
.evi span,.evi div:first-child span,.evi div:nth-child(2) span,.evi div:last-child span{font-family:"Prompt","Montserrat",sans-serif!important;font-size:14px!important;font-weight:400!important;color:var(--mute)!important;line-height:1.4!important}
@media(max-width:520px){.evi b,.evi div:first-child b,.evi div:nth-child(2) b,.evi div:last-child b{font-size:16px!important}.evi span,.evi div:first-child span,.evi div:nth-child(2) span,.evi div:last-child span{font-size:13px!important}}
.presby{margin:34px 0 10px;padding-top:14px;border-top:1px solid var(--line);font-size:12px;line-height:1.6;color:var(--mute);text-align:center}
body.book .presby{display:none}
.mbar{display:none}
@media(max-width:899px){body:not(.book) .mbar{display:block;position:fixed;left:0;right:0;bottom:0;z-index:50;padding:8px 12px calc(8px + env(safe-area-inset-bottom));background:rgba(0,0,0,.92);border-top:1px solid var(--line);backdrop-filter:blur(8px)}
.mbar button{width:100%;min-height:48px;border:0;border-radius:999px;background:var(--btn);color:var(--btnink);font-weight:700;font-size:16px}
body:not(.book){padding-bottom:76px}}
:root{--btn:var(--acc);--btnink:#fff}

/* Vienna follows the Carols template, blue accent from the poster */
:root{--bg:#000;--gold:#5aa9e6;--card:#0b1119;--line:#22324a;--mute:#a7b3c4}
body{background:radial-gradient(900px 520px at 12% -8%,#348dcc2e 0,transparent 62%),#000!important}
header{margin:0!important;padding:34px 0 16px!important;overflow:visible!important;background:none!important}
h1{font-family:var(--serif)!important;font-weight:400!important;font-optical-sizing:none;font-variation-settings:'opsz' 30!important;font-size:clamp(54px,15.5vw,150px)!important;line-height:.92!important;margin:10px 0 18px!important;letter-spacing:.005em!important;text-shadow:none!important;color:var(--gold)!important}
.evi i{color:var(--gold)!important}
.poster{width:clamp(110px,26vw,230px)!important;border-radius:10px;box-shadow:0 10px 30px #0009;border:1px solid #5aa9e655}
@media(min-width:900px){header{position:relative;padding-left:440px!important;min-height:640px;padding-top:28px!important}header .pre{margin-top:0!important}header h1{font-size:clamp(54px,7vw,112px)!important}.sslogo.poster{position:absolute!important;left:0!important;right:auto!important;top:34px!important;width:410px!important}}
@media(max-width:899px){.sslogo.poster{position:static!important;display:block;width:min(88vw,420px)!important;margin:16px auto 0}header .pre{margin-top:18px!important}}
@media(min-width:600px) and (max-width:899px){.sslogo.poster{width:min(76vw,600px)!important}}
.pwrap{display:block;position:relative;overflow:hidden}.pwrap .pin{display:block}.pwrap img{display:block;width:100%;height:auto}
body.book .pwrap{display:none!important}

.eb{margin:14px 0 4px!important}

/* John round 3: one column, solid background */
body:not(.book) .wrap{max-width:680px!important;padding:0 20px!important;margin:0 auto!important}
body:not(.book) header{padding:28px 0 16px!important;padding-left:0!important;margin:0!important;min-height:0!important;text-align:start}
body:not(.book) .sslogo.poster{position:static!important;display:block!important;width:100%!important;max-width:none!important;margin:0 0 24px!important;left:auto!important;top:auto!important}
body:not(.book) .pre{margin:0!important;max-width:none!important}
body:not(.book) h1{font-size:clamp(54px,13vw,96px)!important;margin:10px 0 18px!important;padding:0!important;text-indent:0!important}
body:not(.book) .lede,body:not(.book) .evi,body:not(.book) .about,body:not(.book) .drk,body:not(.book) .presby{max-width:none!important;margin-left:0!important;margin-right:0!important}
body:not(.book) .evi div{margin:0!important}
body:not(.book) .cta{display:block!important;margin:24px 0 8px!important}
body:not(.book) .cta button{display:block;width:100%!important;max-width:none!important;margin:0!important}
.mbar{padding-left:20px!important;padding-right:20px!important}
.mbar button{display:block;width:100%!important;max-width:640px!important;margin:0 auto!important}
body{background:#000!important}

/* From Vienna to Bangkok: title like the official poster */
h1#ev{color:#fff!important;font-family:var(--serif)!important;font-weight:400!important;letter-spacing:.01em!important}
.gala{font-family:var(--serif);font-weight:400;text-transform:uppercase;color:#fff;font-size:clamp(17px,4.6vw,30px);line-height:1.15;letter-spacing:.02em;margin:-10px 0 16px}
body.book .gala{display:none}
body:not(.book) h1#ev{font-size:clamp(40px,11.2vw,92px)!important}
/* Valentine: two shows + sofas */
.days{display:flex;gap:10px;margin:6px 0 10px}.days button{flex:1;display:block;text-align:start;border:2px solid var(--line);border-radius:14px;padding:12px 16px;min-height:84px;color:var(--ink);background:var(--card)}.days b{display:block;font-size:20px}.days span{display:block;font-size:14px;color:var(--mute)}.days small{display:block;font-size:13px;color:#e8476a;font-weight:600;margin-top:2px}.days button.on{border-color:#e8476a;background:#e8476a26}
body:not(.book) .dayq{display:none}body.noday #pr,body.noday #zp,body.noday #mc,body.noday .bar{display:none!important}
.seat.sofa.s .ch{visibility:visible;transform:none;fill:var(--sel);stroke:#064d22}.seat.sofa.s .sck{display:none}.seat.sofa text{font-size:7px}
/* zone first (as /vienna): tap a zone, then see only that zone's rows */
.zpg{display:grid;gap:14px}@media(min-width:900px){.zpg{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);align-items:start}.zpg .prices{margin-top:0}}
.zpg .prices{grid-template-columns:1fr}#pr .pc{cursor:pointer;font:inherit;flex-wrap:nowrap;border-left:6px solid var(--c)}#pr .pc:hover{border-color:var(--c)}#pr .pc>span{flex:1;font-size:18px;font-weight:700;line-height:1.35}#pr .pc small{display:block;font-size:14px;font-weight:500;color:var(--mute)}#pr .pc small.pk{color:var(--sel);font-weight:700}#pr .pc .pp{font-size:20px;font-weight:700;white-space:nowrap;text-align:end}#pr .pc .pp small{font-size:12px}#pr .pc.so{opacity:.5}#pr .pc::after{content:'\u203A';font-size:26px;color:var(--mute);line-height:1}
#zmap .zone{cursor:pointer;outline:none}#zmap .zone text{pointer-events:none;paint-order:stroke;stroke:#fff;stroke-width:3.2;stroke-opacity:.85;stroke-linejoin:round}.zb{fill-opacity:.7;stroke-width:1.6;stroke-opacity:.95;stroke-linejoin:round;transition:fill-opacity .15s}#zmini .zb{fill-opacity:.8}.zone:hover .zb,.zone:focus-visible .zb{fill-opacity:.88}.zc{opacity:.28;pointer-events:none}.zone.so{opacity:.5}
.zhead{justify-content:space-between;flex-wrap:nowrap}.zhead>div{min-width:0}.zhead strong{display:block;font-size:22px;line-height:1.35;margin-top:10px}.zhead small{display:block;color:var(--mute);font-size:15px;line-height:1.45}#zmini{width:104px;height:110px;flex:none;background:#05080d;border:1px solid var(--line);border-radius:12px;padding:4px}
.ztop{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px}.ztop .zoom{position:static;flex-direction:row}.ztop .zoom button{width:48px;height:48px}#zb{font-size:15px;padding:8px 12px;min-height:44px;white-space:nowrap}#zst{color:#ff9db4!important;font-size:16px;font-weight:700;color:#8fc8f2}
body.inz #rm,.seat.oz{display:none}body:not(.inz) #zlb,body:not(.inz) .zhead,body:not(.inz) #zst{color:#ff9db4!important;display:none}
body.noday #zp{display:none!important}

/* Valentine theme (Nath Dec 30): white page, soft pinkish red (Love Zone), dark rose text on white */
:root{color-scheme:light;--bg:#fff;--ink:#5c1428;--card:#fff3f6;--line:#f4c3cf;--mute:#9a5a6c;--acc:#f0607f;--gold:#e0506f;--btn:#f0607f;--btnink:#fff;--b1:#f0607f;--sold:#f1d5dc;--held:#c9a3ae;--sel:#16a34a}
html,body{background:#fff!important;color:#5c1428!important}
body{background:radial-gradient(1000px 520px at 15% -10%,#ffd3dd 0,transparent 65%),#fff!important}
h1#ev,.gala,.hero h2,.pre,.lede,.lede span,.evi b,.evi span,h2,h3,.meta,label{color:#5c1428!important}
.evi i,.dayq{color:#e0506f!important}.eb,.eb b{color:#fff!important}
.evi div,.about,.box{background:#fff3f6!important;border-color:#f4c3cf!important}
.mapcard,#zmini{background:#fff!important;border-color:#f4c3cf!important}
.days button{background:#fff3f6!important;border-color:#f4c3cf!important;color:#5c1428!important}.days span{color:#9a5a6c!important}.days small{color:#e0506f!important}.days button.on{border-color:#f0607f!important;background:#ffe1e8!important}
#pr .pc{background:#fff3f6!important;border-color:#f4c3cf!important;color:#5c1428}#pr .pc small{color:#9a5a6c}
.mbar,.bar,#bar{background:#fff!important;border-color:#f4c3cf!important;color:#5c1428!important;box-shadow:0 -4px 18px #f0607f22}
button.cta,.cta button,.mbar button,#go{background:#f0607f!important;color:#fff!important;border-color:#f0607f!important}
html body .evi div:nth-child(n) b,html body .evi div:nth-child(n) span,html body .about,html body .about *{color:#5c1428!important}html body .about summary,html body .about b{color:#d9466a!important}html body h1#ev{color:#d9466a!important}
html body:not(.book) h1#ev{font-size:clamp(58px,16vw,110px)!important}
/* title font (Nath picked option 2): script Valentine Gala + narrow caps West Side Story, Kanit for Thai */
html body h1#ev{font-family:'Bebas Neue',Kanit,sans-serif!important;font-weight:400!important;font-variation-settings:normal!important;letter-spacing:.03em!important;color:#5c1428!important;line-height:.92!important}
h1#ev .vg{display:block;font:400 .7em/1.15 'Great Vibes',cursive;word-spacing:.18em;color:#d9466a;letter-spacing:0;text-transform:none;margin-bottom:.06em}
h1#ev .ws{display:block}
.gala{font-family:'Bebas Neue',Kanit,sans-serif!important;letter-spacing:.06em!important}
.evi span,.lede span,.days span,#pr .pc small{font-family:Kanit,Prompt,sans-serif}
.pmo,.pmo:has(input:checked){background:#ffe8ee!important;border-color:#f0607f!important}
a{color:#d9466a}
</style>
<script>window.PX=function(){};<\/script>
</head>
<body>
<div class="wrap">
<header>
<svg class="burst" id="burst" viewBox="0 0 760 560" aria-hidden="true"></svg><div class="pre">OPERA SIAM PRESENTS</div><div class="top"><h1 id="ev"><span class="vg">Valentine Gala</span><span class="ws">WEST SIDE STORY<br>IN CONCERT</span></h1></div><p class="gala">Valentine&rsquo;s Weekend \xB7 13 &amp; 14 February 2027 \xB7 2 shows</p><p class="lede">Details coming soon.<span>\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14\u0E40\u0E23\u0E47\u0E27\u0E46 \u0E19\u0E35\u0E49</span></p><span class="eb" id="eb" hidden><b>Early Bird</b></span>
<div class="evi"><div><i><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/></svg></i><b id="dEn">Sat 13 &amp; Sun 14 February 2027</b><span id="dTh"><u>\u0E40\u0E2A\u0E32\u0E23\u0E4C\u0E17\u0E35\u0E48 13 \u0E41\u0E25\u0E30\u0E2D\u0E32\u0E17\u0E34\u0E15\u0E22\u0E4C\u0E17\u0E35\u0E48 14</u> <u>\u0E01\u0E38\u0E21\u0E20\u0E32\u0E1E\u0E31\u0E19\u0E18\u0E4C 2570</u></span></div><div><i><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></i><b>7:00 PM</b><span>19.00 \u0E19.</span></div><div><i><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg></i><b><u>Banyan Ballroom, 10th Floor,</u> <u>Banyan Tree Bangkok</u></b><span><u>\u0E13 \u0E2B\u0E49\u0E2D\u0E07\u0E1A\u0E31\u0E19\u0E22\u0E31\u0E19\u0E1A\u0E2D\u0E25\u0E23\u0E39\u0E21 \u0E0A\u0E31\u0E49\u0E19 10</u> <u>\u0E42\u0E23\u0E07\u0E41\u0E23\u0E21\u0E1A\u0E31\u0E19\u0E22\u0E31\u0E19\u0E17\u0E23\u0E35 \u0E01\u0E23\u0E38\u0E07\u0E40\u0E17\u0E1E</u></span></div></div>
<div class="cta top"><button type="button" onclick="location.hash='book'">Book tickets \xB7 Choose your seats<span>\u0E08\u0E2D\u0E07\u0E1A\u0E31\u0E15\u0E23 \xB7 \u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07</span></button></div>
<details class="about" id="about"><summary>About the concert <span>\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14\u0E04\u0E2D\u0E19\u0E40\u0E2A\u0E34\u0E23\u0E4C\u0E15</span></summary><div class="ab"><p>Details coming soon \xB7 \u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14\u0E40\u0E23\u0E47\u0E27\u0E46 \u0E19\u0E35\u0E49</p></div></details><p class="presby">Presented by the Bangkok Opera Foundation and Siam Sinfonietta<br>\u0E19\u0E33\u0E40\u0E2A\u0E19\u0E2D\u0E42\u0E14\u0E22 \u0E21\u0E39\u0E25\u0E19\u0E34\u0E18\u0E34\u0E1A\u0E32\u0E07\u0E01\u0E2D\u0E01\u0E42\u0E2D\u0E40\u0E1B\u0E23\u0E48\u0E32 \u0E41\u0E25\u0E30\u0E27\u0E07\u0E2A\u0E22\u0E32\u0E21\u0E0B\u0E34\u0E19\u0E42\u0E1F\u0E19\u0E34\u0E40\u0E2D\u0E15\u0E15\u0E32</p>
<p class="sub" data-i="sub"></p>
<span class="demo" id="tst" data-i="test" hidden></span>
</header>
<div class="mbar"><button type="button" onclick="location.hash='book'">Book tickets \xB7 \u0E08\u0E2D\u0E07\u0E1A\u0E31\u0E15\u0E23</button></div>
<div class="dayq" id="dayq"><div class="step"><b>1</b><span>\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E27\u0E31\u0E19 \xB7 Choose your day</span></div><div class="days" id="days"><button type="button" data-ev="love2027sat"><b>Sat 13 Feb</b><span>\u0E40\u0E2A\u0E32\u0E23\u0E4C 13 \u0E01.\u0E1E. \xB7 19:00</span><small id="dl_love2027sat"></small></button><button type="button" data-ev="love2027"><b>Sun 14 Feb</b><span>\u0E2D\u0E32\u0E17\u0E34\u0E15\u0E22\u0E4C 14 \u0E01.\u0E1E. \xB7 19:00</span><small id="dl_love2027"></small></button></div></div>
<a class="bk" href="#" onclick="location.hash='';return false">&larr; About the concert \xB7 \u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14\u0E04\u0E2D\u0E19\u0E40\u0E2A\u0E34\u0E23\u0E4C\u0E15</a>
<div id="zp"><div class="step"><b>2</b><span>\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E42\u0E0B\u0E19 \xB7 Choose a zone</span></div><div class="zpg"><div class="mapcard"><svg id="zmap" viewBox="-8 186 446 610" role="group" aria-label="Zones"></svg></div><div class="prices" id="pr"></div></div></div>
<div id="mc" hidden><div class="step"><b>3</b><span data-i="step2"></span></div><div class="zhead"><div><button type="button" id="zb">\u2190 \u0E40\u0E25\u0E37\u0E2D\u0E01\u0E42\u0E0B\u0E19\u0E2D\u0E37\u0E48\u0E19 / Other zones</button><strong id="zn"></strong><small id="zs"></small></div><svg id="zmini" viewBox="-8 186 446 610" aria-hidden="true"></svg></div><div class="adm" id="adm" hidden></div><div class="mapcard"><div class="ztop"><span id="zst"></span><div class="zoom"><button id="zin" aria-label="Zoom in">+</button><button id="zout" aria-label="Zoom out">\u2212</button></div></div><div class="scroller" id="sc"><svg id="map" viewBox="-28 186 410 536" role="img" aria-label="Seat map"></svg></div><div class="load" id="ld" data-i="loading"></div></div>
<p class="hint" data-i="zoomhint"></p>
<div class="legend" id="lg"></div>
</div></div>
<div class="bar"><div class="wrap"><div><b id="tot">\u0E3F0</b><small id="sl"></small></div><button class="pri" id="go" disabled data-i="checkout"></button></div></div>
<div class="sheet" id="sh" role="dialog" aria-modal="true"><div class="box" id="bx"></div></div>

<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script>
<script>
{
const T={
th:{sub:'\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 \u0E41\u0E25\u0E49\u0E27\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19\u0E2D\u0E2D\u0E19\u0E44\u0E25\u0E19\u0E4C\u0E14\u0E49\u0E27\u0E22\u0E1A\u0E31\u0E15\u0E23\u0E40\u0E04\u0E23\u0E14\u0E34\u0E15/\u0E40\u0E14\u0E1A\u0E34\u0E15 QR \u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E1E\u0E22\u0E4C \u0E2B\u0E23\u0E37\u0E2D e-Wallet',test:'\u0E42\u0E2B\u0E21\u0E14\u0E17\u0E14\u0E2A\u0E2D\u0E1A',loading:'\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14\u0E1C\u0E31\u0E07\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u2026',checkout:'\u0E44\u0E1B\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19',none:'\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 (\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14 {n} \u0E17\u0E35\u0E48)',
sel:'\u0E17\u0E35\u0E48\u0E04\u0E38\u0E13\u0E40\u0E25\u0E37\u0E2D\u0E01',held:'\u0E23\u0E2D\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19',sold:'\u0E02\u0E32\u0E22\u0E41\u0E25\u0E49\u0E27',stage:'ORCHESTRA AREA',entry:'\u0E17\u0E32\u0E07\u0E40\u0E02\u0E49\u0E32 / \u0E42\u0E16\u0E07\u0E14\u0E49\u0E32\u0E19\u0E2B\u0E25\u0E31\u0E07',
buyer:'\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E1C\u0E39\u0E49\u0E0B\u0E37\u0E49\u0E2D',total:'\u0E23\u0E27\u0E21',name:'\u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25',email:'\u0E2D\u0E35\u0E40\u0E21\u0E25 (\u0E43\u0E0A\u0E49\u0E23\u0E31\u0E1A\u0E1A\u0E31\u0E15\u0E23\u0E41\u0E25\u0E30\u0E43\u0E1A\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E20\u0E32\u0E29\u0E35\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E22\u0E48\u0E2D)',email2:'\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07',phone:'\u0E40\u0E1A\u0E2D\u0E23\u0E4C\u0E42\u0E17\u0E23',
full:'\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E43\u0E1A\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E20\u0E32\u0E29\u0E35\u0E40\u0E15\u0E47\u0E21\u0E23\u0E39\u0E1B (\u0E43\u0E19\u0E19\u0E32\u0E21\u0E1A\u0E23\u0E34\u0E29\u0E31\u0E17)',fullinfo:'\u0E0A\u0E37\u0E48\u0E2D\u0E1A\u0E23\u0E34\u0E29\u0E31\u0E17 \u0E17\u0E35\u0E48\u0E2D\u0E22\u0E39\u0E48 \u0E41\u0E25\u0E30\u0E40\u0E25\u0E02\u0E1C\u0E39\u0E49\u0E40\u0E2A\u0E35\u0E22\u0E20\u0E32\u0E29\u0E35',cancel:'\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01',makeqr:'\u0E44\u0E1B\u0E2B\u0E19\u0E49\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19',
fill:'\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E0A\u0E37\u0E48\u0E2D \u0E2D\u0E35\u0E40\u0E21\u0E25 \u0E41\u0E25\u0E30\u0E40\u0E1A\u0E2D\u0E23\u0E4C\u0E42\u0E17\u0E23\u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A',mismatch:'\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E2A\u0E2D\u0E07\u0E0A\u0E48\u0E2D\u0E07\u0E44\u0E21\u0E48\u0E15\u0E23\u0E07\u0E01\u0E31\u0E19',locking:'\u0E01\u0E33\u0E25\u0E31\u0E07\u0E25\u0E47\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u2026',lockfail:'\u0E25\u0E47\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08',
scan:'\u0E2A\u0E41\u0E01\u0E19\u0E08\u0E48\u0E32\u0E22\u0E14\u0E49\u0E27\u0E22\u0E41\u0E2D\u0E1B\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23',order:'\u0E04\u0E33\u0E2A\u0E31\u0E48\u0E07\u0E0B\u0E37\u0E49\u0E2D',seats:'\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07',only:'\u0E22\u0E2D\u0E14\u0E19\u0E35\u0E49\u0E43\u0E0A\u0E49\u0E01\u0E31\u0E1A\u0E01\u0E32\u0E23\u0E08\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E04\u0E38\u0E13\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E2A\u0E41\u0E01\u0E19 QR \u0E44\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E22\u0E2D\u0E14\u0E40\u0E2D\u0E07',held2:'\u0E40\u0E27\u0E25\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E17\u0E35\u0E48\u0E40\u0E2B\u0E25\u0E37\u0E2D',min:'\u0E19\u0E32\u0E17\u0E35',
price:'\u0E23\u0E32\u0E04\u0E32\u0E1A\u0E31\u0E15\u0E23',disc:'Payment Gateway Discount',cancelbk:'\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E01\u0E32\u0E23\u0E08\u0E2D\u0E07',paid:'\u0E09\u0E31\u0E19\u0E42\u0E2D\u0E19\u0E41\u0E25\u0E49\u0E27',qrfail:'\u0E42\u0E2B\u0E25\u0E14 QR \u0E44\u0E21\u0E48\u0E44\u0E14\u0E49 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E35\u0E40\u0E1F\u0E23\u0E0A',
got:'\u0E44\u0E14\u0E49\u0E23\u0E31\u0E1A\u0E41\u0E08\u0E49\u0E07\u0E01\u0E32\u0E23\u0E42\u0E2D\u0E19\u0E41\u0E25\u0E49\u0E27',gotmsg:'\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E08\u0E30\u0E15\u0E23\u0E27\u0E08\u0E22\u0E2D\u0E14 {a} \u0E01\u0E31\u0E1A\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23 \u0E41\u0E25\u0E49\u0E27\u0E2A\u0E48\u0E07\u0E1A\u0E31\u0E15\u0E23\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E43\u0E1A\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E20\u0E32\u0E29\u0E35\u0E44\u0E1B\u0E17\u0E35\u0E48 {e} \u0E20\u0E32\u0E22\u0E43\u0E19 30 \u0E19\u0E32\u0E17\u0E35',keep:'\u0E40\u0E01\u0E47\u0E1A\u0E40\u0E25\u0E02\u0E04\u0E33\u0E2A\u0E31\u0E48\u0E07\u0E0B\u0E37\u0E49\u0E2D {o} \u0E44\u0E27\u0E49\u0E43\u0E0A\u0E49\u0E2D\u0E49\u0E32\u0E07\u0E2D\u0E34\u0E07',ok:'\u0E15\u0E01\u0E25\u0E07',
sendfail:'\u0E2A\u0E48\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 \u0E25\u0E2D\u0E07\u0E01\u0E14\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07',expired:'\u0E2B\u0E21\u0E14\u0E40\u0E27\u0E25\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19',expmsg:'\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E16\u0E39\u0E01\u0E1B\u0E25\u0E48\u0E2D\u0E22\u0E04\u0E37\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E16\u0E49\u0E32\u0E42\u0E2D\u0E19\u0E40\u0E07\u0E34\u0E19\u0E44\u0E1B\u0E41\u0E25\u0E49\u0E27 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E15\u0E34\u0E14\u0E15\u0E48\u0E2D\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E25\u0E02\u0E04\u0E33\u0E2A\u0E31\u0E48\u0E07\u0E0B\u0E37\u0E49\u0E2D {o}',
mapfail:'\u0E42\u0E2B\u0E25\u0E14\u0E1C\u0E31\u0E07\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E35\u0E40\u0E1F\u0E23\u0E0A\u0E2B\u0E19\u0E49\u0E32',step1:'\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E42\u0E0B\u0E19',step2:'\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07',back:'\u2190 \u0E40\u0E25\u0E37\u0E2D\u0E01\u0E42\u0E0B\u0E19\u0E2D\u0E37\u0E48\u0E19',paymethod:'\u0E27\u0E34\u0E18\u0E35\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19',pmqr:'\u0E2A\u0E41\u0E01\u0E19\u0E08\u0E48\u0E32\u0E22\u0E14\u0E49\u0E27\u0E22\u0E41\u0E2D\u0E1B\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23\u0E44\u0E2B\u0E19\u0E01\u0E47\u0E44\u0E14\u0E49',soon:'\u0E0A\u0E48\u0E2D\u0E07\u0E17\u0E32\u0E07\u0E2D\u0E37\u0E48\u0E19\u0E08\u0E30\u0E40\u0E1B\u0E34\u0E14\u0E43\u0E2B\u0E49\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23\u0E40\u0E23\u0E47\u0E27 \u0E46 \u0E19\u0E35\u0E49',left:'\u0E40\u0E2B\u0E25\u0E37\u0E2D {n} \u0E17\u0E35\u0E48',tapzone:'\u0E41\u0E15\u0E30\u0E42\u0E0B\u0E19\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23',zoomhint:'\u0E01\u0E14\u0E1B\u0E38\u0E48\u0E21 + \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E02\u0E22\u0E32\u0E22\u0E1C\u0E31\u0E07\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 \u0E41\u0E25\u0E49\u0E27\u0E43\u0E0A\u0E49\u0E19\u0E34\u0E49\u0E27\u0E40\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E14\u0E39\u0E44\u0E14\u0E49 \xB7 \u0E01\u0E14 \u2212 \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E22\u0E48\u0E2D',cfgfail:'\u0E42\u0E2B\u0E25\u0E14\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E35\u0E40\u0E1F\u0E23\u0E0A\u0E2B\u0E19\u0E49\u0E32',code:'\u0E42\u0E04\u0E49\u0E14\u0E2A\u0E48\u0E27\u0E19\u0E25\u0E14 (\u0E16\u0E49\u0E32\u0E21\u0E35)',apply:'\u0E43\u0E0A\u0E49\u0E42\u0E04\u0E49\u0E14',codeok:'\u0E43\u0E0A\u0E49\u0E42\u0E04\u0E49\u0E14 {c} \u0E41\u0E25\u0E49\u0E27 \u0E25\u0E14 {p}% (\u2212\u0E3F{d})',codedisc:'\u0E2A\u0E48\u0E27\u0E19\u0E25\u0E14\u0E42\u0E04\u0E49\u0E14 {c}'},
en:{sub:'Choose your seats, then pay online by credit/debit card, Thai QR PromptPay or e-Wallet',test:'Test mode',loading:'Loading seat map\u2026',checkout:'Checkout',none:'No seats selected (max {n})',
sel:'Your selection',held:'On Hold',sold:'Sold',stage:'ORCHESTRA AREA',entry:'Entrance / rear foyer',
buyer:'Your details',total:'Total',name:'Full name',email:'Email (for your tickets and abbreviated tax invoice)',email2:'Confirm email',phone:'Phone',
full:'I need a full tax invoice (company name)',fullinfo:'Company name, address and tax ID',cancel:'Cancel',makeqr:'Continue to payment',
fill:'Please enter your name, email and phone',mismatch:'The two emails do not match',locking:'Holding your seats\u2026',lockfail:'Could not hold the seats',
scan:'Scan to pay with your banking app',order:'Order',seats:'seat(s)',only:'This amount is unique to your booking. Please scan the QR instead of typing the amount.',held2:'Time left',min:'min',
price:'Ticket price',disc:'Payment Gateway Discount',cancelbk:'Cancel booking',paid:'I have paid',qrfail:'QR failed to load, please refresh',
got:'Payment notice received',gotmsg:'Our staff will check {a} against our bank account and email your tickets and tax invoice to {e} within 30 minutes.',keep:'Please keep your order number {o} for reference.',ok:'OK',
sendfail:'Could not send, please try again',expired:'Payment time expired',expmsg:'Your seats have been released. If you already paid, please contact us with order number {o}.',
mapfail:'Could not load the seat map, please refresh',step1:'Choose a zone',step2:'Pick your seats',back:'\u2190 Other zones',paymethod:'Payment method',pmqr:'Scan with any Thai banking app',soon:'More payment options coming soon',left:'{n} seats left',tapzone:'Tap a zone',zoomhint:'Tap + to enlarge the seat map, then swipe to look around \xB7 Tap \u2212 to zoom out',cfgfail:'Could not load, please refresh',code:'Discount code (optional)',apply:'Apply',codeok:'Code {c} applied: {p}% off (\u2212\u0E3F{d})',codedisc:'Code {c}'}};
const t=(k,p)=>{const f=l=>{let s=T[l][k]||k;if(p)for(const x in p)s=s.split('{'+x+'}').join(p[x]);return s};const a=f('en'),b=f('th');return a===b?a:a+((a+b).length>40?'\\n':' / ')+b};
const ROWS='ABCDEFGHJKLMN'.split('');
const B2={A:[21,21],B:[21,23],C:[21,25],D:[21,27],E:[21,27],F:[21,27],G:[21,29],H:[21,29],J:[21,30],K:[21,30],L:[21,29],M:[21,28],N:[21,28]};
const COL={L:'#e8476a',G:'#d4af37',R:'#f49ac1',P:'#a9bad6'};const ZK=['L','G','R','P'];const PAIR=s=>s.p==='L'?s.z+s.r+'-'+(s.n%2?s.n+1:s.n-1):null;
let CF=null,sel=[],cur=null,timer=null,view=null,CODE=null,ADM=null;const seats={};
// \u0E1C\u0E31\u0E07\u0E43\u0E2B\u0E21\u0E48\u0E02\u0E19\u0E32\u0E14\u0E08\u0E23\u0E34\u0E07 17 \u0E18.\u0E04. 2026 \xB7 [\u0E2B\u0E49\u0E2D\u0E07,\u0E41\u0E16\u0E27,\u0E40\u0E25\u0E02,x,y,\u0E21\u0E38\u0E21,\u0E42\u0E0B\u0E19\u0E23\u0E32\u0E04\u0E32]
const SEATS=[["L",1,1,52.8,263.1,22,"L"],["L",1,2,71.2,270.5,22,"L"],["L",1,3,101.9,280.6,13.9,"L"],["L",1,4,121.1,285.4,13.9,"L"],["L",1,5,151.1,290.5,5.3,"L"],["L",1,6,170.9,292.3,5.3,"L"],["L",1,7,223.2,291.2,-7.7,"L"],["L",1,8,242.8,288.5,-7.7,"L"],["L",1,9,273,282.1,-16.2,"L"],["L",1,10,292,276.6,-16.2,"L"],["L",1,11,323,265.1,-24.1,"L"],["L",1,12,341,257.1,-24.1,"L"],["L",2,1,52.8,324.6,22,"L"],["L",2,2,71.2,332,22,"L"],["L",2,3,101.9,342.1,13.9,"L"],["L",2,4,121.1,346.9,13.9,"L"],["L",2,5,151.1,352,5.3,"L"],["L",2,6,170.9,353.8,5.3,"L"],["L",2,7,223.2,352.7,-7.7,"L"],["L",2,8,242.8,350,-7.7,"L"],["L",2,9,273,343.6,-16.2,"L"],["L",2,10,292,338.1,-16.2,"L"],["L",2,11,323,326.6,-24.1,"L"],["L",2,12,341,318.6,-24.1,"L"],["G",1,1,56.9,391.5,22.8,"G"],["G",1,2,70.7,397,20.6,"G"],["G",1,3,84.5,401.9,18.4,"G"],["G",1,4,98.3,406.2,16.2,"G"],["G",1,5,112.1,409.9,13.8,"G"],["G",1,6,125.9,413,11.5,"G"],["G",1,7,139.7,415.5,9,"G"],["G",1,8,153.5,417.4,6.6,"G"],["G",1,9,167.3,418.7,4.1,"G"],["G",1,10,181.1,419.4,1.7,"G"],["G",1,11,224.9,417.6,-6.2,"G"],["G",1,12,238.7,415.8,-8.7,"G"],["G",1,13,252.5,413.4,-11.1,"G"],["G",1,14,266.3,410.4,-13.5,"G"],["G",1,15,280.1,406.8,-15.8,"G"],["G",1,16,293.9,402.6,-18.1,"G"],["G",1,17,307.7,397.8,-20.3,"G"],["G",1,18,321.5,392.4,-22.5,"G"],["G",1,19,335.3,386.4,-24.6,"G"],["G",1,20,349.1,379.7,-26.6,"G"],["G",2,1,56.9,420,22.8,"G"],["G",2,2,70.7,425.5,20.6,"G"],["G",2,3,84.5,430.4,18.4,"G"],["G",2,4,98.3,434.7,16.2,"G"],["G",2,5,112.1,438.4,13.8,"G"],["G",2,6,125.9,441.5,11.5,"G"],["G",2,7,139.7,444,9,"G"],["G",2,8,153.5,445.9,6.6,"G"],["G",2,9,167.3,447.2,4.1,"G"],["G",2,10,181.1,447.9,1.7,"G"],["G",2,11,224.9,446.1,-6.2,"G"],["G",2,12,238.7,444.3,-8.7,"G"],["G",2,13,252.5,441.9,-11.1,"G"],["G",2,14,266.3,438.9,-13.5,"G"],["G",2,15,280.1,435.3,-15.8,"G"],["G",2,16,293.9,431.1,-18.1,"G"],["G",2,17,307.7,426.3,-20.3,"G"],["G",2,18,321.5,420.9,-22.5,"G"],["G",2,19,335.3,414.9,-24.6,"G"],["G",2,20,349.1,408.2,-26.6,"G"],["G",3,1,56.9,448.5,22.8,"G"],["G",3,2,70.7,454,20.6,"G"],["G",3,3,84.5,458.9,18.4,"G"],["G",3,4,98.3,463.2,16.2,"G"],["G",3,5,112.1,466.9,13.8,"G"],["G",3,6,125.9,470,11.5,"G"],["G",3,7,139.7,472.5,9,"G"],["G",3,8,153.5,474.4,6.6,"G"],["G",3,9,167.3,475.7,4.1,"G"],["G",3,10,181.1,476.4,1.7,"G"],["G",3,11,224.9,474.6,-6.2,"G"],["G",3,12,238.7,472.8,-8.7,"G"],["G",3,13,252.5,470.4,-11.1,"G"],["G",3,14,266.3,467.4,-13.5,"G"],["G",3,15,280.1,463.8,-15.8,"G"],["G",3,16,293.9,459.6,-18.1,"G"],["G",3,17,307.7,454.8,-20.3,"G"],["G",3,18,321.5,449.4,-22.5,"G"],["G",3,19,335.3,443.4,-24.6,"G"],["G",3,20,349.1,436.7,-26.6,"G"],["G",4,1,56.9,477,22.8,"G"],["G",4,2,70.7,482.5,20.6,"G"],["G",4,3,84.5,487.4,18.4,"G"],["G",4,4,98.3,491.7,16.2,"G"],["G",4,5,112.1,495.4,13.8,"G"],["G",4,6,125.9,498.5,11.5,"G"],["G",4,7,139.7,501,9,"G"],["G",4,8,153.5,502.9,6.6,"G"],["G",4,9,167.3,504.2,4.1,"G"],["G",4,10,181.1,504.9,1.7,"G"],["G",4,11,224.9,503.1,-6.2,"G"],["G",4,12,238.7,501.3,-8.7,"G"],["G",4,13,252.5,498.9,-11.1,"G"],["G",4,14,266.3,495.9,-13.5,"G"],["G",4,15,280.1,492.3,-15.8,"G"],["G",4,16,293.9,488.1,-18.1,"G"],["G",4,17,307.7,483.3,-20.3,"G"],["G",4,18,321.5,477.9,-22.5,"G"],["G",4,19,335.3,471.9,-24.6,"G"],["G",4,20,349.1,465.2,-26.6,"G"],["R",1,1,56.9,505.5,22.8,"R"],["R",1,2,70.7,511,20.6,"R"],["R",1,3,84.5,515.9,18.4,"R"],["R",1,4,98.3,520.2,16.2,"R"],["R",1,5,112.1,523.9,13.8,"R"],["R",1,6,125.9,527,11.5,"R"],["R",1,7,139.7,529.5,9,"R"],["R",1,8,153.5,531.4,6.6,"R"],["R",1,9,167.3,532.7,4.1,"R"],["R",1,10,181.1,533.4,1.7,"R"],["R",1,11,224.9,531.6,-6.2,"R"],["R",1,12,238.7,529.8,-8.7,"R"],["R",1,13,252.5,527.4,-11.1,"R"],["R",1,14,266.3,524.4,-13.5,"R"],["R",1,15,280.1,520.8,-15.8,"R"],["R",1,16,293.9,516.6,-18.1,"R"],["R",1,17,307.7,511.8,-20.3,"R"],["R",1,18,321.5,506.4,-22.5,"R"],["R",1,19,335.3,500.4,-24.6,"R"],["R",1,20,349.1,493.7,-26.6,"R"],["R",2,1,56.9,534,22.8,"R"],["R",2,2,70.7,539.5,20.6,"R"],["R",2,3,84.5,544.4,18.4,"R"],["R",2,4,98.3,548.7,16.2,"R"],["R",2,5,112.1,552.4,13.8,"R"],["R",2,6,125.9,555.5,11.5,"R"],["R",2,7,139.7,558,9,"R"],["R",2,8,153.5,559.9,6.6,"R"],["R",2,9,167.3,561.2,4.1,"R"],["R",2,10,181.1,561.9,1.7,"R"],["R",2,11,224.9,560.1,-6.2,"R"],["R",2,12,238.7,558.3,-8.7,"R"],["R",2,13,252.5,555.9,-11.1,"R"],["R",2,14,266.3,552.9,-13.5,"R"],["R",2,15,280.1,549.3,-15.8,"R"],["R",2,16,293.9,545.1,-18.1,"R"],["R",2,17,307.7,540.3,-20.3,"R"],["R",2,18,321.5,534.9,-22.5,"R"],["R",2,19,335.3,528.9,-24.6,"R"],["R",2,20,349.1,522.2,-26.6,"R"],["R",3,1,56.9,562.5,22.8,"R"],["R",3,2,70.7,568,20.6,"R"],["R",3,3,84.5,572.9,18.4,"R"],["R",3,4,98.3,577.2,16.2,"R"],["R",3,5,112.1,580.9,13.8,"R"],["R",3,6,125.9,584,11.5,"R"],["R",3,7,139.7,586.5,9,"R"],["R",3,8,153.5,588.4,6.6,"R"],["R",3,9,167.3,589.7,4.1,"R"],["R",3,10,181.1,590.4,1.7,"R"],["R",3,11,224.9,588.6,-6.2,"R"],["R",3,12,238.7,586.8,-8.7,"R"],["R",3,13,252.5,584.4,-11.1,"R"],["R",3,14,266.3,581.4,-13.5,"R"],["R",3,15,280.1,577.8,-15.8,"R"],["R",3,16,293.9,573.6,-18.1,"R"],["R",3,17,307.7,568.8,-20.3,"R"],["R",3,18,321.5,563.4,-22.5,"R"],["R",3,19,335.3,557.4,-24.6,"R"],["R",3,20,349.1,550.7,-26.6,"R"],["P",1,1,56.9,591,22.8,"P"],["P",1,2,70.7,596.5,20.6,"P"],["P",1,3,84.5,601.4,18.4,"P"],["P",1,4,98.3,605.7,16.2,"P"],["P",1,5,112.1,609.4,13.8,"P"],["P",1,6,125.9,612.5,11.5,"P"],["P",1,7,139.7,615,9,"P"],["P",1,8,153.5,616.9,6.6,"P"],["P",1,9,167.3,618.2,4.1,"P"],["P",1,10,181.1,618.9,1.7,"P"],["P",1,11,224.9,617.1,-6.2,"P"],["P",1,12,238.7,615.3,-8.7,"P"],["P",1,13,252.5,612.9,-11.1,"P"],["P",1,14,266.3,609.9,-13.5,"P"],["P",1,15,280.1,606.3,-15.8,"P"],["P",1,16,293.9,602.1,-18.1,"P"],["P",1,17,307.7,597.3,-20.3,"P"],["P",1,18,321.5,591.9,-22.5,"P"],["P",1,19,335.3,585.9,-24.6,"P"],["P",1,20,349.1,579.2,-26.6,"P"],["P",2,1,56.9,619.5,22.8,"P"],["P",2,2,70.7,625,20.6,"P"],["P",2,3,84.5,629.9,18.4,"P"],["P",2,4,98.3,634.2,16.2,"P"],["P",2,5,112.1,637.9,13.8,"P"],["P",2,6,125.9,641,11.5,"P"],["P",2,7,139.7,643.5,9,"P"],["P",2,8,153.5,645.4,6.6,"P"],["P",2,9,167.3,646.7,4.1,"P"],["P",2,10,181.1,647.4,1.7,"P"],["P",2,11,224.9,645.6,-6.2,"P"],["P",2,12,238.7,643.8,-8.7,"P"],["P",2,13,252.5,641.4,-11.1,"P"],["P",2,14,266.3,638.4,-13.5,"P"],["P",2,15,280.1,634.8,-15.8,"P"],["P",2,16,293.9,630.6,-18.1,"P"],["P",2,17,307.7,625.8,-20.3,"P"],["P",2,18,321.5,620.4,-22.5,"P"],["P",2,19,335.3,614.4,-24.6,"P"],["P",2,20,349.1,607.7,-26.6,"P"],["P",3,1,56.9,648,22.8,"P"],["P",3,2,70.7,653.5,20.6,"P"],["P",3,3,84.5,658.4,18.4,"P"],["P",3,4,98.3,662.7,16.2,"P"],["P",3,5,112.1,666.4,13.8,"P"],["P",3,6,125.9,669.5,11.5,"P"],["P",3,7,139.7,672,9,"P"],["P",3,8,153.5,673.9,6.6,"P"],["P",3,9,167.3,675.2,4.1,"P"],["P",3,10,181.1,675.9,1.7,"P"],["P",3,11,224.9,674.1,-6.2,"P"],["P",3,12,238.7,672.3,-8.7,"P"],["P",3,13,252.5,669.9,-11.1,"P"],["P",3,14,266.3,666.9,-13.5,"P"],["P",3,15,280.1,663.3,-15.8,"P"],["P",3,16,293.9,659.1,-18.1,"P"],["P",3,17,307.7,654.3,-20.3,"P"],["P",3,18,321.5,648.9,-22.5,"P"],["P",3,19,335.3,642.9,-24.6,"P"],["P",3,20,349.1,636.2,-26.6,"P"]];
SEATS.forEach(([z,r,n,x,y,a,p])=>{const id=z+r+'-'+n;seats[id]={id,z,r,n,x,y,a,p,st:0}});
const RN={1:'Banyan I',2:'Banyan II'};
const $=id=>document.getElementById(id);
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const zname=k=>CF&&CF.zones[k]?CF.zones[k].name:({L:'Love Zone',G:'Gold',R:'Rose',P:'Pearl'})[k];const lab=s=>zname(s.p)+' \xB7 Row '+s.r+' \xB7 Seat '+s.n;
const fmt=v=>Number(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const amtH=v=>{const[b,c]=fmt(v).split('.');return b+'.<em>'+c+'</em>'};
const SRC=(()=>{try{const u=new URLSearchParams(location.search),c=x=>String(x||'').toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,20);
// explicit tag first (src/ref, then utm_source as used in our emails); then where the click came from: fbclid = any Facebook/Instagram link or ad, openExternalBrowser = opened from inside LINE
let v=c(u.get('src')||u.get('ref')||u.get('utm_source'));if(!v&&u.get('fbclid'))v='facebook';if(!v&&u.get('openExternalBrowser'))v='line-app';if(v){localStorage.setItem('src',JSON.stringify({s:v,t:Date.now()}))}else{const o=JSON.parse(localStorage.getItem('src')||'null');if(o&&Date.now()-o.t<30*864e5)v=o.s}return v}catch(e){return ''}})();
const base=ids=>ids.reduce((tt,i)=>tt+CF.zones[seats[i].p].price,0);
const NB=()=>sel.filter(i=>seats[i].p!=='L');// Family discount never applies to Love Zone sofas (Nath 30 Dec 2026)
const BK=()=>(CF&&CF.bulk)||[[8,20],[4,15]];
const bulkP=n=>{for(const b of BK())if(n>=b[0])return b[1];return 0};
const bulkNext=n=>{let nx=null;for(const b of BK())if(n<b[0])nx=b;return nx};
const bulkMsg=n=>{const p=bulkP(n),nx=bulkNext(n);let m=p?'\u2713 \u0E2A\u0E48\u0E27\u0E19\u0E25\u0E14 Family '+p+'% \u0E17\u0E38\u0E01\u0E43\u0E1A / '+p+'% off all seats'+(sel.some(i=>seats[i].p==='L')?' (\u0E44\u0E21\u0E48\u0E23\u0E27\u0E21 Love Zone / except Love Zone)':''):'';if(nx&&n>0&&nx[0]-n<=(nx[0]>=8?2:1)){const k=nx[0]-n;m+=(m?'<br>':'')+'\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E2D\u0E35\u0E01 '+k+' \u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 \u0E25\u0E14 '+nx[1]+'% \u0E17\u0E38\u0E01\u0E43\u0E1A / +'+k+' seat'+(k>1?'s':'')+' = '+nx[1]+'% off'}return m};
const API='';const API0=API?API.replace(/\\/e\\/[\\w-]+$/,''):'https://operasiam-tickets.maxproduction-co-ltd.workers.dev';// the copy on tickets.maxproduction.co.th has no API filled in: use the Worker
const PK='pend_love'; // pending online payment, read again when the buyer comes back from Beam
// two shows, one page: the buyer picks the day first; each day is its own event with its own seats
const DAYS={love2027sat:{d:13,en:'Sat 13 Feb',th:'\u0E40\u0E2A\u0E32\u0E23\u0E4C 13 \u0E01.\u0E1E.',long:'Saturday 13 February 2027',lth:'\u0E40\u0E2A\u0E32\u0E23\u0E4C\u0E17\u0E35\u0E48 13'},love2027:{d:14,en:'Sun 14 Feb',th:'\u0E2D\u0E32\u0E17\u0E34\u0E15\u0E22\u0E4C 14 \u0E01.\u0E1E.',long:'Sunday 14 February 2027',lth:'\u0E2D\u0E32\u0E17\u0E34\u0E15\u0E22\u0E4C\u0E17\u0E35\u0E48 14'}};
let EVID=(()=>{const d=new URLSearchParams(location.search).get('d');return d==='13'?'love2027sat':d==='14'?'love2027':''})();
const DAYTXT=()=>EVID?DAYS[EVID].en+' \xB7 '+DAYS[EVID].th+' \xB7 19:00':'';
const run=(fn,...a)=>runEv(EVID,fn,...a);const runEv=async(ev,fn,...a)=>{const r=await fetch(API0+'/e/'+ev+'?api='+fn+'&a='+encodeURIComponent(JSON.stringify(a))+'&_='+Date.now(),{credentials:'omit',cache:'no-store'});const j=await r.json();if(!j.ok)throw new Error(j.error);return j.result};

let h='<path d="M40 200 Q190 232 340 200 L322 212 Q190 246 58 212 Z" fill="#f7cdd8"/><text x="190" y="214" text-anchor="middle" font-size="11" font-weight="700" letter-spacing="3" fill="#8a2b45">\u0E40\u0E27\u0E17\u0E35 \xB7 STAGE \xB7 ORCHESTRA</text>';
h+='<g id="rm">';{const ZR={L:[[1,262],[2,323]],G:[],R:[],P:[]};SEATS.forEach(([z,r,n,x,y])=>{if(z!=='L'&&n===1)ZR[z].push([r,y])});const ZY={};for(const k in ZR){const ys=ZR[k].map(v=>v[1]);ZY[k]=[Math.min(...ys),Math.max(...ys)];ZR[k].forEach(([r,y])=>{h+='<text x="14" y="'+(y+3)+'" text-anchor="middle" font-size="9" font-weight="700" fill="'+COL[k]+'">'+r+'</text>'})}
for(const k in ZY){const[a,b]=ZY[k],c=(a+b)/2;h+='<line x1="2" y1="'+(a-6)+'" x2="2" y2="'+(b+6)+'" stroke="'+COL[k]+'" stroke-width="2" stroke-linecap="round"/><text id="zl'+k+'" x="-8" y="'+c+'" text-anchor="middle" font-size="11" font-weight="700" fill="'+COL[k]+'" transform="rotate(-90 -8 '+c+')">'+({L:'Love Zone',G:'Gold',R:'Rose',P:'Pearl'})[k]+'</text>'}
h+='</g><g id="zlb"></g><text id="entry" x="190" y="700" text-anchor="middle" font-size="10" fill="var(--mute)"></text><text x="370" y="712" text-anchor="end" font-size="7" fill="#6b7788">not to scale \xB7 \u0E1C\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E27\u0E32\u0E14\u0E15\u0E32\u0E21\u0E2A\u0E31\u0E14\u0E2A\u0E48\u0E27\u0E19\u0E08\u0E23\u0E34\u0E07</text>'}
const SOFA='M-11 -8a4 4 0 0 1 4 -4H10.5V13H-7a4 4 0 0 1 -4 -4ZM-11 -5h4.5V10H-11ZM-6.5 6.5H10.5V13H-6.5Z';
for(const s of Object.values(seats))h+='<g class="seat'+(s.p==='L'?' sofa':'')+'" id="s'+s.id+'" transform="translate('+s.x.toFixed(1)+' '+s.y.toFixed(1)+') rotate('+s.a+')" tabindex="0" role="button"><g transform="scale(.95 1)">'+(s.p==='L'?'<g transform="scale('+(s.n%2?1:-1)+' 1)"><path class="ch" fill="'+COL[s.p]+'" stroke="#5a0f22" stroke-width=".8" fill-rule="nonzero" d="'+SOFA+'"/></g><text y="1">'+s.n+'</text><path class="xm" d="M-4.5 -4.5L4.5 4.5M4.5 -4.5L-4.5 4.5"/><g class="sck" transform="rotate('+(-s.a)+')"><circle r="8"/><path d="M-3.6 .2l2.4 2.5 4.6-5"/></g></g></g>':'')+(s.p==='L'?'':'<path class="ch" fill="'+COL[s.p]+'" d="M-2.3 -7H2.3A2.8 2.8 0 0 1 5.1 -4.2V-.9A2.8 2.8 0 0 1 2.3 1.9H-2.3A2.8 2.8 0 0 1 -5.1 -.9V-4.2A2.8 2.8 0 0 1 -2.3 -7ZM-4.2 .9H4.2A1.4 1.4 0 0 1 5.6 2.3V3.7A1.4 1.4 0 0 1 4.2 5.1H-4.2A1.4 1.4 0 0 1 -5.6 3.7V2.3A1.4 1.4 0 0 1 -4.2 .9ZM-5.8 -1.9A1.2 1.2 0 0 1 -4.6 -.7V4.4A1.2 1.2 0 0 1 -5.8 5.6A1.2 1.2 0 0 1 -7 4.4V-.7A1.2 1.2 0 0 1 -5.8 -1.9ZM5.8 -1.9A1.2 1.2 0 0 1 7 -.7V4.4A1.2 1.2 0 0 1 5.8 5.6A1.2 1.2 0 0 1 4.6 4.4V-.7A1.2 1.2 0 0 1 5.8 -1.9ZM-5 5H-3.6V7H-5ZM3.6 5H5V7H3.6Z"/><text y="-2.4">'+s.n+'</text><path class="xm" d="M-2.7 -3.4L2.7 2M2.7 -3.4L-2.7 2"/><g class="sck" transform="rotate('+(-s.a)+')"><circle r="8"/><path d="M-3.6 .2l2.4 2.5 4.6-5"/></g></g></g>');
const svg=$('map');svg.innerHTML=h;
let ZM=1;const setZ=z=>{const sc=$('sc');const cx=(sc.scrollLeft+sc.clientWidth/2)/(sc.scrollWidth||1),cy=(sc.scrollTop+sc.clientHeight/2)/(sc.scrollHeight||1);ZM=Math.max(1,Math.min(3,z));svg.style.width=(ZM*100)+'%';sc.scrollLeft=cx*sc.scrollWidth-sc.clientWidth/2;sc.scrollTop=cy*sc.scrollHeight-sc.clientHeight/2;$('zout').disabled=ZM<=1;$('zin').disabled=ZM>=3};
$('zin').onclick=()=>setZ(ZM+0.5);$('zout').onclick=()=>setZ(ZM-0.5);setZ(window.innerWidth<600?2:1);
// zone first (Nath 30 Dec 2026, same as /vienna): tap a zone, then see only that zone's own rows
const ZL={};for(const s of Object.values(seats)){const R=ZL[s.p]=ZL[s.p]||{};(R[s.r]=R[s.r]||[]).push(s)}
for(const g in ZL)for(const r in ZL[g])ZL[g][r].sort((a,b)=>a.n-b.n);
const zrows=g=>Object.keys(ZL[g]).length,zall=g=>Object.values(ZL[g]).flat();
const ZTH={L:'\u0E40\u0E25\u0E34\u0E1F\u0E42\u0E0B\u0E19 \xB7 \u0E42\u0E0B\u0E1F\u0E32\u0E04\u0E39\u0E48',G:'\u0E42\u0E01\u0E25\u0E14\u0E4C',R:'\u0E42\u0E23\u0E2A',P:'\u0E40\u0E1E\u0E34\u0E23\u0E4C\u0E25'};
const zbb=g=>{const a=zall(g),xs=a.map(s=>s.x),ys=a.map(s=>s.y);return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]};
// overview: each zone drawn where its seats really are (one band per row)
const zband=g=>{const R=Object.values(ZL[g]).map(l=>l.slice().sort((a,b)=>a.x-b.x)).sort((a,b)=>a[0].y+a[a.length-1].y-b[0].y-b[b.length-1].y),m=g==='L'?15:9,off=(l0,sg)=>{const E=(p,q)=>{const d=Math.hypot(p.x-q.x,p.y-q.y)||1,k=m*.9;return {x:p.x+(p.x-q.x)/d*k,y:p.y+(p.y-q.y)/d*k}},l=[E(l0[0],l0[1]),...l0,E(l0[l0.length-1],l0[l0.length-2])];return l.map((s,i)=>{const a=l[Math.max(0,i-1)],b=l[Math.min(l.length-1,i+1)];let tx=b.x-a.x,ty=b.y-a.y;const d=Math.hypot(tx,ty)||1;tx/=d;ty/=d;let nx=-ty,ny=tx;if(ny*sg<0){nx=-nx;ny=-ny}return [s.x+nx*m,s.y+ny*m]})},F=off(R[0],-1),B=off(R[R.length-1],1).reverse(),cap=(p,q,sx)=>[(p[0]+q[0])/2+sx*m*.8,(p[1]+q[1])/2],P=[...F,cap(F[F.length-1],B[0],1),...B,cap(B[B.length-1],F[0],-1)],n=P.length,f=v=>v.toFixed(1);let d='M'+f(P[0][0])+' '+f(P[0][1]);for(let i=0;i<n;i++){const p0=P[(i-1+n)%n],p1=P[i],p2=P[(i+1)%n],p3=P[(i+2)%n];d+='C'+f(p1[0]+(p2[0]-p0[0])/6)+' '+f(p1[1]+(p2[1]-p0[1])/6)+' '+f(p2[0]-(p3[0]-p1[0])/6)+' '+f(p2[1]-(p3[1]-p1[1])/6)+' '+f(p2[0])+' '+f(p2[1])}return d+'Z'};
const zroom='<rect x="-6" y="190" width="392" height="540" rx="14" fill="#fff8fa" stroke="#e3a3b3" stroke-width="1.5"/><path d="M40 200 Q190 232 340 200 L322 212 Q190 246 58 212 Z" fill="#f7cdd8"/><line x1="240" y1="730" x2="318" y2="730" stroke="#fff" stroke-width="5"/><path d="M270.0 724.0v-16m-3 5 3-5 3 5M280.0 708.0v16m-3-5 3 5 3-5" stroke="#d9466a" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="279" y="745" text-anchor="middle" font-size="9" font-weight="700" fill="#d9466a">\u0E17\u0E32\u0E07\u0E40\u0E02\u0E49\u0E32 Banyan I \xB7 Entrance</text><rect x="168" y="752" width="236" height="40" rx="6" fill="#fff3f6" stroke="#e3a3b3" stroke-width="1.2"/><text x="286" y="770" text-anchor="middle" font-size="10" font-weight="700" fill="#8a2b45">\u0E25\u0E47\u0E2D\u0E1A\u0E1A\u0E35\u0E49 \xB7 Lobby Entrance</text><text x="286" y="783" text-anchor="middle" font-size="8" fill="#9a5a6c">\u0E25\u0E34\u0E1F\u0E15\u0E4C\u0E0A\u0E31\u0E49\u0E19 10 \xB7 10th floor lifts</text><g><rect x="392" y="250" width="30" height="24" rx="3" fill="#b9a1aa"/><text x="407" y="260" text-anchor="middle" font-size="6.5" font-weight="700" fill="#fff">\u0E40\u0E2A\u0E32</text><text x="407" y="268" text-anchor="middle" font-size="6" font-weight="700" fill="#fff">Column</text></g><g><rect x="392" y="462" width="30" height="24" rx="3" fill="#b9a1aa"/><text x="407" y="472" text-anchor="middle" font-size="6.5" font-weight="700" fill="#fff">\u0E40\u0E2A\u0E32</text><text x="407" y="480" text-anchor="middle" font-size="6" font-weight="700" fill="#fff">Column</text></g><g><rect x="392" y="700" width="30" height="24" rx="3" fill="#b9a1aa"/><text x="407" y="710" text-anchor="middle" font-size="6.5" font-weight="700" fill="#fff">\u0E40\u0E2A\u0E32</text><text x="407" y="718" text-anchor="middle" font-size="6" font-weight="700" fill="#fff">Column</text></g><text x="430" y="480" font-size="8" font-weight="700" fill="#b9a1aa" transform="rotate(90 430 480)" text-anchor="middle">BANYAN II</text>';
const zshape=(g,o,dots)=>'<path class="zb" d="'+zband(g)+'" fill="'+COL[g]+'" stroke="'+COL[g]+'"'+(o||'')+'/>'+(dots?'<g class="zc" fill="'+COL[g]+'">'+zall(g).map(s=>{const c=$('s'+s.id).querySelector('.ch');return '<g transform="translate('+s.x.toFixed(1)+' '+s.y.toFixed(1)+') rotate('+s.a+') scale('+(s.p==='L'&&!(s.n%2)?-.95:.95)+' 1)"><path d="'+c.getAttribute('d')+'"/></g>'}).join('')+'</g>':'');
const zt=(x,y,f,t,c,i)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+f+'" font-weight="800" fill="'+(c||'#fff')+'"'+(i?' id="'+i+'"':'')+'>'+t+'</text>';
$('zmap').innerHTML=zroom+zt(190,222,10,'\u0E40\u0E27\u0E17\u0E35 \xB7 STAGE \xB7 ORCHESTRA','#8a2b45')+ZK.map(g=>{const b=zbb(g),y=(b[1]+b[3])/2,k='#1a0710';return '<g class="zone" data-z="'+g+'" tabindex="0" role="button" aria-label="'+({L:'Love Zone',G:'Gold',R:'Rose',P:'Pearl'})[g]+'">'+zshape(g,'',1)+zt(190,y+1,15,({L:'\u0E40\u0E25\u0E34\u0E1F\u0E42\u0E0B\u0E19 <tspan font-size="10" font-weight="600" fill="#8a2b45">Love Zone</tspan>',G:'\u0E42\u0E01\u0E25\u0E14\u0E4C <tspan font-size="10" font-weight="600" fill="#8a2b45">Gold</tspan>',R:'\u0E42\u0E23\u0E2A <tspan font-size="10" font-weight="600" fill="#8a2b45">Rose</tspan>',P:'\u0E40\u0E1E\u0E34\u0E23\u0E4C\u0E25 <tspan font-size="10" font-weight="600" fill="#8a2b45">Pearl</tspan>'})[g],'#5c1428')+zt(190,y+14,9.5,'','#5c1428','zp'+g)+'</g>'}).join('');
let ZC=null;const SLD=()=>$('ld').hidden;
const vbox=()=>{if(!ZC)return svg.setAttribute('viewBox','-28 186 410 536');const b=zbb(ZC),top=ZC==='L'?190:b[1]-26;svg.setAttribute('viewBox',[-28,top,410,b[3]-top+26].join(' '))};
function zhead(){if(!ZC)return;const P=CF&&CF.zones[ZC],l=zall(ZC).filter(s=>!s.st).length,m=ZC==='L'?2:1;$('zn').textContent=(P?P.name:ZC)+(P?' \xB7 \u0E3F'+(P.price*m).toLocaleString()+(m>1?' / \u0E04\u0E39\u0E48 \xB7 per sofa':''):'');$('zs').innerHTML=ZTH[ZC]+' \xB7 '+zrows(ZC)+' \u0E41\u0E16\u0E27 / rows'+(SLD()?' \xB7 '+(l?'\u0E40\u0E2B\u0E25\u0E37\u0E2D '+(m>1?l/2+' \u0E15\u0E31\u0E27 / '+l/2+' sofas':l+' \u0E17\u0E35\u0E48 / '+l+' left'):'\u0E40\u0E15\u0E47\u0E21\u0E41\u0E25\u0E49\u0E27 / Sold out'):'')}
function showZ(g,go){ZC=g;document.body.classList.toggle('inz',!!g);$('zp').hidden=!!g||!!ADM;$('mc').hidden=!g&&!ADM;
if(g){const c=COL[g],lb=(x,y,a,n)=>'<text x="'+x+'" y="'+(y-1)+'" text-anchor="'+a+'" font-size="8.5" font-weight="700" fill="'+c+'">\u0E41\u0E16\u0E27 '+n+'<tspan x="'+x+'" dy="8" font-size="6.6">Row '+n+'</tspan></text>';let o='';
for(const r in ZL[g]){const l=ZL[g][r],a=l[0],b=l[l.length-1];o+=lb(a.x-(g==='L'?15:10),a.y,'end',r)+lb(b.x+(g==='L'?15:10),b.y,'start',r)}
$('zlb').innerHTML=o;Object.values(seats).forEach(s=>$('s'+s.id).classList.toggle('oz',s.p!==g));$('zst').textContent='\u25B2 \u0E40\u0E27\u0E17\u0E35 / Stage';
$('zmini').innerHTML=zroom+ZK.map(k=>zshape(k,k===g?'':' opacity=".22"')).join('');zhead()}else Object.values(seats).forEach(s=>$('s'+s.id).classList.remove('oz'));
vbox();setZ(1);if(g)setZ(innerWidth<600?1.6:1);
if(go)setTimeout(()=>{try{$(g?'mc':'zp').scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}},120)}
function openZ(g){try{history.state&&history.state.z?history.replaceState({z:g},''):history.pushState({z:g},'')}catch(e){}showZ(g,1)}
addEventListener('popstate',()=>{if(ADM)return;const g=(history.state||{}).z;if(location.hash==='#book'&&(g||null)!==ZC)showZ(g||null,!!ZC)});
document.querySelectorAll('#zmap .zone').forEach(g=>{g.onclick=()=>openZ(g.dataset.z);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openZ(g.dataset.z)}}});
$('pr').onclick=e=>{const b=e.target.closest('[data-z]');if(b)openZ(b.dataset.z)};
$('zb').onclick=()=>{if((history.state||{}).z)history.back();else showZ(null,1)};
function zones(){if(!CF)return;const gl={L:0,G:0,R:0,P:0};Object.values(seats).forEach(s=>{if(!s.st)gl[s.p]++});const SL=SLD();
ZK.forEach(g=>{const P=CF.zones[g],m=g==='L'?2:1,el=$('zp'+g);if(P&&el)el.textContent='\u0E3F'+(P.price*m).toLocaleString()+(m>1?' / \u0E04\u0E39\u0E48 pair':'')+(!SL?'':gl[g]?' \xB7 \u0E40\u0E2B\u0E25\u0E37\u0E2D '+(m>1?gl[g]/2+' \u0E15\u0E31\u0E27 / sofas':gl[g]+' \u0E17\u0E35\u0E48 / left'):' \xB7 \u0E40\u0E15\u0E47\u0E21 / Sold out')});
document.querySelectorAll('#zmap .zone').forEach(g=>g.classList.toggle('so',SL&&!gl[g.dataset.z]));zhead();
$('pr').innerHTML=ZK.filter(g=>CF.zones[g]).map(g=>{const Z=CF.zones[g],m=g==='L'?2:1,n=sel.filter(i=>seats[i].p===g).length;return '<button type="button" class="pc'+(SL&&!gl[g]?' so':'')+'" data-z="'+g+'" style="--c:'+COL[g]+'"><span>'+esc(Z.name)+'<small>'+(g==='L'?'\u0E42\u0E0B\u0E1F\u0E32\u0E04\u0E39\u0E48 \u0E0B\u0E37\u0E49\u0E2D\u0E40\u0E1B\u0E47\u0E19\u0E04\u0E39\u0E48 \xB7 Sofa for two, sold as a pair':ZTH[g]+' \xB7 '+zrows(g)+' \u0E41\u0E16\u0E27 / rows')+'</small><small>'+(!SL?'&nbsp;':gl[g]?(m>1?'\u0E40\u0E2B\u0E25\u0E37\u0E2D '+gl[g]/2+' \u0E15\u0E31\u0E27 / '+gl[g]/2+' sofas left':'\u0E40\u0E2B\u0E25\u0E37\u0E2D '+gl[g]+' \u0E17\u0E35\u0E48 / '+gl[g]+' left'):'\u0E40\u0E15\u0E47\u0E21\u0E41\u0E25\u0E49\u0E27 / Sold out')+'</small>'+(n?'<small class="pk">\u2713 \u0E40\u0E25\u0E37\u0E2D\u0E01\u0E41\u0E25\u0E49\u0E27 '+n+' \u0E17\u0E35\u0E48 / '+n+' selected</small>':'')+'</span><span class="pp">'+(Z.full>Z.price?'<small style="color:var(--acc);display:block">EARLY BIRD</small>':'')+'\u0E3F'+(Z.price*m).toLocaleString()+(m>1?'<small>/ \u0E04\u0E39\u0E48 \xB7 per sofa</small>':'')+(Z.full>Z.price?'<small style="display:block">\u0E1B\u0E01\u0E15\u0E34 / Regular \u0E3F'+(Z.full*m).toLocaleString()+'</small>':'')+'</span></button>'}).join('')}

function legend(){if(!CF)return;$('lg').innerHTML=ZK.filter(k=>CF.zones[k]).map(k=>'<span><i style="background:'+COL[k]+'"></i>'+esc(CF.zones[k].name)+' \u0E3F'+(CF.zones[k].price*(k==='L'?2:1)).toLocaleString()+(k==='L'?' / \u0E04\u0E39\u0E48 pair':'')+(CF.zones[k].full>CF.zones[k].price?' <small style="opacity:.7">(\u0E1B\u0E01\u0E15\u0E34 / Regular \u0E3F'+(CF.zones[k].full*(k==='L'?2:1)).toLocaleString()+')</small>':'')+'</span>').join('')+'<span><i class="sck">\u2713</i>'+t('sel')+'</span><span><i style="background:var(--held)"></i>'+t('held')+'</span><span><i style="background:#d4af375c;color:#ff3b3b;font-style:normal;font-weight:500;font-size:11px;line-height:16px;text-align:center">\u2715</i>'+t('sold')+'</span>'}
function applyLang(){document.querySelectorAll('[data-i]').forEach(el=>el.textContent=t(el.dataset.i));$('entry').textContent=t('entry');legend();zones();if(CF)bar();if(view)view()}

function paint(s){const g=$('s'+s.id);const A=ADM;g.classList.toggle('x',s.st===2||(s.st===3&&!A));g.classList.toggle('h',s.st===1);g.classList.toggle('s',sel.includes(s.id));g.classList.toggle('r',!!A&&s.st===3&&!A.rem.has(s.id));g.classList.toggle('pr',!!A&&A.add.has(s.id));g.classList.toggle('pu',!!A&&A.rem.has(s.id))}
const busy=(on,msg)=>{let b=$('busy');if(!on){if(b)b.remove();return}if(!b){b=document.createElement('div');b.id='busy';b.className='busy';document.body.appendChild(b)}b.innerHTML='<div><span class="spin"></span>'+msg+'</div>'};
function bar(){const b=base(sel),nb=NB(),p=bulkP(nb.length),d=Math.round(base(nb)*p/100);$('tot').innerHTML=p?'<s style="opacity:.55;font-size:.7em">\u0E3F'+b.toLocaleString()+'</s> \u0E3F'+(b-d).toLocaleString():'\u0E3F'+b.toLocaleString();const bm=bulkMsg(NB().length);$('sl').innerHTML=(sel.length?esc(sel.map(i=>lab(seats[i])).join(', ')):esc(t('none',{n:CF.max})))+(bm?'<span style="display:block;margin-top:4px;color:var(--acc);font-size:14px;line-height:1.45;font-weight:700">'+bm+'</span>':'');$('go').disabled=!sel.length;zones()}
function tog(id){const s=seats[id];if(ADM){if(s.st===0){ADM.add.has(id)?ADM.add.delete(id):ADM.add.add(id)}else if(s.st===3){ADM.rem.has(id)?ADM.rem.delete(id):ADM.rem.add(id)}else return;paint(s);admPanel();return}const pr=PAIR(s),grp=pr&&seats[pr]?[id,pr]:[id];if(grp.some(i=>seats[i].st))return;if(sel.includes(id))sel=sel.filter(x=>!grp.includes(x));else{if(sel.length+grp.length>CF.max)return;grp.forEach(i=>{if(!sel.includes(i))sel.push(i)});if(!window.__vc){window.__vc=1;PX('ViewContent',{content_ids:grp})}}grp.forEach(i=>paint(seats[i]));bar()}
svg.addEventListener('click',e=>{const g=e.target.closest('.seat');if(g&&CF){const n0=sel.length;tog(g.id.slice(1));if(sel.length>n0)tipAt(e.clientX,e.clientY)}});
function tipAt(x,y){const m=bulkMsg(NB().length);let d=$('btip');if(d)d.remove();if(!m)return;d=document.createElement('div');d.id='btip';d.className='btip';d.innerHTML=m;document.body.appendChild(d);const w=d.offsetWidth,h=d.offsetHeight,vw=innerWidth;let l=Math.min(Math.max(8,x-w/2),vw-w-8),tp=y-h-18;if(tp<8)tp=y+22;d.style.left=l+'px';d.style.top=tp+'px';requestAnimationFrame(()=>d.classList.add('on'));clearTimeout(tipAt.t);tipAt.t=setTimeout(()=>{d.classList.remove('on');setTimeout(()=>d.remove(),400)},2600)}
svg.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('seat')&&CF){e.preventDefault();tog(e.target.id.slice(1))}});

async function refresh(){try{const list=await run('getSeats');list.forEach(([id,st])=>{const s=seats[id];if(!s)return;s.st=st;if(st&&sel.includes(id)){const pr=PAIR(s);sel=sel.filter(x=>x!==id&&x!==pr);if(pr&&seats[pr])paint(seats[pr])}if(ADM){if(st!==0)ADM.add.delete(id);if(st!==3)ADM.rem.delete(id)}paint(s)});if(ADM)admPanel();$('ld').hidden=true;bar();zones()}catch(e){$('ld').textContent=t('mapfail')}}

const sh=$('sh'),bx=$('bx');const close=()=>{sh.classList.remove('on');view=null};
async function resumeBeam(){let p;try{p=JSON.parse(localStorage.getItem(PK)||'null')}catch(e){}if(!p||!p.no||cur)return;if(p.ev&&p.ev!==EVID){await setDay(p.ev)}if(Date.now()-p.__t>60*60e3){localStorage.removeItem(PK);return}let st='';try{st=((await run('orderStatus',p.no,p.email))||{}).st}catch(e){}if(st!=='done'&&Date.now()>p.exp){localStorage.removeItem(PK);return}cur=p;if(location.hash!=='#book')location.hash='#book';sh.classList.add('on');if(st==='done'){view=beamDone;beamDone()}else{view=beamView;beamView()}}
let form={};
function formView(){const keep=id=>{const el=$(id);return el?(el.type==='checkbox'?el.checked:el.value):undefined};
['fn','fe','fe2','fp'].forEach(id=>{const v=keep(id);if(v!==undefined)form[id]=v});
bx.innerHTML='<h3>'+t('buyer')+'</h3><p class="meta" id="sm"></p><form id="fm" novalidate><label for="fn">'+t('name')+'</label><input type="text" id="fn" autocomplete="name"><label for="fe">'+t('email')+'</label><input type="email" id="fe" autocomplete="email"><label for="fe2">'+t('email2')+'</label><input type="email" id="fe2" autocomplete="off"><label for="fp">'+t('phone')+'</label><input type="tel" id="fp" autocomplete="tel"><label for="fc">'+t('code')+'</label><div class="cdr"><input type="text" id="fc" autocomplete="off" autocapitalize="characters" spellcheck="false"><button type="button" id="fa">'+t('apply')+'</button></div><div class="cdm" id="cm"></div><div class="pm"><div class="pmh">'+t('paymethod')+'</div>'+(CF&&CF.beam?'':'<label class="pmo"><input type="radio" name="pm" value="qr" checked><span class="qri"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="currentColor" d="M3 3h8v8H3zm2 2v4h4V5zm8-2h8v8h-8zm2 2v4h4V5zM3 13h8v8H3zm2 2v4h4v-4zm8-2h2v2h-2zm2 2h2v2h-2zm-2 2h2v2h-2zm4-4h2v2h-2zm2 2h2v2h-2zm-2 2h2v2h-2zm2 2h2v2h-2zm-4 0h2v2h-2z"/></svg></span><span><b>Thai QR \xB7 PromptPay</b><small>'+t('pmqr')+'</small></span></label>')+'<label class="pmo pmo2'+(CF&&CF.beam?'':' off')+'"><input type="radio" name="pm" value="beam" style="position:absolute;opacity:0;pointer-events:none"'+(CF&&CF.beam?' checked':' disabled')+'><span style="flex:1"><b>\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19\u0E2D\u0E2D\u0E19\u0E44\u0E25\u0E19\u0E4C \xB7 Online payment</b><small>\u0E1A\u0E31\u0E15\u0E23\u0E40\u0E04\u0E23\u0E14\u0E34\u0E15/\u0E40\u0E14\u0E1A\u0E34\u0E15 \xB7 \u0E42\u0E2D\u0E19\u0E1C\u0E48\u0E32\u0E19\u0E18\u0E19\u0E32\u0E04\u0E32\u0E23 (QR \u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E40\u0E1E\u0E22\u0E4C) \xB7 e-Wallet<br>Credit/debit card \xB7 Bank transfer (Thai QR PromptPay) \xB7 e-Wallet</small><div class="pmx on"><span class="pmb" title="QR PromptPay"><i class="bd"><em style="font-style:normal;font-weight:800;color:#fff;background:#1a3c6e;border-radius:5px;padding:4px 6px;letter-spacing:0;white-space:nowrap"><span style="background:#fff;color:#1a3c6e;border-radius:3px;padding:0 3px;margin-right:4px;font-size:.85em">QR</span>Prompt<span style="color:#7fd3ff">Pay</span></em></i></span><span class="pmb" title="Visa"><i class="bd"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="#1A1F71" d="M9.112 8.262L5.97 15.758H3.92L2.374 9.775c-.094-.368-.175-.503-.461-.658C1.447 8.864.677 8.627 0 8.479l.046-.217h3.3a.904.904 0 01.894.764l.817 4.338 2.018-5.102zm8.033 5.049c.008-1.979-2.736-2.088-2.717-2.972.006-.269.262-.555.822-.628a3.66 3.66 0 011.913.336l.34-1.59a5.207 5.207 0 00-1.814-.333c-1.917 0-3.266 1.02-3.278 2.479-.012 1.079.963 1.68 1.698 2.04.756.367 1.01.603 1.006.931-.005.504-.602.725-1.16.734-.975.015-1.54-.263-1.992-.473l-.351 1.642c.453.208 1.289.39 2.156.398 2.037 0 3.37-1.006 3.377-2.564m5.061 2.447H24l-1.565-7.496h-1.656a.883.883 0 00-.826.55l-2.909 6.946h2.036l.405-1.12h2.488zm-2.163-2.656l1.02-2.815.588 2.815zm-8.16-4.84l-1.603 7.496H8.34l1.605-7.496z"/></svg></i></span><span class="pmb" title="Mastercard"><i class="bd"><svg class="mcl" viewBox="0 0 999.2 776" aria-hidden="true"><path d="M181.1,774.3v-51.5c0-19.7-12-32.6-32.6-32.6 c-10.3,0-21.5,3.4-29.2,14.6c-6-9.4-14.6-14.6-27.5-14.6c-8.6,0-17.2,2.6-24,12v-10.3h-18v82.4h18v-45.5c0-14.6,7.7-21.5,19.7-21.5 s18,7.7,18,21.5v45.5h18v-45.5c0-14.6,8.6-21.5,19.7-21.5c12,0,18,7.7,18,21.5v45.5H181.1z M448.1,691.9h-29.2V667h-18v24.9h-16.3 v16.3h16.3v37.8c0,18.9,7.7,30,28.3,30c7.7,0,16.3-2.6,22.3-6l-5.2-15.5c-5.2,3.4-11.2,4.3-15.5,4.3c-8.6,0-12-5.2-12-13.7v-36.9 h29.2V691.9z M600.9,690.1c-10.3,0-17.2,5.2-21.5,12v-10.3h-18v82.4h18v-46.4c0-13.7,6-21.5,17.2-21.5c3.4,0,7.7,0.9,11.2,1.7 l5.2-17.2C609.4,690.1,604.3,690.1,600.9,690.1L600.9,690.1z M370,698.7c-8.6-6-20.6-8.6-33.5-8.6c-20.6,0-34.3,10.3-34.3,26.6 c0,13.7,10.3,21.5,28.3,24l8.6,0.9c9.4,1.7,14.6,4.3,14.6,8.6c0,6-6.9,10.3-18.9,10.3c-12,0-21.5-4.3-27.5-8.6l-8.6,13.7 c9.4,6.9,22.3,10.3,35.2,10.3c24,0,37.8-11.2,37.8-26.6c0-14.6-11.2-22.3-28.3-24.9l-8.6-0.9c-7.7-0.9-13.7-2.6-13.7-7.7 c0-6,6-9.4,15.5-9.4c10.3,0,20.6,4.3,25.8,6.9L370,698.7L370,698.7z M848.9,690.1c-10.3,0-17.2,5.2-21.5,12v-10.3h-18v82.4h18v-46.4 c0-13.7,6-21.5,17.2-21.5c3.4,0,7.7,0.9,11.2,1.7L861,691C857.5,690.1,852.4,690.1,848.9,690.1L848.9,690.1z M618.9,733.1 c0,24.9,17.2,42.9,43.8,42.9c12,0,20.6-2.6,29.2-9.4l-8.6-14.6c-6.9,5.2-13.7,7.7-21.5,7.7c-14.6,0-24.9-10.3-24.9-26.6 c0-15.5,10.3-25.8,24.9-26.6c7.7,0,14.6,2.6,21.5,7.7l8.6-14.6c-8.6-6.9-17.2-9.4-29.2-9.4C636.1,690.1,618.9,708.2,618.9,733.1 L618.9,733.1L618.9,733.1z M785.4,733.1v-41.2h-18v10.3c-6-7.7-14.6-12-25.8-12c-23.2,0-41.2,18-41.2,42.9c0,24.9,18,42.9,41.2,42.9 c12,0,20.6-4.3,25.8-12v10.3h18V733.1L785.4,733.1z M719.3,733.1c0-14.6,9.4-26.6,24.9-26.6c14.6,0,24.9,11.2,24.9,26.6 c0,14.6-10.3,26.6-24.9,26.6C728.8,758.8,719.3,747.6,719.3,733.1L719.3,733.1z M503.9,690.1c-24,0-41.2,17.2-41.2,42.9 c0,25.8,17.2,42.9,42.1,42.9c12,0,24-3.4,33.5-11.2l-8.6-12.9c-6.9,5.2-15.5,8.6-24,8.6c-11.2,0-22.3-5.2-24.9-19.7h60.9 c0-2.6,0-4.3,0-6.9C542.5,707.3,527,690.1,503.9,690.1L503.9,690.1L503.9,690.1z M503.9,705.6c11.2,0,18.9,6.9,20.6,19.7h-42.9 C483.3,714.2,491,705.6,503.9,705.6L503.9,705.6z M951.1,733.1v-73.8h-18v42.9c-6-7.7-14.6-12-25.8-12c-23.2,0-41.2,18-41.2,42.9 c0,24.9,18,42.9,41.2,42.9c12,0,20.6-4.3,25.8-12v10.3h18V733.1L951.1,733.1z M885,733.1c0-14.6,9.4-26.6,24.9-26.6 c14.6,0,24.9,11.2,24.9,26.6c0,14.6-10.3,26.6-24.9,26.6C894.4,758.8,885,747.6,885,733.1L885,733.1z M282.4,733.1v-41.2h-18v10.3 c-6-7.7-14.6-12-25.8-12c-23.2,0-41.2,18-41.2,42.9c0,24.9,18,42.9,41.2,42.9c12,0,20.6-4.3,25.8-12v10.3h18V733.1L282.4,733.1z M215.5,733.1c0-14.6,9.4-26.6,24.9-26.6c14.6,0,24.9,11.2,24.9,26.6c0,14.6-10.3,26.6-24.9,26.6 C224.9,758.8,215.5,747.6,215.5,733.1z"/><rect x="364" y="66.1" fill="#FF5A00" width="270.4" height="485.8"/><path fill="#EB001B" d="M382,309c0-98.7,46.4-186.3,117.6-242.9 C447.2,24.9,381.1,0,309,0C138.2,0,0,138.2,0,309s138.2,309,309,309c72.1,0,138.2-24.9,190.6-66.1C428.3,496.1,382,407.7,382,309z" /><path fill="#F79E1B" d="M999.2,309c0,170.8-138.2,309-309,309 c-72.1,0-138.2-24.9-190.6-66.1c72.1-56.7,117.6-144.2,117.6-242.9S570.8,122.7,499.6,66.1C551.9,24.9,618,0,690.1,0 C861,0,999.2,139.1,999.2,309z"/></svg></i></span><span class="pmb" title="ShopeePay"><i class="bd"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="#EE4D2D" d="M15.9414 17.9633c.229-1.879-.981-3.077-4.1758-4.0969-1.548-.528-2.277-1.22-2.26-2.1719.065-1.056 1.048-1.825 2.352-1.85a5.2898 5.2898 0 0 1 2.8838.89c.116.072.197.06.263-.039.09-.145.315-.494.39-.62.051-.081.061-.187-.068-.281-.185-.1369-.704-.4149-.983-.5319a6.4697 6.4697 0 0 0-2.5118-.514c-1.909.008-3.4129 1.215-3.5389 2.826-.082 1.1629.494 2.1078 1.73 2.8278.262.152 1.6799.716 2.2438.892 1.774.552 2.695 1.5419 2.478 2.6969-.197 1.047-1.299 1.7239-2.818 1.7439-1.2039-.046-2.2878-.537-3.1278-1.19l-.141-.11c-.104-.08-.218-.075-.287.03-.05.077-.376.547-.458.67-.077.108-.035.168.045.234.35.293.817.613 1.134.775a6.7097 6.7097 0 0 0 2.8289.727 4.9048 4.9048 0 0 0 2.0759-.354c1.095-.465 1.8029-1.394 1.9449-2.554zM11.9986 1.4009c-2.068 0-3.7539 1.95-3.8329 4.3899h7.6657c-.08-2.44-1.765-4.3899-3.8328-4.3899zm7.8516 22.5981-.08.001-15.7843-.002c-1.074-.04-1.863-.91-1.971-1.991l-.01-.195L1.298 6.2858a.459.459 0 0 1 .45-.494h4.9748C6.8448 2.568 9.1607 0 11.9996 0c2.8388 0 5.1537 2.5689 5.2757 5.7898h4.9678a.459.459 0 0 1 .458.483l-.773 15.5883-.007.131c-.094 1.094-.979 1.9769-2.0709 2.0059z"/></svg><em style="font-style:normal;font-weight:700;color:#EE4D2D">ShopeePay</em></i></span><span class="pmb" title="TrueMoney"><i class="bd"><em style="font-style:normal;font-weight:700;color:#ff6b00">TrueMoney</em></i></span><span class="pmb" title="Alipay"><i class="bd"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="#1677FF" d="M19.695 15.07c3.426 1.158 4.203 1.22 4.203 1.22V3.846c0-2.124-1.705-3.845-3.81-3.845H3.914C1.808.001.102 1.722.102 3.846v16.31c0 2.123 1.706 3.845 3.813 3.845h16.173c2.105 0 3.81-1.722 3.81-3.845v-.157s-6.19-2.602-9.315-4.119c-2.096 2.602-4.8 4.181-7.607 4.181-4.75 0-6.361-4.19-4.112-6.949.49-.602 1.324-1.175 2.617-1.497 2.025-.502 5.247.313 8.266 1.317a16.796 16.796 0 0 0 1.341-3.302H5.781v-.952h4.799V6.975H4.77v-.953h5.81V3.591s0-.409.411-.409h2.347v2.84h5.744v.951h-5.744v1.704h4.69a19.453 19.453 0 0 1-1.986 5.06c1.424.52 2.702 1.011 3.654 1.333m-13.81-2.032c-.596.06-1.71.325-2.321.869-1.83 1.608-.735 4.55 2.968 4.55 2.151 0 4.301-1.388 5.99-3.61-2.403-1.182-4.438-2.028-6.637-1.809"/></svg><em style="font-style:normal;font-weight:700;color:#1677FF">Alipay</em></i></span></div></span></label>'+(CF&&CF.beam?'':'<small class="pmn">'+t('soon')+'</small>')+'</div><div class="pdp"><label class="ck"><input type="checkbox" id="pc"><span><b>\u0E02\u0E49\u0E32\u0E1E\u0E40\u0E08\u0E49\u0E32\u0E22\u0E34\u0E19\u0E22\u0E2D\u0E21\u0E43\u0E2B\u0E49\u0E1A\u0E23\u0E34\u0E29\u0E31\u0E17 \u0E41\u0E21\u0E47\u0E01\u0E0B\u0E4C \u0E42\u0E1B\u0E23\u0E14\u0E31\u0E01\u0E0A\u0E31\u0E48\u0E19 \u0E08\u0E33\u0E01\u0E31\u0E14 (\u0E1C\u0E39\u0E49\u0E08\u0E33\u0E2B\u0E19\u0E48\u0E32\u0E22\u0E1A\u0E31\u0E15\u0E23) \u0E40\u0E01\u0E47\u0E1A\u0E41\u0E25\u0E30\u0E43\u0E0A\u0E49\u0E0A\u0E37\u0E48\u0E2D \u0E2D\u0E35\u0E40\u0E21\u0E25 \u0E41\u0E25\u0E30\u0E40\u0E1A\u0E2D\u0E23\u0E4C\u0E42\u0E17\u0E23 \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E2D\u0E2D\u0E01\u0E1A\u0E31\u0E15\u0E23 \u0E2A\u0E48\u0E07\u0E43\u0E1A\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E20\u0E32\u0E29\u0E35 \u0E41\u0E25\u0E30\u0E15\u0E34\u0E14\u0E15\u0E48\u0E2D\u0E40\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E07\u0E32\u0E19\u0E19\u0E35\u0E49</b> <span style="color:var(--acc)">*</span><small>I consent to Max Production Co., Ltd. (the ticket seller) collecting and using my name, email and phone to issue my tickets and tax invoice and to contact me about this event.</small></span></label><details><summary>\u0E2D\u0E48\u0E32\u0E19\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14 / Privacy details</summary><p>\u2022 \u0E43\u0E0A\u0E49\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E2D\u0E2D\u0E01\u0E1A\u0E31\u0E15\u0E23 \u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E01\u0E32\u0E23\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 \u0E2D\u0E2D\u0E01\u0E43\u0E1A\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E20\u0E32\u0E29\u0E35 \u0E41\u0E25\u0E30\u0E41\u0E08\u0E49\u0E07\u0E02\u0E48\u0E32\u0E27\u0E2A\u0E33\u0E04\u0E31\u0E0D\u0E02\u0E2D\u0E07\u0E07\u0E32\u0E19\u0E19\u0E35\u0E49\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19 \u0E44\u0E21\u0E48\u0E02\u0E32\u0E22\u0E2B\u0E23\u0E37\u0E2D\u0E2A\u0E48\u0E07\u0E15\u0E48\u0E2D\u0E43\u0E2B\u0E49\u0E1A\u0E38\u0E04\u0E04\u0E25\u0E2D\u0E37\u0E48\u0E19</p><p>\u2022 \u0E01\u0E32\u0E23\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19\u0E17\u0E33\u0E1C\u0E48\u0E32\u0E19 Beam \u0E23\u0E30\u0E1A\u0E1A\u0E02\u0E2D\u0E07\u0E40\u0E23\u0E32\u0E44\u0E21\u0E48\u0E40\u0E2B\u0E47\u0E19\u0E41\u0E25\u0E30\u0E44\u0E21\u0E48\u0E40\u0E01\u0E47\u0E1A\u0E40\u0E25\u0E02\u0E1A\u0E31\u0E15\u0E23\u0E40\u0E04\u0E23\u0E14\u0E34\u0E15</p><p>\u2022 \u0E40\u0E01\u0E47\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E27\u0E49\u0E15\u0E32\u0E21\u0E23\u0E30\u0E22\u0E30\u0E40\u0E27\u0E25\u0E32\u0E17\u0E35\u0E48\u0E01\u0E0E\u0E2B\u0E21\u0E32\u0E22\u0E20\u0E32\u0E29\u0E35\u0E01\u0E33\u0E2B\u0E19\u0E14 \u0E02\u0E2D\u0E14\u0E39 \u0E41\u0E01\u0E49\u0E44\u0E02 \u0E2B\u0E23\u0E37\u0E2D\u0E25\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E14\u0E49\u0E17\u0E35\u0E48 maxproduction.co.ltd@gmail.com</p><p>We use your details only for your tickets, payment, tax invoice and essential event updates, never sold or shared. Card payments are processed by Beam; we never see or store card numbers. Records are kept as required by tax law. To access, correct or delete your data, email maxproduction.co.ltd@gmail.com.</p></details><label class="ck"><input type="checkbox" id="pn"><span>\u0E23\u0E31\u0E1A\u0E02\u0E48\u0E32\u0E27\u0E04\u0E2D\u0E19\u0E40\u0E2A\u0E34\u0E23\u0E4C\u0E15\u0E04\u0E23\u0E31\u0E49\u0E07\u0E15\u0E48\u0E2D\u0E44\u0E1B\u0E17\u0E32\u0E07\u0E2D\u0E35\u0E40\u0E21\u0E25 (\u0E44\u0E21\u0E48\u0E1A\u0E31\u0E07\u0E04\u0E31\u0E1A \u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E44\u0E14\u0E49\u0E17\u0E38\u0E01\u0E40\u0E21\u0E37\u0E48\u0E2D)<small>Send me news about future concerts by email (optional, unsubscribe anytime).</small></span></label></div><div class="err" id="er"></div><div class="acts"><button type="button" id="cx">'+t('cancel')+'</button><button class="pri" type="submit" id="sb">'+t('makeqr')+'</button></div></form>';
['fn','fe','fe2','fp'].forEach(id=>{if(form[id])$(id).value=form[id]});
const sumUp=()=>{const b=base(sel),nb=NB(),bp=bulkP(nb.length),useB=bp&&!(CODE&&CODE.pct>=bp),d=useB?Math.round(base(nb)*bp/100):CODE?Math.round(b*CODE.pct/100):0;$('sm').innerHTML='<b style="color:#e8476a">'+esc(DAYTXT())+'</b><br>'+esc(sel.map(i=>lab(seats[i])).join(', '))+' \xB7 '+t('total')+' '+(d?'<s>\u0E3F'+b.toLocaleString()+'</s> <b style="color:var(--gold)">\u0E3F'+(b-d).toLocaleString()+'</b>':'\u0E3F'+b.toLocaleString());const m=$('cm');m.className='cdm'+(CODE||useB?' ok':'');m.textContent=useB?'\u0E2A\u0E48\u0E27\u0E19\u0E25\u0E14 Family '+sel.length+' \u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 \u0E25\u0E14 '+bp+'% / Family discount '+bp+'% off (\u2212\u0E3F'+d.toLocaleString()+')'+(CODE?' \xB7 \u0E14\u0E35\u0E01\u0E27\u0E48\u0E32\u0E42\u0E04\u0E49\u0E14\u0E17\u0E35\u0E48\u0E43\u0E2A\u0E48 / better than your code':''):CODE?t('codeok',{c:CODE.code,p:CODE.pct,d:d.toLocaleString()}):''};
if(CODE)$('fc').value=CODE.code;sumUp();
$('fc').oninput=()=>{if(CODE){CODE=null;sumUp()}};
$('fa').onclick=async()=>{const c=$('fc').value.trim().toUpperCase();$('fc').value=c;if(!c)return;const m=$('cm');m.className='cdm';m.innerHTML='<span class="spin"></span>\u0E01\u0E33\u0E25\u0E31\u0E07\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E42\u0E04\u0E49\u0E14\u2026 / Checking code\u2026';$('fa').disabled=true;try{CODE=await run('checkCode',c,sel.length);sumUp()}catch(err){CODE=null;sumUp();m.className='cdm bad';m.textContent=err.message}$('fa').disabled=false};
document.querySelectorAll('input[name=pm]').forEach(r=>r.onchange=()=>{$('sb').textContent=r.value==='beam'&&r.checked?'\u0E44\u0E1B\u0E2B\u0E19\u0E49\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 / Continue to payment':t('makeqr')});
$('cx').onclick=close;
$('fm').onsubmit=async e=>{e.preventDefault();const v=id=>$(id).value.trim(),er=$('er');
if(!v('fn')||!/^\\S+@\\S+\\.\\S+$/.test(v('fe'))||!v('fp')){er.textContent=t('fill');return}
if(v('fe')!==v('fe2')){er.textContent=t('mismatch');return}
if(!$('pc').checked){er.textContent='\u0E01\u0E23\u0E38\u0E13\u0E32\u0E15\u0E34\u0E4A\u0E01\u0E22\u0E34\u0E19\u0E22\u0E2D\u0E21\u0E01\u0E32\u0E23\u0E43\u0E0A\u0E49\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E01\u0E48\u0E2D\u0E19\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 / Please tick the consent box to continue';return}
$('sb').disabled=true;er.textContent='';busy(true,'<b>\u0E01\u0E33\u0E25\u0E31\u0E07\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E41\u0E25\u0E30\u0E08\u0E2D\u0E07\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07</b><br>\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E2D\u0E2A\u0E31\u0E01\u0E04\u0E23\u0E39\u0E48 \u0E2D\u0E22\u0E48\u0E32\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49<small>Checking &amp; reserving your seats\u2026<br>Please wait a moment</small>');
try{const ids=sel.slice();const pm=(document.querySelector('input[name=pm]:checked')||{}).value||(CF&&CF.beam?'beam':'qr');const o=await run('hold',ids,{name:v('fn'),email:v('fe'),phone:v('fp'),full:'',code:CODE?CODE.code:'',method:pm,pdpa:1,news:$('pn').checked?1:0,src:SRC});o.ids=ids;o.email=v('fe');o.ev=EVID;cur=o;PX('InitiateCheckout',{value:o.amt,num_items:ids.length,content_ids:ids},'ic-'+o.no);sel=[];form={};CODE=null;bar();busy(false);view=o.beam?beamView:payView;view();refresh()}
catch(err){busy(false);er.textContent=err.message||t('lockfail');$('sb').disabled=false;refresh()}}}
$('go').onclick=()=>{form={};CODE=null;view=formView;formView();sh.classList.add('on');setTimeout(()=>{try{bx.scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}},60)};

function payView(){const o=cur;bx.innerHTML='<h3>'+t('scan')+'</h3><p class="meta">'+t('order')+' '+esc(o.no)+' \xB7 <b style="color:#e8476a">'+esc(DAYTXT())+'</b> \xB7 '+o.ids.length+' '+t('seats')+'</p><div id="qrb"></div><div class="big">\u0E3F'+amtH(o.amt)+'</div><p class="cd">'+t('only')+'<br>'+t('held2')+' <b id="cd"></b></p><p class="meta" style="text-align:center">'+t('price')+' \u0E3F'+o.base.toLocaleString()+(o.disc?' \xB7 '+t('codedisc',{c:esc(o.code)}).replace('\\n',' ')+' \u2212\u0E3F'+o.disc.toLocaleString():'')+' \xB7 '+t('disc')+' \u0E3F'+fmt(o.base-(o.disc||0)-o.amt)+'</p><div class="err" id="er"></div><div class="acts"><button id="cc">'+t('cancelbk')+'</button><button class="pri" id="pd">'+t('paid')+'</button></div>';
const q=$('qrb');if(window.QRCode)new QRCode(q,{text:o.payload,width:220,height:220,correctLevel:QRCode.CorrectLevel.M});else q.textContent=t('qrfail');
clearInterval(timer);timer=setInterval(tick,1000);tick();
$('cc').onclick=async()=>{clearInterval(timer);try{await run('cancelByCustomer',o.no)}catch(e){}cur=null;close();refresh()};
$('pd').onclick=async()=>{$('pd').disabled=true;try{await run('markPaid',o.no);clearInterval(timer);view=doneView;doneView()}catch(e){$('er').textContent=e.message||t('sendfail');$('pd').disabled=false}}}
function beamView(){const o=cur;try{localStorage.setItem(PK,JSON.stringify(Object.assign({__t:Date.now()},o)))}catch(e){}bx.innerHTML='<h3>\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 / Payment</h3><p class="meta">'+t('order')+' '+esc(o.no)+' \xB7 <b style="color:#e8476a">'+esc(DAYTXT())+'</b> \xB7 '+o.ids.length+' '+t('seats')+'</p><div class="big">\u0E3F'+amtH(o.amt)+'</div>'+(o.disc?'<p class="meta" style="text-align:center">'+t('price')+' \u0E3F'+o.base.toLocaleString()+' \xB7 '+t('codedisc',{c:esc(o.code)}).replace('\\n',' ')+' \u2212\u0E3F'+o.disc.toLocaleString()+'</p>':'')+'<p>\u0E01\u0E14\u0E1B\u0E38\u0E48\u0E21\u0E14\u0E49\u0E32\u0E19\u0E25\u0E48\u0E32\u0E07\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 (\u0E41\u0E17\u0E47\u0E1A\u0E43\u0E2B\u0E21\u0E48) \u0E08\u0E48\u0E32\u0E22\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E41\u0E25\u0E49\u0E27\u0E01\u0E25\u0E31\u0E1A\u0E21\u0E32\u0E17\u0E35\u0E48\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49 \u0E23\u0E30\u0E1A\u0E1A\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E43\u0E2B\u0E49\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34 \u0E41\u0E25\u0E30\u0E2A\u0E48\u0E07\u0E1A\u0E31\u0E15\u0E23\u0E40\u0E02\u0E49\u0E32\u0E2D\u0E35\u0E40\u0E21\u0E25 <b>'+esc(o.email)+'</b><br><span class="meta">Tap the button to open the payment page in a new tab. Once paid, your tickets are confirmed automatically and emailed to you.</span></p><p class="cd">'+t('held2')+' <b id="cd"></b></p><p class="meta" id="bst" style="text-align:center"><span class="spin"></span>\u0E23\u0E2D\u0E01\u0E32\u0E23\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19\u2026 / Waiting for payment\u2026</p><div class="err" id="er"></div><div class="acts"><button id="cc">'+t('cancelbk')+'</button><a class="pri" id="bo" href="'+esc(o.url)+'" '+(window.__IAB?'':'target="_blank" rel="noopener"')+'>\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 / Open payment page</a></div>';
clearInterval(timer);timer=setInterval(tick,1000);tick();
$('cc').onclick=async()=>{clearInterval(timer);clearInterval(window.__bp);try{localStorage.removeItem(PK)}catch(e){}try{await run('cancelByCustomer',o.no)}catch(e){}cur=null;close();refresh()};
clearInterval(window.__bp);window.__bp=setInterval(async()=>{if(cur!==o){clearInterval(window.__bp);return}try{const r=await run('orderStatus',o.no,o.email);if(r.st==='done'){clearInterval(window.__bp);clearInterval(timer);view=beamDone;beamDone();refresh()}}catch(e){}},6000)}
async function addTk(o){if(!o)return;const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);const box=document.createElement('div');box.className='mytk';box.innerHTML='<p class="meta" style="text-align:center">\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14\u0E15\u0E31\u0E4B\u0E27\u2026 / Loading your tickets\u2026</p>';const acts=bx.querySelector('.acts');acts?bx.insertBefore(box,acts):bx.appendChild(box);let r;try{r=await run('myTickets',o.no,o.email)}catch(e){box.innerHTML='';return}box.innerHTML='';r.tickets.forEach(tk=>{const c=document.createElement('canvas');c.width=600;c.height=760;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,600,760);g.fillStyle='#14182f';g.fillRect(0,0,600,124);g.fillStyle='#d7be82';g.textAlign='left';g.font='700 32px Prompt, sans-serif';g.fillText(r.event,30,58);g.font='700 26px Prompt, sans-serif';g.fillText(r.when,30,100);const q=document.createElement('div');new QRCode(q,{text:tk.qr,width:340,height:340,correctLevel:QRCode.CorrectLevel.M});const qc=q.querySelector('canvas');if(qc)g.drawImage(qc,130,150,340,340);g.textAlign='center';g.fillStyle='#14182f';g.font='700 40px Prompt, sans-serif';g.fillText(tk.label,300,560);g.fillStyle='#555';g.font='400 24px Prompt, sans-serif';g.fillText(r.name+' \xB7 '+r.no,300,604);g.fillText('\u0E41\u0E2A\u0E14\u0E07 QR \u0E19\u0E35\u0E49\u0E17\u0E35\u0E48\u0E17\u0E32\u0E07\u0E40\u0E02\u0E49\u0E32 / Show this QR at the entrance',300,648);const src=c.toDataURL('image/png');const im=new Image();im.src=src;im.className='tkimg';im.alt='ticket '+tk.id;const a=document.createElement('a');a.href=src;a.download='ticket-'+r.no+'-'+tk.id+'.png';a.className='tkdl';a.textContent='\u2B07 \u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14\u0E15\u0E31\u0E4B\u0E27 \xB7 Download ('+tk.id.slice(1)+')';if(IOS){a.textContent='\u2B07 \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E15\u0E31\u0E4B\u0E27\u0E25\u0E07\u0E23\u0E39\u0E1B\u0E20\u0E32\u0E1E \xB7 Save to Photos ('+tk.id.slice(1)+')';let fl=null;c.toBlob(b=>{if(b)fl=new File([b],a.download,{type:'image/png'})},'image/png');a.onclick=e=>{if(fl&&navigator.canShare&&navigator.canShare({files:[fl]})){e.preventDefault();navigator.share({files:[fl]}).catch(()=>{})}}}box.append(im,a)});const h=document.createElement('p');h.className='tkh';h.textContent=IOS?'\u0E41\u0E15\u0E30\u0E1B\u0E38\u0E48\u0E21\u0E14\u0E49\u0E32\u0E19\u0E1A\u0E19 \u0E41\u0E25\u0E49\u0E27\u0E40\u0E25\u0E37\u0E2D\u0E01 "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E20\u0E32\u0E1E" \xB7 Tap the button, then choose "Save Image"':'\u0E2B\u0E23\u0E37\u0E2D\u0E01\u0E14\u0E04\u0E49\u0E32\u0E07\u0E17\u0E35\u0E48\u0E23\u0E39\u0E1B\u0E15\u0E31\u0E4B\u0E27\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E25\u0E07\u0E21\u0E37\u0E2D\u0E16\u0E37\u0E2D \xB7 Or press and hold the ticket to save it';box.appendChild(h);const fx=document.createElement('div');fx.innerHTML='<p class="meta" style="text-align:center">\u0E2A\u0E48\u0E07\u0E15\u0E31\u0E4B\u0E27\u0E44\u0E1B\u0E17\u0E35\u0E48 <b class="fxe"></b> \xB7 \u0E2D\u0E35\u0E40\u0E21\u0E25\u0E1C\u0E34\u0E14? <a href="#" class="fxa">\u0E41\u0E01\u0E49\u0E41\u0E25\u0E49\u0E27\u0E2A\u0E48\u0E07\u0E43\u0E2B\u0E21\u0E48 / Fix &amp; resend</a></p><div class="fxr"><input type="email" class="fxi" placeholder="\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E17\u0E35\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 / Correct email"><button type="button" class="fxb">\u0E2A\u0E48\u0E07 / Send</button></div><p class="meta fxm" style="text-align:center"></p>';box.appendChild(fx);fx.querySelector('.fxe').textContent=o.email;fx.querySelector('.fxa').onclick=e=>{e.preventDefault();fx.querySelector('.fxr').classList.add('on');fx.querySelector('.fxi').focus()};fx.querySelector('.fxb').onclick=async()=>{const ne=fx.querySelector('.fxi').value.trim(),m=fx.querySelector('.fxm'),b=fx.querySelector('.fxb');if(!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(ne)){m.textContent='\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 / Invalid email';return}b.disabled=true;m.textContent='\u0E01\u0E33\u0E25\u0E31\u0E07\u0E2A\u0E48\u0E07\u2026 / Sending\u2026';try{await run('resendTo',o.no,o.email,ne);o.email=ne;fx.querySelector('.fxe').textContent=ne;fx.querySelector('.fxr').classList.remove('on');m.textContent='\u0E2A\u0E48\u0E07\u0E15\u0E31\u0E4B\u0E27\u0E44\u0E1B\u0E17\u0E35\u0E48\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E43\u0E2B\u0E21\u0E48\u0E41\u0E25\u0E49\u0E27 / Tickets sent to the new email'}catch(e){m.textContent=e.message;b.disabled=false}}}
function beamDone(){const o=cur;try{localStorage.removeItem(PK)}catch(e){}if(!o.__px){o.__px=1;PX('Purchase',{value:o.amt,num_items:o.ids.length,content_ids:o.ids},'p-'+o.no)}bx.innerHTML='<h3>\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22 / Payment received</h3><p>\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E1A\u0E31\u0E15\u0E23\u0E41\u0E25\u0E49\u0E27 \u0E2A\u0E48\u0E07\u0E1A\u0E31\u0E15\u0E23\u0E41\u0E25\u0E30\u0E43\u0E1A\u0E01\u0E33\u0E01\u0E31\u0E1A\u0E20\u0E32\u0E29\u0E35\u0E44\u0E1B\u0E17\u0E35\u0E48 <b>'+esc(o.email)+'</b> \u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22<br><span class="meta">Your tickets and tax invoice have been emailed to you.</span></p><p class="meta">'+t('keep',{o:esc(o.no)})+'</p><div class="acts"><button class="pri" id="ok">'+t('ok')+'</button></div>';$('ok').onclick=()=>{cur=null;close()};addTk(o)}
function doneView(){const o=cur;if(!o.__px){o.__px=1;PX('Purchase',{value:o.amt,num_items:o.ids.length,content_ids:o.ids},'p-'+o.no)}bx.innerHTML='<h3>'+t('got')+'</h3><p>'+t('gotmsg',{a:'\u0E3F'+amtH(o.amt),e:'<b>'+esc(o.email)+'</b>'})+'</p><p class="meta">'+t('keep',{o:esc(o.no)})+'</p><div class="acts"><button class="pri" id="ok">'+t('ok')+'</button></div>';$('ok').onclick=()=>{cur=null;close()};addTk(o)}
function expView(){bx.innerHTML='<h3>'+t('expired')+'</h3><p>'+t('expmsg',{o:esc(cur.no)})+'</p><div class="acts"><button class="pri" id="ok">'+t('ok')+'</button></div>';$('ok').onclick=()=>{cur=null;close();refresh()}}
function tick(){if(!cur)return;const s=Math.max(0,Math.round((cur.exp-Date.now())/1000));const el=$('cd');if(el)el.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+' '+t('min');
if(!s){clearInterval(timer);view=expView;expView()}}

function admPanel(){const p=$('adm');if(!ADM){p.hidden=true;p.innerHTML='';return}p.hidden=false;
if(!p.dataset.built){p.dataset.built=1;p.innerHTML='<b>\u0E42\u0E2B\u0E21\u0E14\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48 \xB7 \u0E01\u0E31\u0E19\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E41\u0E02\u0E01\u0E40\u0E0A\u0E34\u0E0D / Staff mode \xB7 Guest seat hold</b><p>\u0E41\u0E15\u0E30\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E27\u0E48\u0E32\u0E07\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E01\u0E31\u0E19\u0E44\u0E27\u0E49 (\u0E2A\u0E35\u0E21\u0E48\u0E27\u0E07) \xB7 \u0E41\u0E15\u0E30\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E2A\u0E35\u0E21\u0E48\u0E27\u0E07\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E1B\u0E25\u0E48\u0E2D\u0E22\u0E04\u0E37\u0E19 \u0E41\u0E25\u0E49\u0E27\u0E01\u0E14\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01<br>Tap free seats to hold them (purple) \xB7 tap a purple seat to release it, then Save.</p><div class="row"><input type="text" id="an" maxlength="60" placeholder="\u0E01\u0E31\u0E19\u0E44\u0E27\u0E49\u0E43\u0E2B\u0E49\u0E43\u0E04\u0E23 / For whom (e.g. VIP \u0E04\u0E38\u0E13\u2026)"><button class="sv" id="as">\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01 / Save</button><button id="ax">\u0E2D\u0E2D\u0E01 / Exit</button></div><small id="ai"></small>';
$('as').onclick=admSave;$('ax').onclick=()=>{ADM=null;showZ(null);delete p.dataset.built;admPanel();Object.values(seats).forEach(paint);$('go').hidden=false;bar()}}
const n=Object.values(seats).filter(s=>s.st===3).length;$('ai').textContent='\u0E01\u0E31\u0E19\u0E44\u0E27\u0E49\u0E41\u0E25\u0E49\u0E27 / Held: '+n+' \u0E17\u0E35\u0E48 \xB7 \u0E23\u0E2D\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01 / Pending: +'+ADM.add.size+' / \u2212'+ADM.rem.size}
async function admSave(){if(!ADM.add.size&&!ADM.rem.size)return;$('as').disabled=true;$('ai').textContent='\u0E01\u0E33\u0E25\u0E31\u0E07\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u2026 / Saving\u2026';
try{const r=await run('adminSave',ADM.pin,[...ADM.add],[...ADM.rem],$('an').value);ADM.add.clear();ADM.rem.clear();await refresh();$('ai').textContent='\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E41\u0E25\u0E49\u0E27 / Saved: +'+r.added+' / \u2212'+r.released+(r.skipped.length?' \xB7 \u0E02\u0E49\u0E32\u0E21 (\u0E44\u0E21\u0E48\u0E27\u0E48\u0E32\u0E07) / Skipped: '+r.skipped.join(', '):'')}
catch(e){$('ai').textContent=e.message}$('as').disabled=false}
if($('stf'))$('stf').onclick=()=>{view=null;bx.innerHTML='<h3>\u0E40\u0E08\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48 / Staff</h3><form id="pf"><label for="pp">PIN</label><input type="tel" id="pp" inputmode="numeric" autocomplete="off" style="width:100%;min-height:52px;font-size:22px;letter-spacing:.3em;border:1px solid var(--line);border-radius:10px;padding:8px 12px;background:var(--bg);color:var(--ink)"><div class="err" id="pe"></div><div class="acts"><button type="button" id="pc">'+t('cancel')+'</button><button class="pri" type="submit" id="pk">OK</button></div></form>';sh.classList.add('on');
$('pc').onclick=close;setTimeout(()=>{try{bx.scrollIntoView({block:'start',behavior:'smooth'});$('pp').focus()}catch(e){}},60);
$('pf').onsubmit=async e=>{e.preventDefault();const pin=$('pp').value.trim();$('pk').disabled=true;try{await run('adminSeats',pin);ADM={pin,add:new Set(),rem:new Set()};sel=[];close();showZ(null);$('go').hidden=true;Object.values(seats).forEach(paint);admPanel();bar();try{$('mc').scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}}catch(err){$('pe').textContent=err.message;$('pk').disabled=false}}};

(()=>{const g=document.getElementById('burst');if(!g)return;let h='',r=Math.random;const cx=300,cy=230;for(let i=0;i<120;i++){const a=2*Math.PI*i/120+(r()-.5)*.016,L=330+r()*230,r0=4+r()*10;h+='<line x1="'+(cx+r0*Math.cos(a)).toFixed(1)+'" y1="'+(cy+r0*Math.sin(a)).toFixed(1)+'" x2="'+(cx+L*Math.cos(a)).toFixed(1)+'" y2="'+(cy+L*Math.sin(a)).toFixed(1)+'" stroke="#348dcc" stroke-opacity=".45" stroke-width="'+(.45+r()*.35).toFixed(2)+'"/>'}g.innerHTML=h})();const fitL=()=>{const l=document.querySelector('.lede'),b=document.getElementById('burst');if(!l||!b)return;l.style.marginTop='';const m=parseFloat(getComputedStyle(l).marginTop)||0,d=b.getBoundingClientRect().bottom-l.getBoundingClientRect().top;if(d>0)l.style.marginTop=(m+d+12)+'px'};addEventListener('load',fitL);addEventListener('resize',fitL);document.fonts&&document.fonts.ready.then(fitL);fitL();
async function dayLeft(){for(const ev in DAYS){try{const l=await runEv(ev,'getSeats');const n=l.filter(x=>!x[1]).length;$('dl_'+ev).textContent='\u0E40\u0E2B\u0E25\u0E37\u0E2D '+n+' \u0E17\u0E35\u0E48 \xB7 '+n+' seats left'}catch(e){}}}
async function setDay(ev){if(!DAYS[ev])return;const ch=ev!==EVID;EVID=ev;document.body.classList.remove('noday');document.querySelectorAll('#days button').forEach(b=>b.classList.toggle('on',b.dataset.ev===ev));const D=DAYS[ev];$('dEn').textContent=D.long;$('dTh').innerHTML='<u>'+D.lth+'</u> <u>\u0E01\u0E38\u0E21\u0E20\u0E32\u0E1E\u0E31\u0E19\u0E18\u0E4C 2570</u>';
try{const u=new URL(location.href);u.searchParams.set('d',D.d);history.replaceState(null,'',u)}catch(e){}
if(ch||!CF){sel=[];Object.values(seats).forEach(s=>{s.st=0;paint(s)});$('ld').hidden=false;$('ld').textContent=t('loading');const c=await run('getConfig');CF=c;$('tst').hidden=!c.test;$('eb').hidden=!c.early;applyLang();await refresh()}}
document.querySelectorAll('#days button').forEach(b=>b.onclick=()=>setDay(b.dataset.ev).catch(()=>{$('ld').textContent=t('cfgfail')}));
if(!EVID)document.body.classList.add('noday');
applyLang();dayLeft();setInterval(dayLeft,30000);
(EVID?setDay(EVID):Promise.resolve()).then(()=>{setTimeout(resumeBeam,300);setInterval(()=>{if(EVID)refresh()},15000)}).catch(()=>{$('ld').textContent=t('cfgfail')});
}
<\/script>
<script>(function(){var first=true;function set(){var b=location.hash==='#book';document.body.classList.toggle('book',b);var a=document.getElementById('about');if(a)a.open=true;if(!first)window.scrollTo(0,0);first=false;setTimeout(function(){window.dispatchEvent(new Event('resize'))},60);}window.addEventListener('hashchange',set);set();})();<\/script>
<script>/* in-app browser banner */(function(){if(!window.__IAB)return;var ios=/iPhone|iPad|iPod/.test(navigator.userAgent),a=window.__IAB==='app'?'':' '+window.__IAB,d=document.createElement('div');d.id='iab';d.style.cssText='position:fixed;left:0;right:0;top:0;z-index:99999;background:#b3261e;color:#fff;font:14px/1.45 system-ui,-apple-system,sans-serif;padding:10px 38px 10px 12px;box-shadow:0 2px 10px rgba(0,0,0,.35)';d.innerHTML='<b>\u0E04\u0E38\u0E13\u0E01\u0E33\u0E25\u0E31\u0E07\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49\u0E43\u0E19\u0E41\u0E2D\u0E1B'+a+'</b> \u0E0B\u0E36\u0E48\u0E07\u0E2D\u0E32\u0E08\u0E08\u0E48\u0E32\u0E22\u0E40\u0E07\u0E34\u0E19\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E14 <b>'+(ios?'\u22EF \u0E2B\u0E23\u0E37\u0E2D \u2197 \u0E21\u0E38\u0E21\u0E08\u0E2D \u0E41\u0E25\u0E49\u0E27\u0E40\u0E25\u0E37\u0E2D\u0E01 \u201C\u0E40\u0E1B\u0E34\u0E14\u0E43\u0E19 Safari\u201D':'\u22EE \u0E21\u0E38\u0E21\u0E02\u0E27\u0E32\u0E1A\u0E19 \u0E41\u0E25\u0E49\u0E27\u0E40\u0E25\u0E37\u0E2D\u0E01 \u201C\u0E40\u0E1B\u0E34\u0E14\u0E43\u0E19\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u201D')+'</b><br><small style="opacity:.9">You are in the'+a+' in-app browser and payment may fail. Tap '+(ios?'\u22EF or \u2197 \u2192 Open in Safari':'\u22EE \u2192 Open in browser')+'.</small><br><button id="iabc" style="margin-top:6px;background:#fff;color:#b3261e;border:0;border-radius:6px;padding:5px 10px;font-weight:700">\u0E04\u0E31\u0E14\u0E25\u0E2D\u0E01\u0E25\u0E34\u0E07\u0E01\u0E4C / Copy link</button><button id="iabx" aria-label="close" style="position:absolute;right:6px;top:4px;background:none;border:0;color:#fff;font-size:22px">\xD7</button>';document.body.appendChild(d);document.getElementById('iabx').onclick=function(){d.remove()};document.getElementById('iabc').onclick=function(){var x=location.href.replace(/([?&])openExternalBrowser=1&?/,'$1').replace(/[?&]$/,''),b=this;function ok(){b.textContent='\u0E04\u0E31\u0E14\u0E25\u0E2D\u0E01\u0E41\u0E25\u0E49\u0E27 \u0E27\u0E32\u0E07\u0E43\u0E19\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u0E44\u0E14\u0E49\u0E40\u0E25\u0E22 / Copied'}if(navigator.clipboard)navigator.clipboard.writeText(x).then(ok,function(){prompt('',x)});else prompt('',x)}})();<\/script>
</body>
</html>
`;

// src/index.js
var PAGES = { fidelio: ["fidelio2027", fidelio_default], johnwilliams: ["jw2027", johnwilliams_default], love: ["love2027", love_default] };
var J = (o, s = 200, h = {}) => new Response(JSON.stringify(o), {
  status: s,
  headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*", ...h }
});
var Err = class extends Error {
};
var fail = (m) => {
  throw new Err(m);
};
var now = () => Date.now();
var hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
var clean = (s, n = 120) => String(s ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n);
var EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
var index_default = {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return J({}, 204, { "access-control-allow-headers": "content-type,x-admin-key" });
    try {
      const m = url.pathname.match(/^\/e\/([a-z0-9]+)\/?$/);
      if (m) {
        const fn = url.searchParams.get("api");
        let a = [];
        try {
          a = JSON.parse(url.searchParams.get("a") || "[]");
        } catch {
          fail("bad args");
        }
        if (!Array.isArray(a)) fail("bad args");
        const result = await api(env, ctx, m[1], fn, a, req);
        return J({ ok: true, result });
      }
      if (url.pathname === "/c" && req.method === "POST") return await count(env, req);
      if (url.pathname === "/n") return await signup(env, req, url);
      if (url.pathname === "/g") return await performer(env, req, url, ctx);
      if (url.pathname === "/n/off") return await unsubscribe(env, req, url);
      if (url.pathname === "/beam/webhook" && req.method === "POST") return await beamWebhook(env, req);
      const pg = url.pathname.match(/^\/(fidelio|johnwilliams|love)\/?$/);
      if (pg && req.method === "GET") {
        if (!url.pathname.endsWith("/")) return Response.redirect(url.origin + url.pathname + "/", 301);
        const [ev, html] = PAGES[pg[1]];
        return new Response(
          html.replace("const API='';", `const API='${url.origin}/e/${ev}';`).replaceAll("../og/", "https://tickets.maxproduction.co.th/og/"),
          { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } }
        );
      }
      if (url.pathname === "/mock/pay") return await mockPay(env, url, req);
      if (url.pathname === "/admin" && req.method === "POST") return J({ ok: true, result: await admin(env, req) });
      if (url.pathname === "/") return J({ ok: true, result: "Opera Siam tickets" });
      return J({ ok: false, error: "not found" }, 404);
    } catch (e) {
      if (e instanceof Err) return J({ ok: false, error: e.message });
      console.error(e && e.stack || e);
      return J({ ok: false, error: "\u0E23\u0E30\u0E1A\u0E1A\u0E02\u0E31\u0E14\u0E02\u0E49\u0E2D\u0E07 \u0E25\u0E2D\u0E07\u0E43\u0E2B\u0E21\u0E48\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07 / System error, please try again" }, 500);
    }
  },
  async scheduled(ev, env, ctx) {
    ctx.waitUntil(sweep(env));
  }
};
var STEPS = ["visit", "stay", "book", "map", "seat", "form", "hold", "pay", "paid", "loadfail", "holdfail", "cancel", "expired"];
var TRACKED = ["nyc2027"];
var SITE = "https://tickets.maxproduction.co.th";
var day7 = (t) => new Date(t + 7 * 36e5).toISOString().slice(0, 10);
var srcs = { day: "", set: /* @__PURE__ */ new Set() };
async function count(env, req) {
  const done = new Response(null, { status: 204, headers: { "access-control-allow-origin": SITE } });
  if (req.headers.get("origin") !== SITE) return done;
  try {
    const raw = await req.text();
    const b = raw.length < 400 ? JSON.parse(raw) : {};
    if (!TRACKED.includes(b.e) || !STEPS.includes(b.k)) return done;
    const day = day7(now()), dev = ["m", "d", "a"].includes(b.d) ? b.d : "d";
    let src = String(b.s || "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 20);
    if (srcs.day !== day) {
      srcs.day = day;
      srcs.set.clear();
    }
    if (srcs.set.size >= 100 && !srcs.set.has(src)) src = "other";
    srcs.set.add(src);
    await env.DB.prepare(`INSERT INTO steps (event_id,day,src,dev,step,views,people,new_people) VALUES (?,?,?,?,?,1,?,?)
      ON CONFLICT(event_id,day,src,dev,step) DO UPDATE SET views=views+1, people=people+excluded.people, new_people=new_people+excluded.new_people`).bind(b.e, day, src, dev, b.k, b.t ? 1 : 0, b.f ? 1 : 0).run();
  } catch (x) {
    console.warn("count failed", String(x));
  }
  return done;
}
async function funnel(env, ev) {
  const { results } = await env.DB.prepare("SELECT day,src,dev,step,views,people,new_people FROM steps WHERE event_id=? AND day>=? ORDER BY day").bind(ev, day7(now() - 120 * 864e5)).all();
  return { today: day7(now()), rows: results.map((r) => [r.day, r.src, r.dev, r.step, r.views, r.people, r.new_people]) };
}
var NOTIFY = { fidelio2027: "jw2027", jw2027: "fidelio2027" };
var tries = { min: 0, n: /* @__PURE__ */ new Map() };
function flood(req) {
  const min = Math.floor(now() / 6e4), ip = req.headers.get("cf-connecting-ip") || "";
  if (tries.min !== min) {
    tries.min = min;
    tries.n.clear();
  }
  const n = (tries.n.get(ip) || 0) + 1;
  tries.n.set(ip, n);
  return n > 120;
}
async function signup(env, req, url) {
  const h = { "access-control-allow-origin": SITE, "cache-control": "no-store" };
  if (req.method === "GET") {
    const id = url.searchParams.get("e");
    if (!NOTIFY[id]) return J({ ok: false }, 404, h);
    const e = await event(env, id);
    return J({ ok: true, open: isOpen(e) && !e.test }, 200, h);
  }
  if (req.method !== "POST" || req.headers.get("origin") !== SITE) return J({ ok: false }, 403, h);
  if (flood(req)) return J({ ok: false, error: "busy" }, 429, h);
  try {
    const raw = await req.text();
    let b = null;
    try {
      b = raw.length < 1e3 ? JSON.parse(raw) : null;
    } catch {
    }
    if (!b || !NOTIFY[b.e]) return J({ ok: false, error: "bad request" }, 400, h);
    const email = String(b.email ?? "").trim().toLowerCase();
    if (email.length > 120 || /[\u0000-\u001f<>"(),;:\\]/.test(email) || !EMAIL.test(email)) return J({ ok: false, error: "email" }, 400, h);
    const src = String(b.s || "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 20);
    await env.DB.batch([b.e, ...b.other === true ? [NOTIFY[b.e]] : []].map((id) => env.DB.prepare(
      `INSERT INTO signups (email,event_id,news,src,created,token) VALUES (?,?,?,?,?,?)
       ON CONFLICT(email,event_id) DO UPDATE SET news=CASE WHEN off_at IS NULL THEN MAX(news,excluded.news) ELSE excluded.news END, off_at=NULL`
    ).bind(email, id, b.news === true ? 1 : 0, src, now(), hex(16))));
    return J({ ok: true }, 200, h);
  } catch (x) {
    console.error("signup failed", String(x));
    return J({ ok: false, error: "system" }, 500, h);
  }
}
async function unsubscribe(env, req, url) {
  const token = String(url.searchParams.get("t") || "").replace(/[^a-f0-9]/g, "").slice(0, 32);
  const page = (body, s = 200) => new Response(
    `<!DOCTYPE html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Opera Siam</title><body style="font:18px/1.6 sans-serif;max-width:520px;margin:12vh auto;padding:0 20px;color:#1a1a1a">${body}</body></html>`,
    { status: s, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer" } }
  );
  const row = token && await env.DB.prepare("SELECT email FROM signups WHERE token=?").bind(token).first();
  if (!row) return page("<p>This link does not work. Reply to the email and we will take you off the list.<br>\u0E25\u0E34\u0E07\u0E01\u0E4C\u0E19\u0E35\u0E49\u0E43\u0E0A\u0E49\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49 \u0E15\u0E2D\u0E1A\u0E01\u0E25\u0E31\u0E1A\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E19\u0E31\u0E49\u0E19\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E43\u0E2B\u0E49\u0E40\u0E23\u0E32\u0E19\u0E33\u0E0A\u0E37\u0E48\u0E2D\u0E2D\u0E2D\u0E01\u0E44\u0E14\u0E49</p>", 404);
  if (req.method === "POST") {
    await env.DB.prepare("UPDATE signups SET off_at=? WHERE email=? AND off_at IS NULL").bind(now(), row.email).run();
    return page("<p>Done. You will get no more emails from this list.<br>\u0E40\u0E23\u0E35\u0E22\u0E1A\u0E23\u0E49\u0E2D\u0E22 \u0E04\u0E38\u0E13\u0E08\u0E30\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E23\u0E31\u0E1A\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E08\u0E32\u0E01\u0E23\u0E32\u0E22\u0E0A\u0E37\u0E48\u0E2D\u0E19\u0E35\u0E49\u0E2D\u0E35\u0E01</p>");
  }
  return page('<p>Stop emails about these concerts?<br>\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E31\u0E1A\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E40\u0E01\u0E35\u0E48\u0E22\u0E27\u0E01\u0E31\u0E1A\u0E04\u0E2D\u0E19\u0E40\u0E2A\u0E34\u0E23\u0E4C\u0E15\u0E40\u0E2B\u0E25\u0E48\u0E32\u0E19\u0E35\u0E49</p><form method="post"><button style="font:inherit;font-weight:700;padding:14px 24px;border:0;border-radius:8px;background:#1a1a1a;color:#fff">Unsubscribe \xB7 \u0E22\u0E01\u0E40\u0E25\u0E34\u0E01\u0E23\u0E31\u0E1A\u0E2D\u0E35\u0E40\u0E21\u0E25</button></form>');
}
async function signupList(env, ev) {
  const { results } = await env.DB.prepare("SELECT email,news,src,created,token,off_at FROM signups WHERE event_id=? ORDER BY created").bind(ev).all();
  const on = results.filter((r) => !r.off_at), by = {};
  for (const r of on) by[r.src] = (by[r.src] || 0) + 1;
  return { total: on.length, off: results.length - on.length, by_src: by, rows: on.map((r) => [r.email, r.news, r.src, r.created, r.token]) };
}
var BOOKING = "https://script.google.com/macros/s/AKfycbyDCotw8U-EZMCVla-GBZYyolYVSFY1vJu5Vk-IiRU1EJaCCA06buwAwy9vWaG_w6Eo/exec";
async function performer(env, req, url, ctx) {
  const h = { "access-control-allow-origin": SITE, "cache-control": "no-store" };
  if (req.method === "GET") {
    const l = await performerState(env, String(url.searchParams.get("e") || ""));
    if (!l) return J({ ok: false }, 404, h);
    const out = { ok: true, state: !l.open ? "closed" : l.n >= l.cap ? "full" : "open" };
    if (url.searchParams.has("since")) Object.assign(out, { n: l.n, cap: l.cap }, await env.DB.prepare(
      "SELECT COUNT(*) fresh, COALESCE(MAX(created),0) last FROM performer_tickets WHERE event_id=? AND off_at IS NULL AND created>?"
    ).bind(url.searchParams.get("e"), Number(url.searchParams.get("since")) || 0).first());
    return J(out, 200, h);
  }
  if (req.method !== "POST" || req.headers.get("origin") !== SITE) return J({ ok: false }, 403, h);
  if (flood(req)) return J({ ok: false, error: "busy" }, 429, h);
  try {
    const raw = await req.text();
    let b = null;
    try {
      b = raw.length < 2e3 ? JSON.parse(raw) : null;
    } catch {
    }
    const l = b && await performerState(env, String(b.e || ""));
    if (!l) return J({ ok: false, error: "bad request" }, 400, h);
    const f = (v, n) => typeof v === "string" ? clean(v, n).replace(/\s+/g, " ") : "";
    const name = f(b.name, 80), part = f(b.part, 60), guest = f(b.guest, 80), phone = f(b.phone, 30), email = f(b.email, 120).toLowerCase();
    if (name.length < 2) return J({ ok: false, error: "name" }, 400, h);
    if (!part) return J({ ok: false, error: "part" }, 400, h);
    const digits = phone.replace(/\D/g, "").length;
    if (!/^[+\d\s().-]+$/.test(phone) || digits < 9 || digits > 15) return J({ ok: false, error: "phone" }, 400, h);
    if (!EMAIL.test(email) || /["(),;:\\]/.test(email)) return J({ ok: false, error: "email" }, 400, h);
    const key = name.toLowerCase() + "|" + email;
    const t = now();
    const got = await env.DB.prepare(`INSERT INTO performer_tickets (event_id,key,name,part,guest,phone,email,created)
      SELECT ?1,?2,?3,?4,?5,?6,?7,?8 WHERE EXISTS (SELECT 1 FROM performer_lists WHERE event_id=?1 AND open=1)
        AND (EXISTS (SELECT 1 FROM performer_tickets WHERE event_id=?1 AND key=?2 AND off_at IS NULL)
          OR (SELECT COUNT(*) FROM performer_tickets WHERE event_id=?1 AND off_at IS NULL) < (SELECT cap FROM performer_lists WHERE event_id=?1))
      ON CONFLICT(event_id,key) DO UPDATE SET part=excluded.part, guest=excluded.guest, phone=excluded.phone, off_at=NULL,
        created=CASE WHEN off_at IS NULL THEN created ELSE excluded.created END RETURNING created`).bind(b.e, key, name, part, guest, phone, email, t).first();
    if (got && got.created === t) ctx.waitUntil(fetch(BOOKING, { method: "POST", body: '{"perf":"new"}', redirect: "manual" }).catch((x) => console.error("alert failed", String(x))));
    return got ? J({ ok: true }, 200, h) : J({ ok: false, error: (await performerState(env, b.e)).open ? "full" : "closed" }, 200, h);
  } catch (x) {
    console.error("performer failed", String(x));
    return J({ ok: false, error: "system" }, 500, h);
  }
}
var performerState = (env, ev) => env.DB.prepare(
  "SELECT open, cap, (SELECT COUNT(*) FROM performer_tickets p WHERE p.event_id=l.event_id AND off_at IS NULL) n FROM performer_lists l WHERE event_id=?"
).bind(ev).first();
async function performerList(env, ev) {
  const l = await performerState(env, ev);
  if (!l) fail("no performer list for this event");
  const { results } = await env.DB.prepare("SELECT id,created,name,part,guest,phone,email,off_at FROM performer_tickets WHERE event_id=? ORDER BY created, id").bind(ev).all();
  return { open: !!l.open, cap: l.cap, rows: results.map((r) => ({ id: r.id, t: new Date(r.created).toISOString(), name: r.name, part: r.part, guest: r.guest, phone: r.phone, email: r.email, off: !!r.off_at })) };
}
async function performerSet(env, ev, b) {
  const p = b.set || {}, who = clean(b.who, 80) || "dashboard";
  if (typeof p.open === "boolean") await env.DB.prepare("UPDATE performer_lists SET open=? WHERE event_id=?").bind(p.open ? 1 : 0, ev).run();
  if (p.cap != null) {
    if (!Number.isInteger(p.cap) || p.cap < 0 || p.cap > 500) fail("Enter a number from 0 to 500");
    await env.DB.prepare("UPDATE performer_lists SET cap=? WHERE event_id=?").bind(p.cap, ev).run();
  }
  if (p.id != null) await env.DB.prepare("UPDATE performer_tickets SET off_at=? WHERE event_id=? AND id=?").bind(p.off ? now() : null, ev, Number(p.id)).run();
  await log(env, ev, who, "performers", JSON.stringify({ open: p.open, cap: p.cap, id: p.id, off: p.off }));
  return await performerList(env, ev);
}
async function event(env, id) {
  const e = await env.DB.prepare("SELECT * FROM events WHERE id=?").bind(id).first();
  if (!e) fail("\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E07\u0E32\u0E19\u0E19\u0E35\u0E49 / Unknown event");
  e.bulk = JSON.parse(e.bulk || "[]");
  return e;
}
var isOpen = (e, t = now()) => !!e.sale_open && t >= Date.parse(e.sale_open) && !(e.sale_close && t > Date.parse(e.sale_close));
async function zones(env, e) {
  if (!e.price_lock && e.price_src && env.DASH_URL) {
    try {
      const r = await fetch(env.DASH_URL, {
        method: "POST",
        headers: { "content-type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ api: "pubPrices", a: [e.price_src] }),
        cf: { cacheTtl: 60 }
      });
      const j = await r.json();
      if (j.ok && j.result && Array.isArray(j.result.zones)) {
        const st = j.result.zones.filter((z) => z.full > 0).map((z) => env.DB.prepare(
          "UPDATE zones SET name=?, full=?, eb=?, eb_until=? WHERE event_id=? AND zone=?"
        ).bind(clean(z.name, 40), Math.round(z.full), z.eb > 0 && z.eb < z.full ? Math.round(z.eb) : null, j.result.ebUntil || null, e.id, String(z.id)));
        if (st.length) await env.DB.batch(st);
      }
    } catch (x) {
      console.warn("pubPrices failed, using stored prices", String(x));
    }
  }
  const { results } = await env.DB.prepare("SELECT * FROM zones WHERE event_id=?").bind(e.id).all();
  const t = now(), out = {};
  let early = false;
  for (const z of results) {
    const eb = z.eb && (!z.eb_until || t <= Date.parse(z.eb_until));
    early = early || !!eb;
    out[z.zone] = { name: z.name, full: z.full, price: eb ? z.eb : z.full };
  }
  return { zones: out, early };
}
var NO_BULK_ZONES = /* @__PURE__ */ new Set(["L"]);
function quote(e, Z, seatRows, code) {
  const base2 = seatRows.reduce((s, r) => s + Z[r.zone].price, 0);
  const bulkRows = seatRows.filter((r) => !NO_BULK_ZONES.has(r.zone));
  let bp = 0;
  for (const [n, p] of e.bulk) if (bulkRows.length >= n) {
    bp = p;
    break;
  }
  let disc = 0, used = "";
  if (code) {
    const ok = (r) => !code.zones || code.zones.includes(r.zone);
    const elig = seatRows.filter(ok).reduce((s, r) => s + Z[r.zone].price, 0);
    disc = Math.round(elig * code.pct / 100);
    used = code.code;
  }
  const bd = Math.round(bulkRows.reduce((s, r) => s + Z[r.zone].price, 0) * bp / 100);
  if (bd > disc) {
    disc = bd;
    used = "";
  }
  return { base: base2, disc, amt: base2 - disc, code: used };
}
async function findCode(env, e, raw, n) {
  const c = clean(raw, 40).toUpperCase();
  if (!c) return null;
  const r = await env.DB.prepare("SELECT * FROM codes WHERE event_id=? AND code=?").bind(e.id, c).first();
  if (!r || !r.active || r.expires && now() > r.expires) fail("\u0E42\u0E04\u0E49\u0E14\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07\u0E2B\u0E23\u0E37\u0E2D\u0E2B\u0E21\u0E14\u0E2D\u0E32\u0E22\u0E38 / Invalid or expired code");
  if (r.max_seats && n > r.max_seats) fail(`\u0E42\u0E04\u0E49\u0E14\u0E19\u0E35\u0E49\u0E43\u0E0A\u0E49\u0E44\u0E14\u0E49\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14 ${r.max_seats} \u0E17\u0E35\u0E48 / This code covers up to ${r.max_seats} seats`);
  if (r.once) {
    const u = await env.DB.prepare("SELECT no FROM orders WHERE event_id=? AND code=? AND (status='DONE' OR (status='WAIT' AND exp>?)) LIMIT 1").bind(e.id, c, now()).first();
    if (u) fail("\u0E42\u0E04\u0E49\u0E14\u0E19\u0E35\u0E49\u0E16\u0E39\u0E01\u0E43\u0E0A\u0E49\u0E41\u0E25\u0E49\u0E27 / This code has already been used");
  }
  return { code: c, pct: r.pct, zones: r.zones ? JSON.parse(r.zones) : null };
}
async function api(env, ctx, evId, fn, a, req) {
  const e = await event(env, evId);
  switch (fn) {
    case "getConfig": {
      const { zones: Z, early } = await zones(env, e);
      return { zones: Z, early, bulk: e.bulk, max: e.max_seats, beam: true, test: !!e.test, closed: !isOpen(e), ended: !!(e.sale_close && now() > Date.parse(e.sale_close)), hold: e.hold_min };
    }
    case "getSeats": {
      const cache = caches.default, key = new Request(`https://cache.local/seats/${e.id}`);
      const useCache = env.SEAT_CACHE !== "0";
      const hit = useCache && await cache.match(key);
      if (hit) return await hit.json();
      const t = now();
      const { results } = await env.DB.prepare("SELECT id,status,hold_exp FROM seats WHERE event_id=?").bind(e.id).all();
      const list = results.map((r) => [r.id, r.status === 1 && r.hold_exp < t ? 0 : r.status]);
      if (useCache) ctx.waitUntil(cache.put(key, new Response(JSON.stringify(list), { headers: { "cache-control": "max-age=2" } })));
      return list;
    }
    case "checkCode": {
      const c = await findCode(env, e, a[0], Number(a[1]) || 1);
      if (!c) fail("\u0E43\u0E2A\u0E48\u0E42\u0E04\u0E49\u0E14 / Enter a code");
      return { code: c.code, pct: c.pct, zones: c.zones };
    }
    case "hold":
      return await hold(env, e, a[0], a[1] || {}, new URL(req.url).origin);
    case "orderStatus": {
      const o = await order(env, e, a[0], a[1]);
      const st = { WAIT: o.exp < now() ? "expired" : "wait", DONE: "done", EXPIRED: "expired", CANCELLED: "cancelled", PAID_LATE: "paidlate" }[o.status];
      if (st === "wait" && o.beam_id) await checkBeam(env, e, o);
      const o2 = await order(env, e, a[0], a[1]);
      return { st: o2.status === "DONE" ? "done" : st, no: o2.no, exp: o2.exp };
    }
    case "myTickets": {
      const o = await order(env, e, a[0], a[1]);
      if (o.status !== "DONE") fail("\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 / Not paid yet");
      const { results } = await env.DB.prepare("SELECT token,seat FROM tickets WHERE order_no=? AND status='ok' ORDER BY seat").bind(o.no).all();
      return { event: e.title, when: e.when_text, name: o.name, no: o.no, tickets: results.map((t) => ({ id: t.seat, label: label(t.seat), qr: ticketUrl(env, t.token) })) };
    }
    case "cancelByCustomer": {
      const no = clean(a[0], 20);
      const r = await env.DB.prepare("UPDATE orders SET status='CANCELLED' WHERE no=? AND event_id=? AND status='WAIT' RETURNING no").bind(no, e.id).first();
      if (r) {
        await releaseOrder(env, e.id, no);
        await log(env, e.id, "customer", "cancel", no);
      }
      return true;
    }
    case "resendTo": {
      const o = await order(env, e, a[0], a[1]);
      const ne = clean(a[2], 120);
      if (!EMAIL.test(ne)) fail("\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 / Invalid email");
      if (o.status !== "DONE") fail("\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19 / Not paid yet");
      await env.DB.prepare("UPDATE orders SET email=? WHERE no=?").bind(ne, o.no).run();
      await log(env, e.id, "customer", "email changed", `${o.no}: ${o.email} -> ${ne}`);
      await mail(env, e, { ...o, email: ne });
      return true;
    }
    case "markPaid":
      fail("\u0E43\u0E0A\u0E49\u0E01\u0E32\u0E23\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19\u0E2D\u0E2D\u0E19\u0E44\u0E25\u0E19\u0E4C\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19 / Online payment only");
    case "checkin":
      return await checkin(env, e, a[0], a[1]);
    case "ticketInfo": {
      const t = await env.DB.prepare("SELECT * FROM tickets WHERE token=? AND event_id=?").bind(clean(a[0], 40), e.id).first();
      if (!t) return { s: "invalid" };
      return { s: t.status === "ok" ? t.checked_at ? "used" : "ok" : "invalid", seat: label(t.seat), name: t.name, no: t.order_no, time: t.checked_at ? bkk(t.checked_at) : "" };
    }
    case "adminSeats": {
      pinOk(env, a[0]);
      const { results } = await env.DB.prepare("SELECT id,tag FROM seats WHERE event_id=? AND status=3").bind(e.id).all();
      return results.map((r) => [r.id, r.tag || ""]);
    }
    case "adminSave":
      return await staffHold(env, e, a);
    case "testPay": {
      if (!e.test || env.BEAM_MODE !== "mock") fail("not available");
      const o = await order(env, e, a[0], a[1]);
      return await confirm(env, e, o, "mock-" + hex(4));
    }
    default:
      fail("unknown api");
  }
}
async function order(env, e, no, email) {
  const o = await env.DB.prepare("SELECT * FROM orders WHERE no=? AND event_id=?").bind(clean(no, 20), e.id).first();
  if (!o || String(o.email).toLowerCase() !== clean(email, 120).toLowerCase()) fail("\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E04\u0E33\u0E2A\u0E31\u0E48\u0E07\u0E0B\u0E37\u0E49\u0E2D / Order not found");
  return o;
}
var ZONE_NAMES = { L: "Love Zone", G: "Gold", R: "Rose", P: "Pearl" };
var label = (id) => {
  const v = String(id).match(/^([A-Z])(\d)-(\d+)$/);
  if (v && ZONE_NAMES[v[1]]) return `${ZONE_NAMES[v[1]]} \xB7 Row ${v[2]} \xB7 Seat ${v[3]}`;
  const m = String(id).match(/^(\d)([A-Z]+)(\d+)$/);
  return m ? `Level ${m[1]} \xB7 ${m[2]}${m[3]}` : id;
};
var sofaPartner = (id) => {
  const m = String(id).match(/^L(\d)-(\d+)$/);
  if (!m) return null;
  const n = +m[2];
  return `L${m[1]}-${n % 2 ? n + 1 : n - 1}`;
};
var ticketUrl = (env, token) => `${env.TICKET_URL || "https://tickets.maxproduction.co.th/t/"}?t=${token}`;
var bkk = (t) => new Date(t + 7 * 36e5).toISOString().slice(0, 16).replace("T", " ");
async function hold(env, e, ids, f, origin) {
  if (!isOpen(e)) fail("\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E40\u0E1B\u0E34\u0E14\u0E02\u0E32\u0E22 / Sales are not open");
  if (!Array.isArray(ids) || !ids.length) fail("\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 / Choose seats");
  ids = [...new Set(ids.map((x) => clean(x, 8)))];
  if (ids.length > e.max_seats) fail(`\u0E08\u0E2D\u0E07\u0E44\u0E14\u0E49\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14 ${e.max_seats} \u0E17\u0E35\u0E48 / Up to ${e.max_seats} seats`);
  const half = ids.filter((i) => {
    const p = sofaPartner(i);
    return p && !ids.includes(p);
  });
  if (half.length) fail(`\u0E42\u0E0B\u0E1F\u0E32\u0E02\u0E32\u0E22\u0E40\u0E1B\u0E47\u0E19\u0E04\u0E39\u0E48\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E17\u0E31\u0E49\u0E07\u0E15\u0E31\u0E27 (${half.map((i) => `${i} + ${sofaPartner(i)}`).join(", ")}) / Sofas are sold as a pair only`);
  const name = clean(f.name, 80), email = clean(f.email, 120), phone = clean(f.phone, 30);
  if (!name || !EMAIL.test(email) || phone.replace(/\D/g, "").length < 9) fail("\u0E01\u0E23\u0E2D\u0E01\u0E0A\u0E37\u0E48\u0E2D \u0E2D\u0E35\u0E40\u0E21\u0E25 \u0E41\u0E25\u0E30\u0E40\u0E1A\u0E2D\u0E23\u0E4C\u0E42\u0E17\u0E23\u0E43\u0E2B\u0E49\u0E04\u0E23\u0E1A / Please fill in name, email and phone");
  if (!f.pdpa) fail("\u0E01\u0E23\u0E38\u0E13\u0E32\u0E22\u0E34\u0E19\u0E22\u0E2D\u0E21\u0E01\u0E32\u0E23\u0E43\u0E0A\u0E49\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25 / Please accept the privacy consent");
  const { zones: Z } = await zones(env, e);
  const code = await findCode(env, e, f.code, ids.length);
  const t = now(), exp = t + e.hold_min * 6e4;
  const no = await nextNo(env, e);
  const qs = ids.map(() => "?").join(",");
  const { results: got } = await env.DB.prepare(
    `UPDATE seats SET status=1, order_no=?, hold_exp=? WHERE event_id=? AND id IN (${qs}) AND (status=0 OR (status=1 AND hold_exp<?)) RETURNING id, zone`
  ).bind(no, exp, e.id, ...ids, t).all();
  if (got.length !== ids.length) {
    if (got.length) await env.DB.prepare("UPDATE seats SET status=0, order_no=NULL, hold_exp=NULL WHERE event_id=? AND order_no=? AND status=1").bind(e.id, no).run();
    const lost = ids.filter((i) => !got.some((g) => g.id === i));
    fail(`\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07 ${lost.join(", ")} \u0E21\u0E35\u0E04\u0E19\u0E08\u0E2D\u0E07\u0E44\u0E1B\u0E41\u0E25\u0E49\u0E27 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E43\u0E2B\u0E21\u0E48 / Seat ${lost.join(", ")} was just taken, please choose again`);
  }
  const q = quote(e, Z, got, code);
  await env.DB.prepare(
    `INSERT INTO orders (no,event_id,created,exp,status,seats,name,email,phone,base,disc,amt,code,method,src,pdpa,news)
     VALUES (?,?,?,?,'WAIT',?,?,?,?,?,?,?,?,'beam',?,?,?)`
  ).bind(no, e.id, t, exp, JSON.stringify(ids), name, email, phone, q.base, q.disc, q.amt, q.code || null, clean(f.src, 40), 1, f.news ? 1 : 0).run();
  if (q.amt === 0) {
    if (!q.code) fail("\u0E23\u0E32\u0E04\u0E32\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 / Invalid price");
    const o = await env.DB.prepare("SELECT * FROM orders WHERE no=?").bind(no).first();
    await confirm(env, e, o, "comp:" + q.code);
    await env.DB.prepare("UPDATE orders SET method=? WHERE no=?").bind("comp", no).run();
    return { no, amt: 0, base: q.base, disc: q.disc, code: q.code, exp, beam: true, url: e.site_url, free: true };
  }
  let pay;
  try {
    pay = await beamCreate(env, { no, amt: q.amt, exp, desc: `${e.title} \xB7 ${no} \xB7 ${ids.length} seats`, redirect: e.site_url, origin, ev: e.id });
  } catch (x) {
    console.error("beam create failed", String(x));
    await env.DB.prepare("UPDATE orders SET status='CANCELLED', note='beam create failed' WHERE no=?").bind(no).run();
    await releaseOrder(env, e.id, no);
    fail("\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E0A\u0E33\u0E23\u0E30\u0E40\u0E07\u0E34\u0E19\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 \u0E25\u0E2D\u0E07\u0E43\u0E2B\u0E21\u0E48\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07 / Could not open the payment page, please try again");
  }
  await env.DB.prepare("UPDATE orders SET beam_id=?, beam_url=? WHERE no=?").bind(pay.id, pay.url, no).run();
  await log(env, e.id, "customer", "hold", `${no} ${ids.join(" ")} \u0E3F${q.amt}`);
  return { no, amt: q.amt, base: q.base, disc: q.disc, code: q.code, exp, beam: true, url: pay.url };
}
async function nextNo(env, e) {
  const r = await env.DB.prepare("INSERT INTO counters (name,n) VALUES (?,1) ON CONFLICT(name) DO UPDATE SET n=n+1 RETURNING n").bind(e.id).first();
  return `${e.prefix}-${String(r.n).padStart(4, "0")}`;
}
async function releaseOrder(env, evId, no) {
  await env.DB.prepare("UPDATE seats SET status=0, order_no=NULL, hold_exp=NULL WHERE event_id=? AND order_no=? AND status=1").bind(evId, no).run();
}
async function confirm(env, e, o, payRef) {
  const t = now();
  o = await env.DB.prepare("SELECT * FROM orders WHERE no=?").bind(o.no).first();
  if (o.status === "DONE") return { st: "done", no: o.no };
  if (o.status === "PAID_LATE") return { st: "paidlate", no: o.no };
  const ids = JSON.parse(o.seats);
  const qs = ids.map(() => "?").join(",");
  const { results: got } = await env.DB.prepare(
    `UPDATE seats SET status=2, order_no=?, hold_exp=NULL WHERE event_id=? AND id IN (${qs}) AND ((status IN (1,2) AND order_no=?) OR status=0 OR (status=1 AND hold_exp<?)) RETURNING id`
  ).bind(o.no, e.id, ...ids, o.no, t).all();
  if (got.length !== ids.length) {
    await env.DB.batch([
      env.DB.prepare(`UPDATE seats SET status=0, order_no=NULL WHERE event_id=? AND order_no=? AND status=2`).bind(e.id, o.no),
      env.DB.prepare("UPDATE orders SET status='PAID_LATE', paid_at=?, pay_ref=?, note='paid after seats were taken: refund or reseat' WHERE no=?").bind(t, payRef, o.no)
    ]);
    await log(env, e.id, "system", "PAID_LATE", o.no);
    await alert(env, `${o.no} \u0E08\u0E48\u0E32\u0E22\u0E41\u0E25\u0E49\u0E27\u0E41\u0E15\u0E48\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E16\u0E39\u0E01\u0E02\u0E32\u0E22\u0E44\u0E1B\u0E41\u0E25\u0E49\u0E27 / paid after seats were taken`);
    return { st: "paidlate", no: o.no };
  }
  const tk = ids.map((s) => env.DB.prepare("INSERT INTO tickets (token,event_id,order_no,seat,name) VALUES (?,?,?,?,?)").bind(hex(12), e.id, o.no, s, o.name));
  const r = await env.DB.batch([
    env.DB.prepare("UPDATE orders SET status='DONE', paid_at=?, pay_ref=? WHERE no=? AND status!='DONE' RETURNING no").bind(t, payRef, o.no),
    ...tk,
    // only a paid order freezes prices; complimentary tickets don't
    env.DB.prepare("UPDATE events SET price_lock=1 WHERE id=? AND price_lock=0 AND ?>0").bind(e.id, o.amt)
  ]).catch(async (x) => {
    console.warn("confirm race", String(x));
    return null;
  });
  if (r && r[0].results.length) {
    await log(env, e.id, "system", "paid", `${o.no} \u0E3F${o.amt} ${payRef}`);
    await mail(env, e, o);
  }
  return { st: "done", no: o.no };
}
async function checkBeam(env, e, o) {
  try {
    const p = await beamGet(env, o.beam_id);
    if (p && p.status === "PAID") await confirm(env, e, o, o.beam_id);
  } catch (x) {
    console.warn("beam check failed", o.no, String(x));
  }
}
async function beamWebhook(env, req) {
  const raw = await req.text();
  if (!await beamVerify(env, raw, req.headers.get("x-beam-signature"))) return J({ ok: false }, 401);
  let b = {};
  try {
    b = JSON.parse(raw);
  } catch {
    return J({ ok: false }, 400);
  }
  const ref = b.order?.referenceId || b.referenceId || "";
  const linkId = b.paymentLinkId || b.sourceId || b.paymentLink?.id || "";
  const o = await env.DB.prepare("SELECT * FROM orders WHERE no=? OR (beam_id=? AND beam_id!='')").bind(ref, linkId).first();
  if (!o) return J({ ok: true, note: "unknown order" });
  const e = await event(env, o.event_id);
  await checkBeam(env, e, o);
  await log(env, o.event_id, "beam", "webhook " + (req.headers.get("x-beam-event") || ""), o.no);
  return J({ ok: true });
}
async function sweep(env) {
  const t = now();
  const { results } = await env.DB.prepare("SELECT * FROM orders WHERE status='WAIT' AND beam_id IS NOT NULL AND created > ?").bind(t - 6 * 36e5).all();
  for (const o of results) {
    const e = await event(env, o.event_id);
    await checkBeam(env, e, o);
    const cur = await env.DB.prepare("SELECT status FROM orders WHERE no=?").bind(o.no).first();
    if (cur.status === "WAIT" && o.exp + 2 * 6e4 < t) {
      await env.DB.prepare("UPDATE orders SET status='EXPIRED' WHERE no=? AND status='WAIT'").bind(o.no).run();
      await releaseOrder(env, o.event_id, o.no);
    }
  }
  await env.DB.batch([
    env.DB.prepare("UPDATE orders SET status='EXPIRED' WHERE status='WAIT' AND exp < ?").bind(t - 2 * 6e4),
    env.DB.prepare("UPDATE seats SET status=0, order_no=NULL, hold_exp=NULL WHERE status=1 AND hold_exp < ?").bind(t - 2 * 6e4)
  ]);
}
function pinOk(env, pin) {
  if (!env.STAFF_PIN || String(pin || "") !== String(env.STAFF_PIN)) fail("PIN \u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07 / Wrong PIN");
}
async function checkin(env, e, token, pin) {
  if (!env.STAFF_PIN || String(pin || "") !== String(env.STAFF_PIN)) return { s: "pin" };
  token = clean(token, 40);
  const t = now();
  const r = await env.DB.prepare("UPDATE tickets SET checked_at=? WHERE token=? AND event_id=? AND status='ok' AND checked_at IS NULL RETURNING seat,name,order_no").bind(t, token, e.id).first();
  if (r) return { s: "ok", seat: label(r.seat), name: r.name, no: r.order_no, time: bkk(t) };
  const x = await env.DB.prepare("SELECT * FROM tickets WHERE token=? AND event_id=?").bind(token, e.id).first();
  if (x && x.status === "ok") return { s: "used", seat: label(x.seat), name: x.name, no: x.order_no, time: bkk(x.checked_at) };
  const o = await env.DB.prepare("SELECT t.seat, t.name, t.order_no, ev.when_text FROM tickets t JOIN events ev ON ev.id=t.event_id WHERE t.token=? AND t.event_id<>? AND t.status='ok'").bind(token, e.id).first();
  if (o) return { s: "other", seat: label(o.seat), name: o.name, no: o.order_no, when: o.when_text };
  return { s: "invalid" };
}
async function staffHold(env, e, a) {
  pinOk(env, a[0]);
  const add = (a[1] || []).map((x) => clean(x, 8)), rem = (a[2] || []).map((x) => clean(x, 8)), note = clean(a[3], 60) || "HOLD";
  const st = [
    ...add.map((id) => env.DB.prepare("UPDATE seats SET status=3, tag=? WHERE event_id=? AND id=? AND (status=0 OR (status=1 AND hold_exp<?)) RETURNING id").bind(note, e.id, id, now())),
    ...rem.map((id) => env.DB.prepare("UPDATE seats SET status=0, tag=NULL WHERE event_id=? AND id=? AND status=3 RETURNING id").bind(e.id, id))
  ];
  const res = st.length ? await env.DB.batch(st) : [];
  const ok = res.map((r) => r.results.length > 0);
  const skipped = add.filter((_, i) => !ok[i]);
  await log(env, e.id, "staff", "hold/release", `+${add.join(" ")} -${rem.join(" ")} ${note}`);
  return { added: add.length - skipped.length, released: ok.slice(add.length).filter(Boolean).length, skipped };
}
async function admin(env, req) {
  if (!env.ADMIN_KEY || req.headers.get("x-admin-key") !== env.ADMIN_KEY) fail("forbidden");
  const b = await req.json().catch(() => ({}));
  if (b.api === "funnel") return await funnel(env, clean(b.event, 30));
  if (b.api === "signups") return await signupList(env, clean(b.event, 30));
  if (b.api === "performers") return await performerList(env, clean(b.event, 30));
  if (b.api === "performerSet") return await performerSet(env, clean(b.event, 30), b);
  const e = await event(env, clean(b.event, 30));
  const cache = caches.default, ck = (api2) => new Request(`https://cache.local/admin/${e.id}/${api2}`);
  if ((b.api === "data" || b.api === "seats") && env.SEAT_CACHE !== "0") {
    const hit = await cache.match(ck(b.api));
    if (hit) return await hit.json();
    const out = await adminRead(env, e, b.api);
    await cache.put(ck(b.api), new Response(JSON.stringify(out), { headers: { "cache-control": "max-age=30" } }));
    return out;
  }
  if (["hold", "release", "setEvent"].includes(b.api)) await Promise.all(["data", "seats"].map((a) => cache.delete(ck(a))));
  if (b.api === "data" || b.api === "seats") return adminRead(env, e, b.api);
  return adminWrite(env, e, b);
}
async function adminRead(env, e, api2) {
  switch (api2) {
    case "data": {
      const t = now();
      const [s, o, tk] = await env.DB.batch([
        env.DB.prepare("SELECT id,status,hold_exp,tag FROM seats WHERE event_id=?").bind(e.id),
        env.DB.prepare("SELECT * FROM orders WHERE event_id=? ORDER BY created").bind(e.id),
        env.DB.prepare("SELECT seat,name,order_no,checked_at FROM tickets WHERE event_id=? AND status='ok'").bind(e.id)
      ]);
      const ST = { DONE: "\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 / Paid", WAIT: "\u0E23\u0E2D\u0E0A\u0E33\u0E23\u0E30 / Waiting", EXPIRED: "\u0E2B\u0E21\u0E14\u0E40\u0E27\u0E25\u0E32 / Expired", CANCELLED: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01 / Cancelled", PAID_LATE: "\u0E08\u0E48\u0E32\u0E22\u0E41\u0E25\u0E49\u0E27\u0E41\u0E15\u0E48\u0E17\u0E35\u0E48\u0E19\u0E31\u0E48\u0E07\u0E44\u0E21\u0E48\u0E27\u0E48\u0E32\u0E07 / Paid late" };
      const iso = (v) => v ? new Date(v).toISOString() : "";
      const orders = o.results.map((r) => ({
        id: r.no,
        t: iso(r.created),
        name: r.name || "",
        seats: JSON.parse(r.seats || "[]"),
        full: r.base,
        paid: r.status === "DONE" || r.status === "PAID_LATE" ? r.amt : 0,
        st: ST[r.status] || r.status,
        ok: r.status === "DONE",
        at: iso(r.paid_at),
        code: r.code || "",
        disc: r.disc,
        pay: r.method || "beam",
        src: r.src || "",
        pm: r.method === "comp" ? "COMP" : "",
        fee: null,
        net: null,
        email: r.email || "",
        tel: r.phone || "",
        mail: r.mail_status || ""
      }));
      const scans = tk.results.filter((x) => x.checked_at).map((x) => [iso(x.checked_at), x.seat, x.name || "", x.order_no]).sort((a, b) => a[0] < b[0] ? 1 : -1);
      const first = o.results.filter((r) => r.status === "DONE" && r.amt > 0).sort((a, b) => a.paid_at - b.paid_at)[0];
      return {
        now: new Date(t).toISOString(),
        price_lock: e.price_lock,
        first_paid: first ? { id: first.no, t: iso(first.paid_at) } : null,
        seats: s.results.map((r) => [r.id, r.status === 1 && r.hold_exp < t ? 0 : r.status, r.tag || ""]),
        orders,
        tix: { valid: tk.results.length, inn: scans.length, last: scans[0] ? scans[0][0] : "", scans: scans.slice(0, 2e3) }
      };
    }
    case "seats": {
      const t = now();
      const { results } = await env.DB.prepare("SELECT id,status,hold_exp,tag FROM seats WHERE event_id=?").bind(e.id).all();
      return { now: new Date(t).toISOString(), seats: results.map((r) => [r.id, r.status === 1 && r.hold_exp < t ? 0 : r.status, r.tag || ""]) };
    }
  }
}
async function adminWrite(env, e, b) {
  switch (b.api) {
    case "hold": {
      const ids = (b.seats || []).map((x) => clean(x, 8)).slice(0, 60), tag = clean(b.tag, 120) || "HOLD";
      if (!ids.length) fail("noseats");
      const res = await env.DB.batch(ids.map((id) => env.DB.prepare(
        "UPDATE seats SET status=3, tag=?, order_no=NULL, hold_exp=NULL WHERE event_id=? AND id=? AND (status=0 OR (status=1 AND hold_exp<?)) RETURNING id"
      ).bind(tag, e.id, id, now())));
      const done = ids.filter((_, i) => res[i].results.length), failed = ids.filter((_, i) => !res[i].results.length);
      await log(env, e.id, b.who || "dashboard", "hold", `+${done.join(" ")} ${tag}${failed.length ? " \xB7 taken " + failed.join(" ") : ""}`);
      return { tag, seats: done, failed };
    }
    case "release": {
      const ids = (b.seats || []).map((x) => clean(x, 8)).slice(0, 60);
      const { results } = await env.DB.prepare(`SELECT id FROM seats WHERE event_id=? AND status=3 AND id IN (${ids.map(() => "?").join(",") || "''"})`).bind(e.id, ...ids).all();
      const held = new Set(results.map((r) => r.id)), bad = ids.filter((i) => !held.has(i));
      if (bad.length) fail("notheld:" + bad.join(","));
      await env.DB.batch(ids.map((id) => env.DB.prepare("UPDATE seats SET status=0, tag=NULL WHERE event_id=? AND id=? AND status=3").bind(e.id, id)));
      await log(env, e.id, b.who || "dashboard", "release", ids.join(" "));
      return { seats: ids };
    }
    case "setEvent": {
      const f = b.set || {};
      await env.DB.prepare("UPDATE events SET sale_open=COALESCE(?,sale_open), sale_close=COALESCE(?,sale_close), test=COALESCE(?,test) WHERE id=?").bind(f.sale_open ?? null, f.sale_close ?? null, f.test ?? null, e.id).run();
      await log(env, e.id, b.who || "admin", "setEvent", JSON.stringify(f));
      return true;
    }
    case "codeSave": {
      const c = b.code || {};
      await env.DB.prepare("INSERT OR REPLACE INTO codes (event_id,code,pct,active,once,max_seats,zones,expires,note) VALUES (?,?,?,?,?,?,?,?,?)").bind(e.id, clean(c.code, 40).toUpperCase(), Math.max(0, Math.min(100, c.pct | 0)), c.active === 0 ? 0 : 1, c.once ? 1 : 0, c.max_seats || null, c.zones ? JSON.stringify(c.zones) : null, c.expires || null, clean(c.note, 80)).run();
      await log(env, e.id, b.who || "admin", "codeSave", c.code);
      return true;
    }
    case "resend": {
      const o = await env.DB.prepare("SELECT * FROM orders WHERE no=? AND event_id=?").bind(clean(b.no, 20), e.id).first();
      if (!o || o.status !== "DONE") fail("not a paid order");
      await mail(env, e, o);
      return true;
    }
    default:
      fail("unknown admin api");
  }
}
async function mail(env, e, o) {
  if (!env.MAILER_URL) {
    await env.DB.prepare("UPDATE orders SET mail_status='pending: no mailer set' WHERE no=?").bind(o.no).run();
    return;
  }
  const { results } = await env.DB.prepare("SELECT token,seat FROM tickets WHERE order_no=? AND status='ok'").bind(o.no).all();
  let st = "sent";
  try {
    const r = await fetch(env.MAILER_URL, {
      method: "POST",
      headers: { "content-type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        key: env.MAILER_KEY,
        type: "tickets",
        event: { id: e.id, title: e.title, when: e.when_text, venue: e.venue },
        order: { no: o.no, name: o.name, email: o.email, phone: o.phone, base: o.base, disc: o.disc, amt: o.amt, code: o.code, paid_at: o.paid_at || now() },
        tickets: results.map((t) => ({ seat: t.seat, label: label(t.seat), qr: ticketUrl(env, t.token) }))
      })
    });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) st = "failed: " + clean(j.error || r.status, 60);
  } catch (x) {
    st = "failed: " + clean(String(x), 60);
  }
  await env.DB.prepare("UPDATE orders SET mail_status=? WHERE no=?").bind(st + " " + bkk(now()), o.no).run();
}
async function alert(env, text) {
  if (!env.MAILER_URL) return;
  try {
    await fetch(env.MAILER_URL, { method: "POST", body: JSON.stringify({ key: env.MAILER_KEY, type: "alert", text }) });
  } catch {
  }
}
async function log(env, evId, who, what, detail) {
  await env.DB.prepare("INSERT INTO log (at,event_id,who,what,detail) VALUES (?,?,?,?,?)").bind(now(), evId, who, what, clean(detail, 500)).run();
}
async function mockPay(env, url, req) {
  if (env.BEAM_MODE !== "mock") return J({ ok: false, error: "not found" }, 404);
  const e = await event(env, clean(url.searchParams.get("ev"), 30));
  if (!e.test) return J({ ok: false, error: "not a test event" }, 403);
  const o = await env.DB.prepare("SELECT * FROM orders WHERE no=? AND event_id=?").bind(clean(url.searchParams.get("no"), 20), e.id).first();
  if (!o) return J({ ok: false, error: "order not found" }, 404);
  if (req.method === "POST") {
    await confirm(env, e, o, "mock-" + hex(4));
    return Response.redirect(e.site_url, 303);
  }
  const h = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  return new Response(`<!doctype html><meta name=viewport content="width=device-width"><title>TEST payment</title>
<body style="font:16px system-ui;max-width:420px;margin:40px auto;padding:0 16px">
<p style="background:#ffe9a8;padding:8px">TEST MODE: no money moves</p>
<h2>${h(e.title)}</h2><p>Order ${h(o.no)} \xB7 ${h(JSON.parse(o.seats).join(", "))}</p><p><b>\u0E3F${o.amt.toLocaleString()}</b></p>
<form method=post><button style="font-size:18px;padding:12px 24px">Pay (test)</button></form>
<p><a href="${h(e.site_url)}">Cancel and go back</a></p>`, { headers: { "content-type": "text/html; charset=utf-8" } });
}
var _test = { quote, label, sofaPartner };
export {
  _test,
  index_default as default
};
