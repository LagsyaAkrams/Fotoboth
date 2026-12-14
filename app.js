const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyjMqP61LACSKC7_nyLLH_eS26VvSeGEdIJJRgVwZg9BR3eD69pukI64rpX64fJr23K/exec";

let capturedPhotos = [];
let selectedTemplate = 'about-you';
let currentStream = null;
let gifLoopTimer = null;
let gifFrameIdx = 0;
let currentRandomSet = [];
let currentSessionFolderId = null;
let currentSessionFolderUrl = null;

const video = document.getElementById('video');

const TEMPLATE_LIST = [
  { id: 'about-you', title: '01. ABOUT YOU (1975)', defaultCaption: 'ABOUT YOU • THE 1975', desc: 'Koran hitam-putih, lirik lagu, bola biliar #8, gitar rock & Spotify bar', accent: '#e4e4e7', bg: '#18181b', text: '#ffffff', layout: 'strip' },
  { id: 'woozi-day', title: '02. WOOZI DAY (2x2 GRID)', defaultCaption: 'WOOZI DAY • YOU ARE MY YELLOW', desc: 'Grid 2x2 hitam-putih, doodle kuning/biru, angka 17 & Happy Birthday', accent: '#22c55e', bg: '#18181b', text: '#ffffff', layout: 'grid2x2' },
  { id: 'denim-star', title: '03. EVERYONE IS A STAR!', defaultCaption: 'EVERYONE IS A STAR!', desc: 'Tekstur denim biru gelap, jahitan putih, patch bintang & pin peniti', accent: '#93c5fd', bg: '#172554', text: '#ffffff', layout: 'strip' },
  { id: 'story-love', title: '04. STORY OF LOVE', defaultCaption: 'STORY OF LOVE • ALWAYS', desc: 'Bingkai merah marun, sobekan koran 20♥21, stempel lilin & jam antik', accent: '#fda4af', bg: '#7f1d1d', text: '#fef2f2', layout: 'strip' },
  { id: 'sulfus-jazz', title: '05. 7:77 SULFUS JAZZ', defaultCaption: '7:77 SULFUS • JAZZ SESSION', desc: 'Merah tua, gitar elektrik merah, tutup botol soda, dadu & not balok', accent: '#f8fafc', bg: '#5c1118', text: '#ffffff', layout: 'strip' },
  { id: 'receiptify-jeans', title: '06. RECEIPTIFY & JEANS', defaultCaption: 'RECEIPTIFY • TOP TRACKS', desc: 'Struk belanja lagu Receiptify dengan klip besi, barcode & saku denim', accent: '#1e3a8a', bg: '#f8fafc', text: '#0f172a', layout: 'strip' },
  { id: 'airmail-love', title: '07. AIRMAIL POSTCARD', defaultCaption: 'LUCKY IN LOVE • 1.10.14', desc: 'Kartu pos vintage tepi merah-biru, pita hitam, bintang & stempel pos', accent: '#b91c1c', bg: '#e7dcc8', text: '#1e3a8a', layout: 'strip' },
  { id: 'starry-collage', title: '08. STARRY COLLAGE', defaultCaption: 'ALL STARS COLLAGE', desc: 'Bingkai penuh taburan bintang 3D spiral, emas, perak & merah', accent: '#facc15', bg: '#0f172a', text: '#fde047', layout: 'strip' },
  { id: 'gingham-player', title: '09. GINGHAM & PLAYER', defaultCaption: 'NOW PLAYING • OUR SONG', desc: 'Kotak-kotak gingham merah-putih, korduroi biru, bola disko & player', accent: '#fde047', bg: '#991b1b', text: '#ffffff', layout: 'strip' },
  { id: 'film-vinyl', title: '10. 35MM FILM & VINYL', defaultCaption: '35MM FILM • SIDE A', desc: 'Roll film 35mm berlubang di atas kertas merah kusut & piringan hitam', accent: '#d6d3d1', bg: '#450a0a', text: '#fafaf9', layout: 'strip' }
];

const TEMPLATE_MAP = Object.fromEntries(TEMPLATE_LIST.map(t => [t.id, t]));

function showToast(msg) {
  const box = document.getElementById('toastBox');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerText = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 4500);
}

// =========================================================================
// RENDER QR CODE UNTUK SCAN DARI HP / DEVICE LAIN
// =========================================================================
function renderShareQrCode(url) {
  const qrBox = document.getElementById('qrCodeBox');
  const linkBtn = document.getElementById('openDriveLink');
  if (!qrBox || !url) return;

  qrBox.innerHTML = '';
  new QRCode(qrBox, {
    text: url,
    width: 140,
    height: 140,
    colorDark: "#09090d",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.M
  });

  if (linkBtn) {
    linkBtn.href = url;
    linkBtn.classList.remove('hidden');
  }
}

// =========================================================================
// HELPER GAMBAR HD & ORNAMEN DETAIL 10 TEMPLATE
// =========================================================================
function drawImageCoverHD(ctx, img, x, y, w, h) {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx, sy, sw, sh;
  if (imgRatio > boxRatio) {
    sh = img.height;
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
    sy = 0;
  } else {
    sw = img.width;
    sh = img.width / boxRatio;
    sx = 0;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}

function drawStar(ctx, cx, cy, spikes, outerR, innerR, fill, stroke = null, lineW = 3) {
  let rot = Math.PI / 2 * 3;
  const step = Math.PI / spikes;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineW; ctx.stroke(); }
  ctx.restore();
}

function drawSafetyPin(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-38, -9, 76, 18, 9);
  ctx.stroke();
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.arc(32, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTornPaper(ctx, x, y, w, h, fill, angle = 0) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  ctx.fillStyle = fill;
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2);
  const teeth = 14;
  for (let i = 1; i <= teeth; i++) {
    const px = -w / 2 + (w / teeth) * i;
    const py = -h / 2 + (i % 2 === 0 ? 6 : -4);
    ctx.lineTo(px, py);
  }
  ctx.lineTo(w / 2, h / 2);
  for (let i = teeth; i >= 0; i--) {
    const px = -w / 2 + (w / teeth) * i;
    const py = h / 2 + (i % 2 === 0 ? -5 : 5);
    ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBackdropLayer(ctx, tpl, w, h) {
  ctx.save();

  if (tpl === 'about-you') {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = 30; y < h; y += 22) ctx.fillRect(24, y, w - 48, 4);

    drawTornPaper(ctx, 20, 14, w - 40, 145, '#f4f4f5', -0.01);
    ctx.fillStyle = '#09090b';
    ctx.font = '900 66px "Playfair Display", serif';
    ctx.textAlign = 'center';
    ctx.fillText('ABOUT YOU', w / 2, 86);
    ctx.font = 'bold 21px "Space Mono", monospace';
    ctx.fillText('DO YOU THINK I HAVE FORGOTTEN? • THE 1975', w / 2, 130);

    ctx.save();
    ctx.translate(34, h * 0.42);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#e4e4e7';
    ctx.font = 'bold 20px "Bebas Neue", sans-serif';
    ctx.fillText("ROCK N' ROLL IS NOT DEAD • 1975", 0, 0);
    ctx.restore();
  } else if (tpl === 'woozi-day') {
    ctx.fillStyle = '#141418';
    ctx.fillRect(0, 0, w, h);
    const dots = ['#16a34a', '#ef4444', '#eab308', '#3b82f6'];
    dots.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(w / 2 - 72 + i * 48, 44, 15, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.save();
    ctx.translate(250, 114);
    ctx.rotate(-0.07);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(-155, -24, 310, 48);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('HAPPY BIRTHDAY', 0, 8);
    ctx.restore();
  } else if (tpl === 'denim-star') {
    ctx.fillStyle = '#172554';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.16)';
    ctx.lineWidth = 2;
    for (let i = -h; i < w + h; i += 12) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
    }
    ctx.strokeStyle = '#dbeafe';
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.setLineDash([]);
    ctx.fillStyle = '#eff6ff';
    ctx.font = 'bold 46px "Bebas Neue", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ EVERYONE IS A STAR! ★', w / 2, 95);
  } else if (tpl === 'story-love') {
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#fecdd3';
    ctx.lineWidth = 4;
    ctx.strokeRect(26, 26, w - 52, h - 52);
    ctx.fillStyle = '#fff1f2';
    ctx.font = 'italic 900 48px "Playfair Display", serif';
    ctx.textAlign = 'center';
    ctx.fillText('Story Of Love', w / 2, 96);
  } else if (tpl === 'sulfus-jazz') {
    ctx.fillStyle = '#5c1118';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(w - 220, 42, 150, 52);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('JAZZ', w - 145, 76);
    ctx.fillStyle = '#fef2f2';
    ctx.font = 'bold 52px "Bebas Neue", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('7:77 SULFUS', 88, 96);
  } else if (tpl === 'receiptify-jeans') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 50px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('RECEIPTIFY', w / 2, 76);
    ctx.font = 'bold 20px "Space Mono", monospace';
    ctx.fillText('ORDER #0001 • LAST MONTH TRACKS', w / 2, 114);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(60, 134); ctx.lineTo(w - 60, 134); ctx.stroke();
    ctx.setLineDash([]);
  } else if (tpl === 'airmail-love') {
    ctx.fillStyle = '#e7dcc8';
    ctx.fillRect(0, 0, w, h);
    const stripe = 46;
    for (let i = 0; i < w + h; i += stripe * 2) {
      ctx.fillStyle = (i / (stripe * 2)) % 2 === 0 ? '#b91c1c' : '#1d4ed8';
      ctx.fillRect(i % w, 0, stripe, 26);
      ctx.fillRect(i % w, h - 26, stripe, 26);
    }
    for (let y = 0; y < h; y += stripe * 2) {
      ctx.fillStyle = (y / (stripe * 2)) % 2 === 0 ? '#b91c1c' : '#1d4ed8';
      ctx.fillRect(0, y, 26, stripe);
      ctx.fillRect(w - 26, y, 26, stripe);
    }
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 46px "Bebas Neue", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AIR MAIL • LUCKY IN LOVE', w / 2, 102);
  } else if (tpl === 'starry-collage') {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 48px "Bebas Neue", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦ ALL STARS COLLAGE ✦', w / 2, 98);
  } else if (tpl === 'gingham-player') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    const sq = 46;
    for (let y = 0; y < h; y += sq) {
      for (let x = 0; x < w; x += sq) {
        const r = Math.floor(y / sq);
        const c = Math.floor(x / sq);
        if ((r + c) % 2 === 1) { ctx.fillStyle = 'rgba(220, 38, 38, 0.36)'; ctx.fillRect(x, y, sq, sq); }
        if (r % 2 === 1 && c % 2 === 1) { ctx.fillStyle = 'rgba(185, 28, 28, 0.78)'; ctx.fillRect(x, y, sq, sq); }
      }
    }
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(84, 38, w - 168, 76);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(84, 38, w - 168, 76);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Bebas Neue", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▶ NOW PLAYING • OUR PLAYLIST', w / 2, 86);
  } else if (tpl === 'film-vinyl') {
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(26, 26, w - 52, h - 52);
    ctx.fillStyle = '#f5f5f4';
    for (let y = 44; y < h - 44; y += 52) {
      ctx.fillRect(40, y, 20, 30);
      ctx.fillRect(w - 60, y, 20, 30);
    }
    ctx.fillStyle = '#eab308';
    ctx.font = 'bold 38px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('KODAK 400 • 35MM FILM', w / 2, 96);
  }

  ctx.restore();
}

function drawForegroundStickers(ctx, tpl, w, h) {
  ctx.save();
  if (tpl === 'about-you') {
    ctx.fillStyle = '#09090b';
    ctx.beginPath(); ctx.arc(w - 58, h * 0.42, 46, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(w - 58, h * 0.42, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('8', w - 58, h * 0.42 + 8);
  } else if (tpl === 'woozi-day') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.ellipse(w / 2, h * 0.48, 38, 26, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111827'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('17', w / 2, h * 0.48 + 8);
    drawStar(ctx, 90, h - 135, 5, 34, 14, '#ef4444', '#ffffff', 3);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(w - 430, h - 155, 360, 50);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 30px "Caveat", cursive';
    ctx.fillText('YOU ARE MY YELLOW ★', w - 250, h - 120);
  } else if (tpl === 'denim-star') {
    drawStar(ctx, 76, 120, 5, 48, 21, '#1e40af', '#93c5fd', 4);
    drawStar(ctx, w - 68, h * 0.46, 5, 44, 19, '#1d4ed8', '#dbeafe', 4);
    drawStar(ctx, 68, h * 0.72, 5, 46, 20, '#1e3a8a', '#bfdbfe', 4);
    drawSafetyPin(ctx, w - 90, 52, 0.35);
    drawSafetyPin(ctx, 88, h - 68, 0.65);
  } else if (tpl === 'story-love') {
    ctx.fillStyle = '#991b1b';
    ctx.beginPath(); ctx.arc(w - 68, h * 0.32, 42, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fda4af'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#fecdd3'; ctx.font = '32px serif'; ctx.textAlign = 'center';
    ctx.fillText('♥', w - 68, h * 0.32 + 10);
    drawTornPaper(ctx, 36, h - 225, 310, 155, '#f5f5f4', -0.04);
    ctx.fillStyle = '#1c1917';
    ctx.font = 'bold 22px "Playfair Display", serif';
    ctx.textAlign = 'left';
    ctx.fillText('20 ♥ 21 LOVE ARCHIVE', 56, h - 135);
  } else if (tpl === 'sulfus-jazz') {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(64, 72, 44, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fef2f2'; ctx.lineWidth = 4; ctx.setLineDash([8, 6]); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 56px serif';
    ctx.fillText('𝄞', 46, h * 0.38);
    ctx.fillText('♫', w - 76, h * 0.72);
  } else if (tpl === 'receiptify-jeans') {
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(24, h - 225, w - 48, 200);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 8]);
    ctx.strokeRect(38, h - 210, w - 76, 170);
    ctx.setLineDash([]);
    drawStar(ctx, w - 110, h - 120, 5, 46, 20, '#3b82f6', '#dbeafe', 4);
  } else if (tpl === 'airmail-love') {
    drawStar(ctx, 68, h * 0.36, 5, 46, 20, '#991b1b', '#fef2f2', 4);
    ctx.fillStyle = '#09090b';
    ctx.beginPath(); ctx.moveTo(w - 78, 52); ctx.lineTo(w - 124, 26); ctx.lineTo(w - 110, 72); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(w - 78, 52); ctx.lineTo(w - 32, 26); ctx.lineTo(w - 46, 72); ctx.closePath(); ctx.fill();
  } else if (tpl === 'starry-collage') {
    const starColors = ['#fde047', '#e2e8f0', '#ef4444', '#38bdf8', '#a855f7', '#f97316'];
    let idx = 0;
    for (let y = 50; y < h - 40; y += 110) {
      drawStar(ctx, 44, y, 5, 36, 15, starColors[idx % starColors.length], '#ffffff', 3);
      drawStar(ctx, w - 44, y + 40, 5, 36, 15, starColors[(idx + 2) % starColors.length], '#ffffff', 3);
      idx++;
    }
  } else if (tpl === 'gingham-player') {
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.arc(76, h - 135, 48, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 3; ctx.stroke();
    drawStar(ctx, w - 68, 125, 5, 42, 18, '#1e3a8a', '#ffffff', 4);
  } else if (tpl === 'film-vinyl') {
    ctx.fillStyle = '#18181b';
    ctx.beginPath(); ctx.arc(92, h - 105, 76, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#52525b'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(92, h - 105, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(92, h - 105, 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function loadImageAsync(src) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.src = src;
  });
}

async function renderStripToCanvas(targetCanvas, tplId, photosArr, captionText) {
  const theme = TEMPLATE_MAP[tplId] || TEMPLATE_MAP['about-you'];
  const ctx = targetCanvas.getContext('2d');
  const caption = (captionText || theme.defaultCaption).toUpperCase();
  const today = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  const loadedImgs = await Promise.all(photosArr.map(src => loadImageAsync(src)));

  if (theme.layout === 'grid2x2') {
    const cellW = 680, cellH = 510, padX = 80, gapX = 44, gapY = 48, topH = 165, botH = 195;
    targetCanvas.width = padX * 2 + cellW * 2 + gapX;
    targetCanvas.height = topH + cellH * 2 + gapY + botH;

    drawBackdropLayer(ctx, tplId, targetCanvas.width, targetCanvas.height);

    for (let i = 0; i < 4; i++) {
      const img = loadedImgs[i % loadedImgs.length];
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = padX + col * (cellW + gapX);
      const y = topH + row * (cellH + gapY);

      drawImageCoverHD(ctx, img, x, y, cellW, cellH);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.strokeRect(x, y, cellW, cellH);
    }

    drawForegroundStickers(ctx, tplId, targetCanvas.width, targetCanvas.height);
    ctx.fillStyle = theme.text;
    ctx.font = 'bold 48px "Bebas Neue", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(caption, targetCanvas.width / 2, targetCanvas.height - 52);
  } else {
    const photoW = 920, photoH = 690, padX = 84, gapY = 44, topH = 155, botH = 220;
    targetCanvas.width = photoW + padX * 2;
    targetCanvas.height = topH + loadedImgs.length * photoH + (loadedImgs.length - 1) * gapY + botH;

    drawBackdropLayer(ctx, tplId, targetCanvas.width, targetCanvas.height);

    loadedImgs.forEach((img, idx) => {
      const y = topH + idx * (photoH + gapY);
      drawImageCoverHD(ctx, img, padX, y, photoW, photoH);
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 6;
      ctx.strokeRect(padX, y, photoW, photoH);
    });

    drawForegroundStickers(ctx, tplId, targetCanvas.width, targetCanvas.height);

    const ftrY = targetCanvas.height - botH + 38;
    ctx.fillStyle = (tplId === 'receiptify-jeans' || tplId === 'airmail-love')
      ? 'rgba(255,255,255,0.95)'
      : 'rgba(10,10,14,0.88)';
    ctx.fillRect(padX, ftrY, photoW, 136);
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(padX, ftrY, photoW, 136);

    ctx.fillStyle = theme.text;
    ctx.font = 'bold 48px "Bebas Neue", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(caption, targetCanvas.width / 2, ftrY + 62);

    ctx.font = '20px "Space Mono", monospace';
    ctx.fillText(`CAPTURED ON ${today.toUpperCase()}`, targetCanvas.width / 2, ftrY + 104);
  }
}

// =========================================================================
// TEMPLATE GRID PREVIEW
// =========================================================================
function makeSamplePose(emoji, label, bgHex) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">
    <rect width="100%" height="100%" fill="${bgHex}"/>
    <circle cx="400" cy="260" r="120" fill="rgba(255,255,255,0.12)"/>
    <text x="50%" y="48%" font-size="120" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
    <text x="50%" y="82%" font-family="monospace" font-size="32" font-weight="bold" fill="#ffffff" text-anchor="middle">${label}</text>
  </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

const samplePhotos = [
  makeSamplePose("✌️", "POSE 01 • VIBE", "#1e293b"),
  makeSamplePose("🎸", "POSE 02 • ROCK", "#3f1d2e"),
  makeSamplePose("📸", "POSE 03 • SNAP", "#172554"),
  makeSamplePose("⭐", "POSE 04 • STAR", "#27272a")
];

function buildTemplateGridUI() {
  const grid = document.getElementById('templateGrid');
  grid.innerHTML = '';
  TEMPLATE_LIST.forEach(tpl => {
    const card = document.createElement('div');
    card.className = 'tpl-card' + (tpl.id === selectedTemplate ? ' selected' : '');
    card.dataset.tpl = tpl.id;
    card.innerHTML = `
      <canvas class="tpl-preview-canvas" id="thumb-${tpl.id}"></canvas>
      <strong>${tpl.title}</strong>
      <small>${tpl.desc}</small>
    `;
    card.addEventListener('click', () => {
      selectedTemplate = tpl.id;
      document.querySelectorAll('.tpl-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      document.getElementById('footerText').value = tpl.defaultCaption;
      renderAllTemplateThumbnails(false);
    });
    grid.appendChild(card);
  });
}

async function renderAllTemplateThumbnails(forceRandom = false) {
  if (currentRandomSet.length === 0) currentRandomSet = samplePhotos;
  const photosToShow = (!forceRandom && capturedPhotos.length > 0) ? capturedPhotos : currentRandomSet;
  const customCaption = document.getElementById('footerText').value;

  for (const tpl of TEMPLATE_LIST) {
    const thumbCanvas = document.getElementById(`thumb-${tpl.id}`);
    if (!thumbCanvas) continue;
    const count = tpl.layout === 'grid2x2' ? 4 : 3;
    const cap = (tpl.id === selectedTemplate && customCaption) ? customCaption : tpl.defaultCaption;
    await renderStripToCanvas(thumbCanvas, tpl.id, photosToShow.slice(0, count), cap);
  }
}

function shuffleRandomPreviews() {
  currentRandomSet = [...samplePhotos].sort(() => 0.5 - Math.random()).slice(0, 4);
  renderAllTemplateThumbnails(true);
}

// =========================================================================
// KAMERA FULL HD, SESI JEPRET & AUTO-DRIVE
// =========================================================================
async function initCamera(deviceId = null) {
  const errBox = document.getElementById('camErrorBox');
  errBox.classList.add('hidden');
  try {
    if (currentStream) currentStream.getTracks().forEach(t => t.stop());
    const constraints = {
      width: { ideal: 1920, min: 1280 },
      height: { ideal: 1080, min: 720 },
      frameRate: { ideal: 30 }
    };
    if (deviceId) constraints.deviceId = { exact: deviceId };
    else constraints.facingMode = "user";

    currentStream = await navigator.mediaDevices.getUserMedia({ video: constraints, audio: false });
    video.srcObject = currentStream;
    await video.play();

    const settings = currentStream.getVideoTracks()[0].getSettings();
    if (settings.width && settings.height) {
      document.getElementById('resIndicator').innerText = `CAM ${settings.width}x${settings.height} HD • AUTO-DRIVE`;
    }
    await loadCameraDevices();
  } catch (err) {
    try {
      currentStream = await navigator.mediaDevices.getUserMedia({
        video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: "user" },
        audio: false
      });
      video.srcObject = currentStream;
      await video.play();
      await loadCameraDevices();
    } catch (err2) {
      errBox.innerText = `⚠️ Gagal akses kamera: ${err2.message}.`;
      errBox.classList.remove('hidden');
    }
  }
  resetSlots();
}

async function loadCameraDevices() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const videoDevices = devices.filter(d => d.kind === 'videoinput');
  const select = document.getElementById('cameraSelect');
  const currentVal = select.value;
  select.innerHTML = '';
  videoDevices.forEach((dev, idx) => {
    const opt = document.createElement('option');
    opt.value = dev.deviceId;
    opt.text = dev.label || `Kamera ${idx + 1}`;
    select.appendChild(opt);
  });
  if (currentVal) select.value = currentVal;
}

function resetSlots() {
  const count = parseInt(document.getElementById('poseCount').value);
  const container = document.getElementById('previewSlots');
  container.innerHTML = '';
  capturedPhotos = [];
  currentSessionFolderId = null;
  currentSessionFolderUrl = null;
  document.getElementById('nextToTplBtn').classList.add('hidden');
  for (let i = 0; i < count; i++) {
    container.innerHTML += `<div class="thumb-slot" id="slot-${i}">POSE 0${i + 1}</div>`;
  }
}

function switchPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(pageId).classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.page === pageId);
  });
}

function runCountdown(seconds) {
  return new Promise(resolve => {
    const el = document.getElementById('countdown');
    let current = seconds;
    el.innerText = current;
    const interval = setInterval(() => {
      current--;
      if (current > 0) el.innerText = current;
      else { clearInterval(interval); el.innerText = ''; resolve(); }
    }, 1000);
  });
}

function triggerFlash() {
  const flash = document.getElementById('flash');
  flash.style.opacity = '0.95';
  setTimeout(() => { flash.style.opacity = '0'; }, 140);
}

function snapPhotoHD() {
  const c = document.createElement('canvas');
  c.width = Math.max(video.videoWidth || 1280, 1280);
  c.height = Math.max(video.videoHeight || 960, 960);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.filter = document.getElementById('camFilter').value;
  ctx.translate(c.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, c.width, c.height);
  return c.toDataURL('image/png', 1.0);
}

async function startPhotobox() {
  if (!currentStream) {
    await initCamera();
    if (!currentStream) return;
  }

  const count = parseInt(document.getElementById('poseCount').value);
  const delay = parseInt(document.getElementById('timerSec').value);
  const startBtn = document.getElementById('startBtn');

  resetSlots();
  startBtn.disabled = true;

  for (let i = 0; i < count; i++) {
    await runCountdown(delay);
    triggerFlash();
    const photoData = snapPhotoHD();
    capturedPhotos.push(photoData);
    document.getElementById(`slot-${i}`).innerHTML = `<img src="${photoData}">`;
  }

  startBtn.disabled = false;
  startBtn.innerText = "🔄 FOTO ULANG";
  document.getElementById('nextToTplBtn').classList.remove('hidden');

  await renderAllTemplateThumbnails(false);
  renderRawPhotosGrid();
  await renderMainResultCanvas();

  // Auto-save ke subfolder sesi di Drive + buat QR Code
  autoSaveAllToDrive();
}

async function renderMainResultCanvas() {
  if (capturedPhotos.length === 0) return;
  const finalCanvas = document.getElementById('finalCanvas');
  const caption = document.getElementById('footerText').value;
  await renderStripToCanvas(finalCanvas, selectedTemplate, capturedPhotos, caption);
}

function renderRawPhotosGrid() {
  const grid = document.getElementById('rawPhotosGrid');
  grid.innerHTML = '';
  capturedPhotos.forEach((src, i) => {
    const item = document.createElement('div');
    item.className = 'raw-photo-item';
    item.innerHTML = `
      <img src="${src}" alt="Pose ${i + 1}">
      <button class="raw-dl-btn">⬇️ Pose 0${i + 1}</button>
    `;
    item.querySelector('button').addEventListener('click', () => {
      const a = document.createElement('a');
      a.download = `Photobox_HD_Pose_0${i + 1}_${Date.now()}.png`;
      a.href = src;
      a.click();
    });
    grid.appendChild(item);
  });
}

// =========================================================================
// GIF BOOMERANG
// =========================================================================
function startGifPlayer() {
  if (gifLoopTimer) clearInterval(gifLoopTimer);
  const frames = capturedPhotos.length > 0 ? capturedPhotos : currentRandomSet;
  if (!frames || frames.length === 0) return;

  const theme = TEMPLATE_MAP[selectedTemplate] || TEMPLATE_MAP['about-you'];
  document.getElementById('gifFrameBox').style.borderColor = theme.accent;

  const imgEl = document.getElementById('gifLiveImg');
  const indicator = document.getElementById('gifFrameIndicator');
  const speed = parseInt(document.getElementById('gifSpeed').value) || 400;

  gifFrameIdx = 0;
  imgEl.src = frames[0];
  indicator.innerText = `FRAME 1/${frames.length}`;

  gifLoopTimer = setInterval(() => {
    gifFrameIdx = (gifFrameIdx + 1) % frames.length;
    imgEl.src = frames[gifFrameIdx];
    indicator.innerText = `FRAME ${gifFrameIdx + 1}/${frames.length}`;
  }, speed);
}

async function buildGifDataUrl() {
  const frames = capturedPhotos.length > 0 ? capturedPhotos : currentRandomSet;
  const delay = parseInt(document.getElementById('gifSpeed').value) || 400;
  const theme = TEMPLATE_MAP[selectedTemplate] || TEMPLATE_MAP['about-you'];
  const caption = (document.getElementById('footerText').value || theme.defaultCaption).toUpperCase();

  const workerRes = await fetch('https://cdnjs.cloudflare.com/ajax/libs/gif.js/0.2.0/gif.worker.js');
  const workerBlob = await workerRes.blob();
  const workerUrl = URL.createObjectURL(workerBlob);

  return new Promise(async (resolve, reject) => {
    try {
      const gif = new GIF({ workers: 2, quality: 5, width: 800, height: 600, workerScript: workerUrl });
      for (let i = 0; i < frames.length; i++) {
        const c = document.createElement('canvas');
        c.width = 800; c.height = 600;
        const ctx = c.getContext('2d');
        const img = await loadImageAsync(frames[i]);
        drawImageCoverHD(ctx, img, 0, 0, c.width, c.height);

        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 14;
        ctx.strokeRect(7, 7, c.width - 14, c.height - 14);

        ctx.fillStyle = theme.bg;
        ctx.fillRect(14, c.height - 54, c.width - 28, 40);
        ctx.fillStyle = theme.text;
        ctx.font = 'bold 20px "Space Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`★ ${caption}`, 28, c.height - 27);
        ctx.textAlign = 'right';
        ctx.fillText(`0${i + 1}/0${frames.length}`, c.width - 28, c.height - 27);

        gif.addFrame(c, { delay, copy: true });
      }
      gif.on('finished', blob => {
        URL.revokeObjectURL(workerUrl);
        const reader = new FileReader();
        reader.onloadend = () => resolve({ blob, dataUrl: reader.result });
        reader.readAsDataURL(blob);
      });
      gif.render();
    } catch (e) {
      reject(e);
    }
  });
}

// =========================================================================
// AUTO-SAVE KE SUBFOLDER DRIVE + GENERATE QR CODE
// =========================================================================
async function postToAppsScript(payload) {
  const res = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  return await res.json();
}

async function autoSaveAllToDrive() {
  if (capturedPhotos.length === 0) return;

  const badge = document.getElementById('autoSaveBadge');
  const status = document.getElementById('statusMsg');
  const btn = document.getElementById('saveDriveBtn');
  const baseTitle = (document.getElementById('footerText').value || 'Photobox').trim();

  badge.innerText = "☁️ SAVING...";
  if (btn) btn.disabled = true;
  showToast("☁️ Membuat folder Drive sesi & menyiapkan QR Code...");

  try {
    // 1. Upload Photostrip utama sekaligus membuat subfolder sesi baru
    const stripDataUrl = document.getElementById('finalCanvas').toDataURL('image/png', 1.0);
    const firstUpload = await postToAppsScript({
      image: stripDataUrl,
      title: `${baseTitle} [PHOTOSTRIP]`,
      createSessionFolder: true,
      sessionName: baseTitle
    });

    if (firstUpload.status === 'success' && firstUpload.folderId) {
      currentSessionFolderId = firstUpload.folderId;
      currentSessionFolderUrl = firstUpload.folderUrl;
      renderShareQrCode(currentSessionFolderUrl);
    }

    // 2. Upload semua foto satuan (Pose 01 - 04) ke dalam subfolder sesi yang sama
    for (let i = 0; i < capturedPhotos.length; i++) {
      await postToAppsScript({
        image: capturedPhotos[i],
        title: `${baseTitle} [POSE 0${i + 1}]`,
        sessionFolderId: currentSessionFolderId
      });
    }

    // 3. Render & Upload GIF Boomerang ke subfolder sesi yang sama
    try {
      const { dataUrl: gifDataUrl } = await buildGifDataUrl();
      await postToAppsScript({
        image: gifDataUrl,
        title: `${baseTitle} [ANIMATED GIF]`,
        sessionFolderId: currentSessionFolderId
      });
    } catch (gifErr) {
      console.warn("GIF skip:", gifErr);
    }

    badge.innerText = "✅ QR READY";
    if (status) status.innerText = `✅ Tersimpan ke Drive! QR Code siap di-scan di menu 03.`;
    showToast("✅ QR Code siap di-scan & seluruh foto tersimpan di Drive!");
  } catch (err) {
    badge.innerText = "⚠️ ERR";
    if (status) status.innerText = `❌ Gagal sync Drive: ${err.message}`;
    showToast("⚠️ Gagal upload ke Drive: " + err.message);
  } finally {
    if (btn) btn.disabled = false;
  }
}

// =========================================================================
// KIRIM HASIL KE EMAIL
// =========================================================================
async function sendResultsToEmail() {
  const emailInput = document.getElementById('recipientEmail');
  const sendBtn = document.getElementById('sendEmailBtn');
  const emailStatus = document.getElementById('emailStatusMsg');
  const email = (emailInput.value || '').trim();

  if (!email || !email.includes('@')) {
    emailStatus.innerText = "⚠️ Masukkan alamat email yang valid.";
    return;
  }
  if (!currentSessionFolderUrl) {
    emailStatus.innerText = "⏳ Tunggu proses upload Drive & QR selesai terlebih dahulu...";
    return;
  }

  sendBtn.disabled = true;
  sendBtn.innerText = "⏳ MENGIRIM EMAIL...";
  emailStatus.innerText = "Mengirimkan Photostrip HD, GIF & link Drive ke email...";

  try {
    const res = await postToAppsScript({
      action: 'sendEmail',
      email: email,
      folderId: currentSessionFolderId,
      folderUrl: currentSessionFolderUrl,
      title: document.getElementById('footerText').value || 'Backstage Scrapbook'
    });

    if (res.status === 'success') {
      emailStatus.innerText = `✅ Berhasil dikirim ke ${email}! Cek Inbox atau Spam.`;
      showToast(`✉️ Hasil foto terkirim ke ${email}`);
      emailInput.value = '';
    } else {
      emailStatus.innerText = `❌ Gagal kirim email: ${res.message}`;
    }
  } catch (err) {
    emailStatus.innerText = `❌ Error: ${err.message}`;
  } finally {
    sendBtn.disabled = false;
    sendBtn.innerText = "✉️ KIRIM KE EMAIL";
  }
}

// =========================================================================
// RIWAYAT GOOGLE DRIVE
// =========================================================================
async function loadGallery() {
  const grid = document.getElementById('galleryGrid');
  const loader = document.getElementById('galleryLoader');
  grid.innerHTML = '';
  loader.classList.remove('hidden');

  try {
    const res = await fetch(APPS_SCRIPT_URL);
    const json = await res.json();
    loader.classList.add('hidden');

    if (json.status === 'success') {
      if (!json.photos || json.photos.length === 0) {
        grid.innerHTML = '<p style="grid-column:1/-1; text-align:center; color:#94a3b8;">Belum ada riwayat foto di Google Drive.</p>';
        return;
      }
      json.photos.forEach(photo => {
        grid.innerHTML += `
          <div class="gal-item">
            <img src="${photo.url}" alt="${photo.name}" loading="lazy">
            <div class="gal-info">
              <strong title="${photo.name}">${photo.name}</strong>
              <span style="color:#94a3b8;">📅 ${photo.date}</span>
            </div>
          </div>`;
      });
    }
  } catch (err) {
    loader.classList.add('hidden');
    grid.innerHTML = `<p style="color:#e63946;">Gagal memuat riwayat: ${err.message}</p>`;
  }
}

// =========================================================================
// INISIALISASI EVENT
// =========================================================================
document.addEventListener('DOMContentLoaded', () => {
  buildTemplateGridUI();
  initCamera();
  shuffleRandomPreviews();

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.page;
      switchPage(target);
      if (target === 'page-template') renderAllTemplateThumbnails(false);
      if (target === 'page-result') startGifPlayer();
      if (target === 'page-gallery') loadGallery();
    });
  });

  document.getElementById('cameraSelect').addEventListener('change', e => {
    if (e.target.value) initCamera(e.target.value);
  });
  document.getElementById('poseCount').addEventListener('change', resetSlots);
  document.getElementById('camFilter').addEventListener('change', e => {
    video.style.filter = e.target.value;
  });
  document.getElementById('startBtn').addEventListener('click', startPhotobox);
  document.getElementById('nextToTplBtn').addEventListener('click', () => {
    switchPage('page-template');
    renderAllTemplateThumbnails(false);
  });
  document.getElementById('shuffleBtn').addEventListener('click', shuffleRandomPreviews);
  document.getElementById('footerText').addEventListener('input', () => renderAllTemplateThumbnails(false));

  document.getElementById('renderResultBtn').addEventListener('click', async () => {
    if (capturedPhotos.length === 0) {
      alert("Ambil foto dulu di menu 01. Kamera HD!");
      return;
    }
    await renderMainResultCanvas();
    renderRawPhotosGrid();
    switchPage('page-result');
    startGifPlayer();
    // Perbarui upload ke Drive jika user mengganti template setelah sesi foto
    autoSaveAllToDrive();
  });

  document.getElementById('dlStripBtn').addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = `Photostrip_HD_${selectedTemplate}_${Date.now()}.png`;
    link.href = document.getElementById('finalCanvas').toDataURL('image/png', 1.0);
    link.click();
  });

  document.getElementById('dlAllRawBtn').addEventListener('click', () => {
    capturedPhotos.forEach((src, idx) => {
      setTimeout(() => {
        const a = document.createElement('a');
        a.download = `Photobox_HD_Pose_0${idx + 1}_${Date.now()}.png`;
        a.href = src;
        a.click();
      }, idx * 250);
    });
    showToast(`📦 Mengunduh ${capturedPhotos.length} foto satuan HD...`);
  });

  document.getElementById('saveDriveBtn').addEventListener('click', autoSaveAllToDrive);
  document.getElementById('sendEmailBtn').addEventListener('click', sendResultsToEmail);
  document.getElementById('gifSpeed').addEventListener('change', startGifPlayer);

  document.getElementById('downloadGifBtn').addEventListener('click', async () => {
    const btn = document.getElementById('downloadGifBtn');
    const status = document.getElementById('gifStatusMsg');
    btn.disabled = true;
    btn.innerText = "⏳ MERENDER GIF...";
    try {
      const { blob } = await buildGifDataUrl();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Photobox_HD_GIF_${Date.now()}.gif`;
      a.click();
      status.innerText = "✅ GIF HD berhasil diunduh!";
    } catch (err) {
      status.innerText = "❌ Gagal merender GIF: " + err.message;
    } finally {
      btn.disabled = false;
      btn.innerText = "🎞️ DOWNLOAD .GIF";
    }
  });

  document.getElementById('refreshGalleryBtn').addEventListener('click', loadGallery);
});
