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
  const navLinks = [...document.querySelectorAll('.topbar nav a[href^="#"]')];
  let active = 0;

  function setActiveNavigation(targetId) {
    navLinks.forEach(link => {
      const selected = link.getAttribute('href') === '#' + targetId;
      if (selected) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function updateControls(index) {
    if (!sections.length) return;
    active = Math.max(0, Math.min(sections.length - 1, index));
    const currentId = sections[active]?.id;
    if (label) label.textContent = names[currentId] || 'NUESTRA HISTORIA';
    if (prev) prev.disabled = active === 0;
    if (next) next.disabled = active === sections.length - 1;
    setActiveNavigation(currentId);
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
    target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    if (target.id) history.replaceState(null, '', '#' + target.id);
  }

  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', event => {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.getElementById(decodeURIComponent(href.slice(1)));
      if (!target) return;
      event.preventDefault();
      history.replaceState(null, '', href);
      const sectionIndex = sections.indexOf(target);
      if (sectionIndex >= 0) updateControls(sectionIndex);
      target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    });
  });

  prev?.addEventListener('click', () => go(active - 1));
  next?.addEventListener('click', () => go(active + 1));

  document.querySelectorAll('.catalog-row').forEach(row => {
    const track = row.querySelector('.catalog-track');
    if (!track) return;
    row.querySelectorAll('.catalog-scroll').forEach(button => {
      button.addEventListener('click', () => {
        const direction = Number(button.dataset.direction) || 1;
        const firstCard = track.querySelector('.catalog-card');
        const distance = firstCard ? firstCard.getBoundingClientRect().width + 13 : 230;
        track.scrollBy({
          left: direction * distance * 1.7,
          behavior: reduceMotion.matches ? 'auto' : 'smooth'
        });
      });
    });
  });

  document.querySelectorAll('.catalog-card .catalog-image').forEach(img => {
    img.addEventListener('error', () => {
      img.closest('.catalog-card')?.classList.add('is-image-missing');
      img.remove();
    }, { once: true });
  });

  const galleryDialog = document.getElementById('galleryLightbox');
  const galleryImage = document.getElementById('galleryLightboxImage');
  document.querySelectorAll('.gallery-item').forEach(item => {
    item.addEventListener('click', () => {
      if (!galleryDialog || !galleryImage) return;
      galleryImage.src = item.dataset.gallerySrc || '';
      galleryImage.alt = item.dataset.galleryAlt || 'Imagen de nuestra galería';
      if (typeof galleryDialog.showModal === 'function') galleryDialog.showModal();
    });
  });
  galleryDialog?.querySelector('.gallery-lightbox-close')?.addEventListener('click', () => galleryDialog.close());
  galleryDialog?.addEventListener('click', event => {
    if (event.target === galleryDialog) galleryDialog.close();
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) updateControls(sections.indexOf(visible.target));
    }, { rootMargin: '-18% 0px -42% 0px', threshold: [0, .15, .3, .5, .7] });
    sections.forEach(section => observer.observe(section));
  }

  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress);
  window.addEventListener('hashchange', () => {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const sectionIndex = sections.indexOf(target);
    if (sectionIndex >= 0) updateControls(sectionIndex);
  });
  updateControls(0);
  updateProgress();

  const sound = document.getElementById('soundToggle');
  let audio = null, master = null, pianoTimer = null, noteIndex = 0;
  const progression = [
    [261.63, 329.63, 392.00], [220.00, 261.63, 329.63],
    [174.61, 220.00, 261.63], [196.00, 246.94, 293.66]
  ];

  function playPianoNote(frequency, when, velocity = .18) {
    if (!audio || !master) return;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const filter = audio.createBiquadFilter();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(frequency, when);
    filter.type = 'lowpass';
    filter.frequency.value = 1900;
    gain.gain.setValueAtTime(.0001, when);
    gain.gain.exponentialRampToValueAtTime(velocity, when + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, when + 1.65);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    osc.start(when);
    osc.stop(when + 1.7);
    osc.onended = () => {
      osc.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
  }

  function pianoPhrase() {
    if (!audio) return;
    const chord = progression[noteIndex % progression.length];
    const now = audio.currentTime + .03;
    chord.forEach((frequency, i) => playPianoNote(frequency, now + i * .035, .085));
    const melody = [chord[2] * 2, chord[1] * 2, chord[0] * 2, chord[1] * 2];
    melody.forEach((frequency, i) => playPianoNote(frequency, now + .38 + i * .42, .105));
    noteIndex++;
  }

  sound?.addEventListener('click', async () => {
    if (audio) {
      clearInterval(pianoTimer);
      pianoTimer = null;
      try { await audio.close(); } catch (_) {}
      audio = null;
      master = null;
      sound.classList.remove('is-selected');
      sound.setAttribute('aria-label', 'Activar piano ambiental');
      sound.title = 'Piano ambiental desactivado';
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      sound.title = 'Este navegador no permite audio';
      return;
    }
    audio = new AudioContextClass();
    await audio.resume();
    master = audio.createGain();
    master.gain.value = .22;
    master.connect(audio.destination);
    pianoPhrase();
    pianoTimer = setInterval(pianoPhrase, 2700);
    sound.classList.add('is-selected');
    sound.setAttribute('aria-label', 'Desactivar piano ambiental');
    sound.title = 'Piano ambiental activado';
  });
})();