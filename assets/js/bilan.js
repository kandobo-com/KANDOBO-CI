if(window.SITE_REALISATIONS){window.REALISATIONS=window.SITE_REALISATIONS;}else{fetch('data/realisations.json').then(r=>r.json()).then(data=>{window.REALISATIONS=data;});}
function genererPDF() {
  // ── Images pleine page (couverture + page finale) ──
  const COVER_IMG_URL = 'https://image.noelshack.com/fichiers/2026/29/1/1783962136-file-00000000817871f4946e48b79a4b0336.jpg';
  const FINAL_IMG_URL = 'https://image.noelshack.com/fichiers/2026/29/1/1783962401-file-00000000d5f471f489d43a9d4598a473.jpg';

  function loadImageAsDataURL(url) {
    return fetch(url, { mode: 'cors' })
      .then(function (res) { return res.blob(); })
      .then(function (blob) {
        return new Promise(function (resolve, reject) {
          const reader = new FileReader();
          reader.onloadend = function () { resolve(reader.result); };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      })
      .catch(function (err) {
        console.warn('Impossible de charger l\'image pour le PDF :', url, err);
        return null;
      });
  }

  // Charger jsPDF dynamiquement
  const script = document.createElement('script');
  script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
  script.onload = function () {
    Promise.all([loadImageAsDataURL(COVER_IMG_URL), loadImageAsDataURL(FINAL_IMG_URL)])
      .then(function (images) { buildPDF(images[0], images[1]); });
  };
  script.onerror = function () {
    alert('Erreur de chargement. Vérifiez votre connexion internet.');
  };
  document.head.appendChild(script);

  function buildPDF(coverImgData, finalImgData) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    const W = 210, marginL = 18, marginR = 18, contentW = W - marginL - marginR;
    let y = 0;

    // ── Les caractères accentués français sont nativement gérés par les polices
    // standard de jsPDF (encodage WinAnsi) : on ne les retire donc plus jamais. ──
    function clean(str) {
      return str || '';
    }

    function setOpacity(alpha) {
      if (doc.setGState && doc.GState) {
        doc.setGState(new doc.GState({ opacity: alpha }));
      }
    }

    // ── Couleurs ──
    const ORANGE  = [255, 85,  0  ];
    const GOLD    = [240, 180, 41 ];
    const GREEN   = [10,  102, 68 ];
    const DARK    = [3,   15,  9  ];
    const WHITE   = [240, 244, 242];
    const GREY    = [120, 148, 136];

    function newPage() {
      doc.addPage();
      y = 20;
      // Ligne déco en haut
      doc.setFillColor(...ORANGE);
      doc.rect(0, 0, W, 3, 'F');
    }

    function checkPage(needed) {
      if (y + needed > 275) newPage();
    }

    // ── PAGE DE COUVERTURE ──
    if (coverImgData) {
      try {
        doc.addImage(coverImgData, 'JPEG', 0, 0, W, 297, undefined, 'FAST');
      } catch (e) {
        console.warn('Image de couverture non intégrée :', e);
        doc.setFillColor(...DARK);
        doc.rect(0, 0, W, 297, 'F');
      }
      // Dégradé sombre pour garantir une parfaite lisibilité du texte
      const steps = 24;
      const bandH = 297 / steps;
      for (let i = 0; i < steps; i++) {
        const distFromCenter = Math.abs(i - steps / 2) / (steps / 2);
        const alpha = 0.42 + distFromCenter * 0.28;
        setOpacity(alpha);
        doc.setFillColor(...DARK);
        doc.rect(0, i * bandH, W, bandH + 0.5, 'F');
      }
      setOpacity(1);
    } else {
      doc.setFillColor(...DARK);
      doc.rect(0, 0, W, 297, 'F');
    }

    // Bande orange haut
    doc.setFillColor(...ORANGE);
    doc.rect(0, 0, W, 6, 'F');

    // Bande verte bas
    doc.setFillColor(...GREEN);
    doc.rect(0, 291, W, 6, 'F');

    // Titre KANDOBO
    doc.setTextColor(...ORANGE);
    doc.setFontSize(48);
    doc.setFont('helvetica', 'bold');
    doc.text('KANDOBO', W/2, 80, { align: 'center' });

    // Sous-titre
    doc.setTextColor(...GOLD);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'normal');
    doc.text("Kandia Camara — Maire d'Abobo", W/2, 95, { align: 'center' });
    doc.text('Présidente du Sénat de Côte d\'Ivoire', W/2, 103, { align: 'center' });

    // Ligne séparatrice
    doc.setDrawColor(...ORANGE);
    doc.setLineWidth(0.5);
    doc.line(40, 115, W - 40, 115);

    // Titre bilan
    doc.setTextColor(...WHITE);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('BILAN COMPLET', W/2, 135, { align: 'center' });
    doc.setFontSize(16);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...GREY);
    doc.text('6 ans de transformation pour Abobo', W/2, 145, { align: 'center' });

    // Stats
    const stats = [
      { val: '66', label: 'Réalisations' },
      { val: '1,5M', label: 'Habitants' },
      { val: '300M', label: 'FCFA kits scolaires' },
      { val: '83Mds', label: 'FCFA tunnel' },
    ];
    const statW = contentW / 4;
    stats.forEach((s, i) => {
      const x = marginL + i * statW + statW / 2;
      doc.setFillColor(20, 50, 30);
      doc.roundedRect(marginL + i * statW, 165, statW - 4, 28, 3, 3, 'F');
      doc.setTextColor(...ORANGE);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text(s.val, x, 177, { align: 'center' });
      doc.setTextColor(...GREY);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(s.label, x, 185, { align: 'center' });
    });

    // Crédit
    doc.setTextColor(...GREY);
    doc.setFontSize(9);
    doc.text('Réalisé par Hassan Digital • kandobo.ci • 2026', W/2, 275, { align: 'center' });

    // ── PAGE 2 : INTRO ──
    newPage();
    doc.setFillColor(...ORANGE);
    doc.rect(0, 0, W, 3, 'F');
    y = 20;

    doc.setTextColor(...ORANGE);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('AVANT-PROPOS', marginL, y);
    y += 10;

    doc.setTextColor(30, 30, 30);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Abobo en marche', marginL, y);
    y += 10;

    doc.setDrawColor(...ORANGE);
    doc.setLineWidth(1.5);
    doc.line(marginL, y, marginL + 30, y);
    y += 10;

    const intro = "Depuis 2020, Kandia Camara a engagé une transformation profonde de la commune d'Abobo. Infrastructures, éducation, santé, justice, social et culture — 66 réalisations concrètes témoignent d'une vision portée au quotidien pour les 1,5 million d'habitants d'Abobo. Ce document recense l'intégralité de ces réalisations, organisées par domaine.";
    doc.setTextColor(60, 60, 60);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    const introLines = doc.splitTextToSize(intro, contentW);
    doc.text(introLines, marginL, y);
    y += introLines.length * 6 + 14;

    // ── CATÉGORIES ──
    const categories = {
      'cat-infra':    { label: 'Infrastructure & Urbanisme', color: [59, 130, 246] },
      'cat-edu':      { label: 'Éducation & Jeunesse',       color: [0,  168, 85]  },
      'cat-sante':    { label: 'Santé',                      color: [239, 68, 68]  },
      'cat-social':   { label: 'Social & Culture',           color: [168, 85, 247] },
      'cat-justice':  { label: 'Justice & Gouvernance',      color: [240, 180, 41] },
    };

    // Récupérer les réalisations depuis le DOM
    const REALISATIONS_DOM = [];
    if (typeof REALISATIONS !== 'undefined') {
      REALISATIONS_DOM.push(...REALISATIONS);
    } else {
      // Fallback : récupérer depuis les cards du DOM
      document.querySelectorAll('.sf-big-card').forEach(card => {
        REALISATIONS_DOM.push({
          cat: [...card.classList].find(c => c.startsWith('cat-')) || 'cat-infra',
          titre: card.querySelector('.sf-bc-title')?.textContent || '',
          desc: card.querySelector('.sf-bc-desc')?.textContent || '',
          annee: card.querySelector('.sf-bc-year')?.textContent?.replace('📅 ', '') || '',
          num: card.querySelector('.sf-bc-num-badge')?.textContent?.replace('Réalisation #', '') || '',
          icon: card.querySelector('.sf-bc-icon')?.textContent || '•',
        });
      });
    }

    // Grouper par catégorie
    const grouped = {};
    Object.keys(categories).forEach(k => grouped[k] = []);
    REALISATIONS_DOM.forEach(r => {
      if (grouped[r.cat]) grouped[r.cat].push(r);
    });

    // ── PAGES PAR CATÉGORIE ──
    Object.entries(categories).forEach(([catKey, catInfo]) => {
      const items = grouped[catKey];
      if (!items.length) return;

      newPage();

      // En-tête catégorie
      doc.setFillColor(...catInfo.color);
      doc.rect(0, 0, W, 3, 'F');

      doc.setFillColor(catInfo.color[0], catInfo.color[1], catInfo.color[2]);
      doc.roundedRect(marginL, y - 2, contentW, 14, 3, 3, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.text(catInfo.label, marginL + 6, y + 8);
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      doc.text(items.length + ' réalisations', W - marginR, y + 8, { align: 'right' });
      y += 22;

      items.forEach((r, idx) => {
        checkPage(28);

        // Numéro + titre
        doc.setFillColor(245, 247, 245);
        doc.roundedRect(marginL, y - 1, contentW, 24, 2, 2, 'F');

        doc.setTextColor(...catInfo.color);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.text('N°' + r.num, marginL + 3, y + 6);

        doc.setTextColor(20, 20, 20);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        const titreLines = doc.splitTextToSize(clean(r.titre), contentW - 30);
        doc.text(titreLines, marginL + 18, y + 6);

        // Année
        doc.setTextColor(...GREY);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text(clean(r.annee || ''), W - marginR - 2, y + 6, { align: 'right' });

        // Description
        doc.setTextColor(80, 80, 80);
        doc.setFontSize(8.5);
        const descLines = doc.splitTextToSize(clean(r.desc), contentW - 6);
        doc.text(descLines, marginL + 3, y + 13);

        y += Math.max(26, titreLines.length * 5 + descLines.length * 4 + 10);
      });
    });

    // ── PAGE FINALE (texte) ──
    newPage();
    doc.setFillColor(...DARK);
    doc.rect(0, 0, W, 297, 'F');
    doc.setFillColor(...ORANGE);
    doc.rect(0, 0, W, 3, 'F');
    doc.setFillColor(...GREEN);
    doc.rect(0, 291, W, 6, 'F');

    doc.setTextColor(...ORANGE);
    doc.setFontSize(28);
    doc.setFont('helvetica', 'bold');
    doc.text('KANDOBO', W/2, 120, { align: 'center' });

    doc.setTextColor(...WHITE);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('kandobo.ci', W/2, 135, { align: 'center' });

    doc.setTextColor(...GREY);
    doc.setFontSize(9);
    doc.text("Document officiel — Commune d'Abobo — 2026", W/2, 150, { align: 'center' });
    doc.text('Conçu par Hassan Digital', W/2, 158, { align: 'center' });

    // ── PAGE FINALE (image pleine page), juste avant l'enregistrement ──
    if (finalImgData) {
      newPage();
      try {
        doc.addImage(finalImgData, 'JPEG', 0, 0, W, 297, undefined, 'FAST');
      } catch (e) {
        console.warn('Image finale non intégrée :', e);
      }
    }

    // Sauvegarder
    doc.save('KANDOBO-Bilan-66-Realisations-Kandia-Camara.pdf');
  }
}
