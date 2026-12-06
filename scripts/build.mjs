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
  return `<a class="skip" href="#main">${t.skip}</a><header class="site-header"><div class="container header-inner"><a class="brand" href="/${lang}/" aria-label="Hakan Karateke"><span class="brand-mark" aria-hidden="true">hk</span><span class="brand-name">Hakan Karateke</span></a><button class="menu-toggle" aria-label="${t.menu}" aria-expanded="false" aria-controls="main-nav"><span></span><span></span></button><nav id="main-nav" aria-label="${lang==='tr'?'Ana menü':'Main navigation'}">${['engineering','research','apps','about'].map((id,i)=>`<a href="/${lang}/#${id}">${t.nav[i]}</a>`).join('')}</nav><div class="header-actions"><div class="language" aria-label="${lang==='tr'?'Dil seçimi':'Language selection'}">${['tr','en'].map(l=>`<a href="/${l}/${route}" lang="${l}" hreflang="${l}" data-language="${l}" ${l===lang?'aria-current="true"':''}>${l.toUpperCase()}</a>`).join('<span aria-hidden="true">/</span>')}</div><a class="contact-nav" href="/${lang}/#contact">${t.contact} ${arrow}</a></div></div></header>`;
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
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f7f5f0"><title>${escape(pageTitle)}</title><meta name="description" content="${escape(description||t.description)}">${noindex?'<meta name="robots" content="noindex">':''}<link rel="canonical" href="${url}"><link rel="alternate" hreflang="tr" href="${profile.url}/tr/${route}"><link rel="alternate" hreflang="en" href="${profile.url}/en/${route}"><link rel="alternate" hreflang="x-default" href="${profile.url}/${route}"><meta property="og:type" content="website"><meta property="og:title" content="${escape(pageTitle)}"><meta property="og:description" content="${escape(description||t.description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${profile.url}/assets/social-card.png"><meta property="og:locale" content="${lang==='tr'?'tr_TR':'en_US'}"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="preload" href="/assets/fonts/space-grotesk.ttf" as="font" type="font/ttf" crossorigin><link rel="stylesheet" href="/assets/style.css?v=${versions['style.css']}"><script src="/assets/language.js?v=${versions['language.js']}"></script>${auto?`<script>window.chooseLanguage(${JSON.stringify(route)});</script>`:''}<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'Person',name:profile.name,url:profile.url,jobTitle:'Software Engineer',sameAs:Object.values(profile.links),knowsAbout:['Backend Engineering','.NET','Medical Image Analysis','Deep Learning','Computational Geometry','Mobile Game Development']})}</script></head><body id="top">${header(lang,route)}${body}${footer(lang)}<script src="/assets/app.js?v=${versions['app.js']}" defer></script></body></html>`;
}
const icons={
  engineering:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="17" height="6" rx="2"/><rect x="3.5" y="14" width="17" height="6" rx="2"/><path d="M7 7h.01M7 17h.01M11 7h6M11 17h6"/></svg>',
  research:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v7m0 0-3 2.5M12 11l3 2.5"/><path d="M9 7.5C6 7 4 10.5 4 14.5c0 3 1.2 5 3.2 5 1.6 0 2.3-1.3 2.3-3.3V13.5"/><path d="M15 7.5c3-.5 5 3 5 7 0 3-1.2 5-3.2 5-1.6 0-2.3-1.3-2.3-3.3V13.5"/></svg>',
  apps:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8h10a4 4 0 0 1 4 4v2.5a3 3 0 0 1-5.4 1.8L14.5 15h-5l-1.1 1.3A3 3 0 0 1 3 14.5V12a4 4 0 0 1 4-4Z"/><path d="M8 11v3M6.5 12.5h3M15.5 11.5h.01M17.5 13.5h.01"/></svg>'
};
const paperArt={
  'lung-masking':'<svg viewBox="0 0 200 140" aria-hidden="true"><rect x="10" y="10" width="180" height="120" rx="14" class="art-bg"/><path class="art-soft" d="M93 32c-20-6-46 18-48 52-1 20 6 34 20 34 13 0 19-10 22-24 3-14 7-38 6-62Z"/><path class="art-soft" d="M107 32c20-6 46 18 48 52 1 20-6 34-20 34-13 0-19-10-22-24-3-14-7-38-6-62Z"/><path class="art-line" d="M100 22v34m0 0-9 8m9-8 9 8"/><rect class="art-box" x="118" y="70" width="28" height="26" rx="3"/><circle class="art-dot" cx="132" cy="83" r="5"/></svg>',
  'raster-to-curve':'<svg viewBox="0 0 200 140" aria-hidden="true"><rect x="10" y="10" width="180" height="120" rx="14" class="art-bg"/><path class="art-stair" d="M40 110V94h12V82h12V70h12V58h12V46h12V34h12v12h12v12h12v12h12v16h12v24Z"/><path class="art-line" d="M40 110 104 34l60 52v24Z"/><g class="art-node"><circle cx="40" cy="110" r="4"/><circle cx="104" cy="34" r="4"/><circle cx="164" cy="86" r="4"/><circle cx="164" cy="110" r="4"/></g></svg>',
  scadanet:`<svg viewBox="0 0 200 140" aria-hidden="true"><rect x="10" y="10" width="180" height="120" rx="14" class="art-bg"/>${Array.from({length:18},(_,i)=>{const h=14+Math.round(Math.abs(Math.sin(i*.68)*Math.cos(i*.19))*70);return `<rect class="${i===11?'art-alert':'art-bar'}" x="${28+i*8.2}" y="${112-h}" width="5" height="${h}" rx="2.5"/>`;}).join('')}</svg>`
};
const sectionHead=(kicker,title,intro='')=>`<div class="section-head"><p class="eyebrow">${kicker}</p><h2>${lines(title)}</h2>${intro?`<p class="section-lead">${intro}</p>`:''}</div>`;
function track(tr,i,lang) {
  const c=tr[lang];
  return `<a class="track track-${tr.id}" href="#${tr.id}"><span class="track-icon">${icons[tr.id]}</span><span class="track-body"><small>0${i+1}</small><strong>${escape(c.label)}</strong><span>${escape(c.text)}</span><em>${escape(c.meta)}</em></span><span class="track-arrow" aria-hidden="true">↓</span></a>`;
}
function paper(r,lang) {
  const t=translations[lang],c=r[lang],published=r.status==='published';
  return `<article class="paper paper-${r.status}"><div class="paper-art">${paperArt[r.id]}</div><div class="paper-copy"><div class="paper-top"><span class="status ${published?'status-published':'status-preprint'}">${published?t.statusPublished:t.statusPreprint}</span><span class="paper-year">${escape(r.venue)} · ${r.year}</span></div><h3>${escape(r.title)}</h3><p class="paper-authors">${escape(r.authors)} <span>· ${c.role}</span></p><p>${escape(c.summary)}</p>${c.finding?`<p class="paper-finding"><strong>${t.keyFinding}:</strong> ${escape(c.finding)}</p>`:''}<ul class="tags">${r.tags.map(x=>`<li>${escape(x)}</li>`).join('')}</ul><div class="paper-actions">${external(r.url,published?t.readPaper:t.readPreprint,'button small')}<span class="doi">DOI ${escape(r.doi)}</span></div>${published?'':`<p class="paper-note">${t.preprintNote}</p>`}</div></article>`;
}
function appCard(p,lang) {
  const t=translations[lang],c=p[lang];
  return `<article class="app-card app-${p.id}" data-category="${p.type}"><div class="app-visual"><img class="app-screenshot" src="/assets/${p.id}-screen.webp" alt="${escape(p.name)} — ${lang==='tr'?'uygulama ekran görüntüsü':'app screenshot'}" loading="lazy" width="${p.id==='yansi'?1052:273}" height="${p.id==='yansi'?485:592}"></div><div class="app-copy"><div class="app-name"><img src="/assets/${p.id}-icon.webp" alt="" width="52" height="52" loading="lazy"><div><p class="eyebrow">${c.eyebrow}</p><h3>${escape(p.name)}</h3></div></div><p class="app-title">${lines(c.title)}</p><p>${c.description}</p><ul class="tags">${p.tags.map(x=>`<li>${escape(x)}</li>`).join('')}</ul><div class="app-actions">${external(p.url,c.cta,'button small')}<span class="app-legal"><a href="/${lang}/apps/${p.id}/privacy/">${t.privacy}</a><a href="/${lang}/apps/${p.id}/terms/">${t.terms}</a></span></div></div></article>`;
}
function timeline(items) {return items.map(i=>`<article class="timeline-item"><p class="timeline-date">${i.date}</p><h4>${i.title}</h4><p class="timeline-place">${i.place}</p><p>${i.text}</p></article>`).join('');}
function home(lang,auto=false) {
  const t=translations[lang],tr=lang==='tr';
  const apps=profile.projects.filter(p=>p.type==='mobile'),oss=profile.projects.find(p=>p.type==='software');
  const body=`<main id="main">
  <section class="hero"><div class="container hero-grid"><div class="hero-copy"><p class="eyebrow"><span class="status-dot" aria-hidden="true"></span>${t.heroKicker}</p><h1>Hakan Karateke</h1><p class="hero-tagline">${t.heroLead} <span>${t.heroAccent}</span></p><p class="hero-description">${t.heroText}</p><div class="hero-buttons"><a class="button primary" href="#engineering">${t.explore} <span aria-hidden="true">↓</span></a>${external(profile.links.github,'GitHub','button ghost')}${external(profile.links.linkedin,'LinkedIn','button ghost')}</div></div><div class="hero-tracks"><p class="tracks-label">${t.tracksLabel}</p>${profile.tracks.map((x,i)=>track(x,i,lang)).join('')}</div></div></section>
  <section class="section section-engineering" id="engineering"><div class="container">${sectionHead(t.engKicker,t.engTitle,t.engText)}<div class="eng-grid"><div class="panel"><h3 class="panel-title">${t.experience}</h3><div class="timeline">${timeline(t.experienceItems)}</div></div><div class="eng-side"><div class="panel"><h3 class="panel-title">${t.skills}</h3><div class="skills">${profile.skills.map(s=>`<div class="skill-group"><h4>${escape(s.name)}</h4><ul class="chips">${s.items.map(x=>`<li>${escape(x)}</li>`).join('')}</ul></div>`).join('')}</div></div>${oss?`<div class="panel oss" data-category="software"><p class="eyebrow">${t.openSource}</p><h3>${escape(oss.name)}</h3><p>${oss[lang].description}</p><ul class="tags">${oss.tags.map(x=>`<li>${escape(x)}</li>`).join('')}</ul>${external(oss.url,oss[lang].cta)}</div>`:''}</div></div></div></section>
  <section class="section section-research" id="research"><div class="container">${sectionHead(t.researchKicker,t.researchTitle,t.researchIntro)}<div class="papers">${profile.research.map(r=>paper(r,lang)).join('')}</div><div class="inline-links">${external(profile.links.researchgate,'ResearchGate')}${external(profile.links.kaggle,'Kaggle')}</div></div></section>
  <section class="section section-apps" id="apps"><div class="container">${sectionHead(t.appsKicker,t.appsTitle,t.appsIntro)}<div class="apps">${apps.map(p=>appCard(p,lang)).join('')}</div><div class="inline-links">${external(profile.links.play,t.playDev)}</div></div></section>
  <section class="section section-about" id="about"><div class="container about-grid"><div>${sectionHead(t.aboutKicker,t.aboutTitle)}<div class="about-prose"><p>${t.aboutText}</p><p>${t.aboutText2}</p></div></div><div class="about-side"><div class="panel"><h3 class="panel-title">${t.education}</h3><div class="timeline">${timeline(t.educationItems)}</div></div><div class="panel certificates"><h3 class="panel-title">${t.certificates}</h3><p>${t.certificatesText}</p><div class="featured-credentials">${profile.certificates.slice(0,3).map(c=>`<p><span>${escape(c.issuer)}</span>${escape(c.name)}</p>`).join('')}</div><a class="text-link" href="/${lang}/credentials/">${t.certificatesCta} (${profile.certificates.length}) <span aria-hidden="true">→</span></a></div></div></div></section>
  <section class="section section-contact" id="contact"><div class="container"><div class="contact-card"><p class="eyebrow">${t.contactKicker}</p><h2>${lines(t.contactTitle)}</h2><p>${t.contactText}</p><a class="contact-email" href="mailto:${profile.email}">${profile.email}</a><div class="contact-socials">${external(profile.links.github,'GitHub')}${external(profile.links.linkedin,'LinkedIn')}${external(profile.links.researchgate,'ResearchGate')}${external(profile.links.kaggle,'Kaggle')}${external(profile.links.play,'Google Play')}</div></div></div></section></main>`;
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
