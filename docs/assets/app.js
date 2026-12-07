(() => {
  const page=document.documentElement;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-language]').forEach(link=>link.addEventListener('click',()=>{
    try{localStorage.setItem('hk-language',link.dataset.language);}catch{}
    if(location.hash)link.hash=location.hash;
  }));
  const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('#main-nav');
  const closeMenu=()=>{menu?.setAttribute('aria-expanded','false');nav?.classList.remove('is-open');};
  menu?.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('is-open',open);});
  nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu?.getAttribute('aria-expanded')==='true'){closeMenu();menu.focus();}});
  const onScroll=()=>page.classList.toggle('has-scrolled',scrollY>8);
  addEventListener('scroll',onScroll,{passive:true});onScroll();
  if(!('IntersectionObserver' in window))return;
  const once=(els,fn,opts={threshold:.35})=>{const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){fn(e.target);io.unobserve(e.target);}}),opts);els.forEach(el=>io.observe(el));};
  if(nav){
    const links=[...nav.querySelectorAll('a')];
    const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(a=>a.classList.toggle('is-current',a.hash==='#'+e.target.id));}),{rootMargin:'-45% 0px -50% 0px'});
    document.querySelectorAll('main > section[id]').forEach(s=>io.observe(s));
  }
  if(reduced)return;
  // Headings decode from glyph noise into their final text.
  const glyphs='▓▒░#{}[]<>/=+*01';
  once(document.querySelectorAll('[data-scramble]'),el=>{
    const nodes=[];const walk=n=>{n.childNodes.forEach(c=>{if(c.nodeType===3&&c.textContent.trim())nodes.push({node:c,text:c.textContent});else if(c.nodeType===1&&!c.classList.contains('caret'))walk(c);});};walk(el);
    const total=nodes.reduce((s,n)=>s+n.text.length,0);let frame=0;const frames=26;
    el.setAttribute('aria-label',el.textContent.trim());
    const tick=()=>{frame++;const solved=Math.floor(total*frame/frames);let i=0;
      nodes.forEach(n=>{n.node.textContent=[...n.text].map(ch=>{const k=i++;return k<solved||ch===' '?ch:glyphs[(k*7+frame)%glyphs.length];}).join('');});
      if(frame<frames)requestAnimationFrame(()=>setTimeout(tick,28));else el.removeAttribute('aria-label');};
    tick();
  });
  // The statement darkens word by word as it scrolls into view.
  document.querySelectorAll('[data-words]').forEach(el=>{
    const words=el.textContent.trim().split(/\s+/);
    el.innerHTML=words.map(w=>`<span class="w">${w.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))}</span>`).join(' ');
    const spans=[...el.querySelectorAll('.w')];
    const update=()=>{const r=el.getBoundingClientRect();const p=Math.min(1,Math.max(0,(innerHeight*.85-r.top)/(r.height+innerHeight*.35)));const n=Math.round(p*spans.length);spans.forEach((s,i)=>s.classList.toggle('on',i<n));};
    addEventListener('scroll',update,{passive:true});update();
  });
  // Numbers count up once.
  once(document.querySelectorAll('[data-count]'),el=>{
    const raw=el.textContent,m=raw.match(/^([\d.,]+)(.*)$/);if(!m)return;
    const sep=m[1].includes('.')?'.':m[1].includes(',')?',':'';const target=Number(m[1].replace(/[.,]/g,''));const start=performance.now();
    const fmt=v=>sep?String(v).replace(/\B(?=(\d{3})+(?!\d))/g,sep):String(v);
    const step=now=>{const t=Math.min(1,(now-start)/1100),e=1-Math.pow(1-t,3);el.textContent=fmt(Math.round(target*e))+m[2];if(t<1)requestAnimationFrame(step);};
    requestAnimationFrame(step);
  },{threshold:.6});
  // The API response types itself out.
  once(document.querySelectorAll('[data-type]'),el=>{
    const html=el.innerHTML,tokens=html.match(/<[^>]+>|&[a-z#0-9]+;|[\s\S]/g);let i=0,out='';
    el.innerHTML='';
    const step=()=>{for(let k=0;k<3&&i<tokens.length;k++){do{out+=tokens[i++];}while(i<tokens.length&&tokens[i-1].startsWith('<'));}el.innerHTML=out+'<i class="caret"></i>';if(i<tokens.length)setTimeout(step,14);else el.innerHTML=out;};
    step();
  },{threshold:.2});
})();
