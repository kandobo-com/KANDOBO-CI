(() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const loadData = (globalName, path) => window[globalName] ? Promise.resolve(window[globalName]) : fetch(path).then(r => r.json());

  const carousel = document.querySelector('#real-carousel');
  if (carousel) loadData('SITE_REALISATIONS','data/realisations.json').then(items => {
    const categories = [
      ['infrastructure','Infrastructure'],['education','Éducation'],['social','Social'],['justice','Justice']
    ];
    const icon = key => {
      const paths = {
        infrastructure:'<path d="M8 40 17 8h14l9 32M4 40h40M22 14h4m-7 10h10m-13 10h16"/>',
        education:'<path d="m4 17 20-10 20 10-20 10L4 17Zm8 5v10c7 6 17 6 24 0V22M44 18v13"/>',
        social:'<circle cx="18" cy="15" r="6"/><circle cx="33" cy="17" r="5"/><path d="M6 39c0-8 5-13 12-13s12 5 12 13m-1-10c7-2 13 2 13 9M5 38h25"/>',
        justice:'<path d="M24 7v34M13 13h22M8 41h32M13 13 6 27h14L13 13Zm22 0-7 14h14l-7-14ZM6 27a7 6 0 0 0 14 0m7 0a7 6 0 0 0 14 0"/>'
      };
      return `<svg class="carousel-icon" viewBox="0 0 48 48" aria-hidden="true">${paths[key]}</svg>`;
    };
    const requested = decodeURIComponent(location.hash.slice(1)).toLowerCase();
    let active = categories.some(([key]) => key === requested) ? requested : 'infrastructure';
    let position = 0;
    let timer = 0;
    let paused = false;
    const delay = 4000;

    carousel.innerHTML = `<div class="carousel-inner"><h1 class="carousel-title" id="carousel-title"></h1><div class="carousel-stage"><div class="carousel-slide" id="carousel-slide" aria-live="polite"></div></div><div class="carousel-controls"><button class="carousel-control" id="carousel-prev" type="button" aria-label="Réalisation précédente"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span>Précédente</span></button><div class="carousel-status"><span id="carousel-count"></span><span class="carousel-progress"><i id="carousel-progress"></i></span><button class="carousel-play" id="carousel-play" type="button">Pause</button></div><button class="carousel-control" id="carousel-next" type="button" aria-label="Réalisation suivante"><span>Suivante</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button></div><div class="carousel-download"><a class="button button-outline" href="assets/docs/bilan-realisations-kandia-camara.pdf" download="KANDOBO-Bilan-Realisations-Kandia-Camara.pdf">Télécharger le bilan complet en PDF</a></div></div>`;

    const title = carousel.querySelector('#carousel-title');
    const slide = carousel.querySelector('#carousel-slide');
    const count = carousel.querySelector('#carousel-count');
    const progress = carousel.querySelector('#carousel-progress');
    const play = carousel.querySelector('#carousel-play');
    const currentItems = () => items.filter(item => item.repere === active);

    function setTimer() {
      clearTimeout(timer);
      progress.style.animation = 'none';
      void progress.offsetWidth;
      if (paused || document.hidden) return;
      progress.style.animation = `carousel-progress ${delay}ms linear forwards`;
      timer = window.setTimeout(() => change(1), delay);
    }
    function drawSlide(animate=true) {
      const rows = currentItems();
      if (!rows.length) return;
      const item = rows[position];
      const categoryLabel = categories.find(([key]) => key === active)[1];
      title.textContent = categoryLabel;
      document.title = `${categoryLabel} — KANDOBO`;
      slide.classList.remove('is-entering');
      slide.innerHTML = `<article class="real-feature"><div class="real-feature-mark">${icon(active)}<span>${esc(item.num)}</span></div><div class="real-feature-copy"><p class="real-feature-meta">${esc(item.label)} <i></i> ${esc(item.annee)}</p><h2>${esc(item.titre)}</h2><p class="real-feature-description">${esc(item.desc)}</p></div></article>`;
      count.textContent = `${String(position+1).padStart(2,'0')} / ${String(rows.length).padStart(2,'0')}`;
      if (animate) requestAnimationFrame(() => slide.classList.add('is-entering'));
      setTimer();
    }
    function change(step) {
      const rows = currentItems();
      position = (position + step + rows.length) % rows.length;
      drawSlide();
    }
    function setCategory(key, updateUrl=true) {
      if (!categories.some(([category]) => category === key)) return;
      active = key;
      position = 0;
      if (updateUrl && location.hash !== `#${key}`) history.pushState(null, '', `#${key}`);
      drawSlide(false);
    }
    carousel.querySelector('#carousel-prev').addEventListener('click', () => change(-1));
    carousel.querySelector('#carousel-next').addEventListener('click', () => change(1));
    play.addEventListener('click', () => {
      paused = !paused;
      play.textContent = paused ? 'Reprendre' : 'Pause';
      play.setAttribute('aria-label', paused ? 'Reprendre le défilement automatique' : 'Mettre en pause le défilement automatique');
      setTimer();
    });
    window.addEventListener('hashchange', () => setCategory(decodeURIComponent(location.hash.slice(1)),false));
    document.addEventListener('visibilitychange', setTimer);
    carousel.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') change(-1);
      if (event.key === 'ArrowRight') change(1);
    });
    drawSlide(false);
  }).catch(() => { carousel.innerHTML = '<p class="quiet">Les fiches ne peuvent pas être chargées.</p>'; });

  const newsTarget = document.querySelector('#all-news');
  if (newsTarget) {
    let items = [];
    let position = 0;
    let timer = 0;
    let paused = false;
    const rotateEvery = 7500;
    newsTarget.innerHTML = `<article class="news-feature" aria-live="polite"><div class="news-image-wrap" id="news-image-wrap"><span class="news-image-placeholder">Photo de l’article</span></div><div class="news-copy"><p class="news-source" id="news-source">Recherche des dernières nouvelles…</p><time id="news-date"></time><h2 id="news-title">Actualités sur Kandia Camara</h2><p id="news-summary">Le fil se met à jour automatiquement.</p><a id="news-link" href="https://www.aip.ci/" target="_blank" rel="noopener noreferrer">Voir l’article sur AIP</a></div></article><div class="news-carousel-controls"><button class="carousel-control" id="news-prev" type="button" aria-label="Actualité précédente"><span>Précédente</span></button><p id="news-counter" class="news-counter"></p><button class="carousel-control" id="news-next" type="button" aria-label="Actualité suivante"><span>Suivante</span></button><button class="carousel-play" id="news-pause" type="button">Pause</button></div>`;
    const source = newsTarget.querySelector('#news-source');
    const date = newsTarget.querySelector('#news-date');
    const title = newsTarget.querySelector('#news-title');
    const summary = newsTarget.querySelector('#news-summary');
    const imageWrap = newsTarget.querySelector('#news-image-wrap');
    const link = newsTarget.querySelector('#news-link');
    const counter = newsTarget.querySelector('#news-counter');
    const pause = newsTarget.querySelector('#news-pause');
    function drawNews() {
      if (!items.length) return;
      const item = items[position];
      source.textContent = item.media || 'Presse';
      date.textContent = item.date || '';
      date.dateTime = item.dateISO || '';
      title.textContent = item.titre;
      summary.textContent = item.resume || '';
      link.href = item.lien;
      link.textContent = `Lire l’article chez ${item.media || 'la source'}`;
      counter.textContent = `${position + 1} / ${items.length}`;
      const card = newsTarget.querySelector('.news-feature');
      card.classList.remove('is-entering');
      imageWrap.replaceChildren();
      if (item.image) {
        const image = document.createElement('img');
        image.src = item.image;
        image.alt = item.imageAlt || `Photo de presse — ${item.titre}`;
        image.loading = 'eager';
        image.referrerPolicy = 'no-referrer';
        image.addEventListener('error', () => {
          if (position === items.indexOf(item)) imageWrap.innerHTML = '<span class="news-image-placeholder">Photo indisponible chez la source</span>';
        }, {once:true});
        imageWrap.append(image);
      } else {
        imageWrap.innerHTML = '<span class="news-image-placeholder">Photo de l’article en cours de chargement…</span>';
      }
      requestAnimationFrame(() => card.classList.add('is-entering'));
    }
    function advance(step) {
      if (!items.length) return;
      position = (position + step + items.length) % items.length;
      drawNews();
    }
    function restartTimer() {
      clearInterval(timer);
      if (!paused && !document.hidden) timer = window.setInterval(() => advance(1), rotateEvery);
    }
    function plainText(value) {
      const parsed = new DOMParser().parseFromString(value || '', 'text/html');
      return (parsed.body.textContent || '').replace(/\s+/g, ' ').trim();
    }
    function absoluteImage(value) {
      if (!value) return '';
      try {
        const url = new URL(value, 'https://www.aip.ci/');
        return /^https?:$/.test(url.protocol) ? url.href : '';
      } catch { return ''; }
    }
    async function findArticleImage(item) {
      if (item.image) return item;
      if (!item.lien || !/^https:\/\/(www\.)?aip\.ci\//i.test(item.lien)) return item;
      try {
        const response = await fetch(`https://proxy.cors.dev/${item.lien}`, {cache:'force-cache'});
        if (!response.ok) return item;
        const page = new DOMParser().parseFromString(await response.text(), 'text/html');
        const candidates = [
          page.querySelector('meta[property="og:image"]')?.content,
          page.querySelector('meta[name="twitter:image"]')?.content,
          page.querySelector('article img.wp-post-image')?.getAttribute('src'),
          page.querySelector('article figure img')?.getAttribute('src'),
          page.querySelector('article img')?.getAttribute('src')
        ].map(absoluteImage).filter(Boolean);
        if (candidates.length) item.image = candidates[0];
      } catch { /* Conserve le lien et le texte si la source ne répond pas. */ }
      return item;
    }
    async function addArticleImages(rows) {
      const enriched = await Promise.all(rows.map(findArticleImage));
      return enriched;
    }
    async function getLiveItems() {
      const feed = 'https://www.aip.ci/feed/';
      const response = await fetch('https://proxy.cors.dev/' + feed, {cache:'no-store'});
      if (!response.ok) throw new Error('Flux indisponible');
      const xml = new DOMParser().parseFromString(await response.text(), 'application/xml');
      if (xml.querySelector('parsererror')) throw new Error('Flux illisible');
      const seen = new Set();
      const parsedItems = [...xml.querySelectorAll('item')].map(item => {
        const titre = plainText(item.querySelector('title')?.textContent);
        const linkNode = item.querySelector('link');
        const lien = linkNode?.textContent?.trim() || linkNode?.getAttribute('href') || '';
        const when = new Date(item.querySelector('pubDate')?.textContent || '');
        const dateISO = Number.isNaN(when.getTime()) ? '' : when.toISOString().slice(0,10);
        const description = item.querySelector('description')?.textContent || item.getElementsByTagName('content:encoded')[0]?.textContent || '';
        const descriptionHtml = new DOMParser().parseFromString(description, 'text/html');
        const mediaImage = item.getElementsByTagName('media:content')[0] || item.getElementsByTagName('media:thumbnail')[0];
        const enclosure = item.querySelector('enclosure');
        const image = absoluteImage(descriptionHtml.querySelector('img')?.getAttribute('src') || mediaImage?.getAttribute('url') || enclosure?.getAttribute('url'));
        const publisher = 'AIP — Agence Ivoirienne de Presse';
        return {titre,lien,dateISO,date:dateISO ? new Intl.DateTimeFormat('fr-FR',{dateStyle:'long'}).format(when) : '',media:publisher,resume:plainText(description),image};
      }).filter(item => {
        const key = item.titre.toLocaleLowerCase();
        if (!item.titre || !item.lien || seen.has(key) || !/abobo|kandia|camara/i.test(`${item.titre} ${item.resume}`)) return false;
        seen.add(key);
        return true;
      }).sort((a,b)=>b.dateISO.localeCompare(a.dateISO));
      return addArticleImages(parsedItems.slice(0,12));
    }
    let lastLiveCheck=0;
    function refreshLive() {
      if(Date.now()-lastLiveCheck<5*60*1000)return;
      lastLiveCheck=Date.now();
      getLiveItems().then(fresh => {
        const withPhotos = fresh.filter(item => item.image);
        if (!withPhotos.length) return;
        items = withPhotos.slice(0,10);
        position = 0;
        drawNews();
      }).catch(() => {});
    }
    loadData('SITE_NEWS','data/actualites.json').then(archive => {
      items = [...archive].sort((a,b) => b.dateISO.localeCompare(a.dateISO));
      if (items.length) drawNews();
      addArticleImages(items.slice(0,10)).then(enriched => {
        items = enriched;
        drawNews();
      });
      refreshLive();
      window.setInterval(refreshLive, 30 * 60 * 1000);
      restartTimer();
    }).catch(refreshLive);
    newsTarget.querySelector('#news-prev').addEventListener('click', () => advance(-1));
    newsTarget.querySelector('#news-next').addEventListener('click', () => advance(1));
    pause.addEventListener('click', () => {
      paused = !paused;
      pause.textContent = paused ? 'Reprendre' : 'Pause';
      restartTimer();
    });
    document.addEventListener('visibilitychange',()=>{restartTimer();if(!document.hidden)refreshLive();});
    window.addEventListener('focus',refreshLive);
  }

  const quotesTarget = document.querySelector('#quotes');
  if (quotesTarget) loadData('SITE_QUOTES','data/citations.json').then(items => {
    quotesTarget.innerHTML = items.map(item => `<article class="quote-card"><p class="real-meta">${esc(item.repere)}</p><blockquote>${item.citationHtml}</blockquote><p class="real-meta">Kandia Camara ${esc(item.source)}</p></article>`).join('');
  }).catch(() => { quotesTarget.innerHTML = '<p class="quiet">Les citations ne peuvent pas être chargées.</p>'; });

  const quoteCarousel = document.querySelector('#quote-carousel');
  if (quoteCarousel) loadData('SITE_QUOTES','data/citations.json').then(items => {
    let position = 0;
    let timer = 0;
    let paused = false;
    const delay = 8000;
    quoteCarousel.innerHTML = `<article class="quote-feature" id="quote-feature" aria-live="polite"></article><div class="quote-carousel-controls"><button class="carousel-control" id="quote-prev" type="button" aria-label="Citation précédente">Précédente</button><p class="news-counter" id="quote-count"></p><button class="carousel-control" id="quote-next" type="button" aria-label="Citation suivante">Suivante</button><button class="carousel-play" id="quote-pause" type="button">Pause</button></div>`;
    const feature = quoteCarousel.querySelector('#quote-feature');
    const count = quoteCarousel.querySelector('#quote-count');
    const pause = quoteCarousel.querySelector('#quote-pause');
    function draw() {
      const item = items[position];
      feature.classList.remove('is-entering');
      feature.innerHTML = `<p class="quote-feature-meta">${esc(item.repere)}</p><blockquote>${item.citationHtml}</blockquote><p class="quote-feature-source">Kandia Camara ${esc(item.source)}</p>`;
      count.textContent = `${position + 1} / ${items.length}`;
      requestAnimationFrame(() => feature.classList.add('is-entering'));
    }
    function advance(step) {
      position = (position + step + items.length) % items.length;
      draw();
    }
    function restartTimer() {
      clearInterval(timer);
      if (!paused && !document.hidden) timer = window.setInterval(() => advance(1), delay);
    }
    draw();
    restartTimer();
    quoteCarousel.querySelector('#quote-prev').addEventListener('click', () => advance(-1));
    quoteCarousel.querySelector('#quote-next').addEventListener('click', () => advance(1));
    pause.addEventListener('click', () => {
      paused = !paused;
      pause.textContent = paused ? 'Reprendre' : 'Pause';
      restartTimer();
    });
    document.addEventListener('visibilitychange', restartTimer);
  }).catch(() => { quoteCarousel.innerHTML = '<p class="quiet">Les citations ne peuvent pas être chargées.</p>'; });

  const photosTarget = document.querySelector('#approved-photos');
  if (photosTarget) loadData('SITE_PHOTOS','data/photos.json').then(items => {
    photosTarget.innerHTML = items.map(photo => `<figure class="approved-photo"><a href="${esc(photo.lien)}" target="_blank" rel="noopener noreferrer"><img src="${esc(photo.image)}" alt="${esc(photo.alt)}" loading="lazy" referrerpolicy="no-referrer"></a><figcaption><strong>${esc(photo.num)} · ${esc(photo.realisation)}</strong><span class="approved-photo-description">${esc(photo.alt)}</span><span>${esc(photo.source)}</span><a href="${esc(photo.lien)}" target="_blank" rel="noopener noreferrer">Source et crédit · ${esc(photo.credit)}</a></figcaption></figure>`).join('');
    photosTarget.querySelectorAll('img').forEach(img => img.addEventListener('error', () => {
      img.hidden = true;
    }));
  }).catch(() => { photosTarget.innerHTML = '<p class="quiet">Les photos ne peuvent pas être chargées.</p>'; });

  const homeMedia = document.querySelector('#home-media-carousel');
  if (homeMedia) loadData('SITE_PHOTOS','data/photos.json').then(photos => {
    const items = [...photos, {type:'video', realisation:'Vue du ciel d’Abidjan', alt:'Abobo la joie', video:'assets/videos/abobo-vue-du-ciel.mp4', lien:'https://vt.tiktok.com/ZSG96u2k4/'}];
    let position = 0;
    let timer = 0;
    let paused = false;
    const photoDelay = 6500;
    homeMedia.innerHTML = `<div class="home-media-frame" id="home-media-frame"></div><div class="home-media-controls"><button class="carousel-control" id="home-media-prev" type="button" aria-label="Média précédent">Précédent</button><p class="news-counter" id="home-media-count"></p><button class="carousel-control" id="home-media-next" type="button" aria-label="Média suivant">Suivant</button><button class="carousel-play" id="home-media-pause" type="button">Pause</button></div>`;
    const frame = homeMedia.querySelector('#home-media-frame');
    const count = homeMedia.querySelector('#home-media-count');
    const pause = homeMedia.querySelector('#home-media-pause');
    function draw() {
      const item = items[position];
      frame.classList.remove('is-entering');
      if (item.type === 'video') {
        frame.innerHTML = `<div class="home-media-video"><video src="${esc(item.video)}" autoplay muted playsinline preload="metadata" aria-label="${esc(item.realisation)}, vidéo sans son"></video></div><div class="home-media-copy"><p class="eyebrow">Vidéo · Abobo</p><h3>${esc(item.realisation)}</h3><p>${esc(item.alt)}</p><a class="text-link" href="${esc(item.lien)}" target="_blank" rel="noopener noreferrer">Source de la vidéo sur TikTok</a><a class="text-link home-media-all" href="medias.html">Toutes les photos et vidéos</a></div>`;
        frame.querySelector('video').addEventListener('ended', () => advance(1), {once:true});
      } else {
        frame.innerHTML = `<a class="home-media-image" href="${esc(item.lien)}" target="_blank" rel="noopener noreferrer"><img src="${esc(item.image)}" alt="${esc(item.alt)}" loading="lazy"></a><div class="home-media-copy"><p class="eyebrow">Photo ${position + 1} / ${photos.length}</p><h3>${esc(item.realisation)}</h3><p>${esc(item.alt)}</p><p class="home-media-source">${esc(item.source)} · ${esc(item.credit)}</p><a class="text-link" href="${esc(item.lien)}" target="_blank" rel="noopener noreferrer">Voir la source</a><a class="text-link home-media-all" href="medias.html">Toutes les photos et vidéos</a></div>`;
        frame.querySelector('img').addEventListener('error', event => { event.currentTarget.hidden = true; });
      }
      count.textContent = `${position + 1} / ${items.length}`;
      requestAnimationFrame(() => frame.classList.add('is-entering'));
      restartTimer();
    }
    function advance(step) {
      position = (position + step + items.length) % items.length;
      draw();
    }
    function restartTimer() {
      clearTimeout(timer);
      if (!paused && !document.hidden) {
        if (items[position]?.type === 'video') return;
        timer = window.setTimeout(() => advance(1), photoDelay);
      }
    }
    draw();
    homeMedia.querySelector('#home-media-prev').addEventListener('click', () => advance(-1));
    homeMedia.querySelector('#home-media-next').addEventListener('click', () => advance(1));
    pause.addEventListener('click', () => {
      paused = !paused;
      pause.textContent = paused ? 'Reprendre' : 'Pause';
      restartTimer();
    });
    document.addEventListener('visibilitychange', restartTimer);
  }).catch(() => { homeMedia.innerHTML = '<p class="quiet">Les médias ne peuvent pas être chargés.</p>'; });
})();
