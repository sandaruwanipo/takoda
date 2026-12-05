
(async function(){
  /* Sinhala posts. To add a day, copy a block. Optional img:"data:image/..." shows your own AI image (printed in black and white). */
  var COVER = "images/art-4.jpg";
  var CATS = {books:"Books",history:"History",street:"Street life",social:"Society"};
  var now0 = new Date();
  var today = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Colombo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now0);
  var parts = Object.fromEntries(today.map(p=>[p.type,p.value]));
  var dateKey = parts.year+"-"+parts.month+"-"+parts.day;
  var lang = new URLSearchParams(location.search).get('lang');
  if(!['si','en'].includes(lang)){try{lang=localStorage.getItem('takoda-lang')}catch(e){} } if(lang!=='en')lang='si'; document.documentElement.lang=lang;
  var POSTS;
  try { var r=await fetch("data/posts.json",{cache:"no-cache"}); if(!r.ok) throw Error("HTTP "+r.status); POSTS=(await r.json()).filter(p=>p.date<=dateKey).sort((a,b)=>a.date.localeCompare(b.date)||a.n-b.n); if(!POSTS.length) throw Error("No stories published yet"); }
  catch(e){ document.getElementById("app").textContent="Takoda — "+e.message+". Please try again later."; return; }
  var pager = document.getElementById("pager"), panel = document.getElementById("panel"), pt = document.getElementById("pt"), ph = document.getElementById("ph"),
      pb = document.getElementById("pb"), ptag = document.getElementById("ptag"), pcount = document.getElementById("pcount"), more = document.getElementById("more"),
      moreT = document.getElementById("moreT"), dotsEl = document.getElementById("dots"), hint = document.getElementById("hint");
  var N = POSTS.length;
  /* Day 1 = the launch date. Change LAUNCH to your real first day; the cover opens on that day's post. */
  var TODAY = N-1;
  var cur = -1, pages = [], arts = [], imgs = [], dotEls = [];
  function esc(x){ return String(x).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }

  var h = "", dh = "";
  POSTS.forEach(function(p,i){ h += '<div class="page"><div class="page-art"><img alt="" draggable="false" loading="lazy" src="'+esc(p.img)+'"></div></div>'; dh += "<b></b>"; });
  pager.innerHTML = h; dotsEl.innerHTML = dh;
  pages = [].slice.call(pager.querySelectorAll(".page")); arts = pages.map(function(p){ return p.firstChild; }); imgs = arts.map(function(p){ return p.firstChild; });
  dotEls = [].slice.call(dotsEl.querySelectorAll("b"));

  /* sound + haptics */
  var sndOn = true, hapOn = true, ac = null, lastV = 0;
  try { var sv = JSON.parse(localStorage.getItem("takoda")||"{}"); if (sv.snd===false) sndOn=false; if (sv.hap===false) hapOn=false; } catch(e){}
  function saveSet(){ try { localStorage.setItem("takoda", JSON.stringify({snd:sndOn,hap:hapOn})); } catch(e){} }
  function unlock(){
    if (!ac){ try { var C = window.AudioContext||window.webkitAudioContext; if (C) ac = new C(); } catch(e){} }
    if (ac && ac.state==="suspended"){ try { ac.resume(); } catch(e){} }
  }
  ["pointerdown","touchstart","keydown"].forEach(function(ev){ document.addEventListener(ev, unlock, {passive:true}); });
  function pop(f){
    if (!sndOn) return; unlock(); if (!ac) return;
    try {
      var t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), fr = f||560;
      o.type = "sine"; o.frequency.setValueAtTime(fr, t); o.frequency.exponentialRampToValueAtTime(fr*0.36, t+.09);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3, t+.008); g.gain.exponentialRampToValueAtTime(.0001, t+.13);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t+.14);
    } catch(e){}
  }
  function buzz(ms){
    if (!hapOn) return; var now = Date.now(); if (now-lastV < 45) return; lastV = now;
    try { if (navigator.vibrate) navigator.vibrate(ms||10); } catch(e){}
  }
  function bind(btn, get, set){
    btn.setAttribute("aria-pressed", String(get()));
    btn.addEventListener("click", function(){ set(!get()); btn.setAttribute("aria-pressed", String(get())); saveSet(); if (get()){ pop(620); buzz(14); } });
  }
  bind(document.getElementById("bFx"), function(){return sndOn && hapOn;}, function(v){sndOn=v; hapOn=v;});

  /* panel */
  function setOpen(o){
    panel.classList.toggle("open", o); if (o) hint.classList.add("gone"); moreT.textContent = o ? "Close" : "Read story";
    if (o){ pop(700); buzz(16); } else { pb.scrollTop = 0; pop(430); buzz(8); }
  }
  more.addEventListener("click", function(){ setOpen(!panel.classList.contains("open")); });

  function show(i, first){
    var raw = POSTS[i], p = lang==='en' ? {...raw,...(raw.en||{title:'Translation not available yet',hook:'Read the Sinhala edition for this story.',story:[],todo:'',src:''})} : raw;
    if (panel.classList.contains("open")){ panel.classList.remove("open"); moreT.textContent = "Read story"; }
    ptag.textContent = (CATS[p.cat]||p.cat) + " · " + (p.date===dateKey ? "Today" : "Day " + (i+1)); pcount.textContent = (i+1) + " / " + N;
    pt.textContent = p.title; ph.textContent = p.hook;
    pb.innerHTML = p.story.map(function(x){ return "<p>"+esc(x)+"</p>"; }).join("") +
      (p.todo ? '<div class="try"><b>Try today</b><span>'+esc(p.todo)+'</span></div>' : "") + (p.src ? '<div class="src">'+esc(p.src)+'</div>' : "");
    pb.scrollTop = 0;
    dotEls.forEach(function(d,j){ d.classList.toggle("on", j===i); });
    panel.classList.remove("pop"); void panel.offsetWidth; panel.classList.add("pop");
    if (!first){ pop(540 + (i%5)*28); buzz(12); hint.classList.add("gone"); }
  }

  /* Stable snap slots; only their clipped inner artwork is transformed. */
  var ticking = false, settleTimer, touching = false, lastWidth = pager.clientWidth;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function nearest(){ return Math.max(0, Math.min(N-1, Math.round(pager.scrollLeft / (pager.clientWidth || 1)))); }
  function frame(){
    ticking = false;
    var w = pager.clientWidth || 1, pos = pager.scrollLeft / w;
    pages.forEach(function(el,i){
      var d = Math.max(-1.5, Math.min(1.5,i-pos)), ad = Math.abs(d);
      arts[i].style.transform = reduced.matches ? 'none' : 'perspective(1200px) translateZ('+(-ad*160).toFixed(0)+'px) rotateY('+(-d*42).toFixed(1)+'deg)';
      arts[i].style.opacity = reduced.matches ? '1' : String(Math.max(.2,1-ad*.55));
      imgs[i].style.transform = reduced.matches ? 'none' : 'translateX('+(-d*3.5).toFixed(2)+'%)';
    });
  }
  function req(){ if(!ticking){ ticking=true; requestAnimationFrame(frame); } }
  function settle(){
    clearTimeout(settleTimer);
    if(touching) return;
    var i=nearest(), target=i*pager.clientWidth;
    if(Math.abs(pager.scrollLeft-target)>1){ pager.scrollTo({left:target,behavior:'instant'}); }
    req();
    if(i!==cur){ cur=i; show(i,false); }
  }
  function queueSettle(){ clearTimeout(settleTimer); if(!touching) settleTimer=setTimeout(settle,180); }
  pager.addEventListener('scroll',function(){req();queueSettle();},{passive:true});
  pager.addEventListener('touchstart',function(){touching=true;clearTimeout(settleTimer);},{passive:true});
  ['touchend','touchcancel'].forEach(function(ev){pager.addEventListener(ev,function(e){touching=e.touches.length>0;queueSettle();},{passive:true});});
  window.addEventListener('resize',function(){if(pager.clientWidth!==lastWidth){lastWidth=pager.clientWidth; pager.scrollTo({left:Math.max(0,cur)*lastWidth,behavior:'instant'});}req();queueSettle();});
  document.addEventListener('keydown',function(e){
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault(); var i=Math.max(0,Math.min(N-1,nearest()+(e.key==='ArrowRight'?1:-1)));pager.scrollTo({left:i*pager.clientWidth,behavior:reduced.matches?'instant':'smooth'});queueSettle();}
  });
  setTimeout(function(){ hint.classList.add("gone"); }, 7000);

  function switchLang(e){e.stopPropagation(); var next=lang==='en'?'si':'en';try{localStorage.setItem('takoda-lang',next)}catch(e){} var u=new URL(location.href);u.searchParams.set('lang',next);if(cover.classList.contains('gone'))u.hash='day-'+(cur+1);else u.hash='';location.href=u.href;}
  for(var id of ['lang','coverLang']){var b=document.getElementById(id);b.textContent=lang==='en'?'සිංහල':'English';b.onclick=switchLang;}
  var start = TODAY, skipCover = false; try { var hv = parseInt((location.hash||"").replace("#day-",""),10); if (hv>=1 && hv<=N){ start = hv-1; skipCover = true; } } catch(e){}
  cur = start; show(start, true);
  requestAnimationFrame(function(){ pager.scrollLeft = start*pager.clientWidth; frame(); });

  /* cover: tap anywhere to open today's story */
  var cover = document.getElementById("cover");
  document.getElementById("coverImg").src = COVER;
  document.getElementById("cdate").textContent = now0.toLocaleDateString("en-GB",{timeZone:"Asia/Colombo",weekday:"long",day:"numeric",month:"long"});
  function openCover(){
    if (cover.classList.contains("gone")) return;
    unlock(); pop(640); buzz(20);
    clearTimeout(settleTimer); cur=TODAY; show(TODAY,true); pager.scrollLeft = TODAY*pager.clientWidth; frame();
    cover.classList.add("gone");
    setTimeout(function(){ panel.classList.remove("pop"); void panel.offsetWidth; panel.classList.add("pop"); pop(560); }, 380);
  }
  function showCover(){ pop(480); buzz(10); cover.classList.remove("gone"); }
  cover.addEventListener("click", openCover);
  cover.addEventListener("keydown", function(e){ if (e.target===cover && (e.key==="Enter"||e.key===" ")) openCover(); });
  document.getElementById("home").addEventListener("click", showCover);
  if (skipCover) cover.classList.add("gone");
})();
