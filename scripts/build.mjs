import { readFile, writeFile, mkdir, cp } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { renderAppDocument } from './legal.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = async file => JSON.parse(await readFile(path.join(root, file), 'utf8'));
const [profile, translations, privacy, terms, appLocales, legalUI, localizedYansi] = await Promise.all([
  read('data/profile.json'), read('data/translations.json'), read('data/privacy.json'), read('data/terms.json'),
  read('data/app-locales.json'), read('data/legal-ui.json'), read('data/yansi-localized.json')
]);
for(const [lang,content] of Object.entries(localizedYansi)) {
  const sections=items=>items.map(([title,html])=>`<h2>${title}</h2>${html}`).join('');
  privacy.yansi[lang]={date:privacy.yansi.en.date,html:content.summary+sections(content.privacy)};
  terms.yansi[lang]={date:terms.yansi.en.date,html:sections(content.terms)};
}
const out = path.join(root, 'docs');
await mkdir(out, { recursive: true });
await cp(path.join(root, 'assets'), path.join(out, 'assets'), { recursive: true });
const versions = Object.fromEntries(await Promise.all(['style.css','legal.css','app.js','language.js'].map(async file => [file,createHash('sha256').update(await readFile(path.join(root,'assets',file))).digest('hex').slice(0,12)])));
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lines = value => escape(value).replaceAll('\n', '<br>');
const arrow = '<span aria-hidden="true">↗</span>';
const external = (url, text, cls='text-link') => `<a class="${cls}" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${text} ${arrow}</a>`;
const pages = [];
async function save(route, html) {
  const file = path.join(out, route, 'index.html');
  await mkdir(path.dirname(file), {recursive:true});
  await writeFile(file, html);
  pages.push(route);
}
function header(lang, route='') {
  const t=translations[lang];
  return `<a class="skip" href="#main">${t.skip}</a><header class="site-header"><div class="container header-inner"><a class="brand" href="/${lang}/" aria-label="Hakan Karateke"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="brand-name">hakan<b>.</b>karateke</span></a><button class="menu-toggle" aria-label="${t.menu}" aria-expanded="false" aria-controls="main-nav"><span></span><span></span></button><nav id="main-nav" aria-label="${lang==='tr'?'Ana menü':'Main navigation'}">${['engineering','research','apps','about'].map((id,i)=>`<a href="/${lang}/#${id}">${t.nav[i]}</a>`).join('')}</nav><div class="header-actions"><div class="language" aria-label="${lang==='tr'?'Dil seçimi':'Language selection'}">${['tr','en'].map(l=>`<a href="/${l}/${route}" lang="${l}" hreflang="${l}" data-language="${l}" ${l===lang?'aria-current="true"':''}>${l.toUpperCase()}</a>`).join('<span aria-hidden="true">/</span>')}</div><a class="contact-nav" href="/${lang}/#contact">${t.contact} ${arrow}</a></div></div></header>`;
}
function footer(lang) {
  const t=translations[lang];
  return `<footer class="footer"><div class="container footer-top"><a class="footer-name" href="/${lang}/">Hakan Karateke<span>.</span></a><div class="footer-links"><a href="/${lang}/legal/">${t.legal}</a><a href="/${lang}/privacy/">${t.sitePrivacy}</a><a href="#top">${t.backTop} ↑</a></div></div><div class="container footer-bottom"><span>© 2026 Hakan Karateke</span><span>${t.footerNote}</span><span>ADANA · TR</span></div></footer>`;
}
function credentials(lang,auto=false) {
  const t=translations[lang];
  return shell(lang,'credentials/',`<main id="main" class="container legal-main credentials-main"><div class="breadcrumbs"><a href="/${lang}/">${t.home}</a><span>/</span><span>${t.certificates}</span></div><p class="eyebrow">${lang==='tr'?`SÜREKLİ ÖĞRENME / ${profile.certificates.length} KAYIT`:`LIFELONG LEARNING / ${profile.certificates.length} CREDENTIALS`}</p><h1>${t.certificates}</h1><p class="legal-lead">${t.certificatesText}</p><div class="credential-grid">${profile.certificates.map((c,i)=>`<article class="credential-card"><div class="credential-top"><span>${escape(c.issuer)}</span><span>${String(i+1).padStart(2,'0')}</span></div><h2>${escape(c.name)}</h2><div class="credential-bottom"><span>${c.date?new Intl.DateTimeFormat(lang==='tr'?'tr-TR':'en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(c.date+'-01')):''}</span>${external(c.url,lang==='tr'?'Belgeyi görüntüle':'View credential')}</div></article>`).join('')}</div><a class="text-link" href="/${lang}/#about">← ${t.nav[3]}</a></main>`,{title:t.certificates,auto});
}
function shell(lang, route, body, {title,description,auto=false,noindex=false}={}) {
  const t=translations[lang], pageTitle=title?`${title} — Hakan Karateke`:t.title;
  const url=`${profile.url}/${lang}/${route}`;
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#eef1f5"><title>${escape(pageTitle)}</title><meta name="description" content="${escape(description||t.description)}">${noindex?'<meta name="robots" content="noindex">':''}<link rel="canonical" href="${url}"><link rel="alternate" hreflang="tr" href="${profile.url}/tr/${route}"><link rel="alternate" hreflang="en" href="${profile.url}/en/${route}"><link rel="alternate" hreflang="x-default" href="${profile.url}/${route}"><meta property="og:type" content="website"><meta property="og:title" content="${escape(pageTitle)}"><meta property="og:description" content="${escape(description||t.description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${profile.url}/assets/social-card.png"><meta property="og:locale" content="${lang==='tr'?'tr_TR':'en_US'}"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="preload" href="/assets/fonts/space-grotesk.ttf" as="font" type="font/ttf" crossorigin><link rel="stylesheet" href="/assets/style.css?v=${versions['style.css']}"><script src="/assets/language.js?v=${versions['language.js']}"></script>${auto?`<script>window.chooseLanguage(${JSON.stringify(route)});</script>`:''}<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'Person',name:profile.name,url:profile.url,jobTitle:'Software Engineer',sameAs:Object.values(profile.links),knowsAbout:['Backend Engineering','.NET','Medical Image Analysis','Deep Learning','Computational Geometry','Mobile Game Development']})}</script></head><body id="top">${header(lang,route)}${body}${footer(lang)}<script src="/assets/app.js?v=${versions['app.js']}" defer></script></body></html>`;
}
const glyphs={
  H:['10001','10001','10001','11111','10001','10001','10001'],A:['01110','10001','10001','11111','10001','10001','10001'],
  K:['10001','10010','10100','11000','10100','10010','10001'],N:['10001','11001','10101','10011','10001','10001','10001'],
  R:['11110','10001','10001','11110','10100','10010','10001'],T:['11111','00100','00100','00100','00100','00100','00100'],
  E:['11111','10000','10000','11110','10000','10000','11111']
};
function pixelWord(word,cls) {
  const s=10,cells=[];let col=0,n=0;
  for(const ch of word){const g=glyphs[ch];g.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1'){const d=((n*37)%23)*28;cells.push(`<circle cx="${(col+x)*s+s/2}" cy="${y*s+s/2}" r="${s*.42}" style="--d:${d}ms"/>`);n++;}}));col+=6;}
  const w=col*s-s,h=7*s;
  return `<svg class="pixel-word ${cls}" viewBox="-2 -2 ${w+8} ${h+8}" aria-hidden="true" focusable="false"><g class="px-shadow" transform="translate(4 4)">${cells.join('')}</g><g class="px-ink">${cells.join('')}</g></svg>`;
}
const shortHash=s=>{let h=2166136261;for(const c of s){h^=c.codePointAt(0);h=Math.imul(h,16777619);}return (h>>>0).toString(16).padStart(8,'0').slice(0,7);};
const paperArt={
  'lung-masking':'<svg viewBox="0 0 200 140" aria-hidden="true"><rect x="2" y="2" width="196" height="136" class="art-bg"/><path class="art-soft" d="M93 32c-20-6-46 18-48 52-1 20 6 34 20 34 13 0 19-10 22-24 3-14 7-38 6-62Z"/><path class="art-soft" d="M107 32c20-6 46 18 48 52 1 20-6 34-20 34-13 0-19-10-22-24-3-14-7-38-6-62Z"/><path class="art-line" d="M100 22v34m0 0-9 8m9-8 9 8"/><rect class="art-box" x="118" y="70" width="28" height="26"/><circle class="art-dot" cx="132" cy="83" r="5"/><rect class="art-scan" x="2" y="2" width="196" height="6"/></svg>',
  'raster-to-curve':'<svg viewBox="0 0 200 140" aria-hidden="true"><rect x="2" y="2" width="196" height="136" class="art-bg"/><path class="art-stair" d="M40 110V94h12V82h12V70h12V58h12V46h12V34h12v12h12v12h12v12h12v16h12v24Z"/><path class="art-line" d="M40 110 104 34l60 52v24Z"/><g class="art-node"><rect x="36" y="106" width="8" height="8"/><rect x="100" y="30" width="8" height="8"/><rect x="160" y="82" width="8" height="8"/><rect x="160" y="106" width="8" height="8"/></g></svg>',
  scadanet:`<svg viewBox="0 0 200 140" aria-hidden="true"><rect x="2" y="2" width="196" height="136" class="art-bg"/>${Array.from({length:18},(_,i)=>{const h=14+Math.round(Math.abs(Math.sin(i*.68)*Math.cos(i*.19))*70);return `<rect class="${i===11?'art-alert':'art-bar'}" x="${28+i*8.2}" y="${112-h}" width="6" height="${h}"/>`;}).join('')}</svg>`
};
const sectionHead=(num,kicker,title,intro='')=>`<div class="section-head"><p class="eyebrow"><span class="tag">${num}</span>${kicker.replace(/^\d+ \/ /,'')}</p><h2 data-scramble>${lines(title)}</h2>${intro?`<p class="section-lead">${intro}</p>`:''}</div>`;
function terminal(lang) {
  const t=translations[lang];
  const json=`{\n  "name": "Hakan Karateke",\n  "role": "Software Engineer · .NET backend",\n  "experience": "2+ years, enterprise",\n  "research": ["chest X-ray shortcut learning",\n               "certified raster-to-curve"],\n  "ships": ["Yansı", "Cep Sözlüğüm"],\n  "status": "open_to_new_opportunities"\n}`;
  const hl=escape(json).replace(/&quot;([^&]*?)&quot;(\s*:)/g,'<b class="k">&quot;$1&quot;</b>$2').replace(/: &quot;open_to_new_opportunities&quot;/,': <b class="ok">&quot;open_to_new_opportunities&quot;</b>');
  return `<div class="window terminal"><div class="window-bar"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span>${t.terminalTitle}</span><span class="badge">200 OK</span></div><div class="window-body"><p class="cmd"><span aria-hidden="true">$</span> curl -s /api/profile</p><pre class="json" data-type>${hl}</pre></div></div>`;
}
function paper(r,lang) {
  const t=translations[lang],c=r[lang],published=r.status==='published';
  return `<article class="paper paper-${r.status}"><div class="paper-art">${paperArt[r.id]}<span class="stamp ${published?'stamp-ok':'stamp-pre'}" aria-hidden="true">${published?(lang==='tr'?'HAKEMLİ':'PEER‑REVIEWED'):(lang==='tr'?'ÖN BASKI':'PREPRINT')}</span></div><div class="paper-copy"><div class="paper-top"><span class="status ${published?'status-published':'status-preprint'}">${published?t.statusPublished:t.statusPreprint}</span><span class="paper-year">${escape(r.venue)} · ${r.year}</span></div><h3>${escape(r.title)}</h3><p class="paper-authors">${escape(r.authors)} <span>· ${c.role}</span></p><p>${escape(c.summary)}</p>${c.finding?`<p class="paper-finding"><strong>${t.keyFinding}:</strong> ${escape(c.finding)}</p>`:''}<ul class="tags">${r.tags.map(x=>`<li>${escape(x)}</li>`).join('')}</ul><div class="paper-actions">${external(r.url,published?t.readPaper:t.readPreprint,'button small')}<span class="doi">DOI ${escape(r.doi)}</span></div>${published?'':`<p class="paper-note">${t.preprintNote}</p>`}</div></article>`;
}
function appCard(p,lang) {
  const t=translations[lang],c=p[lang];
  return `<article class="app-card app-${p.id}" data-category="${p.type}"><div class="window-bar"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span>${escape(p.id)}.apk</span><span class="badge">GOOGLE PLAY</span></div><div class="app-visual"><img class="app-screenshot" src="/assets/${p.id}-screen.webp" alt="${escape(p.name)} — ${lang==='tr'?'uygulama ekran görüntüsü':'app screenshot'}" loading="lazy" width="${p.id==='yansi'?1052:273}" height="${p.id==='yansi'?485:592}"></div><div class="app-copy"><div class="app-name"><img src="/assets/${p.id}-icon.webp" alt="" width="56" height="56" loading="lazy"><div><p class="eyebrow">${c.eyebrow}</p><h3>${escape(p.name)}</h3></div></div><p class="app-title">${lines(c.title)}</p><p>${c.description}</p><ul class="tags">${p.tags.map(x=>`<li>${escape(x)}</li>`).join('')}</ul><div class="app-actions">${external(p.url,c.cta,'button small')}<span class="app-legal"><a href="/${lang}/apps/${p.id}/privacy/">${t.privacy}</a><a href="/${lang}/apps/${p.id}/terms/">${t.terms}</a></span></div></div></article>`;
}
function gitlog(items,branch) {return `<ol class="gitlog">${items.map((i,n)=>`<li class="commit"><p class="commit-meta"><span class="hash">${shortHash(i.title+i.date)}</span>${n===0&&branch?`<span class="ref">${branch}</span>`:''}<span class="date">${i.date}</span></p><h4>${i.title}</h4><p class="commit-place">${i.place}</p><p class="commit-msg">${i.text}</p></li>`).join('')}</ol>`;}
const keyColors=['blue','cyan','orange','paper'];
function home(lang,auto=false) {
  const t=translations[lang],tr=lang==='tr';
  const apps=profile.projects.filter(p=>p.type==='mobile'),oss=profile.projects.find(p=>p.type==='software');
  const marqueeItems=['.NET 9','C#','ASP.NET Core','CQRS','Clean Architecture','EF Core','PyTorch','ViT-B/16','ConvNeXt','Flutter','Dart','Azure DevOps','SQL Server','MinIO','Hangfire',t.marquee];
  const marquee=`<div class="marquee" aria-hidden="true" lang="en"><div class="marquee-track">${[0,1].map(()=>`<span>${marqueeItems.map(x=>`${escape(x)}<i>✦</i>`).join('')}</span>`).join('')}</div></div>`;
  const body=`<main id="main">
  <section class="hero"><div class="container hero-grid"><div class="hero-copy"><p class="scan-header" aria-hidden="true"><span>ID: HK-0001</span><span>STUDY: PORTFOLIO</span><span>MODALITY: SOFTWARE</span><span>2026</span></p><h1 class="hero-name"><span class="sr-only">Hakan Karateke</span><span class="pixel-name">${pixelWord('HAKAN','px-first')}${pixelWord('KARATEKE','px-last')}<span class="xray" aria-hidden="true"></span></span></h1><p class="kicker"><span class="status-dot" aria-hidden="true"></span>${t.heroKicker}</p><p class="hero-tagline">${t.heroLead} <span>${t.heroAccent}</span></p><p class="hero-description">${t.heroText}</p><div class="hero-buttons"><a class="button primary" href="#engineering">${t.explore} <span aria-hidden="true">↓</span></a><a class="button ghost" href="#contact">${t.contact} <span aria-hidden="true">→</span></a></div><p class="hero-meta"><span>${tr?'Adana, Türkiye':'Adana, Türkiye'}</span><span>${external(profile.links.github,'GitHub','')}</span><span>${external(profile.links.linkedin,'LinkedIn','')}</span></p></div><div class="hero-side">${terminal(lang)}<div class="tracks">${profile.tracks.map((x,i)=>`<a class="track track-${x.id}" href="#${x.id}"><span class="track-num">0${i+1}</span><strong>${escape(x[lang].label)}</strong><em>${escape(x[lang].meta)}</em></a>`).join('')}</div></div></div></section>
  ${marquee}
  <section class="statement-section"><div class="container"><p class="eyebrow"><span class="tag">00</span>${tr?'NE YAPIYORUM':'WHAT I DO'}</p><p class="statement" data-words>${escape(t.statement)}</p><div class="stats">${t.stats.map(([n,l],i)=>`<div class="stat stat-${i}"><strong data-count>${n}</strong><span>${escape(l)}</span></div>`).join('')}</div></div></section>
  <section class="section section-engineering dark" id="engineering"><div class="container">${sectionHead('01',t.engKicker,t.engTitle,t.engText)}<div class="eng-grid"><div class="window log-window"><div class="window-bar"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span>${t.logTitle}</span></div><div class="window-body">${gitlog(t.experienceItems)}</div></div><div class="toolbox"><div class="toolbox-head"><h3>${t.toolbox}</h3><span>dependencies.json</span></div><div class="keyboard">${profile.skills.map((s,i)=>`<div class="key-row"><p class="key-group">${escape(s.name)}</p><ul class="keys">${s.items.map(x=>`<li class="key key-${keyColors[i%4]}">${escape(x)}</li>`).join('')}</ul></div>`).join('')}</div>${oss?`<div class="oss"><p class="eyebrow"><span class="tag">OSS</span>${t.openSource}</p><h3>${escape(oss.name)}</h3><p>${oss[lang].description}</p>${external(oss.url,oss[lang].cta)}</div>`:''}</div></div></div></section>
  <section class="section section-research" id="research"><div class="container">${sectionHead('02',t.researchKicker,t.researchTitle,t.researchIntro)}<div class="papers">${profile.research.map(r=>paper(r,lang)).join('')}</div><div class="inline-links">${external(profile.links.researchgate,'ResearchGate')}${external(profile.links.kaggle,'Kaggle')}</div></div></section>
  <section class="section section-apps" id="apps"><div class="container">${sectionHead('03',t.appsKicker,t.appsTitle,t.appsIntro)}<div class="apps">${apps.map(p=>appCard(p,lang)).join('')}</div><div class="inline-links">${external(profile.links.play,t.playDev)}</div></div></section>
  <section class="section section-about" id="about"><div class="container about-grid"><div>${sectionHead('04',t.aboutKicker,t.aboutTitle)}<div class="about-prose"><p>${t.aboutText}</p><p>${t.aboutText2}</p></div></div><div class="about-side"><div class="window"><div class="window-bar"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span>${t.education}</span></div><div class="window-body">${gitlog(t.educationItems,tr?'devam':'current')}</div></div><div class="card certificates"><h3>${t.certificates}</h3><p>${t.certificatesText}</p><div class="featured-credentials">${profile.certificates.slice(0,3).map(c=>`<p><span>${escape(c.issuer)}</span>${escape(c.name)}</p>`).join('')}</div><a class="text-link" href="/${lang}/credentials/">${t.certificatesCta} (${profile.certificates.length}) <span aria-hidden="true">→</span></a></div></div></div></section>
  <section class="section section-contact" id="contact"><div class="container"><div class="contact-card"><p class="eyebrow"><span class="tag">05</span>${t.contactKicker.replace(/^\d+ \/ /,'')}</p><h2 data-scramble>${lines(t.contactTitle)}<i class="caret" aria-hidden="true"></i></h2><p>${t.contactText}</p><a class="contact-email" href="mailto:${profile.email}">${profile.email}</a><div class="contact-socials">${external(profile.links.github,'GitHub')}${external(profile.links.linkedin,'LinkedIn')}${external(profile.links.researchgate,'ResearchGate')}${external(profile.links.kaggle,'Kaggle')}${external(profile.links.play,'Google Play')}</div></div></div></section></main>`;
  return shell(lang,'',body,{auto});
}
function legalHub(lang,auto=false) {
  const t=translations[lang];
  return shell(lang,'legal/',`<main id="main" class="container legal-main"><p class="eyebrow">${t.legal}</p><h1>${t.legalTitle}</h1><p class="legal-lead">${t.legalIntro}</p><div class="legal-cards">${profile.projects.filter(p=>p.type==='mobile').map(p=>`<article class="legal-card"><img src="/assets/${p.id}-icon.webp" width="64" height="64" alt=""><h2>${p.name}</h2><p>${p[lang].description}</p><a href="/${lang}/apps/${p.id}/privacy/">${t.privacy} ${arrow}</a><a href="/${lang}/apps/${p.id}/terms/">${t.terms} ${arrow}</a>${p.id==='cep-sozlugum'?`<a href="/${lang}/apps/cep-sozlugum/delete-account/">${lang==='tr'?'Hesap ve veri silme':'Account & data deletion'} ${arrow}</a>`:''}</article>`).join('')}</div><a class="text-link" href="/${lang}/privacy/">${t.sitePrivacy} ${arrow}</a></main>`,{title:t.legalTitle,auto});
}
function documentPage(lang,route,title,html,{date=profile.updated,notice,auto=false}={}) {
  const t=translations[lang];
  const headings=[];
  html=html.replace(/<h([234])([^>]*)>([\s\S]*?)<\/h\1>/g,(_,level,attrs,content)=>{
    const id=`section-${headings.length+1}`;
    headings.push({id,text:content.replace(/<[^>]*>/g,'')});
    return `<h${level} id="${id}">${content}</h${level}>`;
  });
  return shell(lang,route,`<main id="main" class="container legal-main"><div class="breadcrumbs"><a href="/${lang}/">${t.home}</a><span>/</span><a href="/${lang}/legal/">${t.legal}</a></div><p class="eyebrow">${t.legal}</p><h1>${title}</h1><div class="document-meta"><span>${t.lastUpdated}: <time datetime="${date}">${new Intl.DateTimeFormat(lang==='tr'?'tr-TR':'en-GB',{dateStyle:'long',timeZone:'UTC'}).format(new Date(date))}</time></span></div>${notice?`<p class="document-notice">${notice}</p>`:''}<div class="document-layout"><aside class="toc"><p class="eyebrow">${t.contents}</p><ol>${headings.map(h=>`<li><a href="#${h.id}">${h.text}</a></li>`).join('')}</ol><a class="text-link" href="/${lang}/legal/">← ${t.legalTitle}</a></aside><article class="legal-content">${html}</article></div></main>`,{title,auto});
}
function sitePrivacy(lang,auto=false) {
  const tr=lang==='tr';
  const html=tr?`<h2>Bu site hakkında</h2><p>Bu kişisel portföy Hakan Karateke tarafından işletilir. İletişim: <a href="mailto:${profile.email}">${profile.email}</a>.</p><h2>Ziyaret verileri</h2><p>Sitede hesap oluşturma, iletişim formu, reklam veya analiz çerezi bulunmaz. Site sahibi ziyaretçilerin gezinme verilerini bir veritabanında toplamaz. Bağlantılara tıklamadan önce yazı tipleri ve görseller dâhil site kaynakları yalnızca bu siteden yüklenir.</p><h2>Dil tercihi</h2><p>Portföyde Türkçe ve İngilizce, Yansı sözleşmelerinde ayrıca Almanca, Çince ve Arapça sunulur. Dilsiz bir bağlantıyı ilk açtığınızda tarayıcınızın birincil dili sayfada destekleniyorsa o dil, aksi hâlde İngilizce gösterilir. Elle seçtiğiniz dil tarayıcınızın localStorage alanında hk-language adıyla saklanır; sunucuya gönderilmez. Tarayıcınızın site verilerini temizleyerek tercihi silebilirsiniz.</p><h2>Barındırma</h2><p>Site GitHub Pages üzerinden sunulur. GitHub, hizmetin sunulması ve güvenliği için IP adresi ve teknik istek bilgileri gibi verileri işleyebilir. Ayrıntılar için <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener noreferrer">GitHub Gizlilik Bildirimi</a> geçerlidir.</p><h2>Dış bağlantılar ve iletişim</h2><p>Google Play, GitHub, LinkedIn, ResearchGate ve Kaggle bağlantıları ilgili hizmetlere yönlendirir. Bu hizmetlerin kendi gizlilik politikaları uygulanır. E-posta bağlantısı e-posta uygulamanızı açar; gönderdiğiniz bilgiler yalnızca talebinizi yanıtlamak amacıyla kullanılır.</p><h2>Mobil uygulamalar</h2><p>Bu bildirim yalnızca portföy sitesini kapsar. Yansı ve Cep Sözlüğüm için ayrı uygulama gizlilik politikalarını <a href="/tr/legal/">sözleşmeler bölümünde</a> okuyabilirsiniz.</p>`:`<h2>About this website</h2><p>This personal portfolio is operated by Hakan Karateke. Contact: <a href="mailto:${profile.email}">${profile.email}</a>.</p><h2>Visit data</h2><p>The website has no accounts, contact forms, advertising or analytics cookies. The site owner does not collect browsing data in a database. Until you follow an external link, site resources, including fonts and images, are served from this website only.</p><h2>Language preference</h2><p>The portfolio is available in Turkish and English; Yansı documents also support German, Chinese and Arabic. On a language-neutral link, your browser’s primary language is selected if that page supports it; otherwise English is shown. A language you explicitly choose is stored in your browser's localStorage under hk-language and is not sent to a server. Clear this website's browser data to remove the preference.</p><h2>Hosting</h2><p>This website is hosted on GitHub Pages. GitHub may process IP addresses and technical request information to deliver and secure its services. See the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener noreferrer">GitHub General Privacy Statement</a>.</p><h2>External links and contact</h2><p>Links to Google Play, GitHub, LinkedIn, ResearchGate and Kaggle take you to those services, where their privacy policies apply. Email links open your email application. Information you send by email is used to respond to your request.</p><h2>Mobile applications</h2><p>This notice covers the portfolio website only. Read the separate privacy policies for Yansı and Cep Sözlüğüm in the <a href="/en/legal/">legal section</a>.</p>`;
  return documentPage(lang,'privacy/',translations[lang].sitePrivacy,html,{auto});
}
for(const lang of ['tr','en']) {
  await save(lang,home(lang));
  await save(`${lang}/credentials`,credentials(lang));
  await save(`${lang}/legal`,legalHub(lang));
  await save(`${lang}/privacy`,sitePrivacy(lang));
}
await save('',home('en',true));
await save('credentials',credentials('en',true));
await save('legal',legalHub('en',true));
await save('privacy',sitePrivacy('en',true));
for(const [appId,languages] of Object.entries(appLocales)) {
  const app=profile.projects.find(p=>p.id===appId);
  const types=appId==='cep-sozlugum'?['privacy','terms','delete-account']:['privacy','terms'];
  for(const type of types)for(const locale of [...languages,'']) {
    const lang=locale||'en',auto=!locale;
    const document=type==='privacy'?privacy[appId][lang]:type==='terms'?terms[appId][lang]:{html:terms.deletion[lang],date:privacy[appId][lang].date};
    if(!document?.html)throw new Error(`Missing ${appId}/${type}/${lang}`);
    await save(`${locale?locale+'/':''}apps/${appId}/${type}`,renderAppDocument({lang,app,type,document,auto,profile,locales:appLocales,ui:legalUI,versions}));
  }
}
await writeFile(path.join(out,'404.html'),shell('en','',`<main id="main" class="container not-found"><p class="eyebrow">ERROR / 404</p><h1>An unexplored<br>possibility<span>.</span></h1><p>This page doesn't exist. / Bu sayfa bulunamadı.</p><div class="hero-buttons"><a class="button primary" href="/tr/">Türkçe ana sayfa ↗</a><a class="button secondary" href="/en/">English home ↗</a></div></main>`,{title:'404',noindex:true}));
await writeFile(path.join(out,'.nojekyll'),'');
await writeFile(path.join(out,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${profile.url}/sitemap.xml\n`);
await writeFile(path.join(out,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.filter(p=>['tr','en',...Object.values(appLocales).flat()].includes(p.split('/')[0])).map(p=>`<url><loc>${profile.url}/${p}/</loc></url>`).join('')}</urlset>`);
console.log(`Built ${pages.length} static pages, 404, sitemap and assets into docs/.`);
