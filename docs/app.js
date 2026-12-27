'use strict';
const $ = selector => document.querySelector(selector);
const game=$('#game'), pop=$('#pop'), scene=$('#scene'), wildlife=$('#wildlife');
const icons = {
  play:'<path fill="currentColor" stroke-width="2.4" d="M6 4.3a1 1 0 0 1 1.5-.8l13 7.6a1 1 0 0 1 0 1.8l-13 7.6a1 1 0 0 1-1.5-.8Z"/>',
  pause:'<path stroke-width="5" d="M7.5 5v14M16.5 5v14"/>',
  close:'<path d="M6 6l12 12M6 18 18 6"/>',
  sound:'<path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path d="M16 8a6 6 0 0 1 0 8M19 4a11 11 0 0 1 0 16"/>',
  mute:'<path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path d="m16 9 6 6m-6 0 6-6"/>',
  settings:'<path fill="currentColor" fill-rule="evenodd" stroke-width="1.5" d="M10 2h4l.7 2.7 2.2 1.2 2.7-.7 2 3.5-2 2v2.6l2 2-2 3.5-2.7-.7-2.2 1.2L14 22h-4l-.7-2.7-2.2-1.2-2.7.7-2-3.5 2-2v-2.6l-2-2 2-3.5 2.7.7 2.2-1.2Z M12 8a4 4 0 1 0 .01 0Z"/>',
  home:'<path fill="currentColor" stroke-width="1.6" d="m2 10 9-8q1-.8 2 0l9 8v1h-2v9a1 1 0 0 1-1 1h-5v-7h-4v7H5a1 1 0 0 1-1-1v-9H2Z"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="3" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  unlock:'<rect x="4" y="10" width="15" height="11" rx="3" fill="currentColor"/><path d="M8 10V7a5 5 0 0 1 10 0"/><path stroke="#ffdc68" d="M11.5 14v3"/>',
  replay:'<path d="M3.5 10A8.5 8.5 0 1 1 5 17M3.5 4v6H9"/>',
  star:'<path fill="currentColor" d="m12 2 3 6.4 7 .9-5.1 5 1.3 7-6.2-3.4-6.2 3.4 1.3-7-5.1-5 7-.9Z"/>',
  check:'<path d="m4 12 5 5L20 6" stroke-width="3.3"/>',
  zoom:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6M10 7v6"/>',
  photo:'<rect x="2" y="6" width="20" height="15" rx="3"/><circle cx="12" cy="13" r="4"/><path d="m7 6 2-3h6l2 3"/>',
  audio:'<path d="M3 10v4m4-9v14m5-17v20m5-15v10m4-7v4"/>',
  book:'<path d="M2 4q5-2 10 1 5-3 10-1v16q-5-2-10 1-5-3-10-1Z M12 5v16"/>'
};
const icon = k=>`<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[k]}</svg>`;
const asset = path=>window.birdPictures?.[path] || path;
const art = (set,i,cls='')=>`<img draggable="false" class="${cls}" src="${asset(`art/${set}-${i}.webp`)}" alt="">`;
const item = i=>art('items',i,'item');
const control = (action,symbol,label)=>`<button class="cream circle" data-action="${action}" aria-label="${label}" title="${label}">${icon(symbol)}</button>`;
const playButton = (action,label)=>`<button class="gold cta" data-action="${action}">${icon('play')}${label}</button>`;
const soundButton=()=>control('sound',state.sound?'sound':'mute',state.sound?'Mute game effects':'Turn on game effects');
const settingsButton=()=>control('settings','settings','Settings and help');
const defaultName='Birder';
function validName(s){return typeof s==='string' && /^[\p{L}\p{M} .’'-]{1,14}$/u.test(s) && /\p{L}/u.test(s);}
let personal=validName(state.name)?state.name:defaultName;
let screenName='home', offline='Checking offline files…', toastTimer;
function toast(text){
  const el=$('#toast'); el.textContent=text; el.classList.add('visible');
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('visible'),2700);
}
function announce(msg){$('#announcement').textContent=msg;}
function motion(){document.body.classList.toggle('still', !state.motion);}
const reward = new Audio('reward.mp3');
const miss = new Audio('miss.mp3');
reward.volume=miss.volume=.4;
function stopEffects(){reward.pause();miss.pause();}
let player, playingButton;
function stopAudio(){
  if(player) player.pause();
  if(playingButton) {
    playingButton.classList.remove('playing');
    const b=playingButton.querySelector('.play-icon');
    if(b) b.innerHTML=icon('play');
    playingButton.setAttribute('aria-pressed','false');
  }
}
function clearAudio(){stopAudio(); player=playingButton=null;}
function playCall(btn,src){
  if(btn===playingButton && player && !player.paused){stopAudio();return;}
  if(btn!==playingButton || player?.error) {
    clearAudio();
    const el=player=new Audio(asset(src)); playingButton=btn;
    el.onended=()=>{if(el===player) stopAudio();};
    el.ontimeupdate=()=>{
      if(!el.duration) return;
      btn.style.setProperty('--pos',(100*el.currentTime/el.duration)+'%');
      btn.querySelectorAll(".wave i").forEach((bar,i)=>bar.classList.toggle("heard",i < 64*el.currentTime/el.duration));
    };
  }
  stopEffects();
  if(player.ended) player.currentTime=0;
  btn.classList.add('playing');
  btn.setAttribute('aria-pressed','true');
  const b=btn.querySelector('.play-icon');
  if(b) b.innerHTML=icon('pause');
  const active=player;
  player.play().catch(e=>{
    if(active===player && e.name!=='AbortError'){
      clearAudio(); toast('Couldn’t load this call. Connect and tap again.');
    }
  });
}
function chime(cue=reward){
  if(!state.sound)return;
  stopEffects();
  cue.currentTime=0;
  cue.play().catch(()=>{});
}
function animateScene() {
  const poses=[
    'M0 15Q10 3 25 12Q38 0 50 4Q33 9 26 17L23 17Q14 10 0 15Z',
    'M0 16Q15 11 25 13Q40 8 50 10Q36 14 26 17H23Q14 15 0 16Z',
    'M0 9Q14 9 25 14Q35 12 50 16Q39 15 26 18H23Q10 12 0 9Z'
  ];
  wildlife.innerHTML=`<div class="flock">${[0,1,2,3,4].map(i=>`<svg viewBox="0 0 50 24" style="--lag:-${i*.42}s">${poses.map(d=>`<path d="${d}"/>`).join('')}</svg>`).join('')}</div>`+
    Array.from({length:18},(_,i)=>`<i style="left:${(i*27.81)%99}%;top:${31+(i*17.85)%68}%;animation-delay:-${i*.78}s;animation-duration:${6+i%8}s"></i>`).join('');
}
function show(view,i){
  clearAudio(); if(pop.open) pop.close();
  motion(); screenName=view; document.body.dataset.screen=view;
  scene.style.backgroundImage=`url(${asset(`art/${!i?'jungle':'worlds-'+i}.webp`)})`;
  game.scrollTop=0;
}
function points(){
  return state.points.toLocaleString('en-US')+(state.points===1?' point':' points');
}
function home(){
  show('home');
  const finished=resumeStage()===stages;
  game.innerHTML=`<header class="hud">
    <button data-action="profile" class="cream explorer" aria-label="Explorer profile for ${personal}, ${points()}">${item(0)}<span>${personal}<small>${points()}</small></span></button>
    <div class="tools">${soundButton()}${settingsButton()}</div>
  </header>
  <div class="cover">
    <h1><img draggable="false" class="logo" src="art/logo.webp" alt="FeatherQuest"></h1>
    <nav class="home-actions">
      ${playButton(finished?'map':'begin',finished?'Play Again':state.started?'Continue':'Start Adventure')}
      <div class="extra"><button class="cream" data-action="map">${item(1)}Trail Map</button><button class="cream" data-action="list">${item(2)}Life List</button></div>
    </nav>
  </div>
  <button class="guide" data-action="guide" aria-label="Listen to the toucan" aria-pressed="false">
    <img src="art/toucan.webp" draggable="false" alt=""><span class="eyelid"></span>
    <span class="voice">${icon('audio')}</span>
  </button>`;
  if(!storeOK) toast('This browser can only keep progress until you leave.');
}
function navBar(i){
  return `<header class="hud">
    <div class="tools">${control('home','home','Save and return home')}
      <button class="cream location" data-action="map" aria-label="Trail map, ${habitats[i].name}">${item(1)}${habitats[i].name}</button>
    </div>
    <div class="tools"><button data-action="list" class="cream circle journal" aria-label="Life List">${item(2)}</button>${settingsButton()}</div>
  </header>`;
}
function mission(i,n){
  return n<4?habitats[i].build[n]:['Nest ready','Warm the egg','Help it hatch','Time to fledge','Ready to fly!'][n-4];
}
function prize(i,n){return n<=4?habitats[i].finds[n-1]:['An egg!','The egg is cracking!','A chick hatched!','Ready to fly!'][n-5];}
function nest(i,n){
  const baby = n>=7 ? art('chicks',i,'baby') : n>=5 ?
    `<i class="egg ${n===6?'cracked':''}">${n===6?'<svg viewBox="0 0 40 52"><path d="M20 0 15 12 24 17 16 26 21 30 12 45" stroke="#896e48" stroke-width="1.8" fill="none"/></svg>':''}</i>` : '';
  return `<div class="nest n${n} s${i}" aria-hidden="true">
    ${art('nests',i,'ghost')}<div class="built">${art('nests',i)}</div>
    ${baby}${n>=7?art('nests',i,'rim'):''}
  </div>`;
}
function progress(i,n){
  return `<div class="growth">${nest(i,n)}
    <div class="tracker"><div class="summary"><span>${mission(i,n)}</span><b>${n} / ${goal}</b></div>
    <div class="segments" aria-hidden="true">${Array.from({length:goal},(_,k)=>`<i class="${k<n?'full':''}"></i>`).join('')}</div>
    <div class="scoreline">${item(3)}${points()}</div></div>
  </div>`;
}
function media(q){
  if(q.src?.startsWith('photos/')){
    return `<button class="photo" data-action="zoom" aria-label="Enlarge the bird photograph" style="--shot:url(${asset(q.src)})">
     <img src="${asset(q.src)}" alt="Bird to identify in its natural surroundings"><span>${icon('zoom')}</span></button>`;
  }
  if(q.src) {
    return `<button class="player" data-action="call" aria-label="Play or pause the recording" aria-pressed="false"><span class="play-icon">${icon('play')}</span>
      <span class="wave" aria-hidden="true">${waves[q.src].map(v=>`<i style="height:${v}%"></i>`).join('')}</span>
      <span>0:${String(Math.round(q.duration)).padStart(2,'0')}</span></button>`;
  }
  return '';
}
function response(i,c,q){
  const n=score(i);
  if(c.choice!==null){
    const right=c.choice===0;
    const name=idx=>q.grid?('ABCD'[c.order.indexOf(idx)]+' · '+q.a[idx]):q.a[idx];
    return `<div class="feedback ${right?'':'reveal'}">
      ${right?`<div class="answer-key"><span>${icon('check')}</span>${name(0)}</div>`:
        `<div class="picked"><span>${icon('close')}</span>You chose ${name(c.choice)}</div>
         <div class="answer-key"><strong>Correct answer</strong> ${name(0)}</div>`}
      ${q.grid?media({src:q.grid[0]}):''}
      <p>${q.why}</p><button class="gold next" data-action="next">${n<goal?'Next Question':'Take Flight'}</button>
      </div>`;
  }
  if(q.grid)return `<div class="choices photo-grid">${c.order.map((idx,k)=>`<button data-action="answer" data-id="${idx}" aria-label="Photograph ${'ABCD'[k]}" style="--shot:url(${asset(q.grid[idx])})"><img alt="" src="${asset(q.grid[idx])}"><span>${'ABCD'[k]}</span></button>`).join('')}</div>
    <div class="clue">Tap a picture to choose your answer.</div>`;
  return `<div class="choices">${c.order.map((idx,k)=>`<button data-action="answer" data-id="${idx}"><span>${'ABCD'[k]}</span>${q.a[idx]}</button>`).join('')}</div>
    <div class="clue">${n<4?'Get it right on the first try for one point.':n===4?'Get it right to earn an egg.':n<7?'Get it right to help your egg hatch.':'One more correct answer until the first flight!'}</div>`;
}
function heading(i,c){
  const q=bank[c.id],photo=q.src?.startsWith('photos/');
  if(c.choice===null)return `<div class="topic">${icon(photo||q.grid?'photo':q.src?'audio':'book')}${photo?'Photo ID':q.src?'Bird Calls':q.kind}</div>`;
  if(c.choice!==0)return `<div class="topic study">${icon('book')}Field note · Nest unchanged</div>`;
  return `<div class="topic success">${icon('check')}${prize(i,score(i))}${c.legacy?'':' · +1 point'}</div>`;
}
function question(){
  const i=state.selected;
  show('play',i);
  const c=current(), q=bank[c.id], photo=q.src?.startsWith('photos/'), n=score();
  game.innerHTML=navBar(i)+`<div class="play-area">
    <section class="habitat" aria-label="Your nest">${progress(i,n)}</section>
    <section class="paper quiz ${q.grid?'hunt-q':photo?'photo-q':q.src?'audio-q':'text-q'}">
      ${heading(i,c)}
      ${media(q)}
      <h1 tabindex="-1">${q.q}</h1>
      <div id="response">${response(i,c,q)}</div>
    </section></div>`;
  announce(c.choice===null?q.q:(c.choice===0?'Correct! ':'You chose '+q.a[c.choice]+'. Nest unchanged. ')+`Correct answer: ${q.a[0]}. ${q.why}`);
}
function answer(choice){
  const result=choose(choice);
  if(result===undefined) return;
  const i=state.selected,c=current(),q=bank[c.id];
  clearAudio();
  chime(result?reward:miss);
  if(result){
    $('.habitat').innerHTML=progress(i,score());
    $('.growth').classList.add('advance');
  }
  $('#response').innerHTML=response(i,c,q);
  $('.topic').outerHTML=heading(i,c);
  announce((result?'Correct! One point. '+prize(i,score()).replace(/!$/,'')+'. ':'No change to your score. ')+`Correct answer: ${q.a[0]}. ${q.why}`);
  $('.next').focus({preventScroll:true});
  if($('.next').getBoundingClientRect().bottom>innerHeight) $('.next').scrollIntoView({block:'nearest'});
}

// Two handfuls of confetti fly out in time with the fledgling's hops.
// Separate X, Y, and spin animations let each scrap fall in a natural arc.
function confetti(){
  const colors=['#ffc029','#ff6951','#4edac9','#fdf8c2','#91db4e','#dd84de','#ff9337'];
  const pieces=Array.from({length:62},(_,n)=>{
    const side=n%2 ? 1 : -1, big=n>=26;
    const dx=side*(55+Math.random()*235);
    const rise=35+Math.random()*72,fall=90+Math.random()*110;
    const delay=(big?1.22:.39)+Math.random()*.15;
    const up=Math.sqrt(rise/180), down=Math.sqrt((rise+fall)/180);
    return `<i style="--x:${dx.toFixed(1)}%;--top-y:-${rise.toFixed(1)}%;--end-y:${fall.toFixed(1)}%;--t:${delay.toFixed(2)}s;--up:${up.toFixed(2)}s;--down:${down.toFixed(2)}s;--spin:${side*(420+n*11)}deg;--paper:${colors[n%colors.length]}"><b></b></i>`;
  });
  return `<div class="confetti" aria-hidden="true">${pieces.join('')}</div>`;
}
function dance(i){
  return `<div class="dance" aria-hidden="true">
    <div class="sunbeams"></div>${confetti()}
    <div class="perch-shadow"></div>${art('birds',i,'dancer')}
    <div class="stars">${icon('star').repeat(4)}</div>
  </div>`;
}
function win(i,first=true){
  show('win',i);
  const all=state.earned.length===stages,h=habitats[i], next=state.earned.length;
  const label=first?(all?'All twelve birds raised!':habitats[next].name+' unlocked!'):'Another first flight!';
  const title=first&&all?'You did it, '+personal+'!':h.bird;
  const note=first&&all?'Your Adélie Penguin has joined your Life List. From the toucan’s tree hollow to a ring of Antarctic pebbles, you’ve raised a bird in every habitat!':h.home;
  game.innerHTML=navBar(i)+`<div class="win-area"><section class="paper triumph">
    <div class="award">
      ${dance(i)}
      <button class="gold encore" data-action="again" data-id="${i}" aria-label="Replay the celebration">${icon('replay')}</button>
    </div>
    <div class="victory-copy">
      <div class="ribbon">${icon(first&&!all?'unlock':'star')}${label}</div>
      <h1>${title}</h1>
      <p>${note}</p>
      ${all?playButton('list','Open Life List'):playButton('onward','Explore '+habitats[next].name)}
      <button class="link" data-action="${all?'map':'list'}">${all?'Revisit a habitat':'See my Life List'}</button>
    </div>
  </section></div>`;
  announce((first?h.bird+' added to your Life List. ':h.bird+' fledged! ')+label);
}

function modal(title,content,cls=''){
  clearAudio();pop.className='paper '+cls;
  pop.innerHTML=`<div class="modal-header"><h2 id="popTitle">${title}</h2>${control('close','close','Close')}</div><div class="modal-body">${content}</div>`;
  if(!pop.open) pop.showModal();
  pop.querySelector('button').focus({preventScroll:true});pop.scrollTop=0;
}
function trail(){
  modal('Trail Map',`<p class="intro">${state.earned.length} of ${stages} birds raised. ${state.earned.length===stages?"Choose a habitat to play again.":"Raise a bird to open the next habitat."}</p>
    <div class="grid destinations">${habitats.map((h,i)=>`
    <button data-action="travel" data-id="${i}" ${accessible(i)?'':'disabled'} style="--view:url(${asset(`art/worlds-${i}.webp`)})">
      <span class="badge">${!accessible(i)?icon('lock'):completed(i)&&!state.rounds[i]?icon('check'):i+1}</span>
      <b>${h.name}</b><span>${accessible(i)?state.rounds[i]?score(i)+' of 8 steps':completed(i)?'Build again':h.place:'Locked'}</span>
    </button>`).join('')}</div>`,'wide');
  if(state.earned.length>=5 && resumeStage()<stages)pop.querySelector(`[data-action="travel"][data-id="${resumeStage()}"]`)?.scrollIntoView?.({block:'nearest'});
}
function journal(){
  modal('Life List',`<p class="intro">${state.earned.length} of ${stages} birds raised. ${state.earned.length?'Tap a bird to read its field notes.':'Fledge a chick to add your first bird.'}</p>
    <div class="grid collection">${habitats.map((h,i)=>`
      <button data-action="bird" data-id="${i}" ${completed(i)?'':'disabled'}>${art('birds',i)}<span>${completed(i)?h.bird:h.name}</span></button>`).join('')}</div>`,'wide');
}
function notes(i){
  const h=habitats[i],p=photoQuestions.find(q=>q.stage===i),a=audioQuestions.find(q=>q.a[0]===h.bird);
  modal(h.bird,`<div class="notes"><i>${h.latin}</i>
    <img src="${asset(p.src)}" alt="${h.bird}"><p>${h.home}</p>
    ${a?`<button class="plain" data-action="recording" data-id="${audioQuestions.indexOf(a)}"><span class="play-icon">${icon('play')}</span>Listen to the call</button>`:''}
    <button data-action="list" class="link">Back to Life List</button></div>`);
}
function profile(){
  modal('For '+personal,`<div class="dedication">${item(3)}
    <p>For my favorite birder,</p>
    <p>I hope you enjoy playing the game and learn some new facts about birds along the way!</p>
    <p>Love, Dad</p></div>
    <div class="stats"><div><b>${state.earned.length} / ${stages}</b>Birds raised</div><div><b>${state.points.toLocaleString("en-US")}</b>Points</div><div><b>${state.seen.length.toLocaleString("en-US")}</b>Played</div></div>
    <p class="small tally">${state.solved.length.toLocaleString("en-US")} of ${bank.length.toLocaleString("en-US")} different questions solved</p>
    <button class="plain" data-action="list">${item(2)}Life List</button>`);
}
function editName(){
  modal('Explorer name',`<label for="playerName">Enter a first name or nickname</label>
    <input type="text" id="playerName" maxlength="14" autocomplete="off" value="${personal}">
    <p id="nameHelp" class="small" role="status">Only saved in this browser.</p>
    <button class="plain" data-action="saveName">Save name</button>`);
  $('#playerName').select();
}
function confirmRestart(){
  modal('Start over?', '<p>This clears the points, nests and Life List saved on this device. You can’t undo it.</p><button class="plain" data-action="settings">Keep my progress</button><button class="link" data-action="restart">Clear progress and start over</button>');
}
function settings(){
  const toggle=(key,label)=>`<button class="toggle" data-action="${key}" role="switch" aria-checked="${state[key]}">${label}<i></i></button>`;
  modal('Settings',`${toggle('sound','Game effects')}${toggle('motion','Animations')}
    <p class="small">You can always play a bird call by tapping it.</p>
    <div class="help"><h3>How to play</h3>
    <p>A correct first answer earns one point and moves your nest ahead one step. Four steps build the nest. Four more bring an egg, a crack, a chick and its first flight!</p>
    <p>Miss one? Read the answer and try a new question. You keep every point and every step. Tap a single photo to enlarge it. In Photo Hunt, tap one of four pictures to answer. Replay a call as often as you like.</p></div>
    <p class="small">${storeOK?'Progress saves on this device.':'Device storage is unavailable.'} <span id="availability">${offline}</span></p>
    <button class="plain" data-action="editName">Explorer name</button>
    <button class="plain" data-action="credits">Field sources &amp; credits</button>
    ${state.started?'<button class="link" data-action="confirmRestart">Start over…</button>':''}`);
}
const external=(url,label)=>`<a target="_blank" rel="noopener noreferrer" href="${url}">${label}</a>`;
function credits(){
  const sources=qs=>qs.map(q=>`<li>${external(q.url,q.a[0])} · ${q.credit} · ${external(q.license,'Terms')}</li>`).join('');
  modal('Field sources',`<p>Each recording and photograph has its own credit and reuse terms. Edited clips retain the licenses shown. Links open online.</p>
    <details open><summary>Field recordings (${audioQuestions.length})</summary><ul>${sources(audioQuestions)}</ul></details>
    <details><summary>Photographs (${photoQuestions.length})</summary><ul>${sources(photoQuestions)}</ul></details>
    <details><summary>Reading list (${fieldQuestions.length})</summary><ol>${fieldQuestions.map(q=>`<li>${external(q.url,q.q)}</li>`).join('')}</ol></details>
    <p>Family relationships follow ${external('https://doi.org/10.2173/avilist.v2026','AviList Core Team (2026). AviList, The Global Avian Checklist, v2026')} · ${external('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')}.</p>
    <p>Game illustrations and answer sounds made with generative tools. The chicks and nesting steps are stylized. The identification rounds use real field recordings and photographs.</p>
    <p>Typefaces under the SIL Open Font License · ${external('./fonts/OFL-Baloo.txt','Baloo 2')} and ${external('./fonts/OFL-Nunito.txt','Nunito')}.</p>
    <button class="link" data-action="settings">Back to settings</button>`,'credits');
}
function travel(i){if(enter(i)) question();}
const actions={
  confirmRestart,editName,
  again:(b,i)=>{ $('.dance').outerHTML=dance(i); },
  saveName(){
    const name=$('#playerName').value.trim();
    if(!validName(name)){
      $('#nameHelp').textContent='Use letters, spaces, periods, apostrophes or hyphens.';
      return;
    }
    personal=name;state.name=name;save();pop.close();
    if(screenName==='home') home();
    toast(storeOK?'Explorer name saved.':'Name set for this session.');
  },
  restart(){state={...fresh(),name:personal,sound:state.sound,motion:state.motion};save();home();},
  guide:btn=>playCall(btn,'calls/toucan.mp3'),
  sound(){
    state.sound=!state.sound;save();
    if(state.sound) chime(); else stopEffects();
    const button=game.querySelector('[data-action="sound"]');
    if(button) button.outerHTML=soundButton();
    if(pop.open) pop.querySelector('[data-action="sound"]').setAttribute('aria-checked',String(state.sound));
  },
  motion(btn){state.motion=!state.motion;save();motion();btn.setAttribute('aria-checked',String(state.motion));},
  close(){pop.close();clearAudio();},settings,home,profile,credits,map:trail,list:journal,
  bird:(b,i)=>notes(i),
  recording:(b,i)=>playCall(b,audioQuestions[i].src),
  begin:()=>travel(resumeStage()), onward:()=>travel(state.earned.length),
  travel:(b,i)=>travel(i),
  answer:(b,i)=>answer(i),
  next(){const i=state.selected,first=!completed(i); if(proceed()) win(i,first); else question();},
  call:btn=>playCall(btn,bank[current().id].src),
  zoom(){const q=bank[current().id];modal(q.grid?q.a[0]:'Photo ID',`<img class="large-photo" src="${asset(q.grid?.[0]||q.src)}"  alt="Full size bird photograph">`,'enlarged');}
};
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-action]');
  if(b && !b.disabled) actions[b.dataset.action]?.(b,Number(b.dataset.id));
});
pop.addEventListener('click',e=>{
  if(e.target===pop) {
    const r=pop.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) actions.close();
  }
});
pop.addEventListener('cancel',clearAudio);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopAudio();stopEffects();}});
document.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||e.repeat||pop.open||screenName!=='play') return;
  if(e.key==='Escape') home();
  const k=e.key.toLowerCase(), n='abcd'.indexOf(k);
  if(k.length===1 && n!==-1) $('.choices')?.children[n]?.click();
});
function offlineStatus(message){offline=message;const s=$('#availability');if(s) s.textContent=message;}
async function install(){
  try {
    if(!('serviceWorker' in navigator)) throw Error();
    const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./'});
    if(reg.installing) reg.installing.addEventListener('statechange',e=>{
      if(e.target.state==='redundant' && !reg.active) offlineStatus('Reconnect and reload to save offline files.');
    });
    await navigator.serviceWorker.ready;
    const worker=reg.active;
    if(!worker) throw Error();
    const channel=new MessageChannel();
    const wait=setTimeout(()=>offlineStatus('Offline status unavailable.'),5000);
    channel.port1.onmessage=e=>{
      clearTimeout(wait);offlineStatus(e.data?'Ready to play offline.':'Reconnect and reload to save offline files.');
    };
    worker.postMessage('ready',[channel.port2]);
  }catch{ offlineStatus('Offline play needs a compatible browser and HTTPS.'); }
}
animateScene();home();install();
