(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [...document.querySelectorAll('main > section')];
  const names = {
    inicio:'PORTADA',
    historia:'NOSOTROS',
    indice:'EXPLORAR',
    capitulos:'ORIGEN',
    'capitulo-ii':'AMOR',
    'capitulo-iii':'HOGAR',
    familia:'NUESTRA FAMILIA',
    'lo-que-admiro':'LO BONITO',
    'rincon-bonito':'DETALLES',
    'capitulo-iv':'RECUERDOS',
    'capitulo-v':'JUNTOS',
    antonio:'ANTONIO',
    'capitulo-vii':'FUTURO',
    carta:'CARTA FINAL',
    sorpresa:'SORPRESA'
  };
  const label = document.getElementById('pageLabel');
  const prev = document.getElementById('previousPage');
  const next = document.getElementById('nextPage');
  const progress = document.getElementById('readingProgress');
  let active = 0;

  const navLinks = [...document.querySelectorAll('.topbar nav a[href^="#"]')];
  function updateControls(index) {
    active = Math.max(0, Math.min(sections.length - 1, index));
    if (label) label.textContent = names[sections[active]?.id] || 'NUESTRA HISTORIA';
    if (prev) prev.disabled = active === 0;
    if (next) next.disabled = active === sections.length - 1;
    const currentId = sections[active]?.id;
    navLinks.forEach(link => {
      const selected = link.getAttribute('href') === '#' + currentId;
      if (selected) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  function updateProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const amount = max > 0 ? Math.min(100, Math.max(0, window.scrollY / max * 100)) : 0;
    if (progress) progress.style.width = amount + '%';
  }
  function go(index) {
    const target = sections[Math.max(0, Math.min(sections.length - 1, index))];
    if (!target) return;
    updateControls(sections.indexOf(target));
    target.classList.remove('page-turn-enter');
    void target.offsetWidth;
    target.classList.add('page-turn-enter');
    target.scrollIntoView({behavior:reduceMotion.matches?'auto':'smooth',block:'start'});
  }
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', event => {
      const target = document.querySelector(link.getAttribute('href'));
      if (!target) return;
      event.preventDefault();
      if (link.getAttribute('href') !== '#') history.replaceState(null,'',link.getAttribute('href'));
      target.scrollIntoView({behavior:reduceMotion.matches?'auto':'smooth',block:'start'});
    });
  });
  prev?.addEventListener('click',()=>go(active-1));
  next?.addEventListener('click',()=>go(active+1));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];
      if(visible) updateControls(sections.indexOf(visible.target));
    },{rootMargin:'-18% 0px -42% 0px',threshold:[0,.15,.3,.5,.7]});
    sections.forEach(section=>observer.observe(section));
  }
  window.addEventListener('scroll',updateProgress,{passive:true});
  window.addEventListener('resize',updateProgress);
  updateControls(0);updateProgress();

  const sound=document.getElementById('soundToggle');
  let audio=null, master=null, pianoTimer=null, noteIndex=0;
  const progression=[
    [261.63,329.63,392.00],[220.00,261.63,329.63],
    [174.61,220.00,261.63],[196.00,246.94,293.66]
  ];
  function playPianoNote(frequency,when,velocity=.18){
    if(!audio||!master)return;
    const osc=audio.createOscillator(),gain=audio.createGain(),filter=audio.createBiquadFilter();
    osc.type='triangle';osc.frequency.setValueAtTime(frequency,when);
    filter.type='lowpass';filter.frequency.value=1900;
    gain.gain.setValueAtTime(.0001,when);
    gain.gain.exponentialRampToValueAtTime(velocity,when+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,when+1.65);
    osc.connect(filter);filter.connect(gain);gain.connect(master);
    osc.start(when);osc.stop(when+1.7);
    osc.onended=()=>{osc.disconnect();filter.disconnect();gain.disconnect()};
  }
  function pianoPhrase(){
    if(!audio)return;
    const chord=progression[noteIndex%progression.length],now=audio.currentTime+.03;
    chord.forEach((frequency,i)=>playPianoNote(frequency,now+i*.035,.085));
    const melody=[chord[2]*2,chord[1]*2,chord[0]*2,chord[1]*2];
    melody.forEach((frequency,i)=>playPianoNote(frequency,now+.38+i*.42,.105));
    noteIndex++;
  }
  sound?.addEventListener('click',async()=>{
    if(audio){
      clearInterval(pianoTimer);pianoTimer=null;
      try{await audio.close()}catch(_){}
      audio=null;master=null;sound.classList.remove('is-selected');
      sound.setAttribute('aria-label','Activar piano ambiental');
      sound.title='Piano ambiental desactivado';return;
    }
    const AudioContextClass=window.AudioContext||window.webkitAudioContext;
    if(!AudioContextClass){sound.title='Este navegador no permite audio';return}
    audio=new AudioContextClass();await audio.resume();
    master=audio.createGain();master.gain.value=.22;master.connect(audio.destination);
    pianoPhrase();pianoTimer=setInterval(pianoPhrase,2700);
    sound.classList.add('is-selected');
    sound.setAttribute('aria-label','Desactivar piano ambiental');
    sound.title='Piano ambiental activado';
  });
})();