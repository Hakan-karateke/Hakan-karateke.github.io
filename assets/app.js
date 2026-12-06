(() => {
  const page=document.documentElement;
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
  const sections=[...document.querySelectorAll('main > section[id]')];
  if(!nav||!sections.length||!('IntersectionObserver' in window))return;
  const links=[...nav.querySelectorAll('a')];
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(!entry.isIntersecting)return;
    links.forEach(a=>a.classList.toggle('is-current',a.hash==='#'+entry.target.id));
  }),{rootMargin:'-45% 0px -50% 0px'});
  sections.forEach(s=>observer.observe(s));
})();
