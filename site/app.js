
/* MAEEN | MLS HUB - v2 app.js */
(() => {
  'use strict';
  const DATA = window.SITE_DATA;
  const CFG = window.SITE_CONFIG || {};
  const QB = window.QUESTION_BANK || {batches:{}};
  const $ = (s, el=document) => el.querySelector(s);
  const $$ = (s, el=document) => Array.from(el.querySelectorAll(s));
  const app = $('#app');
  const SITE_NAME = (CFG.brand && CFG.brand.name) || 'MAEEN | MLS HUB';

  // ---------- helpers ----------
  const esc = (s='') => String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  const num = (n) => new Intl.NumberFormat('ar-EG').format(n);
  const bytes = (b) => {
    if (!b || b < 1024) return (b||0) + ' B';
    const u = ['KB','MB','GB']; let i=-1; let v=b;
    do { v/=1024; i++; } while (v>=1024 && i<u.length-1);
    return v.toFixed(v>=10||i===0?0:1) + ' ' + u[i];
  };
  const encodePath = (p='') => p.split('/').map(seg => encodeURIComponent(seg)).join('/');
  function driveIdFor(itemPath){
    try{
      const m = window.DRIVE_MAP;
      if(!m) return '';
      const p = String(itemPath||'').replace(/^\/+/, '');
      if(m[p]) return m[p];
      // normalized lookup
      const keys = Object.keys(m);
      for(let i=0;i<keys.length;i++){ if(keys[i] === p) return m[keys[i]]; }
      // fallback by basename within same top folder
      const base = p.split('/').pop();
      const top = p.split('/')[0];
      for(let i=0;i<keys.length;i++){
        const k = keys[i];
        if(k.split('/').pop() === base && k.split('/')[0] === top) return m[k];
      }
      return '';
    }catch(e){ return ''; }
  }
  function driveDownloadUrl(itemPath){
    const id = driveIdFor(itemPath);
    return id ? ('https://drive.google.com/uc?export=download&id=' + encodeURIComponent(id)) : '';
  }
  function drivePreviewUrl(itemPath){
    const id = driveIdFor(itemPath);
    // Preview opens the single file (not the whole folder). For direct download we use uc?export=download.
    return id ? ('https://drive.google.com/file/d/' + encodeURIComponent(id) + '/preview') : '';
  }
  const fileUrl = (itemPath) => {
    // Per-file direct download (Google Drive) when mapped; local fallback when running on-device.
    const dl = driveDownloadUrl(itemPath);
    if(dl) return dl;
    const base = (CFG.contentBase || '../MLS Batch 31/').replace(/\\/g,'/');
    const b = base.endsWith('/') ? base : base + '/';
    return b + encodePath(itemPath);
  };
  const fileOpenUrl = (itemPath) => {
    return drivePreviewUrl(itemPath) || fileUrl(itemPath);
  };
  function setActiveNav(path=''){
    const p = String(path).replace(/^\/+|\/+$/g,'');
    let key = 'home';
    if (p.startsWith('semester/semester-1')) key = 'semester-1';
    else if (p.startsWith('semester/semester-2')) key = 'semester-2';
    else if (p.startsWith('qbank')) key = 'qbank';
    else if (p.startsWith('study-smart')) key = 'study-smart';
    else if (p.startsWith('lab-life')) key = 'lab-life';
    else if (p.startsWith('awareness')) key = 'awareness';
    else if (p.startsWith('about')) key = 'about';
    else if (p.startsWith('profile')) key = 'profile';
    $$('[data-route]').forEach(el => {
      const active = el.getAttribute('data-route') === key;
      el.classList.toggle('active', active);
      if (active) el.setAttribute('aria-current','page');
      else el.removeAttribute('aria-current');
    });
  }
  function toast(message='', ms=3200){
    if(!message) return;
    let box = $('#toastBox');
    if(!box){
      box = document.createElement('div');
      box.id = 'toastBox';
      box.className = 'toast-box';
      box.setAttribute('role','status');
      box.setAttribute('aria-live','polite');
      document.body.appendChild(box);
    }
    box.textContent = String(message);
    box.classList.add('show');
    const id = Number(box.dataset.timer||0);
    if(id) clearTimeout(id);
    box.dataset.timer = String(setTimeout(()=>{ box.classList.remove('show'); box.textContent=''; }, ms));
  }
  const iconFor = (kind) => {
    const k = (kind||'').toLowerCase();
    if (k==='pdf') return 'pdf';
    if (k==='pptx' || k==='ppt') return 'ppt';
    if (k==='docx' || k==='doc') return 'doc';
    if (k==='video') return 'video';
    if (k==='audio') return 'audio';
    if (k==='image') return 'image';
    return 'file';
  };
  const kindLabel = (kind) => ({PDF:'PDF',PPTX:'PPTX',PPT:'PPT',DOCX:'DOCX',DOC:'DOC',Video:'فيديو',Audio:'صوت',Image:'صورة'}[kind] || kind || 'ملف');
  const groupIcon = (g='') => {
    const gl=g.toLowerCase();
    if (g.includes('لاب') || gl.includes('lab')) return 'flask';
    if (g.includes('فيديوهات') || gl.includes('video')) return 'play';
    if (g.includes('محاضرات')) return 'book';
    return 'extra';
  };
  const cleanName = (name='') => name.replace(/\s+/g,' ').trim();
  const ytThumb = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  // ---------- SVG icons ----------
  const svg = {
    book:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5z"/><path d="M8 7h8"/></svg>`,
    flask:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M9 3h6M10 3v5l-4.5 7.8A3 3 0 0 0 8.1 20h7.8a3 3 0 0 0 2.6-4.2L14 8V3"/><path d="M8 14h8"/></svg>`,
    play:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="8.5"/><path d="M10 9l5 3-5 3z" fill="currentColor" stroke="none"/></svg>`,
    extra:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>`,
    dl:`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3v12m0 0 4-4m-4 4-4-4" stroke-linecap="round"/><path d="M5 19h14" stroke-linecap="round"/></svg>`,
    eye:`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.7"/></svg>`,
    arrow:`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h14m-7-5 5 5-5 5" stroke-linecap="round"/></svg>`,
    back:`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M19 12H5m7-5-5 5 5 5" stroke-linecap="round"/></svg>`,
    search:`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5" stroke-linecap="round"/></svg>`,
    pdf:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z"/><path d="M14 2v5h5"/><path d="M8 15h2.2a1.3 1.3 0 0 0 0-2.6H8V17m5-4.6h2m-2 2h1.5M13 17v-4.6m4 0h1.2a1 1 0 0 1 0 2H17V17" stroke-linecap="round"/></svg>`,
    ppt:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z"/><path d="M14 2v5h5"/><path d="M8 17v-4.5h2a1.5 1.5 0 0 1 0 3H8" stroke-linecap="round"/></svg>`,
    doc:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z"/><path d="M14 2v5h5"/><path d="M8 13h8M8 17h6" stroke-linecap="round"/></svg>`,
    video:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="14" height="14" rx="2.5"/><path d="M17 9l4-2v10l-4-2z"/><path d="M9 9l4 3-4 3z" fill="currentColor" stroke="none"/></svg>`,
    audio:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 9v6m4-8v10m4-12v14m4-10v6m4-4v2" stroke-linecap="round"/></svg>`,
    image:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="9" r="1.3"/><path d="M21 16l-5-5-9 9"/></svg>`,
    file:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z"/><path d="M14 2v5h5"/></svg>`,
    check:`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m5 12 4 4 10-9" stroke-linecap="round"/></svg>`,
    link:`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.7 1.7"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.7-1.7"/></svg>`,
    share:`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 16V3m0 0 4 4m-4-4-4 4" stroke-linecap="round"/><path d="M5 19h14" stroke-linecap="round"/></svg>`,
  };

  const subjectIcons = {
    anatomy:`<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 4c-2 0-3.5 1.5-3.5 3.2 0 1 .4 1.8 1 2.3-1.5.7-2.5 2.2-2.5 4 0 1.6.8 3 2 3.8V21M12 4c2 0 3.5 1.5 3.5 3.2 0 1-.4 1.8-1 2.3 1.5.7 2.5 2.2 2.5 4 0 1.6-.8 3-2 3.8V21M12 4v17"/><path d="M9 9h6M9 13h6M9 17h6"/></svg>`,
    biochem:`<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="2.5"/><circle cx="16" cy="8" r="2.5"/><circle cx="12" cy="16" r="2.5"/><path d="M10 9.5l1 3M14 9.5l-1 3M10.5 8h3"/></svg>`,
    biology:`<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3c-4.5 0-7 3.5-7 7 0 5 4 9 7 11 3-2 7-6 7-11 0-3.5-2.5-7-7-7z"/><path d="M12 7v10M8 11h8"/></svg>`,
    computer:`<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>`,
    english:`<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 5h8a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4z"/><path d="M20 5h-8a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h8z"/></svg>`,
    chemistry:`<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 3h6M10 3v4l-4.6 8A3 3 0 0 0 8 19h8a3 3 0 0 0 2.6-4L14 7V3"/><path d="M8.5 13h7"/></svg>`,
    mls:`<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/></svg>`,
    physiology:`<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20 12h-3l-2 5-4-10-2 5H4"/></svg>`,
    history:`<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 19h16M6 17V7l6-3 6 3v10"/><path d="M9 17v-6h6v6"/></svg>`,
    safety:`<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3 20 6v5c0 5.5-3.5 8.5-8 10-4.5-1.5-8-4.5-8-10V6z"/><path d="m9 12 2 2 4-5" stroke-linecap="round"/></svg>`,
    stats:`<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 20h16M7 16V9m5 7V5m5 11v-7" stroke-linecap="round"/></svg>`,
    histology:`<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/></svg>`,
    default:`<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z"/></svg>`,
  };
  const sIcon = (key) => subjectIcons[key] || subjectIcons.default;

  // subject images (Unsplash, stable, educational/medical)
  const subjectImages = {
    anatomy:'https://images.unsplash.com/photo-1530213786676-41ad9f7736f6?auto=format&fit=crop&w=1200&q=75',
    physiology:'https://images.unsplash.com/photo-1559757175-5700dde675bc?auto=format&fit=crop&w=1200&q=75',
    histology:'https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&w=1200&q=75',
    biochemistry:'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=1200&q=75',
    biology:'https://images.unsplash.com/photo-1530026405186-ed1f139313f8?auto=format&fit=crop&w=1200&q=75',
    'general chemistry':'https://images.unsplash.com/photo-1603126857599-f6e157fa2fe6?auto=format&fit=crop&w=1200&q=75',
    'introduction to mls':'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1200&q=75',
    'lab safety':'https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&w=1200&q=75',
    biostatistics:'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=75',
    english:'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1200&q=75',
    computer:'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1200&q=75',
    'ust hystory':'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1200&q=75',
  };
  const subjectImage = (sub) => subjectImages[sub.key] || subjectImages[sub.icon] || CFG.heroImage || subjectImages['introduction to mls'];

  // ---------- Analytics (GA4, optional) ----------
  const ANALYTICS_ID = ((CFG.analytics && CFG.analytics.measurementId) || '').trim();
  const analyticsEnabled = !!(CFG.analytics && CFG.analytics.enabled !== false && /^G-[A-Z0-9]+$/i.test(ANALYTICS_ID));
  function initAnalytics(){
    if(!analyticsEnabled) return;
    if(window.__maeenGAInit) return;
    window.__maeenGAInit = true;
    const s=document.createElement('script');
    s.async=true; s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(ANALYTICS_ID);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    function gtag(){ window.dataLayer.push(arguments); }
    window.gtag = window.gtag || gtag;
    window.gtag('js', new Date());
    window.gtag('config', ANALYTICS_ID, { anonymize_ip: true, send_page_view: false });
    // One-time, non-PII traffic source event. GA4 also reads UTMs from config automatically.
    try{
      const hashQuery = location.hash.includes('?') ? '?' + location.hash.split('?')[1] : '';
      const p = new URLSearchParams((location.search || '') + hashQuery);
      let source = p.get('utm_source') || p.get('source') || '';
      const medium = p.get('utm_medium') || '';
      const campaign = p.get('utm_campaign') || '';
      if(!source && document.referrer){
        try{ source = new URL(document.referrer).hostname; }catch(e){ source = ''; }
      }
      const key = 'maeen_traffic_tracked_v1';
      if(source && !sessionStorage.getItem(key)){
        window.gtag('event','traffic_source',{
          source:String(source).slice(0,80),
          medium:String(medium||'(none)').slice(0,40),
          campaign:String(campaign||'(not set)').slice(0,80)
        });
        sessionStorage.setItem(key,'1');
      }
    }catch(e){}
  }
  function trackEvent(name, params={}){
    try{
      if(!analyticsEnabled || typeof window.gtag !== 'function') return;
      // never send PII/profile data
      const safe = {...params};
      delete safe.name; delete safe.studentName; delete safe.universityName; delete safe.profile;
      window.gtag('event', name, safe);
    }catch(e){}
  }
  function trackPage(path, title){
    trackEvent('page_view', {page_path:path, page_title:title||document.title, page_location:location.href});
  }

  // ---------- Student Profile (local only) ----------
  const PROFILE_KEY = 'maeen_profile_v1';
  const INTRO_KEY = 'maeen_intro_seen_v1';
  function loadProfile(){
    try{ const v=JSON.parse(localStorage.getItem(PROFILE_KEY)||'null'); return v && typeof v==='object' ? v : null; }catch(e){ return null; }
  }
  function saveProfile(p){
    try{ localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); }catch(e){}
  }
  function clearProfile(){
    try{ localStorage.removeItem(PROFILE_KEY); }catch(e){}
  }
  function profileDisplayName(){
    const p=loadProfile();
    return (p && p.name && p.name.trim()) ? p.name.trim() : '';
  }
  function profileIsCompleteEnough(p){
    if(!p) return false;
    return !!(p.name || p.university || p.level || p.semester || p.program);
  }
  function showProfileModal(mode='onboarding'){
    const modal = $('#profileModal');
    if(!modal) return;
    const p = loadProfile() || {};
    $('#pfName').value = p.name || '';
    $('#pfUniversity').value = p.university || '';
    $('#pfUniversityOther').value = p.universityOther || '';
    $('#pfLevel').value = p.level || '';
    $('#pfSemester').value = p.semester || '';
    $('#pfProgram').value = p.program || '';
    $('#pfOtherUniWrap').style.display = ($('#pfUniversity').value === 'other') ? 'flex' : 'none';
    $('#profileTitle').textContent = mode==='edit' ? 'ملف الطالب' : 'أهلاً بيك في مَعين!';
    $('#profileSubtitle').textContent = mode==='edit' ? 'يمكنك تعديل معلوماتك أو مسحها. البيانات محفوظة على جهازك فقط.' : 'خلينا نتعرف عليك ونجهز ليك رحلتك التعليمية.';
    $('#profileEditActions').style.display = mode==='edit' ? 'flex' : 'none';
    modal.classList.add('show');
    modal.setAttribute('aria-hidden','false');
    document.body.style.overflow='hidden';
  }
  function closeProfileModal(){
    const modal = $('#profileModal');
    if(!modal) return;
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden','true');
    document.body.style.overflow='';
  }
  function syncProfileUI(){
    const name = profileDisplayName();
    const pill = $('#profilePillText');
    if(pill) pill.textContent = name ? name : 'ملفي';
    const greet = $('#homeGreetingName');
    if(greet) greet.textContent = name ? `مرحباً ${name}` : 'مرحباً بك';
    const greetSub = $('#homeGreetingSub');
    if(greetSub) greetSub.textContent = name ? 'رحلتك في عالم علوم المختبرات الطبية تبدأ من هنا.' : 'منصتك التعليمية لعلوم المختبرات الطبية — مرتبة وواضحة ومبنية لك.';
  }

  // ---------- Medical Term of the Day (local, no API) ----------
  const MED_TERMS = [
    {en:'Hemoglobin',pron:'HEE-moh-gloh-bin',ar:'الهيموغلوبين',def:'بروتين في خلايا الدم الحمراء ينقل الأكسجين من الرئتين إلى أنسجة الجسم ويعيد ثاني أكسيد الكربون.',ex:'A low hemoglobin level may indicate anemia.'},
    {en:'Plasma',pron:'PLAZ-ma',ar:'البلازما',def:'الجزء السائل من الدم الذي يحمل الخلايا والمواد الغذائية والهرمونات والفضلات.',ex:'Plasma makes up about 55% of blood volume.'},
    {en:'Enzyme',pron:'EN-zime',ar:'إنزيم',def:'بروتين يسرّع التفاعلات الكيميائية الحيوية داخل الجسم دون أن يُستهلك.',ex:'Amylase is an enzyme that helps digest carbohydrates.'},
    {en:'Antibody',pron:'AN-ti-body',ar:'جسم مضاد',def:'بروتين مناعي ينتجه الجهاز المناعي للتعرف على الأجسام الغريبة ومهاجمتها.',ex:'The antibody binds to a specific antigen.'},
    {en:'Culture',pron:'KUL-chur',ar:'مزرعة ميكروبية',def:'طريقة مخبرية لتنمية الميكروبات في وسط مناسب للتعرف عليها ودراستها.',ex:'A blood culture can help detect infection.'},
    {en:'Specimen',pron:'SPES-i-men',ar:'عينة',def:'كمية من مادة حيوية (دم، بول، أنسجة...) تُجمع لتحليلها مخبرياً.',ex:'Label the specimen clearly before sending it to the lab.'},
    {en:'Centrifuge',pron:'SEN-tri-fyooj',ar:'جهاز الطرد المركزي',def:'جهاز يفصل مكونات العينة بالدوران السريع حسب الكثافة.',ex:'Place the tubes in the centrifuge before separating serum.'},
    {en:'Reagent',pron:'ree-AY-jent',ar:'كاشف',def:'مادة تُضاف إلى عينة لإحداث تفاعل يساعد على الكشف أو القياس.',ex:'Add the reagent according to the test protocol.'},
    {en:'Titration',pron:'ty-TRAY-shun',ar:'المعايرة',def:'طريقة كيميائية لتحديد تركيز مادة باستخدام محلول معلوم التركيز.',ex:'Titration is commonly used in analytical chemistry.'},
    {en:'Histology',pron:'his-TOL-oh-jee',ar:'علم الأنسجة',def:'فرع يدرس بنية الأنسجة الحيوية تحت المجهر.',ex:'Histology helps identify normal and abnormal tissue structures.'},
    {en:'Hematology',pron:'hee-ma-TOL-oh-jee',ar:'علم الدم',def:'فرع طبي يدرس الدم وأمراضه ومكوناته.',ex:'Hematology tests include CBC and blood smear examination.'},
    {en:'Pathogen',pron:'PATH-oh-jen',ar:'مُمْرِض',def:'كائن دقيق (بكتيريا/فيروس/فطر/طفيلي) يسبب المرض.',ex:'Hand hygiene reduces the spread of pathogens.'},
    {en:'Sterilization',pron:'ster-ih-li-ZAY-shun',ar:'التعقيم',def:'عملية إزالة أو قتل جميع أشكال الميكروبات بما فيها الأبواغ.',ex:'Sterilization of instruments is essential before surgery.'},
    {en:'Micropipette',pron:'MY-kroh-pi-pet',ar:'ماصة دقيقة',def:'أداة مخبرية دقيقة لنقل أحجام صغيرة جداً من السوائل.',ex:'Use a micropipette to measure 100 microliters accurately.'},
    {en:'Electrolyte',pron:'eh-LEK-troh-lite',ar:'إلكتروليت/كهارل',def:'أيونات في الجسم مثل الصوديوم والبوتاسيوم ضرورية لوظائف الأعصاب والعضلات.',ex:'Electrolyte imbalance can affect heart rhythm.'}
  ];
  function termOfDay(){
    const now = new Date();
    const start = new Date(now.getFullYear(),0,0);
    const day = Math.floor((now - start) / 86400000);
    return MED_TERMS[day % MED_TERMS.length];
  }

  const getSemester = (id) => DATA.semesters.find(s => s.id === id);
  const getSubject = (semId, slug) => {
    const sem = getSemester(semId);
    if (!sem) return {sem:null, sub:null};
    const sub = sem.subjects.find(x => x.slug === slug);
    return {sem, sub};
  };
  const allSubjects = () => DATA.semesters.flatMap(sem => sem.subjects.map(sub => ({...sub, semId:sem.id, semAr:sem.ar, semEn:sem.en})));
  const allItems = () => allSubjects().flatMap(sub => (sub.items||[]).map(it => ({...it, subject:sub})));
  const subjectBySlug = (slug) => allSubjects().find(s => s.slug === slug);
  const totalMaterials = () => DATA.stats.materials || allSubjects().reduce((a,s)=>a+(s.count||0),0);

  // ---------- question bank helpers ----------
  function getBatchesForSubject(slug){
    const out=[];
    const batches = QB.batches || {};
    Object.keys(batches).forEach(k => {
      const b=batches[k];
      if (b && b.meta && b.meta.subject === slug) out.push({key:k, ...b});
    });
    // sort by sheetLabel
    out.sort((a,b)=> (a.meta.sheetLabel||'').localeCompare(b.meta.sheetLabel||'', 'en'));
    return out;
  }
  function getBatch(key){ return (QB.batches||{})[key] || null; }
  function findBatchKey(slug, sheet){
    const s = String(sheet||'').trim();
    const batches = QB.batches || {};
    return Object.keys(batches).find(k => {
      const m = batches[k].meta || {};
      return m.subject === slug && (m.sheet === s || k.endsWith('::' + s));
    }) || '';
  }
  function qbankStats(){
    const batches = Object.values(QB.batches||{});
    let questions=0;
    const sheets = batches.length;
    const subjects = new Set();
    batches.forEach(b=>{ questions += (b.questions||[]).length; if(b.meta&&b.meta.subject) subjects.add(b.meta.subject); });
    // also count total sheets across all subjects for transparency
    let totalSheets=0;
    allSubjects().forEach(s => (s.items||[]).forEach(it => { if((it.kind||'').toUpperCase().match(/PDF|PPT|PPTX|DOC|DOCX/)) totalSheets++; }));
    return {questions, sheets, subjects: subjects.size, totalSheets, targetPerSheet:50};
  }
  function qKey(batchKey){ return 'maeen_q_'+batchKey; }
  function loadQState(batchKey){
    try{ return JSON.parse(localStorage.getItem(qKey(batchKey))||'null'); }catch(e){ return null; }
  }
  function saveQState(batchKey, state){
    try{ localStorage.setItem(qKey(batchKey), JSON.stringify(state)); }catch(e){}
  }
  function clearQState(batchKey){ try{ localStorage.removeItem(qKey(batchKey)); }catch(e){} }

  // ---------- UI blocks ----------
  function telegramBanner() {
    const link = (CFG.links && CFG.links.telegramChannel) ? CFG.links.telegramChannel : '';
    const hasLink = link && link.trim().length > 5;
    return `
    <section class="section reveal">
      <div class="telegram-banner">
        <div class="tg-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="34" height="34" fill="currentColor"><path d="M21.8 4.6 2.9 11.9c-1.3.5-1.3 1.2-.2 1.6l4.8 1.5 1.9 5.8c.2.6.1.8.8.8.5 0 .8-.2 1.1-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.4-1.4zM9.3 14.7l9.8-6.2c.5-.3.9-.1.6.2l-8.1 7.3-.3 3.4-2-4.7z"/></svg>
        </div>
        <div class="tg-copy">
          <div class="eyebrow" style="margin-bottom:6px;color:#DCC48B">قناة التليجرام</div>
          <h2>تابع قناة الشيتات على Telegram</h2>
          <p>تنبيهات عند إضافة شيتات جديدة، وملفات مرتبة حسب السمستر والمادة، لتصل إلى ما تحتاجه بسرعة.</p>
          ${!hasLink ? `<p class="config-hint">أضف رابط القناة في ملف <code>config.js</code> داخل <code>links.telegramChannel</code>.</p>` : ''}
        </div>
        <div class="tg-action">
          ${hasLink
            ? `<a class="btn btn-gold" href="${esc(link)}" target="_blank" rel="noopener">زيارة قناة التليجرام ${svg.arrow}</a>`
            : `<span class="btn btn-outline" style="opacity:.7;cursor:default;color:#E8D7B0;border-color:rgba(232,215,176,.35)">الرابط سيُضاف قريباً</span>`}
        </div>
      </div>
    </section>`;
  }

  function featureCard(type, title, desc) {
    const icons = {
      lectures:`<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M8 7h8M8 11h5"/></svg>`,
      subjects:`<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/></svg>`,
      qbank:`<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="8.5"/><path d="M9.5 9a2.8 2.8 0 0 1 5.2 1c0 1.8-1.7 2.2-2.2 3.4"/><circle cx="12" cy="16.5" r=".7" fill="currentColor" stroke="none"/></svg>`,
      guide:`<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3a7 7 0 0 0-4 12.7V18h8v-2.3A7 7 0 0 0 12 3z"/><path d="M9 21h6"/></svg>`,
    };
    return `
      <div class="feature-card">
        <div class="feature-icon">${icons[type]||icons.lectures}</div>
        <h3>${esc(title)}</h3>
        <p>${esc(desc)}</p>
      </div>`;
  }

  // ---------- Home ----------
  function renderHome() {
    const s1 = getSemester('semester-1');
    const s2 = getSemester('semester-2');
    const total = totalMaterials();
    const subs = DATA.stats.subjects || allSubjects().length;
    const name = profileDisplayName();
    const term = termOfDay();
    return `
            <section class="home-bio" aria-label="تعريف منصة معين">
      <div class="container home-bio-inner reveal">
        <p class="eyebrow home-bio-eyebrow">MAEEN | MLS HUB</p>
        <h1 class="home-bio-title">مَعين <span class="home-bio-title-dash">—</span> <span class="home-bio-title-rest">مساحة تعليمية لطلاب علوم المختبرات الطبية</span></h1>
        <div class="home-bio-text">
          <p>مَعين منصة تعليمية تجمع لك شيتات ومحاضرات علوم المختبرات الطبية في مكان واحد مرتب وواضح، لتصل إلى ما تحتاجه بسرعة وتدرس بثقة أكبر.</p>
          <p>محتوى المنصة مستمد من مقررات وتجربة طلاب علوم المختبرات الطبية بجامعة العلوم والتقانة (UST)، وهو مناسب خاصة لطلاب Batch 32، وقد يفيد طلاب المختبرات في جامعات أخرى مع اختلاف الخطط الدراسية.</p>
          <p class="home-bio-signature">من أول شيت... تبدأ الحكاية.</p>
        </div>
      </div>
    </section>

    <section class="section home-greeting-section" style="padding-top:10px;padding-bottom:0">
      <div class="greeting-strip reveal">
        <div>
          <h2 id="homeGreetingName">${name ? `مرحباً ${esc(name)}` : 'مرحباً بك'}</h2>
          <p id="homeGreetingSub">${name ? 'رحلتك في عالم علوم المختبرات الطبية تبدأ من هنا.' : 'منصتك التعليمية لعلوم المختبرات الطبية — مرتبة وواضحة ومبنية لك.'}</p>
        </div>
        <a class="btn btn-soft btn-sm" href="#/profile">ملف الطالب ${svg.arrow}</a>
      </div>
    </section>

<section class="hero reveal">
      <div class="hero-copy">
        <div class="hero-badge"><span class="dot"></span>منصة تعليمية لطلاب علوم المختبرات الطبية</div>
        <h1>
          <span class="line">شيتك في مكان</span>
          <span class="line gold">ومرحلة من رحلتك الطبية</span>
        </h1>
        <p class="hero-sub">محتوى دراسي وتجربة تعليمية مستمدة من مقررات وتجربة طلاب المختبرات الطبية – جامعة العلوم والتقانة (UST)، Batch 31. المنصة مناسبة خاصة لطلاب Batch 32، ويمكن أن يستفيد منها طلاب المختبرات الطبية في جامعات أخرى أيضًا مع اختلاف الخطط الدراسية.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="#/semester/semester-2">استكشف السمستر الثاني ${svg.arrow}</a>
          <a class="btn btn-outline" href="#/qbank">بنك الأسئلة</a>
        </div>
        <div class="hero-stats">
          <div class="stat"><div class="stat-num">${num(subs)}</div><div class="stat-label">مادة دراسية</div></div>
          <div class="stat"><div class="stat-num">${num(total)}</div><div class="stat-label">ملف وشيت</div></div>
          <div class="stat"><div class="stat-num">٢</div><div class="stat-label">سمستر جاهز</div></div>
        </div>
      </div>
      <div class="hero-visual">
        <div class="hero-visual-frame">
          <img src="${CFG.heroImage}" alt="${esc(CFG.heroImageAlt || 'مختبر طبي')}" loading="eager">
          <div class="hero-visual-overlay"></div>
          <div class="hero-visual-caption">
            <span class="cap-en">Medical Laboratory Sciences</span>
            <span class="cap-ar">عالم دقيق... يبدأ بشيت</span>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-head reveal">
        <div>
          <div class="eyebrow">المسار الدراسي</div>
          <h2 class="section-title">اختر <span class="gold">سمسترك</span></h2>
          <p class="section-desc">مواد مرتبة، شيتات أصلية، وصف واضح — ادخل وخذ اللي تحتاجه مباشرة.</p>
        </div>
      </div>
      <div class="semester-grid">
        ${s1 ? semesterCard(s1) : ''}
        ${s2 ? semesterCard(s2) : ''}
      </div>
    </section>

    <section class="section">
      <div class="section-head reveal">
        <div>
          <div class="eyebrow">داخل المنصة</div>
          <h2 class="section-title">أكثر من مجرد <span class="gold">شيتات</span></h2>
          <p class="section-desc">منصة مبنية لتخدم طالب المختبرات الطبية فعلاً: محتوى مرتب، مراجعة ذكية، ومساحة وعي.</p>
        </div>
      </div>
      <div class="feature-grid reveal">
        ${featureCard('lectures','الشيتات والمحاضرات','كل الملفات الأصلية مرتبة حسب المادة والسمستر، جاهزة للعرض والتحميل.')}
        ${featureCard('qbank','بنك الأسئلة','أسئلة مراجعة مبنية على الشيتات مع ربط بالمصدر وشرح — على دفعات مراجَعة.')}
        ${featureCard('mindmap','تجربة بصرية','معارض صور علمية لكل مادة تساعدك تربط المعلومة بشكل أوضح.')}
        ${featureCard('guide','مساحة وعي','مقالات ومهارات جامعية وحياة مختبر — لأن التفوق مش بس حفظ.')}
      </div>
    </section>

    <section class="section reveal">
      <div class="section-head">
        <div>
          <div class="eyebrow">MEDICAL TERM OF THE DAY</div>
          <h2 class="section-title">مصطلح <span class="gold">اليوم</span></h2>
          <p class="section-desc">مصطلح طبي بسيط كل يوم — يبني مفرداتك خطوة بخطوة.</p>
        </div>
      </div>
      <div class="term-card">
        <div class="term-badge">🧬 مصطلح اليوم | MEDICAL TERM OF THE DAY</div>
        <div class="term-en" dir="ltr">${esc(term.en)}</div>
        <div class="term-pron" dir="ltr">/${esc(term.pron)}/</div>
        <div class="term-ar">${esc(term.ar)}</div>
        <div class="term-def">${esc(term.def)}</div>
        <div class="term-ex" dir="ltr"><b style="color:#7a5d2e">Example:</b> ${esc(term.ex)}</div>
      </div>
    </section>

    <section class="section">
      <div class="section-head reveal">
        <div>
          <div class="eyebrow">BEYOND THE CLASSROOM</div>
          <h2 class="section-title">مساحة <span class="gold">وعي</span></h2>
          <p class="section-desc">قراءات قصيرة وهادفة تساعدك تذاكر بذكاء وتحمي تركيزك في رحلة الجامعة.</p>
        </div>
        <a class="btn btn-soft btn-sm" href="#/awareness">كل القراءات ${svg.arrow}</a>
      </div>
      <div class="awareness-grid">
        ${ARTICLES.map(a => `
          <a class="awareness-card reveal" href="#/awareness/${esc(a.slug)}">
            <div class="awareness-visual">
              <img class="bg" src="${esc(a.image)}" alt="${esc(a.title)}" loading="lazy">
              <div class="overlay"></div>
              <span class="av-badge">${esc(a.tag)}</span>
            </div>
            <div class="awareness-body">
              <div class="tag">${esc(a.tag)}</div>
              <h3>${esc(a.title)}</h3>
              <p>${esc(a.excerpt)}</p>
              <div class="awareness-meta">
                <span class="pill">${esc(a.readTime)}</span>
                <span class="pill">قراءة داخل المنصة</span>
              </div>
            </div>
          </a>`).join('')}
      </div>
    </section>

    ${qbankTeaser()}
    ${quickTipsSection()}

    <section class="section reveal">
      <div class="section-head">
        <div>
          <div class="eyebrow">LAB LIFE</div>
          <h2 class="section-title">حياة <span class="gold">المختبر</span></h2>
          <p class="section-desc">المختبر هو المكان الذي تتحول فيه المعرفة إلى مهارة. تعرّف على أجوائه وأساسياته.</p>
        </div>
        <a class="btn btn-soft btn-sm" href="#/lab-life">استكشف Lab Life ${svg.arrow}</a>
      </div>
      <div class="lab-grid">
        ${[
          {en:'Microscope', ar:'المجهر', desc:'نافذتك على عالم لا يُرى.', img:'https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&w=900&q=70'},
          {en:'PPE & Safety', ar:'السلامة أولاً', desc:'المعطف والقفازات خط دفاعك الأول.', img:'https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&w=900&q=70'},
          {en:'Samples', ar:'العينات', desc:'دقة العينة تصنع دقة التشخيص.', img:'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=900&q=70'},
        ].map(x=>`
          <a class="lab-card" href="#/lab-life" style="text-decoration:none;color:inherit">
            <div class="lab-visual"><img src="${esc(x.img)}" alt="${esc(x.ar)}" loading="lazy"><div class="overlay"></div></div>
            <div class="lab-body"><span class="en">${esc(x.en)}</span><h3>${esc(x.ar)}</h3><p>${esc(x.desc)}</p></div>
          </a>`).join('')}
      </div>
    </section>

    ${quoteSection()}
    ${videosSection()}
    ${telegramBanner()}
    `;
  }

  function semesterCard(sem) {
    if(!sem) return '';
    const img = sem.id === 'semester-1'
      ? 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1200&q=75'
      : 'https://images.unsplash.com/photo-1628595351029-c2bf17511435?auto=format&fit=crop&w=1200&q=75';
    return `
      <a class="semester-card" href="#/semester/${esc(sem.id)}">
        <div class="semester-card-visual">
          <img class="bg" src="${img}" alt="${esc(sem.ar)}" loading="lazy">
          <div class="overlay"></div>
          <div class="semester-card-top">
            <span class="pill">${esc(sem.en)}</span>
            <span class="pill pill-gold">${num(sem.subjectCount)} مواد · ${num(sem.materialsCount)} ملف</span>
          </div>
          <div class="semester-card-bottom">
            <h3>${esc(sem.ar)}</h3>
            <p>${esc(sem.tagline||'')}</p>
          </div>
        </div>
        <div class="semester-card-foot">
          <span>تصفح مواد ${esc(sem.ar)}</span>
          <span class="go">${svg.arrow}</span>
        </div>
      </a>`;
  }

  function qbankTeaser(){
    const st = qbankStats();
    return `
    <section class="section reveal">
      <div class="telegram-banner" style="background:linear-gradient(135deg,#2A2523,#332D2A);">
        <div class="tg-icon" aria-hidden="true" style="background:rgba(201,168,106,.14);color:#E8D7B0">
          <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="8.5"/><path d="M9.5 9a2.8 2.8 0 0 1 5.2 1c0 1.8-1.7 2.2-2.2 3.4"/><circle cx="12" cy="16.5" r=".8" fill="currentColor" stroke="none"/></svg>
        </div>
        <div class="tg-copy">
          <div class="eyebrow" style="margin-bottom:6px;color:#DCC48B">بنك الأسئلة</div>
          <h2>اختبر فهمك بعد كل شيت</h2>
          <p>أسئلة تفاعلية مبنية على محتوى الشيتات الموجودة فعلياً. كل سؤال مرتبط بمصدره، مع تصحيح فوري وشرح للإجابة. يتم بناء البنك على دفعات مراجعة لضمان الدقة وعدم التكرار.</p>
          <div class="qbank-hero-stats">
            <div class="qstat"><span class="n">${num(st.questions)}</span><span class="l">سؤال متاح حالياً</span></div>
            <div class="qstat"><span class="n">${num(st.sheets)}</span><span class="l">شيت مغطّى</span></div>
            <div class="qstat"><span class="n">${num(st.subjects)}</span><span class="l">مادة بدأت</span></div>
          </div>
        </div>
        <div class="tg-action">
          <a class="btn btn-gold" href="#/qbank">فتح بنك الأسئلة ${svg.arrow}</a>
        </div>
      </div>
    </section>`;
  }

  function quickTipsSection() {
    const tips = [
      {t:'Active Recall', d:'اختبر نفسك بدل إعادة القراءة. اسأل: ما الفكرة؟ لماذا؟ كيف تُطبّق؟'},
      {t:'Spaced Repetition', d:'راجع على فترات متباعدة. المراجعة القصيرة المتكررة أثبت من السهر الطويل.'},
      {t:'افهم ثم احفظ', d:'في المواد الطبية الفهم يبني صورة ذهنية، والحفظ يثبت التفاصيل فوقها.'},
    ];
    return `
    <section class="section reveal">
      <div class="section-head">
        <div>
          <div class="eyebrow">Study Smart</div>
          <h2 class="section-title">ادرس <span class="gold">بذكاء</span></h2>
          <p class="section-desc">ثلاث مبادئ بسيطة تغيّر طريقة مذاكرتك من أول أسبوع.</p>
        </div>
        <a class="btn btn-soft btn-sm" href="#/study-smart">دليل الطالب ${svg.arrow}</a>
      </div>
      <div class="grid-3">
        ${tips.map(x=>`<div class="feature-card tip-card"><div class="tip-dot"></div><h3>${esc(x.t)}</h3><p>${esc(x.d)}</p></div>`).join('')}
      </div>
    </section>`;
  }

  function videosSection() {
    const vids = (CFG.videos||[]);
    if(!vids.length) return '';
    return `
    <section class="section reveal">
      <div class="section-head">
        <div>
          <div class="eyebrow">University Talks</div>
          <h2 class="section-title">شاهد <span class="gold">واستفد</span></h2>
          <p class="section-desc">محتوى خارج المنصة يضيف لك معرفة وتجارب تساعدك في مسيرتك الجامعية. شاهد بتجربة أفضل داخل المنصة عند الإمكان.</p>
        </div>
      </div>
      <div class="videos-grid">
        ${vids.map(v => {
          const embId = v.embedId || v.id;
          const canEmbed = !!embId && !/random/.test(embId);
          return `
          <article class="video-card">
            <div class="video-thumb video-play-btn" data-video-embed="${esc(embId || '')}" data-video-url="${esc(v.url)}" role="button" tabindex="0" aria-label="تشغيل ${esc(v.title)}">
              <img src="${esc(v.thumb || ytThumb(v.id))}" alt="${esc(v.title)}" loading="lazy">
              <div class="video-play"><span><svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><path d="M8 5l11 7-11 7z"/></svg></span></div>
            </div>
            <div class="video-body">
              <h3>${esc(v.title)}</h3>
              <p>${esc(v.desc||'')}</p>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
                ${canEmbed ? `<button class="btn btn-primary btn-sm" type="button" data-video-embed="${esc(embId)}">مشاهدة داخل المنصة</button>` : ''}
                <a class="btn btn-soft btn-sm" href="${esc(v.url)}" target="_blank" rel="noopener">فتح على YouTube ${svg.arrow}</a>
              </div>
            </div>
          </article>`;
        }).join('')}
      </div>
    </section>`;
  }

  // ---------- Semester page ----------
  function renderSemester(semId) {
    const sem = getSemester(semId);
    if (!sem) return notFound('السمستر غير موجود');
    const heroImg = sem.id === 'semester-1'
      ? 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1600&q=75'
      : 'https://images.unsplash.com/photo-1628595351029-c2bf17511435?auto=format&fit=crop&w=1600&q=75';
    return `
    <section class="page-hero reveal">
      <div class="page-hero-bg"><img src="${heroImg}" alt="${esc(sem.ar)}"><div class="overlay"></div></div>
      <div class="page-hero-content">
        <a class="crumb" href="#/">${svg.back} الرئيسية</a>
        <div class="eyebrow light">${esc(sem.en)}</div>
        <h1>${esc(sem.ar)}</h1>
        <p>${esc(sem.tagline||'')}</p>
        <div class="hero-pills">
          <span class="pill pill-gold">${num(sem.subjectCount)} مادة</span>
          <span class="pill">${num(sem.materialsCount)} ملف متاح</span>
          <span class="pill">محتوى Batch 31 – UST</span>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-head reveal">
        <div>
          <div class="eyebrow">مواد ${esc(sem.ar)}</div>
          <h2 class="section-title">اختر <span class="gold">المادة</span></h2>
          <p class="section-desc">كل مادة لها صفحة خاصة تجمع الشيتات والمحاضرات والمواد المساعدة وروابط سريعة للمراجعة.</p>
        </div>
        <div class="filter-wrap">
          <label class="sr-only" for="subjectSort">ترتيب</label>
          <select id="subjectSort" class="select">
            <option value="default">الترتيب الافتراضي</option>
            <option value="name">حسب الاسم</option>
            <option value="count">حسب عدد الملفات</option>
          </select>
        </div>
      </div>
      <div class="grid-3" id="subjectsGrid">
        ${sem.subjects.map(s => subjectCard(sem, s)).join('')}
      </div>
    </section>
    ${telegramBanner()}
    `;
  }

  function subjectCard(sem, sub) {
    const img = subjectImage(sub);
    const groups = [...new Set((sub.items||[]).map(i=>i.group))];
    const hasQ = getBatchesForSubject(sub.slug).length > 0;
    return `
    <article class="subject-card reveal" data-name="${esc((sub.ar||'')+' '+(sub.en||''))}" data-count="${sub.count||0}">
      <a class="subject-visual" href="#/semester/${esc(sem.id)}/subject/${esc(sub.slug)}" aria-label="فتح مادة ${esc(sub.ar)}">
        <img class="bg" src="${esc(img)}" alt="${esc(sub.ar)}" loading="lazy">
        <div class="overlay"></div>
        <div class="icon-wrap">${sIcon(sub.icon)}</div>
        <span class="count-pill">${num(sub.count||0)} ملف</span>
      </a>
      <div class="subject-body">
        <span class="en">${esc(sub.en||'')}</span>
        <h3>${esc(sub.ar||'')}</h3>
        <p>${esc(sub.desc||'')}</p>
        <div class="subject-meta">
          <span class="meta-tag">${svg.book} ${num(sub.count||0)} ملف</span>
          ${groups.length > 1 ? `<span class="meta-tag">${num(groups.length)} أقسام</span>` : ''}
          ${hasQ ? `<span class="meta-tag" style="background:rgba(201,168,106,.12);color:#7a5d2e">بنك أسئلة</span>` : ''}
        </div>
      </div>
      <div class="subject-footer">
        <a class="btn btn-primary btn-sm" href="#/semester/${esc(sem.id)}/subject/${esc(sub.slug)}">دخول المادة ${svg.arrow}</a>
      </div>
    </article>`;
  }

  // ---------- Subject page ----------
  function renderSubject(semId, slug) {
    const {sem, sub} = getSubject(semId, slug);
    if (!sem || !sub) return notFound('المادة غير موجودة');
    const img = subjectImage(sub);
    const items = sub.items || [];
    const groups = [];
    const seen = new Set();
    items.forEach(it => { if(!seen.has(it.group)){ seen.add(it.group); groups.push(it.group); } });
    const groupCounts = {};
    items.forEach(it => groupCounts[it.group] = (groupCounts[it.group]||0)+1);
    const batches = getBatchesForSubject(slug);
    const isAnatomy = slug === 'anatomy';

    return `
    <section class="page-hero subject-hero reveal">
      <div class="page-hero-bg"><img src="${esc(img)}" alt="${esc(sub.ar)}"><div class="overlay"></div></div>
      <div class="page-hero-content">
        <a class="crumb" href="#/semester/${esc(sem.id)}">${svg.back} ${esc(sem.ar)}</a>
        <div class="eyebrow light">${esc(sub.en||'')}</div>
        <h1>${esc(sub.ar||'')}</h1>
        <p class="subject-hero-desc">${esc(sub.desc||'')}</p>
        <div class="hero-pills">
          <span class="pill pill-gold">${num(sub.count||0)} ملف متاح</span>
          <span class="pill">${esc(sem.ar)}</span>
          ${Object.entries(sub.kindCounts||{}).map(([k,v])=>`<span class="pill">${num(v)} ${esc(kindLabel(k))}</span>`).join('')}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="about-subject reveal">
        <div class="about-subject-main">
          <div class="eyebrow">عن المادة</div>
          <h2 class="section-title" style="font-size:1.9rem">لماذا تدرس <span class="gold">${esc(sub.ar||'')}؟</span></h2>
          <p class="lead">${esc(sub.desc||'')}</p>
          <div class="info-block">
            <h3>أهميتها للمختبرات الطبية</h3>
            <p>${esc(sub.why || 'هذه المادة جزء من الأساس الذي تبني عليه فهمك للمختبرات الطبية والممارسة السريرية لاحقاً.')}</p>
          </div>
          <div class="info-block">
            <h3>كيف تستعد لها</h3>
            <p>${esc(sub.prep || 'راجع المحاضرات أولاً بأول، واربط المفاهيم بالصور والرسوم، واختبر نفسك بعد كل شيت.')}</p>
          </div>
        </div>
        <div class="about-subject-side">
          <div class="learn-card">
            <h3>ماذا ستتعلم في هذه المادة؟</h3>
            <ul class="check-list">
              ${(sub.learn && sub.learn.length ? sub.learn : ['فهم أساسيات المادة وبناء قاعدة علمية صحيحة.']).map(x=>`<li><span class="check" aria-hidden="true">✓</span><span>${esc(x)}</span></li>`).join('')}
            </ul>
          </div>
          <div class="mini-note">
            <span class="mini-note-label">عدد الملفات</span>
            <span class="mini-note-value">${num(sub.count||0)}</span>
            <span class="mini-note-sub">ملف متاح حالياً في هذه المادة</span>
          </div>
        </div>
      </div>
    </section>

    ${subjectGallerySection(sub)}

    <section class="section" id="materials">
      <div class="section-head reveal">
        <div>
          <div class="eyebrow">Lecture Materials</div>
          <h2 class="section-title">الشيتات <span class="gold">والمحاضرات</span></h2>
          <p class="section-desc">جميع الملفات المتاحة لهذه المادة. يمكنك العرض المباشر أو التحميل.</p>
        </div>
        <div class="materials-tools">
          <div class="search-inline">
            ${svg.search}
            <input id="materialSearch" type="search" placeholder="ابحث داخل ملفات المادة..." autocomplete="off">
          </div>
        </div>
      </div>

      ${groups.length > 1 ? `
      <div class="group-tabs reveal" id="groupTabs">
        <button class="chip active" data-group="__all">الكل <small>${num(items.length)}</small></button>
        ${groups.map(g=>`<button class="chip" data-group="${esc(g)}">${esc(g)} <small>${num(groupCounts[g]||0)}</small></button>`).join('')}
      </div>` : ''}

      <div class="materials-list" id="materialsList">
        ${renderMaterialGroups(items, groups, '__all', '')}
      </div>
      <div class="empty-state" id="materialsEmpty" style="display:none">
        <p>لا توجد ملفات مطابقة لعبارة البحث.</p>
      </div>
    </section>

    ${subjectQBankSection(sem, sub, batches)}

    <section class="section reveal">
      <div class="nav-prevnext">
        ${prevNextSubject(sem, sub)}
      </div>
    </section>
    `;
  }

  function subjectGallerySection(sub){
    const cards = galleryForSubject(sub.slug);
    if(!cards || !cards.length) return '';
    const isAnatomy = sub.slug === 'anatomy';
    const eyebrow = isAnatomy ? 'Anatomy Visuals' : 'Visual Gallery';
    const title = isAnatomy ? 'استكشف <span class="gold">جسم الإنسان</span>' : `صور من عالم <span class="gold">${esc(sub.ar)}</span>`;
    const desc = isAnatomy
      ? 'الأناتومي مادة بصرية بطبعها — هذه البطاقات تساعدك تربط الاسم بالصورة والنظام.'
      : `صور علمية مرتبطة بموضوع ${esc(sub.ar)} لتساعدك تتخيل المفاهيم أثناء المراجعة.`;
    return `
    <section class="section reveal">
      <div class="section-head">
        <div>
          <div class="eyebrow">${eyebrow}</div>
          <h2 class="section-title">${title}</h2>
          <p class="section-desc">${desc}</p>
        </div>
      </div>
      <div class="subject-gallery-grid">
        ${cards.map(c=>`
          <figure class="sg-card">
            <img src="${esc(c.img)}" alt="${esc(c.ar)} - ${esc(c.en)}" loading="lazy">
            <div class="sg-overlay"></div>
            <figcaption class="sg-body">
              <span class="sg-en">${esc(c.en)}</span>
              <span class="sg-ar">${esc(c.ar)}</span>
              <span class="sg-desc">${esc(c.desc)}</span>
            </figcaption>
          </figure>`).join('')}
      </div>
    </section>`;
  }

  function renderMaterialGroups(items, groups, activeGroup, q) {
    const query = (q||'').trim().toLowerCase();
    const filtered = items.filter(it => {
      const gOk = activeGroup === '__all' || it.group === activeGroup;
      const qOk = !query || ((it.name||'') + ' ' + (it.file||'') + ' ' + (it.ext||'')).toLowerCase().includes(query);
      return gOk && qOk;
    });
    if (!filtered.length) return '';
    const order = [];
    const map = {};
    filtered.forEach(it => { const g=it.group||'ملفات'; if(!map[g]){ map[g]=[]; order.push(g);} map[g].push(it); });
    return order.map(g => `
      <div class="material-group" data-group="${esc(g)}">
        <div class="material-group-head">
          <span class="mg-icon">${svg[groupIcon(g)] || svg.book}</span>
          <h3>${esc(g)}</h3>
          <span class="mg-count">${num(map[g].length)}</span>
        </div>
        <div class="material-items">
          ${map[g].map((it) => materialRow(it)).join('')}
        </div>
      </div>
    `).join('');
  }

  function materialRow(it) {
    const url = fileUrl(it.path);           // direct download (Drive) when mapped
    const openUrl = fileOpenUrl(it.path);   // preview (Drive) when mapped
    const k = iconFor(it.kind);
    const canPreview = ['pdf','video','audio','image'].includes(k);
    const shareUrl = location.origin && location.origin !== 'null' ? (location.origin + location.pathname + '#/file/' + encodeURIComponent(it.path)) : url;
    return `
    <div class="material-row" data-group="${esc(it.group||'')}" data-name="${esc(((it.name||'')+' '+(it.file||'')).toLowerCase())}">
      <div class="material-icon kind-${esc(k)}">${svg[k] || svg.file}</div>
      <div class="material-info">
        <div class="material-name" title="${esc(it.file||'')}">${esc(it.name||it.file||'ملف')}</div>
        <div class="material-meta">
          <span class="kind-badge kind-${esc(k)}">${esc(kindLabel(it.kind))}</span>
          <span>${esc(bytes(it.size))}</span>
          <span class="file-name-muted">${esc(it.file||'')}</span>
        </div>
      </div>
      <div class="material-actions">
        ${canPreview ? `<a class="icon-btn" href="${esc(openUrl)}" target="_blank" rel="noopener" title="عرض هذا الملف" aria-label="عرض ${esc(it.name||'')}">${svg.eye}<span>عرض</span></a>` : ''}
        <a class="icon-btn primary" href="${esc(url)}" target="_blank" rel="noopener" title="تحميل هذا الشيت مباشرة" aria-label="تحميل ${esc(it.name||'')}">${svg.dl}<span>تحميل</span></a>
        <button class="icon-btn ghost share-btn" data-url="${esc(url)}" data-title="${esc(it.name||it.file||'ملف')}" title="مشاركة / نسخ الرابط">${svg.link}<span class="hide-sm">رابط</span></button>
      </div>
    </div>`;
  }

  function prevNextSubject(sem, sub){
    const list = sem.subjects;
    const idx = list.findIndex(s=>s.slug===sub.slug);
    const prev = list[idx-1];
    const next = list[idx+1];
    return `
      ${prev ? `<a class="pn-card prev" href="#/semester/${esc(sem.id)}/subject/${esc(prev.slug)}"><span class="pn-label">${svg.back} المادة السابقة</span><span class="pn-title">${esc(prev.ar)}</span></a>` : `<div></div>`}
      ${next ? `<a class="pn-card next" href="#/semester/${esc(sem.id)}/subject/${esc(next.slug)}"><span class="pn-label">المادة التالية ${svg.arrow}</span><span class="pn-title">${esc(next.ar)}</span></a>` : `<div></div>`}
    `;
  }

  // ---------- Subject QBank section ----------
  function subjectQBankSection(sem, sub, batches){
    const items = (sub.items||[]).filter(it => /\.(pdf|pptx?|docx?)$/i.test(it.file||''));
    const covered = new Set(batches.map(b=>b.meta && b.meta.sheet));
    return `
    <section class="section reveal">
      <div class="section-head">
        <div>
          <div class="eyebrow">Question Bank</div>
          <h2 class="section-title">بنك أسئلة <span class="gold">${esc(sub.ar||'')}</span></h2>
          <p class="section-desc">أسئلة مراجعة مبنية على شيتات هذه المادة. يتم إضافة الأسئلة على دفعات مراجَعة، وكل سؤال مرتبط بالشيت المصدري. <b>الهدف:</b> 50 سؤالاً لكل شيت — مع مراجعة بشرية وتدرّج (أساسي/متوسط/متقدم) بدون تكرار أو اختراع خارج المحتوى.</p>
        </div>
        <a class="btn btn-soft btn-sm" href="#/qbank/${esc(sub.slug)}">صفحة بنك المادة ${svg.arrow}</a>
      </div>
      <div class="sheet-q-list">
        ${items.map(it => {
          const key = findBatchKey(sub.slug, it.file||'');
          const batch = getBatch(key);
          const qn = batch ? (batch.questions||[]).length : 0;
          const target = (batch && batch.meta && batch.meta.totalTarget) || 50;
          const ready = qn > 0;
          return `
          <div class="sheet-q-card">
            <div class="material-icon kind-${esc(iconFor(it.kind))}" style="flex-shrink:0">${svg[iconFor(it.kind)]||svg.file}</div>
            <div class="sheet-q-info">
              <h3>${esc(it.name||it.file||'شيت')}</h3>
              <p><span class="status-pill ${ready?'ready':'pending'}">${ready ? `متاح ${num(qn)} / ${num(target)} سؤال` : `قيد التجهيز (0 / ${num(target)})`}</span>
              <span style="margin-inline-start:8px">المصدر: ${esc(it.file||'')}</span></p>
            </div>
            <div class="sheet-q-actions">
              ${ready ? `<a class="btn btn-primary btn-sm" href="#/qbank/${esc(sub.slug)}/${encodeURIComponent(it.file||'')}">ابدأ الاختبار</a>` : `<span class="btn btn-soft btn-sm" style="opacity:.75;cursor:default">يحتاج إعداد يدوي</span>`}
              <a class="icon-btn" href="${esc(fileUrl(it.path))}" target="_blank" rel="noopener" title="فتح الشيت">${svg.eye}<span>الشيت</span></a>
            </div>
          </div>`;
        }).join('')}
        ${items.length===0 ? `<div class="empty-state">لا توجد شيتات قابلة لبناء الأسئلة حالياً لهذه المادة.</div>` : ''}
      </div>
      <div class="disclaimer-box" style="margin-top:18px">
        <div class="disclaimer-icon">!</div>
        <div>
          <h3>منهجية بناء بنك الأسئلة</h3>
          <p>لأن عدد الشيتات كبير، يتم إنشاء الأسئلة على <b>دفعات</b> (مثلاً 10–15 سؤالاً لكل دفعة) ثم مراجعتها قبل النشر. كل سؤال يُربط باسم الشيت المصدري، ويُمنع التكرار أو صياغة أسئلة غير مستندة لمحتوى الشيت. هدفنا الدقة أولاً، ثم الاكتمال.</p>
        </div>
      </div>
    </section>`;
  }

  // ---------- QBank pages ----------
  function renderQBank(slug, sheetFile){
    if (slug && sheetFile) return renderQuiz(slug, sheetFile);
    if (slug) return renderQBankSubject(slug);
    return renderQBankHome();
  }

  function renderQBankHome(){
    const st = qbankStats();
    const subjects = allSubjects();
    return `
    <section class="page-hero reveal">
      <div class="page-hero-bg"><img src="https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1600&q=75" alt="بنك الأسئلة"><div class="overlay"></div></div>
      <div class="page-hero-content">
        <a class="crumb" href="#/">${svg.back} الرئيسية</a>
        <div class="eyebrow light">Question Bank</div>
        <h1>بنك الأسئلة</h1>
        <p>أسئلة تفاعلية مبنية على الشيتات الموجودة فعلياً. اختر المادة ثم الشيت، وأجب عن الأسئلة مع تصحيح فوري وشرح. يتم البناء على دفعات مراجعة لضمان الجودة.</p>
        <div class="qbank-hero-stats">
          <div class="qstat"><span class="n">${num(st.questions)}</span><span class="l">سؤال منشور</span></div>
          <div class="qstat"><span class="n">${num(st.sheets)}</span><span class="l">شيت مغطّى</span></div>
          <div class="qstat"><span class="n">${num(st.totalSheets)}</span><span class="l">إجمالي الشيتات/الملفات</span></div>
        </div>
      </div>
    </section>

    <section class="section" style="padding-top:6px;padding-bottom:0">
      <div class="review-notice reveal">
        <span class="review-notice-mark">!</span>
        <p><b>تنبيه المراجعة:</b> الأسئلة مسوّدة مستمدة من الشيتات الأصلية، وتحتاج مراجعة بشرية نهائية قبل الاعتماد عليها. استخدمها للتدريب، وارجع دائماً للشيت المصدر.</p>
      </div>
    </section>

    <section class="section">
      <div class="section-head reveal">
        <div>
          <div class="eyebrow">اختر المادة</div>
          <h2 class="section-title">بنك الأسئلة حسب <span class="gold">المادة</span></h2>
          <p class="section-desc">كل مادة تحتوي شيتات متعددة. حالة التغطية تظهر بشفافية (كم سؤالاً منشوراً من أصل الهدف).</p>
        </div>
      </div>
      <div class="qbank-subjects">
        ${subjects.map(s => {
          const batches = getBatchesForSubject(s.slug);
          const qn = batches.reduce((a,b)=>a+(b.questions||[]).length,0);
          const sheets = (s.items||[]).filter(it=>/\.(pdf|pptx?|docx?)$/i.test(it.file||'')).length;
          return `
          <a class="qbank-subject-card reveal" href="#/qbank/${esc(s.slug)}">
            <span class="en">${esc(s.en||'')}</span>
            <h3>${esc(s.ar||'')}</h3>
            <p>${esc(s.desc||'')}</p>
            <div class="qbank-meta">
              <span class="meta-tag">${num(sheets)} شيت</span>
              <span class="meta-tag" style="${qn? 'background:rgba(201,168,106,.12);color:#7a5d2e':''}">${num(qn)} سؤال منشور</span>
              <span class="meta-tag">${esc(s.semAr||'')}</span>
            </div>
          </a>`;
        }).join('')}
      </div>
    </section>
    ${mcqTipsSection()}
    `;
  }

  function renderQBankSubject(slug){
    const sub = subjectBySlug(slug);
    if(!sub) return notFound('المادة غير موجودة');
    const batches = getBatchesForSubject(slug);
    const items = (sub.items||[]).filter(it => /\.(pdf|pptx?|docx?)$/i.test(it.file||''));
    return `
    <section class="page-hero small reveal">
      <div class="page-hero-bg plain"></div>
      <div class="page-hero-content">
        <a class="crumb dark" href="#/qbank">${svg.back} بنك الأسئلة</a>
        <div class="eyebrow">${esc(sub.en||'')}</div>
        <h1>بنك أسئلة: ${esc(sub.ar||'')}</h1>
        <p>اختر الشيت الذي تريد المراجعة عليه. الأسئلة مرتبطة بمصدرها الأصلي. الشيتات التي لم تُراجع أسئلتها بعد تظهر كـ "قيد التجهيز".</p>
        <div class="hero-pills">
          <span class="pill pill-gold">${num(batches.reduce((a,b)=>a+(b.questions||[]).length,0))} سؤال منشور</span>
          <span class="pill">${num(items.length)} شيت/ملف</span>
        </div>
      </div>
    </section>
    <section class="section" style="padding-top:6px;padding-bottom:0">
      <div class="review-notice reveal">
        <span class="review-notice-mark">!</span>
        <p><b>تنبيه المراجعة:</b> هذه الأسئلة مسوّدة مستمدة من شيتات المادة، ولم تُعتمد نهائياً بعد. راجع الشيت المصدر عند أي شك.</p>
      </div>
    </section>
    <section class="section">
      <div class="sheet-q-list">
        ${items.map(it => {
          const key = findBatchKey(slug, it.file||'');
          const batch = getBatch(key);
          const qn = batch ? (batch.questions||[]).length : 0;
          const target = 50;
          const ready = qn > 0;
          return `
          <div class="sheet-q-card reveal">
            <div class="material-icon kind-${esc(iconFor(it.kind))}" style="flex-shrink:0">${svg[iconFor(it.kind)]||svg.file}</div>
            <div class="sheet-q-info">
              <h3>${esc(it.name||it.file||'شيت')}</h3>
              <p><span class="status-pill ${ready?'ready':'pending'}">${ready ? `متاح ${num(qn)} / ${num(target)}` : `قيد التجهيز (0 / ${num(target)})`}</span>
              <span style="margin-inline-start:8px">المصدر: ${esc(it.file||'')}</span></p>
            </div>
            <div class="sheet-q-actions">
              ${ready ? `<a class="btn btn-primary btn-sm" href="#/qbank/${esc(slug)}/${encodeURIComponent(it.file||'')}">ابدأ الاختبار</a>` : `<span class="btn btn-soft btn-sm" style="opacity:.75;cursor:default">سيُضاف على دفعات</span>`}
              <a class="icon-btn" href="${esc(fileUrl(it.path))}" target="_blank" rel="noopener">${svg.eye}<span>فتح الشيت</span></a>
            </div>
          </div>`;
        }).join('')}
      </div>
    </section>`;
  }

  // ---------- Quiz render ----------
  function renderQuiz(slug, sheetFileEnc){
    const sheetFile = decodeURIComponent(sheetFileEnc||'');
    const sub = subjectBySlug(slug);
    if(!sub) return notFound('المادة غير موجودة');
    const key = findBatchKey(slug, sheetFile);
    const batch = getBatch(key);
    if(!batch) return notFound('لا توجد أسئلة لهذا الشيت بعد. سيتم إضافتها على دفعات مراجعة.');
    const questions = batch.questions || [];
    const total = questions.length;
    const saved = loadQState(key) || {i:0, answers:{}, done:false, score:0};
    // clamp
    const i = Math.min(Math.max(0, saved.i||0), Math.max(0,total-1));
    const answers = saved.answers || {};
    const done = !!saved.done;

    if (done) return renderQuizResult(sub, batch, key, questions, answers);

    const q = questions[i];
    const chosen = answers[q.id];
    const answered = chosen !== undefined;
    const progress = Math.round(((i + (answered?1:0)) / total) * 100);
    const letters = ['أ','ب','ج','د','هـ'];

    return `
    <section class="page-hero small reveal">
      <div class="page-hero-bg plain"></div>
      <div class="page-hero-content">
        <a class="crumb dark" href="#/qbank/${esc(slug)}">${svg.back} بنك أسئلة ${esc(sub.ar||'')}</a>
        <div class="eyebrow">Question Bank</div>
        <h1>${esc(batch.meta.sheetLabel || q.source || sheetFile)}</h1>
        <p>المصدر: <b>${esc(q.source || sheetFile)}</b> · المادة: ${esc(sub.ar||'')} · أسئلة مسوّدة مستمدة من الشيت، بانتظار المراجعة البشرية النهائية.</p>
      </div>
    </section>

    <section class="section">
      <div class="quiz-shell reveal" id="quizShell" data-key="${esc(key)}" data-index="${i}">
        <div class="quiz-top">
          <div>
            <h2>اختبر فهمك</h2>
            <p>اختر الإجابة ثم اضغط «تحقق». يمكنك التنقل بين الأسئلة وسيُحفظ تقدمك على هذا الجهاز.</p>
          </div>
          <button class="btn btn-soft btn-sm" id="quizReset">إعادة البدء</button>
        </div>

        <div class="quiz-progress">
          <div class="quiz-progress-meta"><span>السؤال ${num(i+1)} من ${num(total)}</span><span>${num(progress)}%</span></div>
          <div class="progress-bar dark"><span style="width:${progress}%"></span></div>
        </div>

        <div class="q-meta" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
          <span class="status-pill">${esc(q.level==='Advanced'?'متقدم':q.level==='Intermediate'?'متوسط':'أساسي')}</span>
          <span class="status-pill">المصدر: ${esc(q.source||sheetFile)}</span>
        </div>

        <p class="quiz-q">${esc(q.q)}</p>

        <div class="quiz-options" id="quizOptions">
          ${(q.options||[]).map((opt,oi)=> {
            const isSel = chosen === oi;
            const show = answered;
            const cls = show ? (oi===q.answer ? 'correct' : (isSel ? 'wrong' : '')) : (isSel ? 'selected' : '');
            return `
            <button class="quiz-opt ${cls}" data-oi="${oi}" ${answered?'disabled':''}>
              <span class="letter">${letters[oi]||oi+1}</span>
              <span class="txt">${esc(opt)}</span>
            </button>`;
          }).join('')}
        </div>

        ${answered ? `
          <div class="quiz-explain">
            <strong>${chosen === q.answer ? 'إجابة صحيحة.' : 'إجابة غير صحيحة.'}</strong>
            ${chosen !== q.answer ? ` الإجابة الصحيحة: <b>${esc((q.options||[])[q.answer]||'')}</b>.` : ''}
            <div style="margin-top:8px">${esc(q.explanation||'')}</div>
            <div style="margin-top:8px;font-size:.78rem;color:#7a7570">المصدر: ${esc(q.source||sheetFile)}</div>
          </div>` : `<div class="muted-note" style="margin-top:14px">اختر إجابة أولاً ثم اضغط «تحقق».</div>`}

        <div class="quiz-actions">
          <div class="right">
            <button class="btn btn-soft btn-sm" id="quizPrev" ${i===0?'disabled style="opacity:.5"':''}>السابق</button>
          </div>
          <div class="left">
            ${!answered ? `<button class="btn btn-primary btn-sm" id="quizCheck">تحقق</button>` : (i < total-1 ? `<button class="btn btn-primary btn-sm" id="quizNext">التالي ${svg.arrow}</button>` : `<button class="btn btn-gold btn-sm" id="quizFinish">إنهاء الاختبار</button>`)}
          </div>
        </div>
      </div>
    </section>`;
  }

  function renderQuizResult(sub, batch, key, questions, answers){
    const total = questions.length;
    let correct = 0;
    questions.forEach(q=>{ if(answers[q.id] === q.answer) correct++; });
    const pct = total? Math.round((correct/total)*100):0;
    return `
    <section class="page-hero small reveal">
      <div class="page-hero-bg plain"></div>
      <div class="page-hero-content">
        <a class="crumb dark" href="#/qbank/${esc(sub.slug)}">${svg.back} بنك أسئلة ${esc(sub.ar||'')}</a>
        <div class="eyebrow">النتيجة</div>
        <h1>${esc(batch.meta.sheetLabel||'نتيجة الاختبار')}</h1>
        <p>المصدر: ${esc(batch.meta.sheet||'')}</p>
      </div>
    </section>
    <section class="section">
      <div class="quiz-shell reveal">
        <div class="quiz-result">
          <h3>${num(pct)}%</h3>
          <p>${pct>=80 ? 'ممتاز — فهم قوي. راجع الأخطاء إن وجدت.' : pct>=50 ? 'جيد — لديك أساس، لكن تحتاج مراجعة النقاط الضعيفة.' : 'بداية جيدة — أعد قراءة الشيت ثم جرّب مرة أخرى.'}</p>
          <div class="result-grid">
            <div class="result-stat"><span class="n">${num(correct)}</span><span class="l">إجابة صحيحة</span></div>
            <div class="result-stat"><span class="n">${num(total-correct)}</span><span class="l">إجابة خاطئة</span></div>
            <div class="result-stat"><span class="n">${num(total)}</span><span class="l">إجمالي الأسئلة</span></div>
          </div>
        </div>
        <div class="quiz-actions" style="border-top:0;padding-top:0;margin-top:0">
          <div class="right">
            <a class="btn btn-soft btn-sm" href="#/qbank/${esc(sub.slug)}">العودة لبنك المادة</a>
          </div>
          <div class="left">
            <button class="btn btn-primary btn-sm" id="quizRetry" data-key="${esc(key)}">إعادة المحاولة</button>
          </div>
        </div>
        <div class="review-list">
          ${questions.map((q,idx)=>{
            const chosen = answers[q.id];
            const ok = chosen === q.answer;
            const letters=['أ','ب','ج','د','هـ'];
            return `
            <div class="review-item ${ok?'good':'bad'}">
              <div class="q">${num(idx+1)}. ${esc(q.q)}</div>
              <div class="a">${ok?'✅':'❌'} إجابتك: ${chosen===undefined?'لم تُجب':esc(q.options[chosen]||'')} ${!ok?`<br>✔ الصحيحة: <b>${esc(q.options[q.answer]||'')}</b>`:''}
              <br><span style="color:#6a655f">${esc(q.explanation||'')}</span>
              <br><span style="font-size:.74rem;color:#8a8480">المصدر: ${esc(q.source||batch.meta.sheet||'')}</span></div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </section>`;
  }

  function bindQuiz(){
    const shell = $('#quizShell');
    if(!shell) {
      const retry = $('#quizRetry');
      if(retry){ retry.addEventListener('click', ()=>{ clearQState(retry.dataset.key); route(); }); }
      return;
    }
    const key = shell.dataset.key;
    const batch = getBatch(key);
    if(!batch) return;
    const questions = batch.questions||[];
    let state = loadQState(key) || {i:0, answers:{}, done:false};
    const save = ()=> saveQState(key, state);
    const rerender = ()=> { route(); window.scrollTo({top:0,behavior:'smooth'}); };

    $$('#quizOptions .quiz-opt', shell).forEach(btn=>{
      btn.addEventListener('click', ()=>{
        const q = questions[state.i||0];
        if(!q || state.answers[q.id] !== undefined) return;
        $$('#quizOptions .quiz-opt', shell).forEach(b=>b.classList.remove('selected'));
        btn.classList.add('selected');
        shell._pending = Number(btn.dataset.oi);
      });
    });
    const check = $('#quizCheck', shell);
    if(check) check.addEventListener('click', ()=>{
      const q = questions[state.i||0]; if(!q) return;
      const pending = shell._pending;
      if(pending === undefined) { alert('اختر إجابة أولاً.'); return; }
      state.answers[q.id] = pending;
      save(); rerender();
    });
    const next = $('#quizNext', shell);
    if(next) next.addEventListener('click', ()=>{ state.i = Math.min((state.i||0)+1, questions.length-1); save(); rerender(); });
    const prev = $('#quizPrev', shell);
    if(prev) prev.addEventListener('click', ()=>{ state.i = Math.max((state.i||0)-1, 0); save(); rerender(); });
    const finish = $('#quizFinish', shell);
    if(finish) finish.addEventListener('click', ()=>{ state.done = true; save(); const answered=Object.keys(state.answers||{}).length; const correct=(questions||[]).filter(q=>state.answers[q.id]===q.answer).length; trackEvent('quiz_complete', {subject_slug:key.split('::')[0], questions:answered, correct}); route(); window.scrollTo({top:0,behavior:'smooth'}); });
    const reset = $('#quizReset', shell);
    if(reset) reset.addEventListener('click', ()=>{ if(confirm('إعادة بدء الاختبار من جديد؟')){ clearQState(key); route(); } });
  }

  // ---------- Study Smart / Guide ----------
  function mcqTipsSection(){
    return `
    <section class="section reveal">
      <div class="section-head">
        <div>
          <div class="eyebrow">كيف تتعامل مع MCQ؟</div>
          <h2 class="section-title">استراتيجية <span class="gold">حل الأسئلة</span></h2>
          <p class="section-desc">الأسئلة ليست مجرد اختبار — هي أداة لفهم طريقة التفكير في المادة.</p>
        </div>
      </div>
      <div class="grid-4">
        ${[
          ['اقرأ السؤال أولاً','قبل النظر للخيارات، حاول تتوقع الإجابة من فهمك. هذا يقلل التشتت.'],
          ['احذف الخطأ الواضح','استبعد الخيارات المستحيلة أولاً لتضيق الاحتمالات وتزيد الدقة.'],
          ['انتبه للكلمات المفتاحية','كلمات مثل: دائماً، أبداً، فقط، غالباً قد تغيّر معنى السؤال بالكامل.'],
          ['افهم لماذا غلطت','بعد التصحيح، ارجع للشيت وافهم سبب الخطأ — هنا يحدث التعلم الحقيقي.'],
        ].map((t,i)=>`<div class="feature-card tip-article"><div class="tip-num"></div><h3>${esc(t[0])}</h3><p>${esc(t[1])}</p></div>`).join('')}
      </div>
    </section>`;
  }

  function renderStudySmart(){
    const skills = [
      ['الاستذكار الفعال (Active Recall)','بعد قراءة الشيت، أغلقه واكتب ما تتذكره. ثم افتحه وصحّح. هذه الطريقة أقوى من إعادة القراءة لأنها تُجبر الدماغ على الاسترجاع.'],
      ['التكرار المتباعد (Spaced Repetition)','راجع المعلومة بعد يوم، ثم بعد 3 أيام، ثم بعد أسبوع. التطبيق العملي: جدول مراجعات قصير بدل سهر ليلة الامتحان.'],
      ['تقنية بومودورو (Pomodoro)','25 دقيقة تركيز كامل + 5 دقائق راحة. بعد 4 جلسات خذ راحة أطول. الفكرة: التركيز القصير أفضل من الجلوس الطويل المشتت.'],
      ['خريطة المفاهيم','حوّل الشيت إلى خريطة تربط المفاهيم ببعضها. مفيدة جداً لمواد مثل الأحياء والأناتومي والبايوكيميستري.'],
      ['مذاكرة اللاب','قبل اللاب اقرأ الخطوات، وافهم لماذا كل خطوة موجودة. أثناء اللاب دوّن الملاحظات. بعده اربط النتيجة بالنظرية.'],
      ['الاستعداد للامتحان','ابدأ من الأهداف/العناوين الكبيرة، ثم التفاصيل. حل أسئلة، راجع الأخطاء، ونم جيداً قبل الامتحان.'],
    ];
    const tools = [
      {name:'Notion', url:'https://www.notion.so', icon:'notion', desc:'تنظيم الملاحظات، الجداول، وخطة المذاكرة في مكان واحد.', use:'أنشئ صفحة لكل مادة، وضع فيها روابط الشيتات، قائمة المواضيع، وحالة المراجعة (لم يبدأ / جارٍ / تمت).'},
      {name:'Google Drive', url:'https://drive.google.com', icon:'drive', desc:'تخزين ومزامنة ملفاتك ونسخ احتياطي سحابي.', use:'ارفع ملفاتك المهمة في مجلدات واضحة (Semester / Subject)، وفعّل النسخ الاحتياطي من الهاتف.'},
      {name:'Anki', url:'https://apps.ankiweb.net', icon:'anki', desc:'بطاقات مراجعة ذكية تعتمد على التكرار المتباعد.', use:'حوّل التعريفات والمصطلحات إلى بطاقات سؤال/جواب، وراجع يومياً 10–15 دقيقة.'},
      {name:'YouTube', url:'https://www.youtube.com', icon:'youtube', desc:'شروحات مرئية تساعد على فهم الموضوعات المعقدة.', use:'ابحث باسم الموضوع + شرح، وشاهد بتركيز مع إيقاف وتدوين، لا كمشاهدة سلبية.'},
      {name:'ChatGPT', url:'https://chatgpt.com', icon:'chatgpt', desc:'مساعد ذكي لشرح المفاهيم وتوليد أسئلة تدريبية.', use:'اطلب شرحاً مبسطاً، أو لخص شيتك بعد قراءته، أو اطلب أسئلة تدريبية — ثم تحقق من الإجابات من مصادرك.'},
      {name:'Google Docs', url:'https://docs.google.com', icon:'docs', desc:'كتابة ومشاركة الملاحظات والتقارير بسهولة.', use:'اكتب ملخصاتك بعد كل محاضرة، وشاركها مع زملائك للمراجعة الجماعية.'},
      {name:'Forest', url:'https://www.forestapp.cc', icon:'forest', desc:'تطبيق يساعدك على التركيز وتقليل استخدام الهاتف.', use:'شغّل جلسة تركيز أثناء المذاكرة (25–50 دقيقة) واجعل الهاتف بعيداً.'},
    ];
    return `
    <section class="page-hero small reveal">
      <div class="page-hero-bg plain"></div>
      <div class="page-hero-content">
        <a class="crumb dark" href="#/">${svg.back} الرئيسية</a>
        <div class="eyebrow">STUDY SMART</div>
        <h1>دليلك للتفوق الجامعي</h1>
        <p>مهارات دراسية، أدوات ذكية، ونصائح عملية تساعدك تذاكر بذكاء وتوازن بين الدراسة والحياة.</p>
      </div>
    </section>

    <section class="section reveal">
      <div class="section-head">
        <div>
          <div class="eyebrow">المهارات الدراسية</div>
          <h2 class="section-title">مهارات تخليك <span class="gold">أقوى</span></h2>
          <p class="section-desc">طرق مثبتة تساعدك تفهم وتراجع وتستعد للامتحان بثقة.</p>
        </div>
      </div>
      <div class="grid-3">
        ${skills.map((s,i)=>`<div class="feature-card tip-article"><div class="tip-num"></div><h3>${esc(s[0])}</h3><p>${esc(s[1])}</p></div>`).join('')}
      </div>
    </section>

    <section class="section reveal">
      <div class="section-head">
        <div>
          <div class="eyebrow">أدوات تقنية تساعدك</div>
          <h2 class="section-title">أدوات <span class="gold">ذكية</span> للدراسة</h2>
          <p class="section-desc">استخدم التقنية لصالحك: تنظيم، تركيز، مراجعة، وفهم أعمق.</p>
        </div>
      </div>
      <div class="tools-list">
        ${tools.map(t => toolCard(t)).join('')}
      </div>
    </section>

    <section class="section reveal">
      <div class="section-head">
        <div>
          <div class="eyebrow">ما وراء المحاضرات</div>
          <h2 class="section-title">مهارات تبني <span class="gold">مستقبلك</span></h2>
          <p class="section-desc">الدرجة مهمة، لكن ليست كل شيء. ابنِ مهارات تميّزك كمختبري وطالب واعٍ.</p>
        </div>
      </div>
      <div class="grid-3">
        ${[
          ['Computer & Digital Skills','تعلم أساسيات Excel، PowerPoint، والبحث الأكاديمي. هذه مهارات تخدمك في التقارير والعروض والبحث.'],
          ['English for Medical Students','قوّي مصطلحاتك الطبية بالإنجليزية قليلاً كل يوم. اقرأ الملخصات، واحفظ المصطلحات في سياقها.'],
          ['Scientific Research Basics','تعرّف على كيفية قراءة ورقة علمية، صياغة سؤال بحثي، والتمييز بين المصدر القوي والضعيف.'],
          ['Communication Skills','مهارة التواصل مهمة في المختبر والمستشفى: وضوح، احترام، وكتابة تقارير مفهومة.'],
          ['Personal Branding','ابنِ حضوراً مهنياً نظيفاً: LinkedIn، سيرة بسيطة، ومشاركة ما تتعلمه بشكل مفيد.'],
          ['Time & Energy Management','نظّم أسبوعك، لا يومك فقط. ضع أولويات، واترك مساحة للراحة والنوم والعبادة.'],
        ].map(x=>`<div class="feature-card"><div class="feature-icon" style="background:rgba(111,99,166,.08);color:#6F63A6">${svg.book}</div><h3>${esc(x[0])}</h3><p>${esc(x[1])}</p></div>`).join('')}
      </div>
    </section>

    <section class="section reveal">
      <div class="section-head">
        <div>
          <div class="eyebrow">AI & MLS</div>
          <h2 class="section-title">الذكاء الاصطناعي في خدمة <span class="gold">المختبرات</span></h2>
          <p class="section-desc">استخدم الذكاء الاصطناعي كمساعد للتعلم والفهم — مع التحقق دائماً من المصادر.</p>
        </div>
      </div>
      <div class="grid-2">
        ${[
          ['تلخيص الشيتات','اطلب تلخيصاً منظماً بعد أن تقرأ الشيت بنفسك، ثم قارن الملخص بالمصدر.','soft'],
          ['شرح المفاهيم الصعبة','اطلب شرحاً مبسطاً بمثال، ثم أعد صياغته بكلماتك.','soft'],
          ['توليد أسئلة تدريبية','اطلب MCQ للتدريب، لكن راجع صحة السؤال والإجابة من الشيت.','soft'],
          ['تنظيم خطة مذاكرة','أعطه موادك والوقت المتاح، واطلب خطة أسبوعية واقعية قابلة للتنفيذ.','soft'],
        ].map(x=>`<div class="feature-card"><div class="feature-icon">${svg.check}</div><h3>${esc(x[0])}</h3><p>${esc(x[1])}</p></div>`).join('')}
      </div>
      <div class="disclaimer-box" style="margin-top:20px">
        <div class="disclaimer-icon">!</div>
        <div><h3>تنبيه مهم</h3><p>الذكاء الاصطناعي أداة مساعدة وليس مصدراً نهائياً. لا تعتمد عليه وحده في المعلومات الطبية؛ راجع دائماً الشيت، المرجع، أو الدكتور.</p></div>
      </div>
    </section>

    ${mcqTipsSection()}
    ${quoteSection()}
    ${videosSection()}
    `;
  }

  function toolCard(t){
    const icon = toolIcon(t.icon);
    const link = t.url ? `<a class="tool-link" href="${esc(t.url)}" target="_blank" rel="noopener">فتح الأداة ${svg.arrow}</a>` : '';
    return `
    <div class="tool-card">
      <div class="tool-icon">${icon}</div>
      <div class="tool-body">
        <div class="tool-top"><h3>${esc(t.name)}</h3>${link}</div>
        <p class="tool-desc">${esc(t.desc)}</p>
        <p class="tool-use"><span class="use-label">كيف تستخدمه؟</span> ${esc(t.use)}</p>
      </div>
    </div>`;
  }

  function toolIcon(name){
    const map = {
      notion:`<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 6h7l3 3v9H7z"/><path d="M14 6v3h3"/></svg>`,
      drive:`<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 4h8l4 7-4 7H8L4 11z"/><path d="M8 4l4 7 4-7M4 11h8l4 7"/></svg>`,
      anki:`<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="4" width="14" height="16" rx="2.5"/><path d="M8 8h8M8 12h5"/></svg>`,
      youtube:`<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="7" width="18" height="10" rx="3"/><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none"/></svg>`,
      chatgpt:`<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="8"/><path d="M8 12h8M12 8v8"/></svg>`,
      docs:`<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 3h7l3 3v15H7z"/><path d="M14 3v3h3M9 12h6M9 16h6"/></svg>`,
      forest:`<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3c2.5 2 4 4.5 4 7a4 4 0 1 1-8 0c0-2.5 1.5-5 4-7z"/><path d="M12 14v7M9 21h6"/></svg>`,
    };
    return map[name] || map.docs;
  }

  // ---------- Quote / Message ----------
  function quoteSection(){
    const quoteText = (CFG.quote && CFG.quote.text) ? CFG.quote.text : '';
    const author = (CFG.quote && CFG.quote.author) ? CFG.quote.author : 'لطفي أحمد';
    const title = (CFG.quote && CFG.quote.title) ? CFG.quote.title : 'رسالة إلى طالب الجامعة';
    if(!quoteText){
      return `
      <section class="section reveal">
        <div class="quote-section">
          <div class="quote-inner">
            <div class="eyebrow">رسالة إلى طالب الجامعة</div>
            <div class="quote-mark">“</div>
            <h2 class="quote-title">${esc(title)}</h2>
            <div class="quote-body" style="color:#7a7570">نص الرسالة يُضاف من ملف <code>config.js</code> في الحقل <code>quote.text</code> (يُكتب كما هو بدون تغيير).</div>
            <div class="quote-author">— ${esc(author)}</div>
          </div>
        </div>
      </section>`;
    }
    return `
    <section class="section reveal">
      <div class="quote-section">
        <div class="quote-inner">
          <div class="eyebrow">رسالة إلى طالب الجامعة</div>
          <div class="quote-mark">“</div>
          <h2 class="quote-title">${esc(title)}</h2>
          <div class="quote-body">${esc(quoteText)}</div>
          <div class="quote-author">— ${esc(author)}</div>
          <div class="quote-note">هذه الرسالة منشورة بنصّها كما وردت عن صاحبها، لما تحمل من معنى يلامس واقع الطالب الجامعي.</div>
        </div>
      </div>
    </section>`;
  }

  // ---------- Lab Life ----------
  function renderLabLife(){
    const items = [
      {en:'Microscope', ar:'المجهر', desc:'أداة أساسية لرؤية ما لا تُراه العين. تعلّم ضبط العدسات والإضاءة خطوة بخطوة.', img:'https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&w=1200&q=75'},
      {en:'Lab Coats & PPE', ar:'المعطف والوقاية', desc:'المعطف والقفازات والنظارات ليست شكليات — بل خط دفاعك الأول.', img:'https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&w=1200&q=75'},
      {en:'Sample Collection', ar:'جمع العينات', desc:'دقة جمع العينة تحفظ معنى النتيجة. خطأ صغير هنا قد يغيّر التشخيص.', img:'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1200&q=75'},
      {en:'Lab Bench', ar:'بيئة العمل', desc:'بنش نظيف ومنظم يعني نتائج أوثق وحوادث أقل. النظام عادة مخبرية.', img:'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=1200&q=75'},
      {en:'Blood & Hematology', ar:'الدم وأمراض الدم', desc:'من السحب إلى الشريحة إلى القراءة تحت المجهر — هنا تبدأ قصة كثيرة من التشخيصات.', img:'https://images.unsplash.com/photo-1615461066841-6116e61058f4?auto=format&fit=crop&w=1200&q=75'},
      {en:'Teamwork', ar:'العمل الجماعي', desc:'المختبر فريق. اسأل، شارك، وتعلم من زملائك — وأعلِمهم ما تتقنه.', img:'https://images.unsplash.com/photo-1581093588401-fbb62a02f120?auto=format&fit=crop&w=1200&q=75'},
    ];
    return `
    <section class="page-hero reveal">
      <div class="page-hero-bg"><img src="https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&w=1600&q=75" alt="Lab Life"><div class="overlay"></div></div>
      <div class="page-hero-content">
        <a class="crumb" href="#/">${svg.back} الرئيسية</a>
        <div class="eyebrow light">LAB LIFE</div>
        <h1>حياة المختبر</h1>
        <p>المختبر ليس مكاناً مخيفاً — بل مساحة تكتشف فيها العلم بيديك. هنا لمحات من عالم طالب المختبرات الطبية.</p>
      </div>
    </section>

    <section class="section reveal">
      <div class="section-head">
        <div>
          <div class="eyebrow">Inside the Lab</div>
          <h2 class="section-title">عالمك <span class="gold">كمختبري</span></h2>
          <p class="section-desc">صور وأفكار قريبة من الواقع الذي ستعيشه في المختبر.</p>
        </div>
      </div>
      <div class="lab-grid">
        ${items.map(x=>`
          <article class="lab-card">
            <div class="lab-visual"><img src="${esc(x.img)}" alt="${esc(x.ar)}" loading="lazy"><div class="overlay"></div></div>
            <div class="lab-body"><span class="en">${esc(x.en)}</span><h3>${esc(x.ar)}</h3><p>${esc(x.desc)}</p></div>
          </article>`).join('')}
      </div>
    </section>

    <section class="section reveal">
      <div class="disclaimer-box">
        <div class="disclaimer-icon">✦</div>
        <div>
          <h3>نصيحة مختبرية</h3>
          <p>تعامل مع كل عينة كأنها مهمة، وكل خطوة كأن لها أثراً — لأن في المختبر التفاصيل الصغيرة تصنع فرقاً كبيراً. واسأل دائماً عندما لا تكون متأكداً.</p>
        </div>
      </div>
    </section>
    ${quoteSection()}
    `;
  }

  // ---------- Awareness / Beyond the Classroom ----------
  function renderAwareness() {
    const cards = ARTICLES.map(a => `
      <a class="awareness-card reveal" href="#/awareness/${esc(a.slug)}">
        <div class="awareness-visual">
          <img class="bg" src="${esc(a.image)}" alt="${esc(a.title)}" loading="lazy">
          <div class="overlay"></div>
          <span class="av-badge">${esc(a.tag)}</span>
        </div>
        <div class="awareness-body">
          <div class="tag">${esc(a.tag)}</div>
          <h3>${esc(a.title)}</h3>
          <p>${esc(a.excerpt)}</p>
          <div class="awareness-meta">
            <span class="pill">${esc(a.readTime)}</span>
            <span class="pill">قراءة داخل المنصة</span>
          </div>
        </div>
      </a>`).join('');

    return `
    <section class="page-hero reveal">
      <div class="page-hero-bg"><img src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1600&q=75" alt="مساحة وعي"><div class="overlay"></div></div>
      <div class="page-hero-content">
        <a class="crumb" href="#/">${svg.back} الرئيسية</a>
        <div class="eyebrow light">BEYOND THE CLASSROOM</div>
        <h1>مساحة وعي</h1>
        <p>قراءات ومقالات تساعدك على التفكير بوضوح، وتطوير مهاراتك، وحماية نفسك وعقلك في رحلة الجامعة.</p>
        <div class="hero-pills">
          <span class="pill pill-gold">قراءات تستحق وقتك</span>
          <span class="pill">معرفة + وعي</span>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-head reveal">
        <div>
          <div class="eyebrow">قراءات تستحق وقتك</div>
          <h2 class="section-title">مقالات <span class="gold">مختارة</span></h2>
          <p class="section-desc">محتوى مُعاد صياغته بأسلوب أصيل ومنظم، مع ذكر المصدر الأصلي بوضوح.</p>
        </div>
      </div>
      <div class="awareness-grid">${cards}</div>
    </section>`;
  }

  function renderArticle(slug) {
    const a = getArticle(slug);
    if(!a) return notFound();
    return `
    <section class="section" style="padding-top:26px">
      <div class="article-shell">
        <a class="crumb" href="#/awareness">${svg.back} مساحة وعي</a>
        <div class="article-hero reveal">
          <div class="eyebrow">${esc(a.tag)}</div>
          <h1>${esc(a.title)}</h1>
          <div class="article-meta">
            <span class="pill">بقلم: ${esc(a.author)}</span>
            <span class="pill">${esc(a.readTime)}</span>
            <span class="pill">مصدر: ${esc(a.sourceName)}</span>
          </div>
          <p class="article-lead">${esc(a.excerpt)}</p>
        </div>
        <div class="reveal">
          ${a.body}
        </div>
      </div>
    </section>`;
  }

  // ---------- Profile Page ----------
  function renderProfilePage() {
    const p = loadProfile() || {};
    const name = p.name || 'طالب/ـة';
    const uni = p.university === 'UST' ? 'جامعة العلوم والتقانة (UST)' : (p.university === 'other' ? (p.universityOther || 'جامعة أخرى') : '—');
    const level = p.level || '—';
    const sem = p.semester || '—';
    const program = p.program || '—';
    return `
    <section class="section" style="padding-top:26px">
      <div class="section-head reveal">
        <div>
          <div class="eyebrow">STUDENT PROFILE</div>
          <h2 class="section-title">ملف <span class="gold">الطالب</span></h2>
          <p class="section-desc">معلوماتك محفوظة على جهازك فقط، وتساعدك على تخصيص تجربتك داخل المنصة.</p>
        </div>
      </div>
      <div class="profile-page-card reveal">
        <div class="profile-welcome">
          <strong>مرحباً ${esc(name)}</strong>
          <span>يمكنك تعديل معلوماتك أو مسحها في أي وقت.</span>
        </div>
        <div class="profile-kv">
          <div class="item"><span class="k">الاسم</span><span class="v">${esc(name)}</span></div>
          <div class="item"><span class="k">الجامعة</span><span class="v">${esc(uni)}</span></div>
          <div class="item"><span class="k">المستوى الدراسي</span><span class="v">${esc(level)}</span></div>
          <div class="item"><span class="k">السمستر الحالي</span><span class="v">${esc(sem)}</span></div>
          <div class="item" style="grid-column:1/-1"><span class="k">التخصص / البرنامج</span><span class="v">${esc(program)}</span></div>
        </div>
        <div class="profile-actions" style="justify-content:flex-start;margin-top:22px">
          <button class="btn btn-primary" id="editProfilePageBtn">تعديل الملف</button>
          <button class="btn btn-soft" id="clearProfilePageBtn">مسح البيانات من هذا الجهاز</button>
        </div>
        <p class="muted-note" style="margin-top:16px">لا يتم إرسال هذه البيانات لأي خدمة خارجية. الخصوصية أولوية.</p>
      </div>
    </section>`;
  }

  // ---------- About ----------
  function renderAbout() {
    const links = CFG.links || {};
    const maeen = links.maeen || {};
    const owner = links.owner || {};
    const b = CFG.brand || {};
    const social = [
      {name:'Telegram', note:'قناة الشيتات والمنصة', url: links.telegramChannel, icon:'telegram'},
      {name:'TikTok', note:'@maeen.study', url: maeen.tiktok, icon:'tiktok'},
      {name:'YouTube', note:'@maeen.study1', url: maeen.youtube, icon:'youtube'},
      {name:'Telegram', note:'قناة مَعين', url: maeen.telegram, icon:'telegram'},
      {name:'Facebook', note:'maeen.study', url: maeen.facebook, icon:'facebook'},
      {name:'Instagram', note: maeen.instagram ? 'maeen.study' : 'سيُضاف قريبًا', url: maeen.instagram, icon:'instagram'},
    ];

    return `
    <section class="about-hero" aria-label="عن مَعين">
      <div class="about-hero-inner reveal">
        <p class="eyebrow about-eyebrow">عن مَعين <span class="about-eyebrow-sep" aria-hidden="true">|</span> <span class="about-eyebrow-en">ABOUT MAEEN</span></p>
        <h1 class="about-title">مَعين</h1>
        <p class="about-subtitle-en">A quiet companion for the medical laboratory journey</p>
        <p class="about-lead">مساحة تعليمية ومعرفية ترافق طالب علوم المختبرات الطبية بهدوء ووضوح — من أول شيت إلى آخر خطوة في الرحلة.</p>
      </div>
    </section>

    <section class="about-message-section reveal">
      <div class="about-message-inner">
        <figure class="about-message-card">
          <span class="about-message-mark" aria-hidden="true">
            <img src="assets/brand/01-mark-color-on-light.svg" alt="" width="34" height="34" loading="lazy">
          </span>
          <blockquote class="about-message-text">
            <p>مَعين مساحة تعليمية ومعرفية، تؤمن بأن العلم لا يقتصر على قاعة المحاضرات، وأن المعرفة الحقيقية تبدأ حين نشارك ما تعلمناه ونمد أيدينا لمن يبدأ الطريق بعدنا.</p>
            <p>نسعى إلى صناعة محتوى نافع، وتقديم أدوات تعليمية تساعد الطلاب على التعلم والتطور، وتفتح لهم آفاقاً جديدة في رحلتهم الأكاديمية.</p>
            <p>مَعين ليست مجرد ملفات أو شروحات؛ إنها فكرة تقوم على التعلم والمشاركة وصناعة الأثر.</p>
            <p class="about-message-motto">هنا.. تُروى الأرواح بعد طول ظمأ 🤍</p>
          </blockquote>
          <figcaption class="about-message-signature">مَعين</figcaption>
        </figure>
      </div>
    </section>

    <section class="about-pillars-section reveal" aria-label="قيم مَعين">
      <div class="about-pillars-inner">
        <div class="about-pillar">
          <span class="about-pillar-label">الهدف</span>
          <p>تسهيل الوصول إلى محتوى تعليمي واضح ومرتب.</p>
        </div>
        <div class="about-pillar">
          <span class="about-pillar-label">الأسلوب</span>
          <p>شرح مبسط، تصميم هادئ، وتجربة استخدام مريحة.</p>
        </div>
        <div class="about-pillar">
          <span class="about-pillar-label">الأثر</span>
          <p>معرفة تُشارك لتفيد، وتبقى، وتعين غيرها.</p>
        </div>
      </div>
    </section>

    <section class="section about-connect-section reveal">
      <div class="section-head about-connect-head">
        <div>
          <div class="eyebrow">MAEEN</div>
          <h2 class="section-title">تواصل مع <span class="gold">مَعين</span></h2>
          <p class="section-desc">حسابات المنصة الرسمية — تابع الجديد وكن قريبًا من المساحة.</p>
        </div>
      </div>
      <div class="about-social-grid">
        ${social.map(s => socialCard(s)).join('')}
      </div>
    </section>

    <section class="section reveal" style="padding-top:10px">
      <div class="owner-card about-owner-card">
        <div class="owner-avatar owner-avatar-photo"><img src="assets/images/owner-awab.jpg" alt="أواب محمد" width="180" height="180" loading="lazy"></div>
        <div class="owner-body">
          <div class="eyebrow">عن المطوّر</div>
          <h2>Awab Mohammed <span class="owner-name-en">| أواب محمد</span></h2>
          <p class="owner-title">طالب علوم المختبرات الطبية – جامعة العلوم والتقانة (UST).</p>
          <div class="owner-bio">
            <p>أؤمن أن المعرفة لا تكتمل بمجرد اكتسابها، بل تزداد قيمة حين نشاركها مع الآخرين، وأن أبسط فكرة قد تتحول إلى أثر كبير إذا وجدت من يؤمن بها ويعمل عليها.</p>
            <p>بدأت رحلتي مع مَعين من رغبة في مشاركة ما أتعلمه، وتقديم ما كنت أتمنى وجوده في بداية طريقي الدراسي. ومع الوقت، تحولت الفكرة إلى مساحة تعليمية ومعرفية تجمع بين العلم، والتقنية، وصناعة المحتوى، وتطوير أدوات تساعد الطلاب على التعلم بصورة أفضل.</p>
            <p>أهتم بعلوم المختبرات الطبية، والتقنية، والذكاء الاصطناعي، وتصميم التجارب التعليمية الرقمية. وأسعى من خلال هذه الاهتمامات إلى استكشاف طرق جديدة تجعل المعرفة أقرب، والتعلم أكثر فاعلية، والمشاركة أكثر أثراً.</p>
            <p>مَعين ليست مجرد منصة أو مجموعة ملفات؛ إنها فكرة أؤمن بها، ورحلة أتعلم من خلالها بقدر ما أشارك الآخرين.</p>
            <p>أصنع، أتعلّم، أجرّب، وأشارك الرحلة كما هي؛ مؤمناً بأن الأثر لا يُقاس دائماً بحجمه، بل بما يتركه في حياة الآخرين.</p>
            <p class="owner-signature-line"><strong>MAEEN | مَعين</strong><br>هنا.. تُروى الأرواح بعد طول ظمأ 🤍</p>
          </div>
          <div class="owner-links">
            ${ownerLink(CFG.links.owner.tiktok, 'TikTok', 'tiktok')}
            ${ownerLink(CFG.links.owner.whatsapp, 'WhatsApp', 'whatsapp')}
            ${ownerLink(CFG.links.owner.telegram, 'Telegram', 'telegram')}
            ${ownerLink(CFG.links.owner.facebook, 'Facebook', 'facebook')}
            ${ownerLink(CFG.links.owner.instagram, 'Instagram', 'instagram')}
            ${ownerLink(CFG.links.owner.x, 'X', 'x')}
            ${ownerLink(CFG.links.owner.email ? `mailto:${CFG.links.owner.email}` : '', 'Email', 'email')}
          </div>
        </div>
      </div>

      <div class="disclaimer-box about-disclaimer">
        <div class="disclaimer-icon" aria-hidden="true">!</div>
        <div>
          <h3>تنويه</h3>
          <p>مَعين منصة تعليمية لتنظيم ومشاركة المحتوى الدراسي. المحتوى مستمد من مقررات وتجربة طلاب علوم المختبرات الطبية (Batch 31) في جامعة العلوم والتقانة (UST)، وهو مناسب خاصة لطلاب Batch 32 وقد يفيد طلاب المختبرات الطبية في جامعات أخرى. لا تدّعي المنصة تمثيل المنهج الرسمي لأي جامعة أو استبدال المراجع الأكاديمية المعتمدة. جميع الحقوق للجهات الأصلية.</p>
        </div>
      </div>
    </section>
    `;
  }

  function socialCard(s){
    const has = s.url && s.url.trim().length > 5;
    const inner = `
      <div class="social-icon">${socialIcon(s.icon)}</div>
      <div class="social-body">
        <strong>${esc(s.name)}</strong>
        <span class="${has?'':'missing-link'}">${has ? esc(s.note||s.url) : 'سيُضاف قريباً'}</span>
      </div>
      <span class="social-arrow">${has ? svg.arrow : ''}</span>`;
    return has
      ? `<a class="social-card" href="${esc(s.url)}" target="_blank" rel="noopener">${inner}</a>`
      : `<div class="social-card disabled" aria-disabled="true">${inner}</div>`;
  }

  function ownerLink(label, url, icon){
    const has = url && url.trim().length > 3;
    if(!has) return `<span class="owner-link disabled" aria-disabled="true">${esc(label)} <small style="opacity:.6">(لاحقاً)</small></span>`;
    return `<a class="owner-link" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;
  }

  function socialIcon(name){
    const common = 'width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"';
    const map = {
      tiktok:`<svg ${common}><path d="M14 3v10.2a3.7 3.7 0 1 1-3-3.6V6.4a7 7 0 1 0 6 6.9V8a8 8 0 0 0 3 1.8V6.5A5 5 0 0 1 17 3z"/></svg>`,
      telegram:`<svg ${common}><path d="M21 5 3 12l7 2 2 6 3-4 4 3z"/></svg>`,
      youtube:`<svg ${common}><rect x="3" y="7" width="18" height="10" rx="3"/><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none"/></svg>`,
      facebook:`<svg ${common}><path d="M14 8h2V5h-2a4 4 0 0 0-4 4v2H8v3h2v6h3v-6h3l1-3h-4V9a1 1 0 0 1 1-1z"/></svg>`,
      instagram:`<svg ${common}><rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="12" cy="12" r="3.5"/><circle cx="17.2" cy="6.8" r=".8" fill="currentColor" stroke="none"/></svg>`,
    };
    return map[name] || map.telegram;
  }

  // ---------- 404 / search / routing ----------
  function notFound(msg){
    return `
    <section class="page-hero small reveal">
      <div class="page-hero-bg plain"></div>
      <div class="page-hero-content">
        <a class="crumb dark" href="#/">${svg.back} الرئيسية</a>
        <h1>المحتوى غير موجود</h1>
        <p>${esc(msg||'الرابط الذي فتحته غير صحيح أو أن المحتوى غير متاح.')}</p>
        <div style="margin-top:20px"><a class="btn btn-primary" href="#/">العودة للرئيسية</a></div>
      </div>
    </section>`;
  }

  let searchFilter = 'all';
  function openSearch() {
    const ov = $('#searchOverlay');
    ov.classList.add('open');
    ov.setAttribute('aria-hidden','false');
    document.body.style.overflow = 'hidden';
    setTimeout(()=>$('#searchInput').focus(), 60);
    renderSearchResults();
  }
  function closeSearch() {
    const ov = $('#searchOverlay');
    ov.classList.remove('open');
    ov.setAttribute('aria-hidden','true');
    document.body.style.overflow = '';
  }
  function renderSearchResults() {
    const q = ($('#searchInput').value || '').trim().toLowerCase();
    const res = $('#searchResults');
    if (!q) {
      res.innerHTML = `<div class="search-empty">اكتب اسم مادة أو شيت للبحث (مثال: Anatomy، Physiology، محاضرة 1...).</div>`;
      return;
    }
    const subjects = allSubjects().filter(s => (searchFilter==='all' || s.semId===searchFilter));
    const items = allItems().filter(it => (searchFilter==='all' || it.subject.semId===searchFilter));
    const subMatches = subjects.filter(s => (s.ar+' '+s.en+' '+s.key).toLowerCase().includes(q)).slice(0,6);
    const itemMatches = items.filter(it => (it.name+' '+it.file+' '+it.subject.ar+' '+it.subject.en).toLowerCase().includes(q)).slice(0,20);

    const hi = (text) => {
      const t = String(text);
      const i = t.toLowerCase().indexOf(q);
      if (i < 0) return esc(t);
      return esc(t.slice(0,i)) + '<mark>' + esc(t.slice(i,i+q.length)) + '</mark>' + esc(t.slice(i+q.length));
    };

    let html = '';
    if (subMatches.length) {
      html += `<div class="sr-group"><div class="sr-group-title">مواد</div>`;
      html += subMatches.map(s => `
        <a class="sr-item" href="#/semester/${esc(s.semId)}/subject/${esc(s.slug)}" data-close-search>
          <div class="sr-icon">${sIcon(s.icon)}</div>
          <div class="sr-body"><strong>${hi(s.ar)}</strong><small>${esc(s.en)} · ${esc(s.semAr)} · ${num(s.count)} ملف</small></div>
          <span class="sr-arrow">${svg.arrow}</span>
        </a>`).join('');
      html += `</div>`;
    }
    if (itemMatches.length) {
      html += `<div class="sr-group"><div class="sr-group-title">ملفات / شيتات</div>`;
      html += itemMatches.map(it => `
        <a class="sr-item" href="${esc(fileOpenUrl(it.path))}" target="_blank" rel="noopener" data-close-search>
          <div class="sr-icon kind-${esc(iconFor(it.kind))}">${svg[iconFor(it.kind)]||svg.file}</div>
          <div class="sr-body"><strong>${hi(it.name)}</strong><small>${esc(it.subject.ar)} · ${esc(it.group)} · ${esc(kindLabel(it.kind))}</small></div>
          <span class="sr-arrow">${svg.eye}</span>
        </a>`).join('');
      html += `</div>`;
    }
    if (!html) html = `<div class="search-empty">لا توجد نتائج مطابقة لـ «${esc(q)}».</div>`;
    res.innerHTML = html;
    $$('#searchResults [data-close-search]').forEach(a => a.addEventListener('click', closeSearch));
  }

  // ---------- Router ----------
  function parseHash(){
    const h = (location.hash || '#/').replace(/^#/, '');
    const parts = h.split('/').filter(Boolean);
    return parts;
  }
  function route() {
    closeSearch();
    const raw = location.hash.replace(/^#/, '') || '/';
    const path = raw.startsWith('/') ? raw : '/' + raw;
    const parts = path.split('/').filter(Boolean);
    let title = SITE_NAME;
    let html = '';

    if (parts.length === 0) {
      html = renderHome();
      title = `${SITE_NAME} | منصة تعليمية لطلاب علوم المختبرات الطبية`;
    } else if (parts[0] === 'semester' && parts[2] === 'subject' && parts[3]) {
      html = renderSubject(parts[1], parts[3]);
      const {sem, sub} = getSubject(parts[1], parts[3]);
      title = sub ? `${sub.ar} | ${SITE_NAME}` : SITE_NAME;
      if(sub) trackEvent('subject_view', {subject_slug:sub.slug, subject_name:sub.en||sub.slug, semester_id:sem.id});
    } else if (parts[0] === 'semester' && parts[1]) {
      html = renderSemester(parts[1]);
      const sem = getSemester(parts[1]);
      title = sem ? `${sem.ar} | ${SITE_NAME}` : SITE_NAME;
    } else if (parts[0] === 'qbank' && parts[1] && parts[2]) {
      const sheetEnc = parts.slice(2).join('/');
      const qkey = parts[1] + '::' + decodeURIComponent(sheetEnc);
      const prior = loadQState(qkey);
      html = renderQuiz(parts[1], sheetEnc);
      title = `اختبار | ${SITE_NAME}`;
      if(!prior) trackEvent('quiz_start', {subject_slug:parts[1]});
    } else if (parts[0] === 'qbank' && parts[1]) {
      html = renderQBankSubject(parts[1]);
      const qsub = subjectBySlug(parts[1]);
      title = qsub ? `بنك أسئلة ${qsub.ar} | ${SITE_NAME}` : `بنك الأسئلة | ${SITE_NAME}`;
      trackEvent('qbank_open', {subject_slug:parts[1]});
    } else if (parts[0] === 'qbank') {
      html = renderQBank();
      title = `بنك الأسئلة | ${SITE_NAME}`;
      trackEvent('qbank_open');
    } else if (parts[0] === 'study-smart') {
      html = renderStudySmart();
      title = `دليل الطالب | ${SITE_NAME}`;
    } else if (parts[0] === 'lab-life') {
      html = renderLabLife();
      title = `Lab Life | ${SITE_NAME}`;
    } else if (parts[0] === 'awareness' && parts[1]) {
      html = renderArticle(parts[1]);
      const art = getArticle(parts[1]);
      title = art ? `${art.title} | ${SITE_NAME}` : `مساحة وعي | ${SITE_NAME}`;
      if(art) trackEvent('article_open', {article:art.slug});
    } else if (parts[0] === 'awareness') {
      html = renderAwareness();
      title = `مساحة وعي | ${SITE_NAME}`;
      trackEvent('awareness_open');
    } else if (parts[0] === 'profile') {
      html = renderProfilePage();
      title = `ملف الطالب | ${SITE_NAME}`;
    } else if (parts[0] === 'about') {
      html = renderAbout();
      title = `عن مَعين | ${SITE_NAME}`;
    } else {
      html = notFound();
      title = `غير موجود | ${SITE_NAME}`;
    }

    document.title = title;
    const app = $('#app');
    app.innerHTML = html;
    window.scrollTo({top:0, behavior:'instant'});
    bindAfterRender();
    setActiveNav(path);
    trackPage(path, title);
  }
  // ---------- extra bindings (unified) ----------
  function bindAfterRender(){
    // Reveal-on-scroll (restored) with failsafes: never leave content hidden.
    const revealEls = $$('.reveal');
    const showReveal = (el) => el.classList.add('visible');
    revealEls.forEach(showReveal); // immediate failsafe (content always visible)
    // Then animate elements that enter viewport (subtle). If IO unsupported, they stay visible.
    try {
      if ('IntersectionObserver' in window) {
        // reset below-the-fold elements so they can animate in
        const vh = window.innerHeight || 800;
        revealEls.forEach(el => { const r = el.getBoundingClientRect(); if (r.top > vh * 0.92) el.classList.remove('visible'); });
        const io = new IntersectionObserver((entries) => {
          entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); } });
        }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
        revealEls.forEach(el => { if (!el.classList.contains('visible')) io.observe(el); });
        // absolute failsafe
        setTimeout(()=> revealEls.forEach(showReveal), 1800);
      }
    } catch(e) { revealEls.forEach(showReveal); }
    bindQuiz();

    // Semester page: sort subjects
    const sortSel = $('#subjectSort');
    const subjectsGrid = $('#subjectsGrid');
    if(sortSel && subjectsGrid) sortSel.addEventListener('change', () => {
      const cards = $$('.subject-card', subjectsGrid);
      const mode = sortSel.value;
      if(mode === 'name') cards.sort((a,b)=>(a.dataset.name||'').localeCompare(b.dataset.name||'', 'ar'));
      else if(mode === 'count') cards.sort((a,b)=>(+b.dataset.count||0)-(+a.dataset.count||0));
      else cards.sort((a,b)=>(+a.dataset.order||0)-(+b.dataset.order||0));
      cards.forEach((c,i)=>{ c.dataset.order = c.dataset.order || i; subjectsGrid.appendChild(c); });
    });

    // Subject page: search inside materials and filter by group tabs
    const matSearch = $('#materialSearch');
    const matList = $('#materialsList');
    const matEmpty = $('#materialsEmpty');
    let activeGroup = '__all';
    const applyMaterialFilter = () => {
      if(!matList) return;
      const q = (matSearch?.value || '').trim().toLowerCase();
      let shown = 0;
      $$('.material-group', matList).forEach(group => {
        const groupMatches = activeGroup === '__all' || group.dataset.group === activeGroup;
        let rowsShown = 0;
        $$('.material-row', group).forEach(row => {
          const ok = groupMatches && (!q || (row.textContent||'').toLowerCase().includes(q));
          row.style.display = ok ? '' : 'none';
          if(ok) rowsShown++;
        });
        group.style.display = rowsShown ? '' : 'none';
        shown += rowsShown;
      });
      if(matEmpty) matEmpty.style.display = shown ? 'none' : '';
    };
    if(matSearch) matSearch.addEventListener('input', applyMaterialFilter);
    $$('#groupTabs .chip').forEach(chip => chip.addEventListener('click', () => {
      $$('#groupTabs .chip').forEach(c=>c.classList.remove('active'));
      chip.classList.add('active');
      activeGroup = chip.dataset.group || '__all';
      applyMaterialFilter();
    }));

    $$('[data-video-embed]').forEach(el => {
      const play = () => {
        const id = el.getAttribute('data-video-embed') || '';
        if(!id || !/^[A-Za-z0-9_-]{6,}$/.test(id)) {
          const u = el.getAttribute('data-video-url');
          if(u) window.open(u, '_blank', 'noopener');
          return;
        }
        trackEvent('video_play_inline', {video_id:id});
        const box = el.closest('.video-card') || el;
        let embed = box.querySelector('.video-embed');
        if(!embed){
          embed = document.createElement('div');
          embed.className = 'video-embed';
          embed.innerHTML = `<iframe src="https://www.youtube.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0" title="YouTube video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe>`;
          box.appendChild(embed);
        }
        embed.scrollIntoView({behavior:'smooth', block:'center'});
        el.style.display='none';
      };
      el.addEventListener('click', play);
      el.addEventListener('keydown', (e)=>{ if(e.key==='Enter' || e.key===' '){ e.preventDefault(); play(); }});
    });

    const editProfilePageBtn = $('#editProfilePageBtn');
    if(editProfilePageBtn) editProfilePageBtn.addEventListener('click', ()=>showProfileModal('edit'));
    const clearProfilePageBtn = $('#clearProfilePageBtn');
    if(clearProfilePageBtn) clearProfilePageBtn.addEventListener('click', ()=>{
      if(confirm('مسح بيانات ملف الطالب من هذا الجهاز؟')){
        clearProfile(); localStorage.removeItem('maeen_profile_prompted_v1'); syncProfileUI(); route(); toast('تم مسح البيانات من هذا الجهاز'); trackEvent('profile_clear');
      }
    });

    $$('.share-btn').forEach(btn => btn.addEventListener('click', async () => {
      const url = btn.dataset.url || '';
      try{
        if(navigator.share) await navigator.share({title:btn.dataset.title||'مَعين', url});
        else if(navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(url);
        else { const ta=document.createElement('textarea'); ta.value=url; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
        toast('تم نسخ الرابط');
      }catch(e){}
    }));

    $$('a[href]').forEach(a=>{
      const href=a.getAttribute('href')||'';
      if(href.includes('MLS%20Batch%2031') || href.includes('MLS Batch 31')){
        a.addEventListener('click', ()=>{
          trackEvent(a.hasAttribute('download') ? 'file_download' : 'file_open', {file_ext:(href.split('?')[0].split('.').pop()||'').toLowerCase().slice(0,5)});
        });
      }
    });
  }

  function init() {
    const year = $('#year');
    if (year) year.textContent = new Date().getFullYear();
    initAnalytics();

    // drawer
    const drawer = $('#mobileDrawer');
    const openDrawer = () => { drawer.classList.add('open'); drawer.setAttribute('aria-hidden','false'); $('#menuToggle').setAttribute('aria-expanded','true'); document.body.style.overflow='hidden'; trackEvent('menu_open',{menu:'drawer'}); };
    const closeDrawer = () => { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden','true'); $('#menuToggle').setAttribute('aria-expanded','false'); document.body.style.overflow=''; };
    $('#menuToggle').addEventListener('click', () => drawer.classList.contains('open') ? closeDrawer() : openDrawer());
    $('#drawerClose').addEventListener('click', closeDrawer);
    $('#drawerBackdrop').addEventListener('click', closeDrawer);
    $$('.drawer-link', drawer).forEach(a=>a.addEventListener('click', closeDrawer));
    // telegram link in drawer
    const dt = $('#drawerTelegram');
    if (dt && CFG.links && CFG.links.telegramChannel) { dt.href = CFG.links.telegramChannel; if(!CFG.links.telegramChannel){ dt.style.display='none'; } }

    // more sheet
    const more = $('#moreSheet');
    const openMore = ()=>{ more.classList.add('open'); more.setAttribute('aria-hidden','false'); $('#moreBtn').setAttribute('aria-expanded','true'); trackEvent('menu_open',{menu:'more_sheet'}); };
    const closeMore = ()=>{ more.classList.remove('open'); more.setAttribute('aria-hidden','true'); $('#moreBtn').setAttribute('aria-expanded','false'); };
    $('#moreBtn').addEventListener('click', (e)=>{ e.preventDefault(); more.classList.contains('open')?closeMore():openMore(); });
    $('#moreBackdrop').addEventListener('click', closeMore);
    $$('[data-close-more]', more).forEach(a=>a.addEventListener('click', closeMore));

    // search
    $('#openSearch').addEventListener('click', openSearch);
    $('#closeSearch').addEventListener('click', closeSearch);
    $('#searchOverlay').addEventListener('click', (e)=>{ if(e.target.id==='searchOverlay') closeSearch(); });
    $('#searchInput').addEventListener('input', renderSearchResults);
    $$('.search-filters .chip').forEach(ch => ch.addEventListener('click', () => {
      $$('.search-filters .chip').forEach(c=>c.classList.remove('active'));
      ch.classList.add('active');
      searchFilter = ch.dataset.filter || 'all';
      renderSearchResults();
    }));
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = (document.activeElement && document.activeElement.tagName) || '';
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') { e.preventDefault(); openSearch(); }
      }
      if (e.key === 'Escape') { closeSearch(); closeDrawer(); closeMore(); closeProfileModal(); }
    });

    // profile
    const profilePill = $('#profilePill');
    if(profilePill) profilePill.addEventListener('click', ()=>{ trackEvent('profile_open_edit'); showProfileModal('edit'); });
    const profileSkip = $('#profileSkip');
    if(profileSkip) profileSkip.addEventListener('click', ()=>{ localStorage.setItem('maeen_profile_prompted_v1','1'); closeProfileModal(); trackEvent('profile_skip');  });
    const profileClear = $('#profileClear');
    if(profileClear) profileClear.addEventListener('click', ()=>{ if(confirm('مسح بيانات ملف الطالب من هذا الجهاز؟')){ clearProfile(); localStorage.removeItem('maeen_profile_prompted_v1'); closeProfileModal(); syncProfileUI(); toast('تم مسح البيانات من هذا الجهاز'); trackEvent('profile_clear'); } });
    const uniSel = $('#pfUniversity');
    if(uniSel) uniSel.addEventListener('change', ()=>{ $('#pfOtherUniWrap').style.display = uniSel.value==='other' ? 'flex':'none'; });
    const pForm = $('#profileForm');
    if(pForm) pForm.addEventListener('submit', (e)=>{
      e.preventDefault();
      const data = {
        name: ($('#pfName').value||'').trim().slice(0,40),
        university: ($('#pfUniversity').value||'').trim(),
        universityOther: ($('#pfUniversityOther').value||'').trim().slice(0,60),
        level: ($('#pfLevel').value||'').trim(),
        semester: ($('#pfSemester').value||'').trim(),
        program: ($('#pfProgram').value||'').trim().slice(0,60),
        updatedAt: new Date().toISOString()
      };
      saveProfile(data);
      localStorage.setItem('maeen_profile_prompted_v1','1');
      closeProfileModal();
      syncProfileUI();
      toast(data.name ? `مرحباً ${data.name}، رحلتك في عالم علوم المختبرات الطبية تبدأ من هنا.` : 'تم حفظ ملفك. يمكنك تعديله لاحقاً.');
      trackEvent('profile_save', {has_name: !!data.name, has_university: !!(data.university||data.universityOther), has_level: !!data.level, has_semester: !!data.semester, has_program: !!data.program});
    });
    const pModal = $('#profileModal');
    if(pModal) pModal.addEventListener('click', (e)=>{ if(e.target.classList.contains('profile-backdrop')) { if(localStorage.getItem('maeen_profile_prompted_v1')==='1' || loadProfile()) closeProfileModal(); } });

    syncProfileUI();

    // Intro splash (restored) ? with hard failsafes so it can NEVER block content.
    const intro = $('#introSplash');
    const skipIntro = $('#introSkip');
    const finishIntro = () => {
      if(!intro) return;
      if(!intro.classList.contains('show')) return;
      intro.classList.add('leaving');
      setTimeout(()=>{ intro.classList.remove('show','leaving'); intro.setAttribute('aria-hidden','true'); try{ localStorage.setItem(INTRO_KEY,'1'); }catch(e){} }, 420);
    };
    if(intro){
      const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const seenIntro = (()=>{ try{ return localStorage.getItem(INTRO_KEY) === '1'; }catch(e){ return true; } })();
      // Failsafe: never allow intro to cover the page for more than 3.5s.
      setTimeout(()=>{ if(intro.classList.contains('show')) finishIntro(); }, 3500);
      if(!seenIntro){
        intro.classList.add('show');
        intro.setAttribute('aria-hidden','false');
        const introDelay = reduceMotion ? 350 : 2200;
        const timer = setTimeout(finishIntro, introDelay);
        if(skipIntro) skipIntro.addEventListener('click', ()=>{ clearTimeout(timer); try{ trackEvent('intro_skip'); }catch(e){} finishIntro(); }, {once:true});
        // Click anywhere on intro also dismisses (safe).
        intro.addEventListener('click', (e)=>{ if(e.target && e.target.id !== 'introSkip'){ clearTimeout(timer); finishIntro(); } }, {once:true});
      } else {
        intro.classList.remove('show','leaving');
        intro.setAttribute('aria-hidden','true');
      }
    }

    window.addEventListener('hashchange', route);
    route();
  }

  // ---------- Awareness articles (original summaries, with source) ----------
  const ARTICLES = [
    {
      slug: 'memory-techniques',
      tag: 'STUDY SMART',
      title: 'لن تنسى ما تتعلمه عندما تستخدم 3 تقنيات لتنشيط الذاكرة',
      excerpt: 'لماذا ننسى بعد المذاكرة؟ وكيف تجعل المعلومة تبقى أطول؟ خلاصة عملية مبنية على 3 تقنيات: الاستدعاء النشط، التدوين، والخطّاف الذهني.',
      image: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1600&q=75',
      author: 'Mohamed Shabka',
      sourceName: 'Substack - Mohamed Shabka',
      sourceUrl: 'https://moshabka.substack.com/p/3',
      date: '2024-10-14',
      readTime: '7 دقائق',
      body: `
        <p class="article-lead">كثير من طلاب الطب والمختبرات يذاكرون ساعات طويلة ثم يشعرون أن المعلومة تلاشت سريعاً. المشكلة غالباً ليست في "ضعف الذاكرة" بل في طريقة المذاكرة نفسها: القراءة السلبية تعطي شعوراً بالألفة، لكنها لا تبني استدعاءً قوياً وقت الامتحان. هذه خلاصة عملية لأفكار المقال، مع تطبيقات تناسب مواد MLS.</p>

        <div class="article-card">
          <h2>لماذا ننسى ما نذاكره؟</h2>
          <p>حين نعيد قراءة الشيت أو تلوين السطور، يظن الدماغ أنه فهم لأن المعلومة أصبحت مألوفة أمام العين. لكن الامتحان لا يسأل: "هل رأيت هذه المعلومة؟" بل: "هل تستطيع استرجاعها؟". لذلك مفتاح التثبيت هو تدريب الدماغ على الاسترجاع، لا زيادة التعرض السلبي للمحتوى.</p>
        </div>

        <div class="article-card">
          <h2>1) الاستدعاء النشط (Active Recall)</h2>
          <p>الاستدعاء النشط يعني أن تغلق المصدر وتحاول إخراج المعلومة من ذاكرتك بنفسك: سؤال، ملخص من الذاكرة، أو حل MCQ بدون النظر للشيت.</p>
          <h3>كيف يطبقه طالب علوم المختبرات الطبية؟</h3>
          <ul>
            <li>بعد قراءة صفحة في Physiology أو Biochemistry، أغلق الشيت واكتب 5 نقاط تتذكرها.</li>
            <li>حوّل عناوين المحاضرة إلى أسئلة: "ما وظيفة؟ ما الفرق بين؟ لماذا يحدث؟"</li>
            <li>استخدم بنك الأسئلة للاختبار الذاتي، ثم ارجع للشيت عند الخطأ فقط.</li>
            <li>في Hematology/Microbiology: انظر لصورة أو smear وحاول تذكر الاسم والصفة قبل قراءة التفسير.</li>
          </ul>
          <p><b>مثال عملي:</b> بدل إعادة قراءة Lecture of Enzymes، اسأل نفسك: ما تعريف الإنزيم؟ ما عوامل التأثير؟ ما الفرق بين competitive وnon-competitive inhibition؟ ثم راجع إجاباتك.</p>
        </div>

        <div class="article-card">
          <h2>2) التدوين (Note-taking)</h2>
          <p>التدوين ليس نسخ الشيت، بل إعادة تنظيمه بلغتك. عندما تكتب فكرة بصياغتك، أنت تجبر دماغك على الفهم والاختصار وربط النقاط.</p>
          <h3>طريقة بسيطة للتدوين</h3>
          <ul>
            <li>اكتب العنوان ثم 3-5 نقاط أساسية فقط.</li>
            <li>استخدم جدول مقارنة للمفاهيم المتشابهة (مثلاً أنواع المناعة، أنواع الأنسجة، أنواع anemia).</li>
            <li>ضع مصطلحاً إنجليزياً بجانب العربي: <span dir="ltr">Osmosis / الأسموزية</span>.</li>
            <li>اترك هامشاً لأسئلة "لماذا؟" و"كيف؟" لمراجعتها لاحقاً.</li>
          </ul>
          <p><b>مثال عملي:</b> في Histology دوّن جدول: نوع النسيج | الشكل | المكان | الوظيفة. جدول واحد أفضل من 3 صفحات نسخ.</p>
        </div>

        <div class="article-card">
          <h2>3) الخطّاف الذهني / ربط الذاكرة (Memory Hook)</h2>
          <p>الذاكرة تحتفظ بما له معنى أو صورة أو ارتباط. "الخطاف" هو رابط تساعد به عقلك على سحب المعلومة: قصة قصيرة، اختصار، صورة ذهنية، أو ربطها بمعلومة تعرفها.</p>
          <h3>أمثلة لطلاب MLS</h3>
          <ul>
            <li>اربط لون الأنبوب (Tube color) بنوع التحليل بصورة ثابتة في ذهنك.</li>
            <li>في Microbiology اربط شكل البكتيريا باسمها (Cocci = كروي، Bacilli = عصوي).</li>
            <li>حوّل خطوات عملية مخبرية إلى سلسلة سبب/نتيجة بدل حفظها كلمة كلمة.</li>
            <li>استخدم تشبيهاً بسيطاً: الإنزيم مثل "مفتاح" لمستقبل محدد (مع مراعاة الدقة العلمية).</li>
          </ul>
        </div>

        <div class="article-card">
          <h2>خطة تطبيق سريعة (20 دقيقة)</h2>
          <ul>
            <li><b>5 دقائق:</b> اقرأ جزءاً صغيراً من الشيت.</li>
            <li><b>5 دقائق:</b> أغلقه واكتب ما تتذكره (Active Recall).</li>
            <li><b>5 دقائق:</b> دوّن ملخصاً منظماً ونقّح الأخطاء.</li>
            <li><b>5 دقائق:</b> اصنع خطافاً/سؤالين MCQ لنفس الجزء.</li>
          </ul>
          <p>الخلاصة: لا تقيس مذاكرتك بعدد الصفحات، بل بقدرتك على استرجاع المعلومة بدون النظر للمصدر.</p>
        </div>

        <div class="article-source">
          <span class="source-badge">المصدر</span>
          <div>
            <div><b>كاتب المقال الأصلي:</b> Mohamed Shabka</div>
            <div style="margin-top:6px"><a href="https://moshabka.substack.com/p/3" target="_blank" rel="noopener">https://moshabka.substack.com/p/3</a></div>
            <div style="margin-top:8px;color:#6a655f;font-size:.84rem;line-height:1.8">هذه الصفحة خلاصة تعليمية مُعاد صياغتها وتنظيمها لطلاب الجامعة، وليست نسخة حرفية من المقال الأصلي.</div>
          </div>
        </div>
      `
    },
    {
      slug: 'harmful-relationships',
      tag: 'مساحة وعي',
      title: 'العلاقات المحرمة: لماذا تبدو صغيرة ثم تترك أثراً كبيراً؟',
      excerpt: 'قراءة توعوية هادئة عن الانجراف التدريجي، الفراغ العاطفي، وطرق حماية القلب وبناء حدود واضحة — بأسلوب محترم وغير وعظي جارح.',
      image: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=1600&q=75',
      author: 'مُ',
      sourceName: 'Substack - مُ',
      sourceUrl: 'https://v9lk.substack.com/p/d82',
      date: '2026-08-19',
      readTime: '6 دقائق',
      body: `
        <p class="article-lead">في حياة الجامعة قد يدخل الإنسان علاقة يبدو بدايتها "لطيفة" أو "عادية": رسالة، اهتمام، ثم تعلق. المشكلة أن ما يبدأ صغيراً قد يكبر أثره في القلب والوقت والدراسة والطمأنينة. هذه قراءة توعوية مختصرة تعيد تنظيم الفكرة الأساسية للمقال بأسلوب هادئ ومحترم.</p>
        <div class="article-card">
          <h2>الفكرة الأساسية</h2>
          <p>الخطر لا يأتي غالباً دفعة واحدة، بل بالتدرّج. Just talking / "مجرد كلام" قد تتحول مع الوقت إلى تعلق واعتماد عاطفي يصعب تركه. لذلك الوعي بالبداية أهم من محاولة علاج النهاية.</p>
        </div>
        <div class="article-card">
          <h2>لماذا يقع بعض الناس في هذه العلاقات؟</h2>
          <ul>
            <li><b>الفراغ العاطفي:</b> البحث عن من يسمع ويطمئن.</li>
            <li><b>وهم الخصوصية:</b> شعور أن "حالتي مختلفة" أو "أنا أستطيع التحكم".</li>
            <li><b>التدرّج:</b> الخطوة الصغيرة تفتح باب خطوة أكبر.</li>
            <li><b>العادة:</b> مع الوقت يصبح الشخص مرتبطاً بالرسائل والاهتمام لا بالشخص نفسه فقط.</li>
          </ul>
        </div>
        <div class="article-card">
          <h2>الأثر الذي قد لا يُنتبه له</h2>
          <ul>
            <li>تشتت ذهني وتأثير على الدراسة والتركيز.</li>
            <li>قلق وتوتر وشعور بالذنب أو الخوف.</li>
            <li>تعلق عاطفي يجعل القرار أصعب مع الوقت.</li>
            <li>إضاعة طاقة كان يمكن أن توضع في بناء الذات والهدف.</li>
          </ul>
        </div>
        <div class="article-card">
          <h2>كيف تحمي نفسك بوعي؟</h2>
          <ul>
            <li><b>سمِّ الأشياء بأسمائها:</b> لا تبرر البداية بما يجعلها تبدو بلا ثمن.</li>
            <li><b>ضع حدوداً واضحة:</b> في الرسائل، المزاح، والخصوصية.</li>
            <li><b>اسد الفراغ بشكل صحي:</b> أصدقاء صالحون، نشاط، تعلم، عبادة، رياضة.</li>
            <li><b>اطلب المساندة:</b> شخص تثق به ويفهمك دون حكم قاسٍ.</li>
            <li><b>اختر الطريق الذي يحفظ قلبك:</b> القرار الصعب الآن قد يحميك من ألم أطول لاحقاً.</li>
          </ul>
          <p style="margin-top:12px">الهدف من هذه القراءة ليس إدانة الناس، بل تذكير لطيف أن القلب والأمان النفسي أغلى من علاقة مؤقتة.</p>
        </div>
        <div class="article-source">
          <span class="source-badge">المصدر</span>
          <div>
            <div><b>كاتب المقال الأصلي:</b> مُ</div>
            <div style="margin-top:6px"><a href="https://v9lk.substack.com/p/d82" target="_blank" rel="noopener">https://v9lk.substack.com/p/d82</a></div>
            <div style="margin-top:8px;color:#6a655f;font-size:.84rem;line-height:1.8">هذه الصفحة ملخص توعوي مُعاد الصياغة بأسلوب أصيل ومنظم مع الحفاظ على المعنى الأساسي، وليست نسخة حرفية من المقال.</div>
          </div>
        </div>
      `
    }
  ];
  function getArticle(slug){ return ARTICLES.find(a=>a.slug===slug); }

  // ---------- Subject visual galleries (Unsplash images, topic-matched) ----------
  const SUBJECT_GALLERIES = {
    anatomy: [
      {en:'Skeletal System', ar:'الجهاز الهيكلي', desc:'العظام والدعامة والحماية.', img:'https://images.unsplash.com/photo-1530213786676-41ad9f7736f6?auto=format&fit=crop&w=1200&q=70'},
      {en:'Muscular System', ar:'الجهاز العضلي', desc:'العضلات والحركة والقوة.', img:'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=1200&q=70'},
      {en:'Nervous System', ar:'الجهاز العصبي', desc:'الدماغ والأعصاب والتحكم.', img:'https://images.unsplash.com/photo-1559757175-5700dde675bc?auto=format&fit=crop&w=1200&q=70'},
      {en:'Cardiovascular System', ar:'الجهاز القلبي الوعائي', desc:'القلب والأوعية والدورة الدموية.', img:'https://images.unsplash.com/photo-1628348068343-c6a848d2b6dd?auto=format&fit=crop&w=1200&q=70'},
      {en:'Respiratory System', ar:'الجهاز التنفسي', desc:'الرئتان وتبادل الغازات.', img:'https://images.unsplash.com/photo-1631563019676-dade0dbdb8fc?auto=format&fit=crop&w=1200&q=70'},
      {en:'Digestive System', ar:'الجهاز الهضمي', desc:'الهضم وامتصاص الغذاء.', img:'https://images.unsplash.com/photo-1559757148-5c350d0d3c56?auto=format&fit=crop&w=1200&q=70'},
      {en:'Urinary System', ar:'الجهاز البولي', desc:'الكلى وتنقية السوائل.', img:'https://images.unsplash.com/photo-1628595351029-c2bf17511435?auto=format&fit=crop&w=1200&q=70'},
      {en:'Senses & Organs', ar:'الأعضاء والحواس', desc:'بنية الأعضاء وعلاقاتها.', img:'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?auto=format&fit=crop&w=1200&q=70'}
    ],
    physiology: [
      {en:'Heart & Circulation', ar:'القلب والدورة الدموية', desc:'ضخ الدم وتنظيم الضغط.', img:'https://images.unsplash.com/photo-1628348068343-c6a848d2b6dd?auto=format&fit=crop&w=1200&q=70'},
      {en:'Respiration', ar:'التنفس وتبادل الغازات', desc:'الأكسجين وثاني أكسيد الكربون.', img:'https://images.unsplash.com/photo-1631563019676-dade0dbdb8fc?auto=format&fit=crop&w=1200&q=70'},
      {en:'Nervous Function', ar:'وظائف الجهاز العصبي', desc:'السيالات العصبية والاستجابة.', img:'https://images.unsplash.com/photo-1559757175-5700dde675bc?auto=format&fit=crop&w=1200&q=70'},
      {en:'Endocrine & Hormones', ar:'الهرمونات والتنظيم', desc:'التوازن الداخلي للجسم.', img:'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=1200&q=70'}
    ],
    biochemistry: [
      {en:'Molecular Structures', ar:'البنى الجزيئية', desc:'جزيئات الحياة وبنيتها.', img:'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=1200&q=70'},
      {en:'Enzymes', ar:'الإنزيمات', desc:'محفزات التفاعلات الحيوية.', img:'https://images.unsplash.com/photo-1581093588401-fbb62a02f120?auto=format&fit=crop&w=1200&q=70'},
      {en:'Metabolism', ar:'الأيض', desc:'مسارات الطاقة في الخلية.', img:'https://images.unsplash.com/photo-1530026405186-ed1f139313f8?auto=format&fit=crop&w=1200&q=70'},
      {en:'Lab Chemistry', ar:'الكيمياء الحيوية مخبرياً', desc:'التجارب والتحليل الحيوي.', img:'https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&w=1200&q=70'}
    ],
    biology: [
      {en:'Cell Structure', ar:'بنية الخلية', desc:'مكونات الخلية ووظائفها.', img:'https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&w=1200&q=70'},
      {en:'DNA & Genetics', ar:'DNA والوراثة', desc:'المادة الوراثية والتعبير الجيني.', img:'https://images.unsplash.com/photo-1530026405186-ed1f139313f8?auto=format&fit=crop&w=1200&q=70'},
      {en:'Cell Division', ar:'انقسام الخلية', desc:'النمو والتجدد والتكاثر الخلوي.', img:'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1200&q=70'},
      {en:'Microscopy', ar:'المجهر والأحياء الدقيقة', desc:'رؤية عالم الخلية.', img:'https://images.unsplash.com/photo-1518152006812-edab29b069ac?auto=format&fit=crop&w=1200&q=70'}
    ],
    microbiology: [ {en:'Bacteria',ar:'البكتيريا',desc:'الأشكال والصفات والزرع.',img:'https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&w=1200&q=70'},{en:'Microscopy & Staining',ar:'المجهر والتصبغ',desc:'رؤية الميكروبات وتمييزها.',img:'https://images.unsplash.com/photo-1518152006812-edab29b069ac?auto=format&fit=crop&w=1200&q=70'},{en:'Culture Media',ar:'أوساط الزرع',desc:'تنمية الميكروبات مخبرياً.',img:'https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&w=1200&q=70'},{en:'Lab Safety & Asepsis',ar:'السلامة والتعقيم',desc:'منع التلوث وحماية العاملين.',img:'https://images.unsplash.com/photo-1583911860205-72f8ac8ddcbe?auto=format&fit=crop&w=1200&q=70'} ],
    'lab-safety': [ {en:'PPE',ar:'معدات الوقاية الشخصية',desc:'القفازات، المعطف، والنظارات.',img:'https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&w=1200&q=70'},{en:'Biosafety',ar:'السلامة الحيوية',desc:'التعامل الآمن مع العينات.',img:'https://images.unsplash.com/photo-1583911860205-72f8ac8ddcbe?auto=format&fit=crop&w=1200&q=70'},{en:'Lab Equipment',ar:'أدوات المختبر',desc:'الأجهزة والاستخدام الصحيح.',img:'https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&w=1200&q=70'},{en:'Waste & Disinfection',ar:'النفايات والتطهير',desc:'إدارة المخاطر والنظافة.',img:'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=1200&q=70'} ],
    histology: [ {en:'Microscopic Slides',ar:'الشرائح المجهرية',desc:'قراءة الأنسجة تحت المجهر.',img:'https://images.unsplash.com/photo-1518152006812-edab29b069ac?auto=format&fit=crop&w=1200&q=70'},{en:'Epithelial Tissue',ar:'النسيج الطلائي',desc:'تبطن الأسطح وتحمي الأنسجة.',img:'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1200&q=70'},{en:'Connective & Muscle',ar:'الضام والعضلي',desc:'الدعم والحركة والبنية.',img:'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?auto=format&fit=crop&w=1200&q=70'},{en:'Lab Microscopy',ar:'مجهر الأنسجة',desc:'أدوات الفحص النسيجي.',img:'https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&w=1200&q=70'} ],
    'general-chemistry': [ {en:'Laboratory Work',ar:'العمل المخبري',desc:'تجارب ومحاليل وقياسات.',img:'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&w=1200&q=70'},{en:'Reactions',ar:'التفاعلات الكيميائية',desc:'تغيرات المادة والطاقة.',img:'https://images.unsplash.com/photo-1603126857599-f6e157fa2fe6?auto=format&fit=crop&w=1200&q=70'},{en:'Glassware',ar:'الأدوات الزجاجية',desc:'قياس وخلط بأمان.',img:'https://images.unsplash.com/photo-1581093588401-fbb62a02f120?auto=format&fit=crop&w=1200&q=70'},{en:'Analytical Chemistry',ar:'الكيمياء التحليلية',desc:'الدقة والقياس والمعايرة.',img:'https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&w=1200&q=70'} ],
    biostatistics: [ {en:'Data Analysis',ar:'تحليل البيانات',desc:'فهم الأرقام والنتائج.',img:'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=70'},{en:'Charts & Graphs',ar:'الرسوم البيانية',desc:'عرض البيانات بوضوح.',img:'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=70'},{en:'Research Methods',ar:'المنهج البحثي',desc:'جمع البيانات وتفسيرها.',img:'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&q=70'},{en:'Evidence & Decisions',ar:'القرار المبني على الدليل',desc:'الإحصاء في المجال الصحي.',img:'https://images.unsplash.com/photo-1507925921958-8a62f3d1a50d?auto=format&fit=crop&w=1200&q=70'} ],
    'introduction-to-mls': [ {en:'Medical Laboratory',ar:'المختبر الطبي',desc:'بيئة عمل أخصائي المختبر.',img:'https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&w=1200&q=70'},{en:'Diagnostics',ar:'التشخيص المخبري',desc:'من العينة إلى النتيجة.',img:'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1200&q=70'},{en:'Lab Equipment',ar:'أجهزة المختبر',desc:'أدوات التحليل الأساسية.',img:'https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&w=1200&q=70'},{en:'Professional Practice',ar:'الممارسة المهنية',desc:'الدقة والجودة والمسؤولية.',img:'https://images.unsplash.com/photo-1583911860205-72f8ac8ddcbe?auto=format&fit=crop&w=1200&q=70'} ],
    english: [ {en:'Medical English',ar:'الإنجليزية الطبية',desc:'مصطلحات طبية أكاديمية.',img:'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1200&q=70'},{en:'Study & Reading',ar:'القراءة الأكاديمية',desc:'فهم النصوص العلمية.',img:'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=1200&q=70'},{en:'Communication',ar:'التواصل الأكاديمي',desc:'كتابة وعرض ومصطلحات.',img:'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=70'},{en:'Learning Skills',ar:'مهارات التعلم',desc:'بناء مفرداتك العلمية.',img:'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1200&q=70'} ],
    computer: [ {en:'Digital Skills',ar:'المهارات الرقمية',desc:'أساسيات الحاسوب للطالب.',img:'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1200&q=70'},{en:'Productivity Tools',ar:'أدوات الإنتاجية',desc:'ملفات وعروض وتنظيم.',img:'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=70'},{en:'Data & Research',ar:'البيانات والبحث',desc:'الوصول للمعلومة بذكاء.',img:'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=70'},{en:'Online Learning',ar:'التعلم الرقمي',desc:'أدوات الدراسة الحديثة.',img:'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=70'} ],
    'ust-history': [ {en:'Knowledge & Legacy',ar:'العلم والمسيرة',desc:'قيم المؤسسة التعليمية.',img:'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=70'},{en:'Campus Life',ar:'الحياة الجامعية',desc:'بيئة التعلم والانتماء.',img:'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1200&q=70'},{en:'Academic Growth',ar:'النمو الأكاديمي',desc:'بناء الهوية العلمية.',img:'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=1200&q=70'},{en:'Future Vision',ar:'رؤية المستقبل',desc:'الطموح والمسؤولية.',img:'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1200&q=70'} ],
    _default: [ {en:'Study Materials',ar:'مواد دراسية',desc:'شيتات ومراجع مرتبة.',img:'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1200&q=70'},{en:'Laboratory',ar:'المختبر',desc:'التطبيق العملي للمعلومة.',img:'https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&w=1200&q=70'},{en:'Medical Science',ar:'العلوم الطبية',desc:'فهم أعمق للجسم والصحة.',img:'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1200&q=70'},{en:'Learning Journey',ar:'رحلة التعلم',desc:'خطوة بخطوة نحو الإتقان.',img:'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1200&q=70'} ]
  };
  function galleryForSubject(slug){
    const aliases = {
      'general chemistry':'general-chemistry',
      'general-chemistry':'general-chemistry',
      'generalchemistry':'general-chemistry',
      'introduction to mls':'introduction-to-mls',
      'introduction-to-mls':'introduction-to-mls',
      'introductiontls':'introduction-to-mls',
      'ust hystory':'ust-history',
      'ust-hystory':'ust-history',
      'usthistory':'ust-history',
      'lab safety':'lab-safety',
      'lab-safety':'lab-safety'
    };
    const k = aliases[slug] || slug;
    return SUBJECT_GALLERIES[k] || SUBJECT_GALLERIES._default;
  }

  function subjectImageFor(subjectId, subjectTitle=''){
    const clean = normalize(subjectId).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    // map some possible id/title variations
    const aliases = {
      'introduction-to-medical-laboratory-sciences':'introduction-to-mls',
      'introduction-to-medical-laboratory-science':'introduction-to-mls',
      'introduction-to-mls':'introduction-to-mls',
      'introductiontls':'introduction-to-mls',
      'ust-hystory':'ust-history',
      'ust-history':'ust-history',
      'usthistory':'ust-history',
      'lab-safety':'lab-safety'
    };
    const k = aliases[clean] || clean;
    return SUBJECT_GALLERIES[k] || SUBJECT_GALLERIES._default;
  }

  /* --------------------------------
   * Init
   * -------------------------------- */
  function showFatalBootError(err){
    try{
      const el = document.getElementById('app');
      if(!el) return;
      const msg = (err && (err.message || String(err))) || 'خطأ غير معروف';
      el.innerHTML = `
        <section class="section" style="padding-top:32px">
          <div class="empty-state" style="max-width:760px;margin:0 auto;text-align:center">
            <div class="empty-icon">⚠</div>
            <h2 style="margin-bottom:8px">حدث خطأ أثناء تحميل المنصة</h2>
            <p style="margin:0 0 14px;color:var(--muted)">قد يكون السبب ملفات قديمة محفوظة في المتصفح (Cache/Service Worker).</p>
            <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
              <button class="btn btn-primary" id="hardReloadBtn" type="button">تحديث وإصلاح</button>
              <a class="btn btn-outline" href="./">إعادة المحاولة</a>
            </div>
            <p style="margin-top:14px;font-size:12px;color:var(--muted);direction:ltr">${esc(msg)}</p>
          </div>
        </section>`;
      document.getElementById('hardReloadBtn')?.addEventListener('click', async () => {
        try{
          if('serviceWorker' in navigator){
            const regs = await navigator.serviceWorker.getRegistrations();
            await Promise.all(regs.map(r => r.unregister()));
          }
          if(window.caches && caches.keys){
            const keys = await caches.keys();
            await Promise.all(keys.map(k => caches.delete(k)));
          }
        }catch(_){}
        location.reload();
      });
    }catch(_){}
  }

  function boot(){
    try{
      init();
    }catch(err){
      console.error('[MAEEN] boot error', err);
      showFatalBootError(err);
    }
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
