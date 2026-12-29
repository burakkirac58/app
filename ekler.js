(() => {
const el = (t, c, y) => { const e = document.createElement(t); if (c) e.className = c; if (y != null) e.textContent = y; return e; };
const bolum = ad => document.querySelector(`[data-sekme="${ad}"]`);
const gun = s => new Date(s + 'T00:00');
const yaz = d => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
const kimden = k => k.kim === benimId ? 'Sen' : (onunAdi || 'O');
const ayar = { takvim: ['Özel gün adı', true], dilek: ['Yeni dilek', false], dikkat: ['Yeni plan', true], gunluk: ['Bugün nasıl geçti?', false], sohbet: ['Mesaj', false] };
let acik = null;

const stil = el('style'); stil.textContent = `
.ek{display:flex;flex-direction:column;gap:12px;padding-bottom:110px}.ek form{display:flex;flex-wrap:wrap;gap:8px}.ek form input{flex:1;min-width:130px;margin:0}.ek form button{width:auto;margin:0}
.ek .k{background:#ffffff0d;border-radius:18px;padding:14px 16px;overflow-wrap:anywhere}.ek small{display:block;opacity:.65}.ek .sil{width:auto;min-height:0;margin:8px 0 0;padding:4px 10px;background:none;font-size:.75rem;color:#c99ad6}
.halka{width:210px;height:210px;margin:6px auto;border-radius:50%;display:grid;place-content:center;text-align:center;background:radial-gradient(#231b2b 63%,#0000 64%),conic-gradient(#c99ad6 var(--o),#ffffff14 0)}.halka b{font-size:4rem;line-height:1}
.duvar{display:grid;grid-template-columns:1fr 1fr;gap:10px}.duvar .k{min-height:150px;display:flex;flex-direction:column;justify-content:flex-end;background:#6e4a78}.duvar .k:nth-child(4n+2){background:#8a5663}.duvar .k:nth-child(4n+3){background:#465273}.duvar .k:nth-child(4n){background:#4f6b62}.duvar .bitti{opacity:.5}
.cizgi .k{margin-left:18px;border-left:3px solid #c99ad6}.bitti b{text-decoration:line-through}
.sohbet .k{align-self:flex-start;max-width:80%;padding:8px 12px}.sohbet .ben{align-self:flex-end;background:#8e6189}
.sohbet{gap:4px}.sohbet .k{position:relative;border-radius:4px 14px 14px 14px;background:#3a303d;padding:7px 10px 5px;cursor:pointer}.sohbet .ben{border-radius:14px 4px 14px 14px;background:#8e6189}
.sohbet .k b{font-weight:500}.sohbet .k small{display:inline-block;float:right;margin:7px 0 0 10px;font-size:.68rem}.sohbet .sil{display:none;clear:both;color:#fff}.sohbet .secili .sil{display:block}
[data-sekme="sohbet"] form{position:fixed;left:50%;transform:translateX(-50%);width:min(100%,450px);box-sizing:border-box;padding:8px 10px;background:#181319;z-index:3;flex-wrap:nowrap}
[data-sekme="sohbet"] form input,[data-sekme="sohbet"] form button{border-radius:26px}
[data-sekme="sohbet"] .ek{padding-bottom:0}[data-sekme="sohbet"] .liste2{padding-bottom:90px}
.izgara{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.izgara>*{width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px}`;
document.head.append(stil);

const galeri = el('section'); galeri.dataset.sekme = 'galeri'; galeri.hidden = true; bolum('gunluk').after(galeri);

function silDugmesi(k) {
  const b = el('button', 'sil', 'Sil'); b.type = 'button';
  b.onclick = async () => {
    if (b.textContent === 'Sil') { b.textContent = 'Emin misin? Sil'; return; }
    const { error } = await db.from('kayitlar').delete().eq('id', k.id);
    if (error) $('mesaj').textContent = 'Silinemedi: ' + error.message; else yukle(k.tur);
  };
  return b;
}

function kart(k, ek) {
  const d = el('div', 'k' + (k.bitti ? ' bitti' : '') + (k.kim === benimId ? ' ben' : ''));
  d.append(el('b', '', k.baslik), el('small', '', ek));
  if (k.tur === 'dilek' || k.tur === 'dikkat') {
    const t = el('button', 'sil', k.bitti ? 'Geri al' : 'Tamamlandı'); t.type = 'button';
    t.onclick = async () => { await db.from('kayitlar').update({ bitti: !k.bitti }).eq('id', k.id); yukle(k.tur); };
    d.append(t);
  }
  if (k.tur !== 'sohbet' || k.kim === benimId) d.append(silDugmesi(k));
  if (k.tur === 'sohbet' && k.kim === benimId) d.onclick = () => d.classList.toggle('secili');
  return d;
}

async function yukle(ad) {
  const kutu = bolum(ad).querySelector('.liste2');
  const { data, error } = await db.from('kayitlar').select('*').eq('tur', ad).order('zaman', { ascending: false }).limit(100);
  if (error) { kutu.textContent = 'Alınamadı: ' + error.message; return; }
  const cocuk = [];
  if (ad === 'takvim') {
    const bugun = new Date(); bugun.setHours(0, 0, 0, 0);
    const sirali = data.filter(k => k.tarih).map(k => {
      const d = gun(k.tarih);
      while (d < bugun) d.setFullYear(d.getFullYear() + 1);
      return { k, d, kalan: Math.round((d - bugun) / 864e5) };
    }).sort((a, b) => a.kalan - b.kalan);
    if (sirali.length) {
      const h = el('div', 'halka'); h.style.setProperty('--o', Math.max(3, 100 - sirali[0].kalan / 3.65) + '%');
      h.append(el('b', '', sirali[0].kalan), el('small', '', 'gün kaldı'), el('span', '', sirali[0].k.baslik));
      cocuk.push(h);
    }
    cocuk.push(...sirali.map(s => kart(s.k, yaz(s.d) + ' · ' + s.kalan + ' gün')));
  } else {
    if (ad === 'sohbet') data.reverse();
    if (ad === 'dikkat') data.sort((a, b) => (a.tarih || '9').localeCompare(b.tarih || '9'));
    cocuk.push(...data.map(k => kart(k,
      ad === 'sohbet' ? new Date(k.zaman).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
      : ad === 'dikkat' ? (k.tarih ? yaz(gun(k.tarih)) : 'Tarih yok')
      : kimden(k) + ' · ' + yaz(new Date(k.zaman)))));
  }
  if (!cocuk.length) cocuk.push(el('p', 'bos', 'Henüz bir şey yok.'));
  if (ad === 'sohbet') for (let i = data.length - 1; i >= 0; i--) {
    const g = yaz(new Date(data[i].zaman));
    if (!i || g !== yaz(new Date(data[i - 1].zaman))) cocuk.splice(i, 0, el('div', 'gunayrac', g));
  }
  kutu.replaceChildren(...cocuk);
  if (ad === 'sohbet') { bolum('sohbet').querySelector('form').style.bottom = $('alt').offsetHeight + 'px'; window.scrollTo(0, document.body.scrollHeight); }
}

for (const [ad, [ipucu, tarihli]] of Object.entries(ayar)) {
  const s = bolum(ad), liste = el('div', 'liste2 ek ' + ({ dilek: 'duvar', dikkat: 'cizgi', sohbet: 'sohbet' }[ad] || ''));
  liste.style.paddingBottom = '0';
  const form = el('form'), yazi = el('input'), tarih = el('input');
  yazi.placeholder = ipucu; yazi.required = true; yazi.maxLength = 2000; yazi.setAttribute('aria-label', ipucu);
  tarih.type = 'date'; tarih.required = ad === 'takvim'; tarih.setAttribute('aria-label', 'Tarih');
  const ekle = el('button', '', ad === 'sohbet' ? 'Gönder' : 'Ekle');
  form.append(yazi, ...(tarihli ? [tarih] : []), ekle);
  form.onsubmit = async e => {
    e.preventDefault();
    if (!yazi.value.trim()) return;
    ekle.disabled = true;
    const { error } = await db.from('kayitlar').insert({ tur: ad, baslik: yazi.value.trim(), tarih: tarih.value || null });
    ekle.disabled = false;
    if (error) $('mesaj').textContent = 'Kaydedilemedi: ' + error.message;
    else { form.reset(); yukle(ad); }
  };
  const sar = el('div', 'ek'); sar.append(...(ad === 'sohbet' ? [liste, form] : [form, liste]));
  s.replaceChildren(sar);
}

async function galeriYukle() {
  const { data, error } = await db.from('durumlar').select('*').order('zaman', { ascending: false }).limit(60);
  if (error || !data.length) { galeri.replaceChildren(el('p', 'bos', error ? 'Alınamadı: ' + error.message : 'Henüz anı yok.')); return; }
  const { data: linkler } = await db.storage.from('fotolar').createSignedUrls(data.map(d => d.foto_yolu), 3600);
  const sar = el('div', 'ek'); let ay = '', izgara;
  for (const d of data) {
    const a = new Date(d.zaman).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
    if (a !== ay) { ay = a; izgara = el('div', 'izgara'); sar.append(el('b', '', a), izgara); }
    const resim = d.foto_yolu.endsWith('.jpg'), m = el(resim ? 'img' : 'video');
    if (resim) m.alt = d.metin || 'Anı'; else m.controls = true;
    m.src = linkler?.find(l => l.path === d.foto_yolu)?.signedUrl || '';
    izgara.append(m);
  }
  galeri.replaceChildren(sar);
}

const eski = sekmeAc;
sekmeAc = ad => {
  acik = ad;
  const bosluk = document.querySelector('#alt .orta');
  if (bosluk) bosluk.style.display = ad === 'akis' ? '' : 'none';
  eski(ad === 'galeri' ? 'akis' : ad);
  if (ad === 'galeri') {
    bolum('akis').hidden = true; galeri.hidden = false;
    $('arti').hidden = true; $('sayfa').textContent = 'Galeri';
    galeriYukle();
  } else if (ayar[ad]) yukle(ad);
};

db.channel('kayitlar').on('postgres_changes', { event: '*', schema: 'public', table: 'kayitlar' }, () => { if (benimId && ayar[acik]) yukle(acik); }).subscribe();
db.auth.onAuthStateChange(olay => { if (olay === 'SIGNED_OUT') document.querySelectorAll('.liste2').forEach(l => l.replaceChildren()); });
})();

// Görünüm
(() => {
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ikon = { akis: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', sohbet: 'M4 11a8 7 0 1 1 4 6l-4 2 1-4z', galeri: 'M4 5h16v14H4zM4 17l5-6 4 5 3-3 4 4', takvim: 'M5 6h14v14H5zM5 10h14M9 4v4M15 4v4', dilek: 'M4 9h16v4H4zM6 13v7h12v-7M12 9v11M12 9C6 8 8 2 12 9c4-7 6-1 0 0', dikkat: 'M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11zM12 8v4M10 10h4', gunluk: 'M7 4h12v16H7zM5 6v14M10 9h6M10 13h6', ayarlar: 'M4 7h16M4 17h16M15 4v6M9 14v6' };
document.querySelectorAll('[data-git]').forEach(b => { const s = b.querySelector('span'); if (s && ikon[b.dataset.git]) s.innerHTML = svg(ikon[b.dataset.git]); });
document.getElementById('durt').innerHTML = svg('M8 13V5a1.500 1.500 0 0 1 3 0v6-1a1.500 1.500 0 0 1 3 0v2a1.500 1.500 0 0 1 3 0v3c0 4-2 6-5 6s-4-1-7-6c-1-2 1-3 3-1') + 'Dürt';
const s = document.createElement('style'); s.textContent = `
svg{stroke-linecap:round;stroke-linejoin:round}[data-git] svg,#durt svg{width:23px;height:23px;fill:none;stroke:currentColor;stroke-width:1.6}[data-git] span{display:flex;justify-content:center;margin-bottom:5px}
html body{background:#181319}#ev{max-width:450px;margin:0 auto;min-height:100dvh;background:linear-gradient(#2c2438,#4a3444 220px,#181319 480px)}
#ev header{display:flex;justify-content:space-between;align-items:center;background:#2c2438f2;padding-top:calc(env(safe-area-inset-top) + 12px)}
#durt{display:flex;gap:6px;align-items:center;width:auto;margin:0;border-radius:24px;background:#ffffff14;border:1px solid #ffffff2b}
.hizli button{color:#f6e6f1;background:linear-gradient(#ffffff1c,#ffffff0d)}
#alt{box-shadow:0 -8px 24px #0006}#alt button{font-size:.72rem}
.hos{position:relative;overflow:hidden;min-height:170px;border-radius:26px;background:linear-gradient(#5d4668,#c98474 62%,#4a3450 62.5%,#241a29)}
.hos:before{content:"";position:absolute;right:66px;top:76px;width:34px;height:34px;border-radius:50%;background:#ffd2a3;box-shadow:0 0 34px #ffb98a}
.hos:after{display:none}.hos>*{position:relative}.hos .sayac{display:block;font-size:3rem;font-weight:700;line-height:1.1;color:#fff}
[data-sekme="sohbet"]:not([hidden]){display:block;min-height:70dvh;margin:0 -16px;padding:8px 12px;background:radial-gradient(#ffffff0e 1.5px,#0000 2px) 0 0/22px 22px,#1d1822}
[data-sekme="sohbet"] form{background:#231b2b}[data-sekme="sohbet"] form input{flex:1;min-width:0}
[data-sekme="sohbet"] form button{flex:none;width:52px;height:52px;padding:0;border-radius:50%;font-size:0}
[data-sekme="sohbet"] form button:after{content:"➤";font-size:1.2rem}
.sohbet .k{box-shadow:0 1px 2px #0006;font-size:.95rem}
.gunayrac{align-self:center;background:#0007;border-radius:8px;padding:3px 12px;font-size:.72rem}`;
document.head.append(s);

// Ana sayfa kartı: en yakın özel güne kalan süre
const kart = document.querySelector('.hos'), ilk = kart.innerHTML;
async function sayac() {
  const { data } = await db.from('kayitlar').select('baslik,tarih').eq('tur', 'takvim').not('tarih', 'is', null);
  if (!data?.length) { kart.innerHTML = ilk; return; }
  const bugun = new Date(); bugun.setHours(0, 0, 0, 0);
  const [en] = data.map(k => { const d = new Date(k.tarih + 'T00:00'); while (d < bugun) d.setFullYear(d.getFullYear() + 1); return { ad: k.baslik, n: Math.round((d - bugun) / 864e5) }; }).sort((a, b) => a.n - b.n);
  const yap = (t, m, c) => { const e = document.createElement(t); e.textContent = m; if (c) e.className = c; return e; };
  kart.replaceChildren(yap('small', 'En yakın özel gün'), yap('span', en.n + ' gün', 'sayac'), yap('p', en.ad));
}
db.auth.onAuthStateChange((olay, oturum) => { if (oturum) setTimeout(sayac, 0); else kart.innerHTML = ilk; });
document.querySelectorAll('[data-git="akis"]').forEach(b => b.addEventListener('click', sayac));
})();

// Sohbet arka planı (yalnızca bu telefonda) ve derli toplu ekleme formları
(() => {
const sahne = (gok, gunes, deniz, kaya) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 390 844' preserveAspectRatio='xMidYMid slice'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'>${gok.map((c, i) => `<stop offset='${i / (gok.length - 1)}' stop-color='${c}'/>`).join('')}</linearGradient></defs><rect width='390' height='600' fill='url(#g)'/><circle cx='265' cy='545' r='46' fill='${gunes}'/><path d='M0 590h390v254H0z' fill='${deniz}'/><path d='M225 610h80M240 632h52M252 654h28' stroke='${gunes}' stroke-width='4' opacity='.6'/><path d='M0 700l70-35 60 28 70 60 90 5 100-45v131H0z' fill='${kaya}'/></svg>`)}") center/cover`;
const planlar = {
  'Gün batımı': sahne(['#2a2244', '#7d4f70', '#e59a78'], '#ffd3a1', '#3d2a47', '#150f19'),
  'Gece': sahne(['#070b1d', '#16244a', '#3c5a86'], '#eef3ff', '#101d38', '#070b14'),
  'Şafak': sahne(['#3b3f6b', '#b98aa5', '#ffd7b0'], '#fff0cf', '#5b5578', '#241f33'),
  'Orman': sahne(['#0d1a18', '#284a40', '#8fae8a'], '#f4e3b0', '#1b312b', '#0a1210'),
  'Gül kurusu': 'linear-gradient(#6d4553,#2b1c26)',
  'Sade': '#181319'
};
const oku = () => { try { return localStorage.getItem('duvar'); } catch { return null; } };
const sohbet = document.querySelector('[data-sekme="sohbet"]');
const kat = document.createElement('div'); kat.id = 'duvarkat'; sohbet.prepend(kat);
const uygula = v => {
  const foto = v?.startsWith('data:image/');
  kat.style.background = foto ? `url("${v}") center/cover` : (planlar[v] || planlar['Gün batımı']);
};
uygula(oku());

const s = document.createElement('style'); s.textContent = `
#duvarkat{position:fixed;top:0;bottom:0;left:50%;transform:translateX(-50%);width:min(100%,450px);z-index:0}
#duvarkat:after{content:"";position:absolute;inset:0;background:#0f0a1266}
[data-sekme="sohbet"]:not([hidden]){background:none}[data-sekme="sohbet"] .ek{position:relative;z-index:1}
#ev header{position:sticky;top:0;z-index:4}#alt{z-index:4}
#duvarsec{margin:0 8px 0 auto;width:44px;height:44px;min-height:0;padding:0;border-radius:50%;background:#ffffff14;color:#f6e6f1;font-size:1.3rem}
#panel2{position:fixed;left:50%;transform:translateX(-50%);bottom:0;width:min(100%,450px);box-sizing:border-box;z-index:12;background:#231b2bfa;border-radius:26px 26px 0 0;padding:18px 16px calc(env(safe-area-inset-bottom) + 18px);display:grid;grid-template-columns:repeat(3,1fr);gap:10px;box-shadow:0 -10px 40px #000a}
#panel2[hidden]{display:none}#panel2 button,#panel2 label{margin:0;width:100%;border-radius:16px;color:#fff;font-weight:700;font-size:.78rem}
#panel2 button.ornek{height:130px;display:flex;align-items:flex-end;justify-content:center;text-shadow:0 1px 4px #000;border:2px solid #ffffff22}
#panel2 label{grid-column:1/-1;background:#8e6189;padding:14px;text-align:center;box-sizing:border-box}
.ek form[hidden]{display:none}.ek .yeni{margin:0;border-radius:27px;min-height:52px;background:#c99ad6;color:#1d1322;font-weight:700}
.ek .k{border:1px solid #ffffff14;box-shadow:0 8px 20px #0003}`;
document.head.append(s);

const panel = document.createElement('div'); panel.id = 'panel2'; panel.hidden = true;
const sec = v => { uygula(v); try { localStorage.setItem('duvar', v); } catch { document.getElementById('mesaj').textContent = 'Arka plan kaydedilemedi'; } panel.hidden = true; };
for (const [ad, bg] of Object.entries(planlar)) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'ornek'; b.textContent = ad; b.style.background = bg; b.onclick = () => sec(ad); panel.append(b);
}
const etiket = document.createElement('label'), dosya = document.createElement('input');
dosya.type = 'file'; dosya.accept = 'image/*'; dosya.hidden = true; etiket.append('Galeriden fotoğraf seç', dosya); panel.append(etiket);
dosya.onchange = async () => {
  const f = dosya.files[0]; if (!f) return;
  const blob = await kucult(f), r = new FileReader();
  r.onload = () => sec(r.result); r.readAsDataURL(blob); dosya.value = '';
};
document.body.append(panel);
const dugme = document.createElement('button'); dugme.type = 'button'; dugme.id = 'duvarsec'; dugme.textContent = '⋮'; dugme.hidden = true;
dugme.setAttribute('aria-label', 'Arka planı değiştir'); dugme.onclick = () => panel.hidden = !panel.hidden;
document.getElementById('durt').before(dugme);

for (const form of document.querySelectorAll('.ek form')) {
  if (form.closest('[data-sekme="sohbet"]')) continue;
  const ac = document.createElement('button'); ac.type = 'button'; ac.className = 'yeni'; ac.textContent = '+ Yeni ekle';
  ac.onclick = () => { form.hidden = !form.hidden; ac.textContent = form.hidden ? '+ Yeni ekle' : 'Kapat'; };
  form.hidden = true; form.before(ac);
}
const onceki = sekmeAc;
sekmeAc = ad => { onceki(ad); dugme.hidden = ad !== 'sohbet'; panel.hidden = true; };
})();
