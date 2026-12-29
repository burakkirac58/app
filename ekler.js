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
