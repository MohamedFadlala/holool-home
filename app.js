(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const root = document.documentElement;
  const page = document.body.dataset.page;
  const englishPage = root.lang === 'en';
  const params = new URLSearchParams(location.search);
  const lang = () => root.lang;
  const tr = (ar,en) => lang() === 'en' ? en : ar;
  const wa = text => 'https://wa.me/249123212060?text=' + encodeURIComponent(text);
  const activeSector = () => $('[data-filter][aria-pressed=true]');
  const baseURL=new URL('.',document.currentScript.src);
  const campaign={};
  for(const key of ['utm_source','utm_medium','utm_campaign']){
    const value=params.get(key);
    if(value && /^[a-z0-9_-]{1,60}$/i.test(value)) campaign[key]=value;
  }
  try {
    if(Object.keys(campaign).length) sessionStorage.setItem('holool-campaign',JSON.stringify(campaign));
    else Object.assign(campaign,JSON.parse(sessionStorage.getItem('holool-campaign') || '{}'));
  } catch {}
  function event(name,source,product) {
    if (!window.clarity) return;
    for (const [key,value] of Object.entries({...campaign,page,language:lang(),position:source,product:product || page,sector:activeSector()?.dataset.filter || 'none'}))
      window.clarity('set',key,value);
    window.clarity('event',name);
    window.clarity('event',[name,page,source,lang()].join('_'));
  }
  const menu = $('#navToggle'), nav = $('#siteNav'), quick = $('.quick');
  const menuLabel = document.createElement('span');
  menuLabel.className = 'menu-label';
  menuLabel.textContent = tr('القائمة', 'Menu');
  menu.append(menuLabel);

  const homeLink = document.createElement('a');
  homeLink.href = new URL(englishPage ? 'en/index.html' : 'index.html', baseURL).href;
  homeLink.className = 'mobile-nav-home';
  homeLink.textContent = tr('الرئيسية', 'Home');
  nav.prepend(homeLink);

  const mobileProducts = document.createElement('div');
  mobileProducts.className = 'mobile-nav-products';
  const productsTitle = document.createElement('p');
  productsTitle.textContent = tr('أنظمة حسب النشاط', 'Systems by business');
  mobileProducts.append(productsTitle);
  quick.querySelectorAll('a').forEach(link => {
    if (link.href === nav.querySelector('a[href]').href) return;
    const shortcut = link.cloneNode(true);
    shortcut.href = link.href;
    mobileProducts.append(shortcut);
  });
  quick.after(mobileProducts);

  const contactLink = document.createElement('a');
  contactLink.className = 'mobile-nav-contact';
  contactLink.href = '#contact';
  contactLink.textContent = tr('تواصل معنا', 'Contact us');
  nav.append(contactLink);

  const pagePath = path => path.replace(/index\.html$/, '');
  nav.querySelectorAll('a').forEach(link => {
    if (pagePath(new URL(link.href).pathname) === pagePath(location.pathname) && !link.href.includes('#'))
      link.setAttribute('aria-current', 'page');
  });

  const backdrop = document.createElement('div');
  backdrop.className = 'nav-backdrop';
  backdrop.hidden = true;
  document.body.append(backdrop);
  backdrop.addEventListener('click', () => toggle(false));
  function toggle(open) {
    nav.classList.toggle('open', open);
    backdrop.hidden = !open;
    menu.classList.toggle('open', open);
    menuLabel.textContent = open ? tr('إغلاق', 'Close') : tr('القائمة', 'Menu');
    menu.setAttribute('aria-expanded', String(open));
    if (open) nav.querySelector('a').focus();
    else quick.open = false;
  }
  menu.onclick = () => toggle(!nav.classList.contains('open'));
  window.addEventListener('resize', () => { if (innerWidth > 940) toggle(false); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (quick.open) {quick.open = false; quick.querySelector('summary').focus();}
    else if (nav.classList.contains('open')) {toggle(false);menu.focus();}
  });
  document.addEventListener('focusin', e => {
    if (!nav.contains(e.target) && !menu.contains(e.target)) toggle(false);
  });
  document.addEventListener('click', e => {
    if (!menu.contains(e.target) && (!nav.contains(e.target) || e.target.closest('a'))) toggle(false);
    if (!quick.contains(e.target)) quick.open=false;
    const a=e.target.closest('a,button');
    if (!a || a.type === 'submit') return;
    const name=a.dataset.event || (a.href?.startsWith('tel:') ? 'call' :
      a.href?.startsWith('https://wa.me/') ? 'whatsapp' :
      a.matches('[id^=download],[data-download-gym],[data-download-lms]') ? 'download' : '');
    if (name) event(name+'_click',a.dataset.position || 'body',a.dataset.item ||
      a.closest('.system')?.querySelector('.product-info').pathname.split('/').at(-2));
  },true);

  const filters = all('[data-filter]');
  const headerLink = $('.float-chat');
  function applySector(key) {
    if (!filters.length) return;
    if (!filters.some(b=>b.dataset.filter===key)) key='all';
    filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===key)));
    all('[data-group]').forEach(card=>{
      card.hidden = key==='all' ? card.hasAttribute('data-extra') : card.dataset.group!==key;
    });
    all('.product-info,.all-products').forEach(link=>{
      const url=new URL(link.href);
      if(key==='all') url.searchParams.delete('sector');
      else url.searchParams.set('sector',key);
      link.href=url.href;
    });
    if (key!=='all') {
      const name=activeSector().querySelector('[lang='+lang()+']').textContent;
      headerLink.href=wa(tr('السلام عليكم، أود معرفة الأسعار وحجز عرض لأنظمة قطاع '+name,'Hello, I would like pricing and a demo for your '+name+' solutions.'));
    } else headerLink.href=headerLink.dataset[lang()];
  }
  filters.forEach(button=>button.onclick=()=>{
    const key=button.dataset.filter;
    const url=new URL(location.href);
    if(key==='all') url.searchParams.delete('sector');
    else url.searchParams.set('sector',key);
    history.replaceState(null,'',url);
    applySector(key);
    event('filter_'+key,'catalog');
  });
  const back=$('.product-back');
  if (back && params.has('sector')) {
    const url=new URL(back.href);
    url.searchParams.set('sector',params.get('sector'));
    back.href=url.href;
  }
  function language(code) {
    root.lang=code==='en'?'en':'ar';
    root.dir=tr('rtl','ltr');
    document.title=document.body.dataset[lang()+'Title'];
    $('meta[name=description]').content=document.body.dataset[lang()+'Desc'];
    all('a[data-en]').forEach(a=>{
      a.dataset.ar ||= a.getAttribute('href');
      a.href=a.dataset[lang()];
    });
    all('img[data-alt-en]').forEach(img=>{
      img.dataset.altAr ||= img.alt;
      img.alt=tr(img.dataset.altAr,img.dataset.altEn);
    });
    all('option[data-en]').forEach(o=>o.textContent=o.dataset[lang()]);
    all('a[href]').forEach(a=>{
      if (a.getAttribute('href').startsWith('#') || a.origin!==location.origin || !a.pathname.endsWith('/index.html')) return;
      const u=new URL(a.href);
      if(u.href.startsWith(baseURL.href)) {
        const relative=u.pathname.slice(baseURL.pathname.length).replace(/^en\//,'');
        u.pathname=baseURL.pathname+tr('','en/')+relative;
      }
      u.searchParams.set('lang',lang());
      a.href=u.href;
    });
    applySector(new URLSearchParams(location.search).get('sector'));
    try {localStorage.setItem('holool-language',lang());} catch {}
  }
  let preferred=params.get('lang');
  if (!preferred && !englishPage) try {preferred=localStorage.getItem('holool-language');} catch {}
  language(preferred || root.lang);
  $('#language').onclick=()=>{
    language(tr('en','ar'));
    const url=new URL(location.href);
    url.searchParams.set('lang',lang());
    try {history.replaceState(null,'',url);} catch {}
    draw();
    showTicket();
  };

  let connected=true, quantity=1, queued=0, receipt=0, lastAmount=0, synced=0;
  const money=n=>tr(n.toLocaleString('ar-EG')+' ج.س','SDG '+n.toLocaleString('en-US'));
  function draw(){
    if (!$('#demo')) return;
    $('#demo').classList.toggle('disconnected',!connected);
    $('#connection').textContent=connected ? tr('متصل','Online') : tr('بدون إنترنت','Offline');
    $('#switchNet').textContent=connected ? tr('افصل الإنترنت','Disconnect') : tr('أعد الاتصال','Reconnect');
    $('#qty').textContent=quantity;
    $('#minus').disabled=quantity===1;
    $('#plus').disabled=quantity===99;
    $('#sell').textContent=tr('إتمام البيع · ','Complete sale · ')+money(quantity*1000);
    $('#receipt').textContent=receipt ? tr('إيصال رقم ','Receipt #')+receipt+' · '+money(lastAmount)+' · '+
      (queued ? tr('حُفظ محلياً','Saved locally') : tr('تمت المزامنة','Synced')) :
      (connected ? tr('افصل الإنترنت هنا ثم جرّب البيع. لن يتأثر اتصال جهازك.','Disconnect here and try a sale. Your device stays online.') : tr('أتمّ البيع لحفظ الإيصال على الجهاز التجريبي.','Complete a sale to save a receipt in this demo.'));
    $('#pending').textContent= synced ? tr('إيصالات تمت مزامنتها: ','Receipts synced: ')+synced :
      tr('بانتظار المزامنة: ','Waiting to sync: ')+queued;
  }
  if ($('#demo')) {
    $('#switchNet').onclick=()=>{
      connected=!connected;
      synced=connected?queued:0;
      if (connected) queued=0;
      event(synced?'demo_synced':connected?'demo_online':'demo_offline','simulation');
      draw();
    };
    $('#minus').onclick=()=>{quantity--;draw();};
    $('#plus').onclick=()=>{quantity++;draw();};
    $('#sell').onclick=()=>{
      receipt++;lastAmount=quantity*1000;quantity=1;synced=0;
      if (!connected) queued++;
      event(connected?'sale_simulated':'offline_sale_simulated','simulation');
      draw();
    };
    $('#reset').onclick=()=>{connected=true;quantity=1;queued=receipt=lastAmount=synced=0;draw();};
    draw();
  }
  let stage=0;
  function showTicket(){
    if(!$('#ticket'))return;
    const steps=all('#ticket li');
    steps.forEach((item,i)=>{
      item.hidden=i!==stage;
      if(i===stage) item.setAttribute('aria-current','step');
      else item.removeAttribute('aria-current');
    });
    $('#advance').textContent=stage===2?tr('طلب جديد','New order'):stage===1?tr('الطلب جاهز','Mark ready'):tr('أرسل إلى المطبخ','Send to kitchen');
  }
  if($('#ticket')){
    $('#advance').onclick=()=>{stage=(stage+1)%3; showTicket();};
    showTicket();
  }
  const form=$('#configure');
  if(form){
    if(location.hash==='#bundle') $('#bundle').open=true;
    form.onsubmit=e=>{
      e.preventDefault();
      const lines=[tr('السلام عليكم، أريد عرض سعر لتجهيز نقاط البيع. الكميات الإجمالية:','Hello, please quote for this POS setup. Total quantities:')];
      for(const el of form.elements){
        if(!el.name) continue;
        const label=el.closest('label').querySelector('[lang='+lang()+']').textContent;
        const value=el.type==='checkbox' ? (el.checked?tr('نعم','Yes'):tr('لا','No')) : el.value;
        lines.push(label+': '+value);
      }
      event('package_click','builder');
      location.assign(wa(lines.join('\n')));
    };
  }
  all('.open-project').forEach(button=>button.onclick=()=>{
    const dialog=document.createElement('dialog');
    const name=tr(button.dataset.arName,button.dataset.enName);
    dialog.setAttribute('aria-label',name);
    const close=document.createElement('button');
    close.textContent='×';close.setAttribute('aria-label',tr('إغلاق','Close'));
    const title=document.createElement('strong');
    title.textContent=name;
    const action=document.createElement('a');
    action.className='btn';action.dataset.position='gallery';action.dataset.event='project';
    action.dataset.item=button.querySelector('img').src.split('/').pop().split('.')[0];
    action.href=wa(tr('السلام عليكم، شاهدت '+name+' وأريد عرض سعر لتجهيز مشابه.','Hello, I saw '+name+' and would like a similar setup.'));
    action.textContent=tr('اطلب تجهيزاً مشابهاً عبر واتساب','Ask on WhatsApp about a similar setup');
    const art=button.querySelector('.art').cloneNode(true);
    const img=art.querySelector('img');
    // Keep legacy contact strips out of the enlarged view at every source ratio.
    function fit() {
      if(!img.naturalWidth) return;
      const ratio=img.naturalWidth/(img.naturalHeight*.72);
      art.style.setProperty('--ratio',ratio);
      art.style.maxWidth=(ratio*60)+'vh';
      art.style.marginInline='auto';
    }
    img.onload=fit;
    fit();
    dialog.append(close,title,art,action);
    dialog.onclick=e=>{if(e.target===close || e.target===dialog)dialog.close();};
    dialog.onclose=()=>dialog.remove();
    document.body.append(dialog);dialog.showModal();
  });
  all('video').forEach(video=>{
    video.onplay=()=>{all('video').forEach(v=>{if(v!==video)v.pause();});event('video_play',video.id?'full':'short');};
    video.closest('details')?.addEventListener('toggle',e=>{if(!e.target.open)video.pause();});
  });
  if(page==='home'){
    const slug=location.hash.slice(1);
    const dest=all('.product-info').find(a=>a.pathname.endsWith('/'+slug+'/index.html'));
    if(dest) location.replace(dest.href);
    if(slug==='about-us')location.replace($('nav a[href*="about/"]').href);
  }
  if(location.protocol==='https:' && location.hostname==='holoolsoftware.com' && !window.clarity){
    window.clarity=function(){(window.clarity.q ||= []).push(arguments);};
    const script=document.createElement('script');
    script.src='https://www.clarity.ms/tag/y0xp1u4uie';
    document.head.append(script);
  }
})();
