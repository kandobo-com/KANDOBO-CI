(() => {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#site-nav');
  function closeMenu() {
    toggle?.setAttribute('aria-expanded', 'false');
    toggle?.setAttribute('aria-label', 'Ouvrir le menu');
    nav?.classList.remove('open');
  }
  toggle?.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    toggle.setAttribute('aria-label', open ? 'Ouvrir le menu' : 'Fermer le menu');
    nav?.classList.toggle('open', !open);
  });
  nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    closeMenu();
  }));
  document.addEventListener('pointerdown', event => {
    if (!nav?.classList.contains('open')) return;
    if (!nav.contains(event.target) && !toggle?.contains(event.target)) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenu();
  });

  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const loadData = (globalName, path) => window[globalName] ? Promise.resolve(window[globalName]) : fetch(path).then(r => r.json());
  const latestTarget = document.querySelector('#latest-news');
  if (latestTarget) loadData('SITE_NEWS','data/actualites.json').then(items => {
    const target = latestTarget;
    const latest = [...items].sort((a,b) => b.dateISO.localeCompare(a.dateISO)).slice(0,3);
    target.innerHTML = latest.map(item => `<article class="news-card"><p class="news-source">${esc(item.media)}</p><time datetime="${esc(item.dateISO)}">${esc(item.date)}</time><h3>${esc(item.titre)}</h3><p>${esc(item.resume)}</p><a href="${esc(item.lien)}" target="_blank" rel="noopener noreferrer">Lire l’article d’origine</a></article>`).join('');
  }).catch(() => { latestTarget.innerHTML = '<p class="quiet">Actualités à venir.</p>'; });

  const list = document.querySelector('#map-places');
  const detail = document.querySelector('#map-detail');
  const picker = document.querySelector('#map-picker');
  const mapSidebar = document.querySelector('.map-sidebar');
  const message = document.querySelector('#map-message');
  if (list && message) loadData('SITE_PLACES','data/lieux.json').then(places => {
    const iconPaths = {
      politique:'<path d="M5 42h38M8 17h32L24 6 8 17Zm4 4v17m8-17v17m8-17v17m8-17v17"/>',
      infrastructure:'<path d="M5 42h38M9 42 17 8h14l8 34M17 18h14m-17 11h20"/>',
      education:'<path d="M5 10c7-2 13 0 19 4 6-4 12-6 19-4v28c-7-2-13 0-19 4-6-4-12-6-19-4V10Zm19 4v28"/>',
      justice:'<path d="M24 6v36M12 12h24M7 42h34M12 12 5 27h14L12 12Zm24 0-7 15h14L36 12ZM5 27a7 6 0 0 0 14 0m8 0a7 6 0 0 0 14 0"/>',
      social:'<circle cx="18" cy="15" r="6"/><circle cx="33" cy="17" r="5"/><path d="M6 41c0-8 5-13 12-13s12 5 12 13m-1-10c7-2 13 2 13 9"/>'
    };
    const placeIcon = key => `<svg class="place-svg" viewBox="0 0 48 48" aria-hidden="true">${iconPaths[key] || iconPaths.infrastructure}</svg>`;
    const markerIcon = place => L.divIcon({
      className:'place-map-icon-wrap',
      html:`<span class="place-map-icon" style="--marker-color:${esc(place.couleur)}">${placeIcon(place.categorie)}</span>`,
      iconSize:[42,42],
      iconAnchor:[21,21]
    });
    list.innerHTML = `<div class="map-picker-head"><strong>Choisir un repère</strong><button type="button" class="map-picker-close" aria-label="Fermer la liste">Fermer</button></div><div class="map-picker-options">${places.map(p => `<button class="place-button" type="button" data-place="${esc(p.id)}"><span class="place-icon" aria-hidden="true">${placeIcon(p.categorie)}</span><span class="place-copy"><span class="place-category">${esc(p.categorieLabel)}</span><span class="place-title">${esc(p.titre)}</span><span class="place-year">${esc(p.annee)}</span><span class="place-summary">${esc(p.resume)}</span></span></button>`).join('')}</div>`;
    if (!window.L) { message.textContent = 'La carte ne peut pas se charger pour le moment. La liste des lieux reste disponible.'; setPicker(true); return; }
    const map = L.map('abobo-map', {center:[5.4209503,-4.0162326],zoom:13,scrollWheelZoom:false});
    function showMapFallback() {
      document.querySelector('#abobo-map')?.classList.add('has-tile-error');
      const fallback = document.querySelector('#map-unavailable');
      if (fallback) fallback.hidden = false;
    }
    if (location.protocol === 'file:') {
      // OSM bloque les tuiles provenant d'une page ouverte en file://.
      showMapFallback();
      map.attributionControl.remove();
    } else {
      const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors',subdomains:'abc',maxZoom:19});
      tileLayer.once('tileerror', showMapFallback);
      tileLayer.addTo(map);
    }
    const byId = new Map();
    const dataById = new Map(places.map(place => [place.id, place]));
    function setPicker(open) {
      if (picker) picker.open = open;
      mapSidebar?.classList.toggle('is-open',open);
    }
    function selectPlace(id, moveMap=false) {
      const place = dataById.get(id);
      const marker = byId.get(id);
      if (!place) return;
      list.querySelectorAll('.place-button').forEach(item => item.removeAttribute('aria-current'));
      const button = list.querySelector(`[data-place="${id}"]`);
      button?.setAttribute('aria-current','true');
      byId.forEach((item,key) => item.getElement()?.classList.toggle('is-selected',key === id));
      if (detail) {
        detail.querySelector('#map-detail-category').textContent = `${place.categorieLabel} · ${place.annee}`;
        detail.querySelector('#map-detail-title').textContent = place.titre;
        detail.querySelector('#map-detail-summary').textContent = place.resume;
        detail.querySelector('#map-detail-description').textContent = place.description;
        detail.querySelector('#map-detail-icon').innerHTML = placeIcon(place.categorie);
        const directions = detail.querySelector('#map-directions');
        const destination = place.mapsQuery || `${place.titre}, Abobo, Abidjan, Côte d’Ivoire`;
        directions.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
        directions.title = `Ouvrir l’itinéraire vers ${place.titre} dans Google Maps`;
        directions.hidden = false;
      }
      setPicker(false);
      if (moveMap && marker) {
        map.flyTo(marker.getLatLng(),16,{duration:.65});
      }
    }
    places.forEach(p => {
      if (!p.coordonneesVerifiees) return;
      const marker = L.marker([p.lat,p.lng],{icon:markerIcon(p),title:p.titre,alt:p.titre,keyboard:true}).addTo(map);
      marker.on('click', () => selectPlace(p.id));
      byId.set(p.id,marker);
    });
    list.addEventListener('click',event => {
      if (event.target.closest('.map-picker-close')) { setPicker(false); return; }
      const button = event.target.closest('[data-place]');
      if (!button) return;
      selectPlace(button.dataset.place,true);
    });
    document.addEventListener('keydown',event => { if (event.key === 'Escape' && picker?.open) setPicker(false); });
  }).catch(() => { list.innerHTML = '<p class="quiet">La liste des lieux ne peut pas se charger.</p>'; });
})();
