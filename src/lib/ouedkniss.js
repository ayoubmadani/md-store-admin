// استيراد متجر من وادكنيس — يعمل في المتصفح فقط (لا خادم): زر في شريط المفضّلة يعمل داخل صفحة وادكنيس
// (مسموح له بمناداة واجهتهم)، يجمع الإعلانات صفحة صفحة ثم يسلّمها لصفحة الأدمن (postMessage، أو ملف JSON).
// اختبار: node --test src/lib/ouedkniss.test.mjs

export const OK_ORIGIN = 'https://www.ouedkniss.com';
export const MSG = 'mds-ouedkniss';
// نفس طلب موقعهم (AnnouncementBrowser) — كما التُقط من متصفح حقيقي
export const OK_QUERY = "query AnnouncementBrowser($q: String, $filter: SearchFilterInput!, $mediaSize: MediaSize = MEDIUM) {\n  search(q: $q, filter: $filter) {\n    announcements {\n      data {\n        ...AnnouncementContent\n        __typename\n      }\n      paginatorInfo {\n        lastPage\n        __typename\n      }\n      __typename\n    }\n    __typename\n  }\n}\n\nfragment AnnouncementContent on Announcement {\n  id\n  title\n  slug\n  createdAt: refreshedAt\n  isFromStore\n  isCommentEnabled\n  userReaction {\n    isBookmarked\n    isLiked\n    __typename\n  }\n  hasDelivery\n  deliveryType\n  paymentMethod\n  likeCount\n  description\n  status\n  cities {\n    id\n    name\n    slug\n    region {\n      id\n      name\n      slug\n      __typename\n    }\n    __typename\n  }\n  store {\n    id\n    name\n    slug\n    imageUrl\n    isOfficial\n    isVerified\n    viewAsStore\n    __typename\n  }\n  user {\n    id\n    __typename\n  }\n  defaultMedia(size: $mediaSize) {\n    mediaUrl\n    mimeType\n    thumbnail\n    __typename\n  }\n  medias(size: $mediaSize) {\n    mediaUrl\n    mimeType\n    thumbnail\n    __typename\n  }\n  price\n  pricePreview\n  priceUnit\n  oldPrice\n  oldPricePreview\n  priceType\n  exchangeType\n  category {\n    id\n    slug\n    deliveryType\n    __typename\n  }\n  __typename\n}";
export const MAX_PAGES = 50;
// معلومات المتجر (الهاتف، البريد، العنوان…) — نفس طلب تذييل صفحة المتجر في موقعهم (FetchByStore)
export const OK_STORE_QUERY = "query FetchByStore($id: ID!) {\n  siteBuild: siteBuildGetByStore(storeId: $id) {\n    ...SiteBuildLayout\n    __typename\n  }\n}\n\nfragment SiteBuildLayout on SiteBuild {\n  id\n  templateId\n  createdAt\n  publishedAt\n  saved\n  screenshotUrl\n  autoSave\n  theme {\n    font\n    dark\n    color\n    backgroundColor\n    backgroundImg {\n      full\n      thumb\n      __typename\n    }\n    __typename\n  }\n  pages {\n    title {\n      fr\n      ar\n      en\n      __typename\n    }\n    type\n    slug\n    backgroundColor\n    backgroundImg {\n      full\n      thumb\n      __typename\n    }\n    visible\n    blocks {\n      type\n      layout\n      attrs\n      __typename\n    }\n    __typename\n  }\n  headers {\n    type\n    layout\n    attrs\n    __typename\n  }\n  footers {\n    type\n    layout\n    attrs\n    __typename\n  }\n  queries {\n    name {\n      fr\n      en\n      ar\n      __typename\n    }\n    q\n    count\n    type\n    filter\n    cluster {\n      name {\n        fr\n        en\n        ar\n        __typename\n      }\n      q\n      count\n      filter\n      __typename\n    }\n    __typename\n  }\n  land {\n    __typename\n    ... on Market {\n      id\n      marketName: name\n      descreption\n      metakeywords\n      logo\n      __typename\n    }\n    ... on Store {\n      id\n      storeName: name\n      slug\n      description\n      imageUrl\n      iAmFollowing\n      status\n      categories {\n        id\n        name\n        slug\n        priceUnits\n        children {\n          id\n          name\n          slug\n          __typename\n        }\n        __typename\n      }\n      domainName {\n        domain\n        __typename\n      }\n      mainLocation {\n        id\n        worktime\n        phones {\n          phone\n          hasViber\n          hasWhatsapp\n          hasTelegram\n          __typename\n        }\n        emails\n        faxes\n        socials {\n          name\n          url\n          __typename\n        }\n        location {\n          id\n          address\n          lat\n          lng\n          city {\n            name\n            region {\n              name\n              __typename\n            }\n            __typename\n          }\n          title\n          __typename\n        }\n        __typename\n      }\n      users {\n        user {\n          id\n          __typename\n        }\n        __typename\n      }\n      service {\n        params {\n          code\n          value\n          __typename\n        }\n        __typename\n      }\n      googleTagManagerId\n      metaPixelId\n      isStoreOnly\n      __typename\n    }\n  }\n  __typename\n}";

/**
 * روابط الصور كما يرسلها وادكنيس (مثل cdn8.ouedkniss.com/500/medias/…/x.webp) — لا نغيّر الخادم ولا المقاس:
 * تغييرهما يعطي رابطاً لا يعمل. نفس الصورة بمقاسين (500 و200) ← نبقي الأكبر.
 */
const sizeOf = (u) => { try { const s = new URL(u).pathname.split('/').filter(Boolean)[0]; return /^\d+$/.test(s) ? Number(s) : 0; } catch { return 0; } };
const keyOf = (u) => { try { const p = new URL(u).pathname.split('/').filter(Boolean); if (/^\d+$/.test(p[0])) p.shift(); return p.join('/'); } catch { return u; } };
export function uniqueImages(urls) {
  const best = new Map();
  for (const u of urls) {
    if (typeof u !== 'string' || !/^https:\/\//.test(u)) continue;
    const k = keyOf(u);
    if (!best.has(k) || sizeOf(u) > sizeOf(best.get(k))) best.set(k, u);
  }
  return [...best.values()];
}

/** وصف نصي ← HTML بسيط (أسطر وفقرات)، والنص يُهرَّب */
export function textToHtml(t) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return String(t || '').trim().split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
}

/** معلومات الاتصال من رد FetchByStore (siteBuild.land) — الهاتف كما هو، والتحويل لصيغة 0… في الـ API */
export function storeContact(land) {
  const loc = land?.mainLocation || {};
  const phones = Array.isArray(loc.phones) ? loc.phones : [];
  const wa = phones.find((p) => p?.hasWhatsapp)?.phone || '';
  const toLocal = (s) => { const d = String(s || '').replace(/[^\d+]/g, ''); const m = d.match(/^(?:\+?213|00213)(\d{9})$/); return m ? `0${m[1]}` : d; };
  return {
    phone: toLocal(phones[0]?.phone),
    whatsapp: toLocal(wa),
    email: (Array.isArray(loc.emails) ? loc.emails[0] : '') || '',
    wilaya: loc.location?.city?.region?.name || '',
    address: [loc.location?.address, loc.location?.city?.name].filter(Boolean).join(' — ').trim(),
  };
}

/** وصف بفقرات وأسطر فقط ← نص عادي للتعديل (null إن كان فيه تنسيق آخر — يبقى HTML كما هو) */
export function htmlToText(html) {
  const s = String(html || '');
  if (/<(?!\/?(p|br)\b)[a-z]/i.test(s)) return null;
  const un = (x) => x.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  return un(s.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>\s*<p[^>]*>/gi, '\n\n').replace(/<\/?p[^>]*>/gi, '')).trim();
}

/** إعلانات وادكنيس الخام ← { store, products } (بلا تكرار) — السعر 1 دج يعني «في الخاص» */
export function parseOuedkniss(payload) {
  const items = Array.isArray(payload?.items) ? payload.items : [];
  const seen = new Map();
  let store = null;
  for (const a of items) {
    if (!a?.id) continue;
    if (!store && a.store) store = { id: String(a.store.id ?? payload.storeId ?? ''), name: a.store.name || '', slug: a.store.slug || '', logo: a.store.imageUrl || null };
    const prev = seen.get(a.id) || { images: [] };
    const medias = [a.defaultMedia, ...(a.medias || [])].map((m) => (typeof m === 'string' ? m : m?.mediaUrl)).filter(Boolean);
    const price = Number(a.price);
    seen.set(a.id, {
      id: String(a.id),
      title: String(a.title || prev.title || '').trim(),
      description: a.description ?? prev.description ?? '',
      price: Number.isFinite(price) ? price : null,
      oldPrice: Number(a.oldPrice) > 0 ? Number(a.oldPrice) : null,
      images: uniqueImages([...prev.images, ...medias]),
      category: a.category?.slug || null,
      link: a.slug ? `${OK_ORIGIN}/${a.slug}-d${a.id}` : null,
    });
  }
  const products = [...seen.values()].map((p) => ({ ...p, hasRealPrice: Number(p.price) > 1 }));
  if (!store) store = { id: String(payload?.storeId || ''), name: '', slug: '', logo: null };
  const land = payload?.storeInfo;
  if (land) {
    store = { ...store, name: store.name || land.storeName || land.name || '', logo: store.logo || land.imageUrl || null, description: land.description || '' };
  }
  return { store, products, url: payload?.url || null, contact: storeContact(land) };
}

/** الأفضل أولاً: بسعر حقيقي، ثم الأكثر صوراً — نختار أول n تلقائياً */
export function bestFirst(products, n = 20) {
  const order = [...products].sort((a, b) => (b.hasRealPrice - a.hasRealPrice) || (b.images.length - a.images.length));
  return new Set(order.slice(0, n).map((p) => p.id));
}

/** طلب الحفظ للـ API */
export function toCreateBody({ store, url }, selected, edits, form) {
  return {
    source: { type: 'ouedkniss', id: store.id, url },
    store: { name: form.name, logo: store.logo, subdomain: form.subdomain || undefined, primaryColor: form.primaryColor, secondaryColor: form.secondaryColor, contact: form.contact || undefined },
    themeId: form.themeId || null,
    email: form.email?.trim() || null,
    language: form.language || 'ar',
    products: selected.map((p) => {
      const e = edits[p.id] || {};
      const price = e.price !== undefined && e.price !== '' ? Number(e.price) : p.price;
      return { title: (e.title ?? p.title).trim(), description: textToHtml(p.description), price: Number(price) > 1 ? Number(price) : null, oldPrice: p.oldPrice, images: p.images };
    }),
  };
}

/**
 * كود زر المفضّلة (javascript:) — يعمل في صفحة متجر وادكنيس:
 * يفتح صفحة الأدمن فوراً (ضغطة المستخدم — لا يمنعها المتصفح)، يجمع الصفحات بتأخير 0.8 ث،
 * ثم يرسل البيانات للصفحة حتى تؤكد الاستلام. إن تعذّر (نافذة ممنوعة) يعرض زر «تنزيل الملف».
 */
export function bookmarkletCode(adminOrigin) {
  const src = `(async()=>{
  const A=${JSON.stringify(adminOrigin)},M=${JSON.stringify(MSG)},Q=${JSON.stringify(OK_QUERY)},QS=${JSON.stringify(OK_STORE_QUERY)},MAX=${MAX_PAGES};
  const m=location.pathname.match(/\\/store\\/(\\d+)/);
  if(!/ouedkniss\\.com$/.test(location.hostname)||!m){alert('افتح صفحة متجر في وادكنيس ثم اضغط الزر');return}
  const id=m[1];const w=window.open(A+'/demo-stores?from=ouedkniss','mds_import');
  const box=document.createElement('div');box.style.cssText='position:fixed;z-index:2147483647;top:16px;left:16px;right:16px;max-width:420px;margin:auto;background:#111;color:#fff;font:600 14px system-ui;padding:14px 16px;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.4);direction:rtl';
  const say=t=>box.textContent=t;document.body.appendChild(box);say('MD Store: جاري الجلب...');
  const H={'content-type':'application/json',accept:'*/*',locale:'ar','x-app-version':'"3.11.8"','x-referer':location.href,'x-track-id':(crypto.randomUUID?crypto.randomUUID():String(Date.now())),'x-track-timestamp':String(Math.floor(Date.now()/1e3))};
  const items=[];let page=1,last=1,storeInfo=null;
  try{const r0=await fetch('https://api.ouedkniss.com/graphql',{method:'POST',headers:H,body:JSON.stringify({operationName:'FetchByStore',variables:{id:Number(id)},query:QS})});const j0=await r0.json();storeInfo=(j0&&j0.data&&j0.data.siteBuild&&j0.data.siteBuild.land)||null;await new Promise(x=>setTimeout(x,800))}catch(_){}
  try{do{
    const r=await fetch('https://api.ouedkniss.com/graphql',{method:'POST',headers:H,body:JSON.stringify({operationName:'AnnouncementBrowser',variables:{mediaSize:'MEDIUM',q:'',filter:{page,count:24,storeId:id,categorySlug:null,priceUnit:'UNIT'}},query:Q})});
    const j=await r.json();const a=j&&j.data&&j.data.search&&j.data.search.announcements;if(!a)throw new Error('رد غير متوقع من وادكنيس');
    items.push(...(a.data||[]));last=Math.min(MAX,(a.paginatorInfo&&a.paginatorInfo.lastPage)||1);
    say('MD Store: الصفحة '+page+' من '+last+' — '+items.length+' منتجاً');try{w&&w.postMessage({type:M+'-progress',page,last,count:items.length},A)}catch(_){}page++;
    if(page<=last)await new Promise(x=>setTimeout(x,800));
  }while(page<=last)}catch(e){say('MD Store: تعذّر الجلب — '+e.message);try{w&&w.postMessage({type:M+'-error',message:e.message},A)}catch(_){}return}
  const data={type:M,v:1,storeId:id,url:location.href,items,storeInfo};
  let ok=false;addEventListener('message',e=>{if(e.origin===A&&e.data&&e.data.type===M+'-ack')ok=true});
  for(let i=0;i<20&&!ok;i++){try{w&&w.postMessage(data,A)}catch(_){}await new Promise(x=>setTimeout(x,500))}
  if(ok){say('MD Store: أُرسل '+items.length+' منتجاً إلى صفحة الأدمن');setTimeout(()=>box.remove(),4000);return}
  say('MD Store: '+items.length+' منتجاً — ');const b=document.createElement('a');b.textContent='تنزيل الملف';b.style.cssText='color:#a5b4fc;text-decoration:underline;cursor:pointer';
  b.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));b.download='ouedkniss-'+id+'.json';box.appendChild(b);
})()`;
  return 'javascript:' + encodeURIComponent(src.replace(/\n\s*/g, ''));
}
