/* ============================================================
   산신령 게임 — 시세판 오른쪽 반 (2026-12-16)
   · 평소엔 아무것도 안 함. 매장 게임 폰(/game)에서 「게임하기」를 누르면 그 매장 시세판 오른쪽 반만 연못으로 바뀌고,
     끝나면 저절로 시세로 돌아옴. 왼쪽 우리 시세는 늘 그대로.
   · 시세 코드(index.html)와 완전히 따로 — 이 파일이 안 열리거나 오류가 나도 시세는 그대로 나옴.
   · 무엇이 나올지(금 · 은)는 장부가 정함. 여기서는 장부의 「지금 판」(game_state)을 읽어 그리기만 함.
       판 번호 rev 가 바뀌면 새 장면 · 장면 시각은 서버 시각(at · now)으로 맞춤 → 폰과 같은 박자.
       소식 받는 길 둘: ① 실시간 신호(폰이 누르면 「봐라」) ② 주기적으로 읽기 (신호가 막혀도 됨)
   · 오래된 TV 브라우저(Chrome 63 급)에서도 돌게 — ?. · ?? · inset · conic-gradient · blend · filter 안 씀
   · 가볍게 (2026-12-17 TV 에서 버벅임) — 게임하는 동안 시세판 칸의 흐림(backdrop-filter)을 끔 · 그림 바꾸기는 물속에서 미리 ·
     빛살은 안 돌림 · 물방울 · 금박은 적게 · 움직임은 옮기기(translate)만
   · 공개 저장소라 비밀 값은 적지 않음 (아래 키는 api/prices.js 에 이미 있는 읽기용 공개 키)
   ============================================================ */
(function(){
'use strict';
var STORE_ID = (typeof STORE !== 'undefined' && typeof THEME !== 'undefined' && THEME) ? STORE : null;
var right = document.getElementById('right');
if(!STORE_ID || !right) return;

var URL_ = 'https://odbwpyiavenrwfsjsppk.supabase.co';
var KEY = 'sb_publishable_vfQOB-gVznQAHNHswDy_jg_-CK6ATiZ';
var DIR = '/game/';
var W0 = 886, H0 = 1034;          // 연못 그림 기준 크기 (1920×1080 시세판의 오른쪽 반)
var IDLE_LIVE = 6000, IDLE_POLL = 2500, IDLE_OFF = 60000, IN_GAME = 1000;   // 읽는 간격

/* ── 박자 (ms · 판이 시작된 서버 시각부터) — 폰(/game/index.html 의 T)과 같은 값 ── */
var GIFT = false;   // 특별선물 — 지금은 뺌 · true 로 바꾸면 다시 나온다 (index.html 의 GIFT 도 같이)
var T = { rise:900, ask:2900, again:1100, dive:1000, sunk:2500, reveal:4000, missEnd:14000, grandEnd:18000, idle:118000 };

var NAME = { gold:'금도끼', silver:'은도끼' };

/* ── 모양 ── */
var CSS = [
'#right{position:relative}',
'#board.kglite .panel{-webkit-backdrop-filter:none;backdrop-filter:none}',
'#right.kgcover>#compWrap,#right.kgcover>#chartPanel{visibility:hidden}',
'#kg{position:absolute;top:0;right:0;bottom:0;left:0;z-index:6;overflow:hidden;border-radius:.35vw;visibility:hidden;pointer-events:none;transition:visibility 0s linear 1.1s}',
'#kg.play{visibility:visible;transition-delay:0s}',
'#kg .pond{position:absolute;top:0;right:0;bottom:0;left:0;background:#05303d;overflow:hidden;transform:translateY(103%);transition:transform 1.1s cubic-bezier(.2,.75,.25,1);will-change:transform}',
'#kg.play .pond{transform:none}',
'#kg .frame{position:absolute;top:0;right:0;bottom:0;left:0;border:.2vw solid #e9c96f;border-radius:.35vw}',
'#kg .stage{position:absolute;left:0;bottom:0;width:'+W0+'px;height:'+H0+'px;transform-origin:0 100%}',
'#kg .hud{position:absolute;left:0;top:0;width:'+W0+'px;transform-origin:0 0}',
'#kg img{position:absolute;display:block}',
'#kg .bg{left:0;top:0;width:886px;height:1108px}',
'#kg .front{left:0;top:800px;width:886px;height:308px}',
'#kg .shadeT{position:absolute;left:0;right:0;top:0;height:300px;background:linear-gradient(rgba(3,32,43,.8),rgba(3,32,43,0))}',
'#kg .shadeB{position:absolute;left:0;right:0;bottom:0;height:210px;background:linear-gradient(rgba(2,34,44,0),rgba(2,34,44,.9) 62%)}',
'#kg .rays{position:absolute;left:-257px;top:-170px;width:1400px;height:1400px;opacity:0;transition:opacity .5s;will-change:opacity}',
'#kg.hit .rays,#kg.grand .rays{opacity:.6}',
'#kg .size{position:absolute;left:93px;top:212px;width:700px;height:875px;transform-origin:350px 600px}',
'#kg .sage{position:absolute;left:0;top:0;width:700px;height:875px;transform:translateY(690px);transition:transform 1.15s cubic-bezier(.3,.1,.25,1);will-change:transform}',
'#kg.up .sage{transform:none;transition-timing-function:cubic-bezier(.2,1.25,.4,1)}',
'#kg .bob{position:absolute;left:0;top:0;width:700px;height:875px;transform-origin:50% 75%}',
'#kg.up .bob{animation:kgbob 4.4s ease-in-out infinite}',
'@keyframes kgbob{50%{transform:translateY(12px)}}',
'#kg .sage img{left:0;top:0;width:700px;height:875px;visibility:hidden}',
'#kg.play .pA{visibility:visible}',
'#kg.wG .pA,#kg.wS .pA,#kg.wB .pA{visibility:hidden}',
'#kg.wG .pG,#kg.wS .pS,#kg.wB .pB{visibility:visible}',
'#kg.hit .bob,#kg.grand .bob{animation:kghop .62s cubic-bezier(.3,0,.3,1) 1.05s 3,kgbob 4.4s ease-in-out 3s infinite}',
'@keyframes kghop{45%{transform:translateY(-34px)}}',
'#kg .ring,#kg .rip,#kg .glint{position:absolute;border-radius:50%;opacity:0;will-change:transform,opacity}',
'#kg .ring{left:133px;top:774px;width:620px;height:76px;border:4px solid #e6fbff}',
'#kg .rip{left:143px;top:766px;width:600px;height:92px;border:6px solid #fff}',
'#kg .glint{left:193px;top:760px;width:500px;height:124px}',
'#kg .glint.a{background:radial-gradient(closest-side,#fff2b8,rgba(255,207,63,.85) 40%,rgba(255,207,63,0))}',
'#kg .glint.b{background:radial-gradient(closest-side,#fff,rgba(213,236,248,.8) 40%,rgba(213,236,248,0))}',
'#kg.up .ring{animation:kgring 2.6s ease-out 2}#kg.up .ring+.ring{animation-delay:1.3s}',
'@keyframes kgring{0%{transform:scale(.62);opacity:0}25%{opacity:.55}100%{transform:scale(1.2);opacity:0}}',
'#kg.deep .rip{animation:kgrip 1.5s ease-out infinite}#kg.deep .rip+.rip{animation-delay:.5s}#kg.deep .rip+.rip+.rip{animation-delay:1s}',
'@keyframes kgrip{0%{transform:scale(.15);opacity:.9}100%{transform:scale(1.25);opacity:0}}',
'#kg.deep .glint{animation:kggl .84s steps(1) infinite}#kg.deep .glint.b{animation-delay:.42s}',
'@keyframes kggl{0%{opacity:1}50%{opacity:0}}',
'#kg .drops i{position:absolute;left:443px;top:806px;width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#9fdbe6 60%,#4fa6b8);opacity:0}',
'#kg.up .drops i{animation:kgdrp 1s cubic-bezier(.2,.6,.5,1) calc(var(--d)*1s)}',
'@keyframes kgdrp{0%{opacity:1;transform:translate(0,0) scale(1)}45%{opacity:1;transform:translate(calc(var(--x)*.6px),calc(var(--y)*-1px)) scale(1)}100%{opacity:0;transform:translate(calc(var(--x)*1px),40px) scale(.5)}}',
'#kg .say{position:absolute;left:30px;right:30px;top:34px;text-align:center;font:400 90px/1.08 "Yeon Sung",Pretendard,"Malgun Gothic",cursive;color:#fff;text-shadow:0 5px 0 #0b2b3a,0 0 26px #0b2b3a}',
'#kg .say small{display:block;font:700 33px/1.35 Pretendard,"Malgun Gothic",sans-serif;margin-top:12px;color:#ffe9a8;text-shadow:0 2px 8px #0b2b3a}',
'#kg .say.pop{animation:kgpop .5s cubic-bezier(.2,1.6,.4,1)}',
'@keyframes kgpop{0%{transform:scale(.7);opacity:0}}',
'#kg .tag{position:absolute;left:50%;bottom:172px;transform:translateX(-50%);white-space:nowrap;background:#fff;color:#14231f;border-radius:99px;font-weight:800;font-size:38px;line-height:1.55;padding:8px 34px;box-shadow:0 8px 0 rgba(0,0,0,.2);opacity:0;transition:opacity .25s}',
'#kg .tag.on{opacity:1}#kg.deep .tag{bottom:auto;top:186px}',
'#kg .tag.gold{background:#ffd75a}#kg .tag.silver{background:#e8eff3}',
'#kg .path{position:absolute;left:40px;right:40px;bottom:26px;display:grid;grid-template-columns:1fr 1fr 1fr 1fr 1.25fr;align-items:end;text-align:center;font-weight:800;font-size:27px;line-height:1.55;color:#d9efe9}',
'#kg .path svg{display:block;margin:0 auto 2px;width:104px;height:88px;overflow:visible}',
'#kg .path div:last-child svg{width:132px;height:112px}',
'#kg .pt{fill:#0f5664;stroke:#86c3c8;stroke-width:2.5}#kg .core{fill:#0b4350}',
'#kg .on .pt{fill:url(#kgLot);stroke:#ffe3ea}#kg .on .core{fill:#ffd75a}',
'#kg .path .on{color:#fff}#kg .path .now{color:#ffe9a8}#kg .path .now .pt{fill:#1b7a86;stroke:#ffe9a8;stroke-width:4}',
'#kg .leaf{position:absolute;left:0;top:0;width:886px;height:1034px;overflow:hidden;display:none}#kg.grand .leaf{display:block}',
'#kg .leaf i{position:absolute;top:-40px;width:26px;height:26px;border-radius:3px}',
'#kg.grand .leaf i{animation:kgfall 3.4s linear infinite}',
'@keyframes kgfall{0%{transform:translateY(0) rotate(0) scaleX(1)}50%{transform:translateY(560px) rotate(200deg) scaleX(.3)}100%{transform:translateY(1120px) rotate(420deg) scaleX(1)}}'
].join('\n');

var LOTUS = '<path class="pt" d="M52 84C20 84 2 66 2 44C20 44 34 52 44 66C32 46 32 22 52 4C72 22 72 46 60 66C70 52 84 44 102 44C102 66 84 84 52 84Z"/><path class="pt" d="M52 84C34 72 30 48 52 28C74 48 70 72 52 84Z"/><circle class="core" cx="52" cy="66" r="10"/>';

function rays(){   // 빛살 — 가운데서 퍼지는 쐐기 16개
  var p = '', i, a, b, r = 700;
  for(i = 0; i < 16; i++){
    a = i * Math.PI / 8 - Math.PI / 30; b = a + Math.PI / 15;
    p += 'M700 700L' + (700 + r * Math.cos(a)).toFixed(1) + ' ' + (700 + r * Math.sin(a)).toFixed(1) + 'L' + (700 + r * Math.cos(b)).toFixed(1) + ' ' + (700 + r * Math.sin(b)).toFixed(1) + 'Z';
  }
  return '<svg class="rays" viewBox="0 0 1400 1400" aria-hidden="true"><defs><radialGradient id="kgRay" gradientUnits="userSpaceOnUse" cx="700" cy="700" r="700"><stop offset=".1" stop-color="#ffe9a0"/><stop offset=".9" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient></defs><path fill="url(#kgRay)" d="' + p + '"/></svg>';
}
function many(n, f){ var s = '', i; for(i = 0; i < n; i++) s += f(i); return s; }

var el = null, q = {}, ready = false;
function build(){
  if(el) return;
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  el = document.createElement('div'); el.id = 'kg'; el.setAttribute('aria-live', 'polite');
  el.innerHTML = '<div class="pond"><div class="stage">'
    + '<img class="bg" data-src="bg.webp" alt=""><div class="shadeT"></div>' + rays()
    + '<div class="size"><div class="sage"><div class="bob"><img class="pA" data-src="ask.webp" alt=""><img class="pG" data-src="gold.webp" alt=""><img class="pS" data-src="silver.webp" alt=""><img class="pB" data-src="both.webp" alt=""></div></div></div>'
    + '<img class="front" data-src="water.webp" alt=""><div class="shadeB"></div>'
    + many(2, function(){ return '<div class="ring"></div>'; }) + '<div>' + many(3, function(){ return '<div class="rip"></div>'; }) + '</div><div class="glint a"></div><div class="glint b"></div>'
    + '<div class="drops">' + many(14, function(i){ var s = i % 2 ? 1 : -1, a = (i * 53) % 100 / 100; return '<i style="--x:' + Math.round(s * (120 + a * 290)) + ';--y:' + Math.round(120 + ((i * 37) % 100) * 2.1) + ';--d:' + (.12 + (i % 5) * .05).toFixed(2) + '"></i>'; }) + '</div>'
    + '</div>'
    + '<div class="hud"><div class="leaf">' + many(14, function(i){ return '<i style="left:' + (i * 137) % 870 + 'px;background:' + (i % 3 ? '#ffd75a' : '#f4f8fa') + ';animation-delay:' + (-(i * .61 % 3.4)).toFixed(2) + 's"></i>'; }) + '</div>'
    + '<div class="say"></div><div class="tag"></div><div class="path"></div></div>'
    + '<div class="frame"></div></div>'
    + '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="kgLot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7d9c"/><stop offset="1" stop-color="#ffd3dd"/></linearGradient></defs></svg>';
  ['.stage', '.hud', '.size', '.say', '.tag', '.path'].forEach(function(s){ q[s.slice(1)] = el.querySelector(s); });
  right.appendChild(el);
  fit();
  addEventListener('resize', fit);
}
/* 그림 · 글꼴은 게임 폰이 붙은 매장에서만 미리 받아 둠 (게임 시작할 때 끊기지 않게) */
function preload(){
  if(ready) return; ready = true;
  build();
  var l = document.createElement('link'); l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Yeon+Sung&display=swap';
  l.onload = function(){ try{ document.fonts.load('400 90px "Yeon Sung"', '허허어서오너라금도끼냐은좋다한번더라하였느디보자옳거니로였둘가져!?…, '); }catch(e){} };
  document.head.appendChild(l);
  [].forEach.call(el.querySelectorAll('img[data-src]'), function(im){
    im.onerror = function(){ setTimeout(function(){ im.src = DIR + im.getAttribute('data-src') + '?r=' + Date.now(); }, 20000); };
    im.src = DIR + im.getAttribute('data-src');
    if(im.decode) im.decode().then(null, function(){});
  });
}
/* 창 크기에 맞춤 — 연못은 꽉 차게(아래 물 기준) · 낮은 창이면 산신령만 물 높이 기준으로 작게 */
function fit(){
  if(!el) return;
  var W = right.clientWidth, H = right.clientHeight; if(!W || !H) return;
  var s = Math.max(W / W0, H / H0), hs = W / W0;
  q.stage.style.transform = 'translateX(' + ((W - W0 * s) / 2) + 'px) scale(' + s + ')';
  q.hud.style.transform = 'scale(' + hs + ')'; q.hud.style.height = (H / hs) + 'px';
  var cut = H0 - H / s;
  q.size.style.transform = 'scale(' + Math.max(.5, Math.min(1, (588 - cut) / 588)) + ')';
}

/* ── 장면 ── */
var timers = [], cur = null;      // cur = 지금 그리는 판의 이름 (rev + ph)
function clear(){ timers.forEach(clearTimeout); timers = []; }
function lite(y){ var b = document.getElementById('board'); if(b) b.classList[y ? 'add' : 'remove']('kglite'); }
function cover(y){ right.className = y ? 'kgcover' : ''; }
function cls(c){ el.className = 'play' + (c ? ' ' + c : ''); }
function say(a, b){
  q.say.innerHTML = a + (b ? '<small>' + b + '</small>' : '');
  q.say.classList.remove('pop'); void q.say.offsetWidth; q.say.classList.add('pop');
}
function path(n, next){
  var i, h = '';
  for(i = 1; i <= 5; i++) h += '<div class="' + (i <= n ? 'on' : (next && i === n + 1 ? 'now' : '')) + '"><svg viewBox="0 0 104 88">' + LOTUS + '</svg>' + (i < 5 || !GIFT ? '다과 ' + i : '특별선물') + '</div>';
  q.path.innerHTML = h;
}
function tag(p){ q.tag.className = 'tag' + (p ? ' on ' + p : ''); if(p) q.tag.textContent = '손님 선택 ' + NAME[p]; }
function home(){
  clear(); cover(false); window.KH_GAME_ON = false;
  if(el){ el.className = el.className.replace(/(^|\s)play(?=\s|$)/, ''); timers.push(setTimeout(function(){ el.className = ''; tag(''); lite(false); }, 1200)); }
}
function show(v, passed){
  clear();
  var end = v.ph === 'grand' ? T.grandEnd : v.ph === 'miss' ? T.missEnd : T.idle;
  if(v.ph === 'home' || passed >= end - 300){ if(window.KH_GAME_ON) home(); return; }      // 벌써 끝난 판(방금 켠 TV) — 아무것도 안 보임
  preload(); fit(); lite(true); window.KH_GAME_ON = true;
  // 이미 지난 박자는 바로 하고, 남은 박자는 그 시각에
  function at(ms, f){ if(ms <= passed) f(); else timers.push(setTimeout(f, ms - passed)); }
  timers.push(setTimeout(function(){ cover(true); }, 1500));
  var n = v.wins;
  if(v.ph === 'ask'){
    tag(''); path(n, true);
    if(v.first){
      cls(''); q.say.innerHTML = '';
      at(T.rise, function(){ cls('up'); say('허허, 어서 오너라'); });
      at(T.ask, function(){ cls('up'); say('금도끼냐, 은도끼냐?', '하나를 골라 크게 외쳐 보세요'); });
    }else{
      cls('up'); say('좋다, 한 번 더!');
      at(T.again, function(){ say('금도끼냐, 은도끼냐?', n + '번 연속! 이번에도 맞혀 보거라'); });
    }
    at(end, home);
    return;
  }
  var hit = v.got === v.pick, g = v.got === 'gold' ? ' gotG' : ' gotS', w = v.ph === 'grand' ? ' wB' : v.got === 'gold' ? ' wG' : ' wS';
  cls('up'); tag(v.pick); path(hit ? n - 1 : n, true); say(NAME[v.pick] + '라 하였느냐');
  at(T.dive, function(){ cls('deep'); say('어디 보자…'); });
  at(T.sunk, function(){ cls('deep' + w); });      // 물속에 다 들어간 뒤 — 들고 나올 그림으로 (물에 가려 안 보임)
  at(T.reveal, function(){
    if(v.ph === 'grand'){ cls('up grand' + w); say(GIFT ? '둘 다 가져가거라!' : '참으로 장하구나!', '5번 연속! 다과 5개' + (GIFT ? ' + 특별선물' : ' 받아 가거라')); path(5); }
    else if(v.ph === 'won'){ cls('up hit' + g + w); say('옳거니, ' + NAME[v.got] + '로다!', '다과 ' + n + '개! 한 번 더 하겠느냐?'); path(n, true); }
    else{ cls('up' + g + w); say('허허, ' + NAME[v.got] + '였느니라', n ? '다과 ' + n + '개 받아 가거라' : '다음에 또 놀러 오거라'); path(n); }
  });
  at(end, home);
}

/* ── 장부의 「지금 판」 읽기 ── */
var on = false, busy = false, again = false, lastRead = 0, pollT = 0;
function next(){
  clearTimeout(pollT);
  pollT = setTimeout(read, window.KH_GAME_ON ? IN_GAME : !on ? IDLE_OFF : live ? IDLE_LIVE : IDLE_POLL);
}
function read(){
  if(busy){ again = true; return; }
  busy = true; again = false; lastRead = Date.now();
  var t = setTimeout(fin, 8000), done = false;      // 매달린 요청은 8초 뒤 없던 것으로
  function fin(){ if(done) return; done = true; clearTimeout(t); busy = false; if(again) poke(); else next(); }
  try{
    fetch(URL_ + '/rest/v1/rpc/game_state?p_store=' + STORE_ID + '&apikey=' + KEY, { cache:'no-store' })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(v){
        if(done || !v || !v.ok) return;
        on = !!v.on; if(on) preload();
        var name = v.rev + v.ph;
        if(name === cur) return;
        cur = name;
        show(v, Math.max(0, v.now - v.at));
      })
      .then(fin, fin);
  }catch(e){ fin(); }
}
function poke(){   // 신호가 몰려도 0.3초에 한 번만
  clearTimeout(pollT); pollT = setTimeout(read, Math.max(0, 300 - (Date.now() - lastRead)));
}

/* ── 실시간 신호 (폰이 누르면 「봐라」 — 내용은 안 믿고 위의 read 로 다시 읽음) ── */
var ws = null, live = false, beat = 0, wait = 3000, hbAt = 0;
function connect(){
  if(typeof WebSocket === 'undefined') return;
  var topic = 'realtime:khgame-' + STORE_ID, s;
  try{ s = ws = new WebSocket(URL_.replace('https', 'wss') + '/realtime/v1/websocket?apikey=' + KEY + '&vsn=1.0.0'); }catch(e){ retry(); return; }
  function send(t, ev, p, ref){ try{ s.send(JSON.stringify({ topic:t, event:ev, payload:p, ref:ref, join_ref:'1' })); }catch(e){} }
  s.onopen = function(){
    send(topic, 'phx_join', { config:{ broadcast:{ ack:false, self:false }, presence:{ key:'' }, postgres_changes:[], 'private':false } }, '1');
    hbAt = Date.now(); clearInterval(beat);
    beat = setInterval(function(){
      if(Date.now() - hbAt > 70000){ try{ s.close(); }catch(e){} lost(); return; }     // 대답이 끊김 → 다시
      send('phoenix', 'heartbeat', {}, 'h');
    }, 25000);
  };
  s.onmessage = function(e){
    if(s !== ws) return;
    var m; try{ m = JSON.parse(e.data); }catch(x){ return; }
    hbAt = Date.now();
    if(m.event === 'phx_reply' && m.topic === topic && m.ref === '1'){ live = !!(m.payload && m.payload.status === 'ok'); if(live) wait = 3000; }
    else if(m.event === 'broadcast' && m.topic === topic) poke();
    else if((m.event === 'phx_close' || m.event === 'phx_error') && m.topic === topic){ try{ s.close(); }catch(x){} lost(); }
  };
  s.onclose = s.onerror = function(){ if(s === ws) lost(); };
  function lost(){ if(s !== ws) return; ws = null; live = false; clearInterval(beat); retry(); }
}
function retry(){ setTimeout(connect, wait); wait = Math.min(60000, wait * 2); }

read();
connect();
})();
