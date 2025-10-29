
(function(){
  try{ __ensureUI(); ensureSectionPdfButtons(); }catch(e){}
  let __ui_ticks=0; function __ui_loop(){ try{ __ensureUI(); ensureSectionPdfButtons(); }catch(e){} if(++__ui_ticks<60) requestAnimationFrame(__ui_loop); }
  requestAnimationFrame(__ui_loop);
  new MutationObserver(()=>{ try{ __ensureUI(); ensureSectionPdfButtons(); }catch(e){} }).observe(document.documentElement,{subtree:true,childList:true});

  // --- Helpers for robust matching ---
  function __norm(s){
    return String(s||'').toLowerCase().normalize('NFKD')
      .replace(/[^\w\s]/g,' ')
      .replace(/\s+/g,' ').trim();
  }

  // Global PDF chooser (🖨️)
  function __ensureGlobalPdfFab(){
    if(document.getElementById('__br_pdf_fab')) return;
    const wrap=document.createElement('div');
    wrap.id='__br_pdf_fab';
    wrap.style.cssText='position:fixed;left:16px;bottom:18px;z-index:2147483647;display:flex;flex-direction:column;gap:8px;';
    wrap.innerHTML = `<button id="__br_pdf_main" aria-label="PDF" title="PDF" class="btn-fab" style="width:52px;height:52px;background:var(--btn);color:var(--btn-fg);font-weight:900;font-size:20px;box-shadow:var(--shadow)">🖨️</button>`;
    document.body.appendChild(wrap);
    wrap.querySelector('#__br_pdf_main').onclick = ()=>{
      const modalHtml = `<h3 style="margin:0 0 .6rem">PDF erzeugen</h3>
        <div style="display:grid;gap:.6rem">
          <button class="btn" data-brpdf="Lagemeldung">Lagemeldung</button>
          <button class="btn" data-brpdf="Abschlussbericht">Abschlussbericht</button>
          <button class="btn" data-brpdf="Auftrag">Auftrag</button>
        </div>`;
      const m = modal(modalHtml);
      m.querySelectorAll('[data-brpdf]').forEach(b=> b.onclick = (e)=>{ const name=e.currentTarget.getAttribute('data-brpdf'); BR_export(name); m.remove(); });
    };
  }

  // Beefed up section detection
  function ensureSectionPdfButtons(){
    const labels = ['Lagemeldung','Lage','Lagebericht','Abschlussbericht','Abschluss','Auftrag','Einsatzauftrag'];
    const candidates = document.querySelectorAll('h1,h2,h3,h4,button,[role="tab"],[role="button"]');
    labels.forEach(lbl=>{
      const nlbl = __norm(lbl);
      for(const el of candidates){
        const txt = __norm(el.textContent||'');
        if(!txt) continue;
        if(txt.includes(nlbl)){
          if(el.querySelector('.__br_pdf_btn')) continue;
          const b = document.createElement('button');
          b.textContent = 'PDF';
          b.className = 'btn __br_pdf_btn';
          b.style.marginLeft = '.5rem';
          b.onclick = (ev)=>{ ev.stopPropagation(); exportSectionByHeading(el); };
          el.appendChild(b);
        }
      }
    });
    __ensureGlobalPdfFab();
  }

  // Wake lock + close guard
  async function lockScreen(){ try{ if('wakeLock' in navigator){ await navigator.wakeLock.request('screen'); } }catch(_){} }
  addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible') lockScreen(); });
  addEventListener('beforeunload', e=>{ e.preventDefault(); e.returnValue=''; });

  // Theme
  function applyTheme(isDark){
    try{
      document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
      let m=document.querySelector('meta[name="theme-color"]');
      if(!m){ m=document.createElement('meta'); m.setAttribute('name','theme-color'); document.head.appendChild(m); }
      m.setAttribute('content', isDark ? '#0b1220' : '#ffffff');
    }catch(e){}
  }

  // Modal
  function modal(html){
    let m=document.getElementById('__br_modal__');
    if(!m){ m=document.createElement('div'); m.id='__br_modal__';
      m.style.cssText='position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);z-index:2147483646;padding:12px;';
      document.body.appendChild(m);
    }
    m.innerHTML = `<div class="card" style="max-width:96vw;width:900px;max-height:90svh;overflow:auto;border-radius:14px;padding:12px;position:relative;font:14px/1.4 system-ui,-apple-system,Segoe UI,Roboto,Inter,Arial">
      <button id="__br_close__" class="btn" style="position:absolute;top:8px;right:8px;border-radius:999px;padding:.2rem .5rem;cursor:pointer">Schließen</button>
      ${html}
    </div>`;
    m.onclick = (e)=>{ if(e.target===m) m.remove(); };
    m.querySelector('#__br_close__').onclick=()=>m.remove();
    return m;
  }

  // PDF
  function ensurePrintStyle(){
    if(document.getElementById('__print_style__')) return;
    const st=document.createElement('style'); st.id='__print_style__';
    st.textContent='@media print{body{background:#fff!important;color:#000!important}body>*:not(#__print__){display:none!important}#__print__{display:block!important;padding:20px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Inter,Arial,sans-serif}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:6px;text-align:left}h1{margin:0 0 8px 0;font-size:20px}}@page{size:auto;margin:12mm;}';
    document.head.appendChild(st);
  }
  window.brPrint = function(title, html){
    ensurePrintStyle();
    const id='__print__'; document.getElementById(id)?.remove();
    const c=document.createElement('div'); c.id=id; c.innerHTML = `<h1>${(title||'').replace(/[<>]/g,'')}</h1>` + html;
    document.body.appendChild(c); window.focus(); window.print(); setTimeout(()=>document.getElementById(id)?.remove(), 1200);
  };
  window.brPDF = async function(title, text){
    try{
      // Transliterate basic umlauts to keep content readable in minimal PDF
      const tr = (s)=> String(s||'')
        .replaceAll('ä','ae').replaceAll('Ä','Ae')
        .replaceAll('ö','oe').replaceAll('Ö','Oe')
        .replaceAll('ü','ue').replaceAll('Ü','Ue')
        .replaceAll('ß','ss');
      const safe = (s)=> tr(s).replace(/[\r\n]+/g,' ').replace(/[()]/g,'').replace(/[^ \x21-\x7E]/g,'?');
      const wrapText=(str,maxLen)=>{ const out=[]; String(str||'').split(/\r?\n/).forEach(line=>{ let s=tr(line); while(s.length>maxLen){ out.push(s.slice(0,maxLen)); s=s.slice(maxLen);} out.push(s); }); return out; };
      const lines = wrapText(text, 95);
      const margin=36, pageW=595, pageH=842, lineH=14, titleSize=16, textSize=11;
      let y=pageH - margin - titleSize - 6;
      let stream = `BT /F1 ${titleSize} Tf ${margin} ${y} Td (${safe(title)}) Tj ET\n`;
      y -= (titleSize + 14);
      const pages=[];
      for (const L of lines){
        const cleaned = safe(L);
        if(y < margin + lineH){ pages.push(stream); stream=''; y=pageH - margin - lineH; }
        stream += `BT /F1 ${textSize} Tf ${margin} ${y} Td (${cleaned}) Tj ET\n`; y -= lineH;
      }
      pages.push(stream);
      let pdf='%PDF-1.4\n'; const offsets=[]; const add=(s)=>{ offsets.push(pdf.length); pdf+=s; };
      const N=pages.length, fontObj=1, firstContent=2, pagesObj=firstContent+N, firstPage=pagesObj+1, catalogObj=firstPage+N;
      add('1 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');
      const contentIdx=[]; for(let i=0;i<N;i++){ const idx=firstContent+i; const content=pages[i]; add(idx+' 0 obj\n<< /Length '+content.length+' >>\nstream\n'+content+'endstream\nendobj\n'); contentIdx.push(idx); }
      const kids=Array.from({length:N},(_,i)=>(firstPage+i)+' 0 R').join(' ');
      add(pagesObj+' 0 obj\n<< /Type /Pages /Kids [ '+kids+' ] /Count '+N+' >>\nendobj\n');
      for(let i=0;i<N;i++){ const pageIndex=firstPage+i, cIndex=contentIdx[i]; add(pageIndex+' 0 obj\n<< /Type /Page /Parent '+pagesObj+' 0 R /MediaBox [0 0 '+pageW+' '+pageH+'] /Resources << /Font << /F1 '+fontObj+' 0 R >> >> /Contents '+cIndex+' 0 R >>\nendobj\n'); }
      add(catalogObj+' 0 obj\n<< /Type /Catalog /Pages '+pagesObj+' 0 R >>\nendobj\n');
      const xrefStart=pdf.length; pdf+='xref\n0 '+(catalogObj+1)+'\n0000000000 65535 f \n'; offsets.forEach(o=>{ pdf+=String(o).padStart(10,'0')+' 00000 n \n'; });
      pdf+='trailer\n<< /Size '+(catalogObj+1)+' /Root '+catalogObj+' 0 R >>\nstartxref\n'+xrefStart+'\n%%EOF';

      const filename=(String(title||'export').replace(/\s+/g,'_'))+'.pdf';

      try{
        const blob=new Blob([pdf],{type:'application/pdf'});
        if(navigator.canShare && navigator.share){
          const file = new File([blob], filename, {type:'application/pdf'});
          if(navigator.canShare({files:[file]})){
            await navigator.share({files:[file], title: title||'PDF'});
            return;
          }
        }
        const url=URL.createObjectURL(blob);
        let opened=false;
        try{ const w=window.open(url,'_blank'); opened=!!w; }catch(_){}
        if(!opened){
          try{ window.location.href=url; opened=true; }catch(_){}
        }
        if(!opened){
          const dataUrl='data:application/pdf;base64,'+btoa(pdf);
          try{ const w=window.open(dataUrl,'_blank'); opened=!!w; }catch(_){}
          if(!opened){ window.location.href=dataUrl; }
        }
        setTimeout(()=>{ try{ URL.revokeObjectURL(url); }catch(_){} }, 30000);
      }catch(_){
        const dataUrl='data:application/pdf;base64,'+btoa(pdf);
        try{ const w=window.open(dataUrl,'_blank'); if(!w) window.location.href=dataUrl; }catch(__){ window.location.href=dataUrl; }
      }
    }catch(err){
      alert('PDF-Export fehlgeschlagen: '+(err&&err.message?err.message:err));
    }
  }
      const lines = wrapText(text, 95);
      const margin=36, pageW=595, pageH=842, lineH=14, titleSize=16, textSize=11;
      let y=pageH - margin - titleSize - 6;
      let stream = `BT /F1 ${titleSize} Tf ${margin} ${y} Td (${safe(title)}) Tj ET\n`;
      y -= (titleSize + 14);
      const pages=[];
      for (const L of lines){
        const cleaned = safe(L);
        if(y < margin + lineH){ pages.push(stream); stream=''; y=pageH - margin - lineH; }
        stream += `BT /F1 ${textSize} Tf ${margin} ${y} Td (${cleaned}) Tj ET\n`; y -= lineH;
      }
      pages.push(stream);
      let pdf='%PDF-1.4\n'; const offsets=[]; const add=(s)=>{ offsets.push(pdf.length); pdf+=s; };
      const N=pages.length, fontObj=1, firstContent=2, pagesObj=firstContent+N, firstPage=pagesObj+1, catalogObj=firstPage+N;
      add('1 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');
      const contentIdx=[]; for(let i=0;i<N;i++){ const idx=firstContent+i; const content=pages[i]; add(idx+' 0 obj\n<< /Length '+content.length+' >>\nstream\n'+content+'endstream\nendobj\n'); contentIdx.push(idx); }
      const kids=Array.from({length:N},(_,i)=>(firstPage+i)+' 0 R').join(' ');
      add(pagesObj+' 0 obj\n<< /Type /Pages /Kids [ '+kids+' ] /Count '+N+' >>\nendobj\n');
      for(let i=0;i<N;i++){ const pageIndex=firstPage+i, cIndex=contentIdx[i]; add(pageIndex+' 0 obj\n<< /Type /Page /Parent '+pagesObj+' 0 R /MediaBox [0 0 '+pageW+' '+pageH+'] /Resources << /Font << /F1 '+fontObj+' 0 R >> >> /Contents '+cIndex+' 0 R >>\nendobj\n'); }
      add(catalogObj+' 0 obj\n<< /Type /Catalog /Pages '+pagesObj+' 0 R >>\nendobj\n');
      const xrefStart=pdf.length; pdf+='xref\n0 '+(catalogObj+1)+'\n0000000000 65535 f \n'; offsets.forEach(o=>{ pdf+=String(o).padStart(10,'0')+' 00000 n \n'; });
      pdf+='trailer\n<< /Size '+(catalogObj+1)+' /Root '+catalogObj+' 0 R >>\nstartxref\n'+xrefStart+'\n%%EOF';

      const filename=(String(title||'export').replace(/\s+/g,'_'))+'.pdf';
      try{
        const blob=new Blob([pdf],{type:'application/pdf'});
        if(navigator.canShare && navigator.share){
          const file = new File([blob], filename, {type:'application/pdf'});
          if(navigator.canShare({files:[file]})){
            await navigator.share({files:[file], title: title||'PDF'});
            return;
          }
        }
        const url=URL.createObjectURL(blob);
        let opened=false;
        try{ const w=window.open(url,'_blank'); opened=!!w; }catch(_){}
        if(!opened){
          try{ window.location.href=url; opened=true; }catch(_){}
        }
        if(!opened){
          const dataUrl='data:application/pdf;base64,'+btoa(pdf);
          try{ const w=window.open(dataUrl,'_blank'); opened=!!w; }catch(_){}
          if(!opened){ window.location.href=dataUrl; }
        }
        setTimeout(()=>{ try{ URL.revokeObjectURL(url); }catch(_){} }, 30000);
      }catch(_){
        const dataUrl='data:application/pdf;base64,'+btoa(pdf);
        try{ const w=window.open(dataUrl,'_blank'); if(!w) window.location.href=dataUrl; }catch(__){ window.location.href=dataUrl; }
      }
    }catch(err){
      alert('PDF-Export fehlgeschlagen: '+(err&&err.message?err.message:err));
    }
  };

  // Toast
  function toast(msg){ const t=document.createElement('div'); t.textContent=msg; t.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--btn);color:var(--btn-fg);border:1px solid var(--border);border-radius:12px;padding:.6rem 1rem;z-index:2147483647'; document.body.appendChild(t); setTimeout(()=>t.remove(), 2200); }

  // Auto type from FRN
  function detectTypeFromFRN(frn){
    if(!frn) return '';
    const s=String(frn).toUpperCase();
    const m = s.match(/\/\s*(\d{2})(?=[-\s/]|$)/);
    if(m) return m[1];
    if(/\bNEF\b/.test(s)) return '82';
    if(/\bRTW\b/.test(s)) return '83';
    if(/\bKTW\b/.test(s)) return '85';
    return '';
  }

  // Autofill vehicle (keine harte IDs hier, Heuristik)
  function autofillVehicle(o){
    if(!o || typeof o!=='object') return;
    const mapping={ frn:['frn','funk','ruf','funkrufname','fahrzeug','kennung'], typ:['typ','type','fahrzeugtyp'], kL:['kl','kapl','kap_l','liegend'], kS:['ks','kaps','kap_s','sitzend'] };
    const inputs = Array.from(document.querySelectorAll('input,select,textarea'));
    function findHeu(keys){ const rx=new RegExp(keys.map(k=>k.replace(/[^a-z0-9]/gi,'')).join('|'),'i'); return inputs.find(el=> rx.test((el.id||'')+(el.name||'')) ) || null; }
    const setVal=(el,val)=>{ if(!el) return; el.value=String(val??''); el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); };
    const frn = o.frn || o.FRN || o.funk || o.funkrufname || o.kennung || '';
    setVal(findHeu(mapping.frn), frn);
    let typ = (o.typ || o.type || '').toString().toUpperCase() || detectTypeFromFRN(frn);
    setVal(findHeu(mapping.typ), typ);
    setVal(findHeu(mapping.kL), o.kL ?? o.kapL ?? o.liegend ?? '');
    setVal(findHeu(mapping.kS), o.kS ?? o.kapS ?? o.sitzend ?? '');
  }

  // QR Scanner with jsQR fallback
  async function openQRScanner(){
    const m = modal(`<h3 style="margin:0 0 .6rem">QR-Code scannen</h3>
    <div style="display:grid;gap:.6rem">
      <video id="__br_qr_video" autoplay playsinline style="width:100%;background:#000;border-radius:10px"></video>
      <div id="__br_qr_msg" style="color:var(--muted)">Kamera wird geöffnet…</div>
      <div><button id="__br_qr_stop" class="btn">Abbrechen</button></div>
    </div>`);
    const vid = m.querySelector('#__br_qr_video'); const stopBtn = m.querySelector('#__br_qr_stop'); let stream;
    try{ stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}); vid.srcObject = stream; }
    catch(err){ m.querySelector('#__br_qr_msg').textContent = 'Kamera nicht verfügbar: '+err.message; return; }
    function stop(){ try{ stream.getTracks().forEach(t=>t.stop()); }catch(_){} m.remove(); } stopBtn.onclick = stop;

    let useBarcode = 'BarcodeDetector' in window;
    let detector = null;
    if(useBarcode){ try{ detector = new BarcodeDetector({formats:['qr_code']}); }catch(e){ useBarcode=false; } }
    let useJsQR = false;
    if(!useBarcode){
      try{ await (window.jsqrReady || Promise.resolve()); useJsQR = !!window.jsQR; }catch(_){ useJsQR=false; }
      if(!useJsQR){ m.querySelector('#__br_qr_msg').textContent = 'QR-Scan-Fallback nicht verfügbar (jsQR). Bitte die Seite einmal online öffnen.'; }
    }

    const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d');
    async function tick(){
      if(vid.readyState < 2){ requestAnimationFrame(tick); return; }
      try{
        if(useBarcode && detector){
          const codes = await detector.detect(vid);
          if(codes && codes[0]?.rawValue){ onQR(codes[0].rawValue); stop(); return; }
        }else if(useJsQR){
          canvas.width = vid.videoWidth; canvas.height = vid.videoHeight;
          ctx.drawImage(vid,0,0,canvas.width,canvas.height);
          const img = ctx.getImageData(0,0,canvas.width,canvas.height);
          const res = window.jsQR(img.data, canvas.width, canvas.height);
          if(res && res.data){ onQR(res.data); stop(); return; }
        }
      }catch(e){ m.querySelector('#__br_qr_msg').textContent='Scan-Fehler: '+(e?.message||e); }
      requestAnimationFrame(tick);
    }
    tick();

    function onQR(text){
      try{
        const obj=JSON.parse(text);
        autofillVehicle(obj);
        toast('QR erkannt und Formular befüllt.');
      } catch(_){ toast('QR erkannt: '+text); }
    }
  }

  // QR Generator minimal
  async function openQRGenerator(){
    try{ await (window.qrcodeReady || Promise.resolve()); }catch(_){}
    const ok = !!window.QRCode && window.__QRCODE_VENDOR__!=='placeholder';
    const m = modal(`<h3 style="margin:0 0 .6rem">QR-Code erzeugen (Fahrzeug)</h3>
      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:.6rem">
        <div style="grid-column:1/3"><label>Funkrufname</label><input id="q_frn" style="width:100%"></div>
        <div><label>Typ</label><input id="q_typ" style="width:100%" placeholder="auto aus FRN"></div>
        <div><label>Kapazität liegend</label><input id="q_kl" type="number" min="0" value="0" style="width:100%"></div>
        <div><label>Kapazität sitzend</label><input id="q_ks" type="number" min="0" value="0" style="width:100%"></div>
      </div>
      <div style="margin:.6rem 0" id="q_preview">
        <div style="color:var(--muted)">${ok?'Noch kein QR erzeugt.':'Hinweis: Erste Online-Öffnung empfohlen, damit echte QR-Lib offline zur Verfügung steht.'}</div>
      </div>
      <div style="display:flex;gap:.5rem;flex-wrap:wrap">
        <button id="q_make" class="btn btn-ok">QR erzeugen</button>
        <button id="q_save" class="btn">PNG speichern</button>
      </div>`);
    const frnEl = m.querySelector('#q_frn');
    const typEl = m.querySelector('#q_typ');
    const kLEl  = m.querySelector('#q_kl');
    const kSEl  = m.querySelector('#q_ks');
    const applyType = ()=>{ const t = detectTypeFromFRN(frnEl.value||''); if(t && !(typEl.value||'').trim()){ typEl.value = t; } };
    frnEl.addEventListener('input', applyType);
    frnEl.addEventListener('change', applyType);
    const payload = ()=> JSON.stringify({
      frn: frnEl.value.trim(),
      typ: (typEl.value.trim().toUpperCase() || detectTypeFromFRN(frnEl.value.trim())),
      kL: parseInt(kLEl.value||'0',10),
      kS: parseInt(kSEl.value||'0',10)
    });
    const prev = m.querySelector('#q_preview');
    function render(){
      prev.innerHTML='';
      const el=document.createElement('div'); prev.appendChild(el);
      if(window.QRCode){ new QRCode(el, {text:payload(), width:256, height:256, correctLevel: (window.QRCode.CorrectLevel?.M)||0}); }
      else { const pre=document.createElement('pre'); pre.textContent=payload(); prev.appendChild(pre); }
    }
    m.querySelector('#q_make').onclick=render;
    m.querySelector('#q_save').onclick=()=>{ const canvas = prev.querySelector('canvas'); if(!canvas){ alert('Bitte zuerst „QR erzeugen“ klicken.'); return; } const a=document.createElement('a'); a.href=canvas.toDataURL('image/png'); a.download='fahrzeug_qr.png'; a.click(); };
  }

  // UI ensure helpers
  function __injectOnce(id, html, bottom){
    if(document.getElementById(id)) return document.getElementById(id);
    const wrap=document.createElement('div'); wrap.id=id; wrap.innerHTML=html;
    wrap.style.position='fixed'; wrap.style.right='16px'; wrap.style.bottom=bottom; wrap.style.zIndex='2147483647'; wrap.style.pointerEvents='auto';
    document.body.appendChild(wrap);
    return wrap;
  }
  function __ensureUI(){
    // QR
    if(!document.getElementById('__br_fab_qr')){
      const qrHTML = `
        <div id="__br_fab_menu" style="display:none;flex-direction:column;gap:6px;align-items:flex-end">
          <button id="__br_fab_scan" class="btn" style="border-radius:999px;">QR scannen</button>
          <button id="__br_fab_gen"  class="btn" style="border-radius:999px;">QR erstellen</button>
        </div>
        <button id="__br_fab_main" aria-label="QR" title="QR" class="btn-fab" style="width:56px;height:56px;background:var(--accent);color:#fff;font-weight:900;font-size:18px;box-shadow:var(--shadow)">QR</button>`;
      const wrap = __injectOnce('__br_fab_qr', qrHTML, '18px');
      wrap.style.display='flex'; wrap.style.flexDirection='column'; wrap.style.gap='8px';
      const menu=wrap.querySelector('#__br_fab_menu'); const main=wrap.querySelector('#__br_fab_main'); const scan=wrap.querySelector('#__br_fab_scan'); const gen=wrap.querySelector('#__br_fab_gen');
      main.onclick=()=>{ menu.style.display = menu.style.display==='flex' ? 'none' : 'flex'; };
      scan.onclick=()=>{ menu.style.display='none'; openQRScanner(); };
      gen.onclick =()=>{ menu.style.display='none'; openQRGenerator(); };
    }
    // Settings
    if(!document.getElementById('__br_fab_settings')){
      const setHTML = `<button id="__br_settings_btn" aria-label="Einstellungen" title="Einstellungen" class="btn-fab" style="width:48px;height:48px;background:var(--btn);color:var(--btn-fg);font-weight:900;font-size:18px;box-shadow:var(--shadow)">⚙️</button>`;
      const wrap = __injectOnce('__br_fab_settings', setHTML, '86px');
      wrap.querySelector('#__br_settings_btn').onclick = openSettings;
    }
  }
  window.BR_showQR = function(){ __ensureUI(); const m=document.getElementById('__br_fab_menu'); if(m){ m.style.display='flex'; } };
  window.BR_showSettings = function(){ __ensureUI(); openSettings(); };
  addEventListener('keydown', (e)=>{
    if(e.shiftKey && !e.repeat){
      if(e.key.toLowerCase()==='q'){ e.preventDefault(); __ensureUI(); const m=document.getElementById('__br_fab_menu'); if(m){ m.style.display='flex'; } }
      if(e.key.toLowerCase()==='g'){ e.preventDefault(); __ensureUI(); openSettings(); }
    }
  });
  const __mo = new MutationObserver(()=>{ __ensureUI(); });
  __mo.observe(document.documentElement, {childList:true, subtree:true});
  let __tries=0; const __timer = setInterval(()=>{ __ensureUI(); __tries++; if(__tries>20) clearInterval(__timer); }, 500);

  // Settings
  function getTone(){ return localStorage.getItem('br_tone') || 'beep-short'; }
  function setTone(t){ localStorage.setItem('br_tone', t||'beep-short'); }
  function playTone(name){
    const ctx=new (window.AudioContext||window.webkitAudioContext)();
    const now=ctx.currentTime;
    function beep(t, freq, dur, type='square', gain=0.12){
      const o=ctx.createOscillator(); const g=ctx.createGain(); o.type=type; o.frequency.value=freq; g.gain.value=gain;
      o.connect(g); g.connect(ctx.destination); o.start(now+t); o.stop(now+t+dur);
    }
    try{
      switch(name){
        case 'beep-short': beep(0,880,0.2); break;
        case 'beep-long':  beep(0,660,0.6); break;
        case 'alarm':      beep(0,880,0.8,'sawtooth',0.15); break;
        case 'triple':     beep(0,850,0.18); beep(0.25,850,0.18); beep(0.5,850,0.18); break;
        case 'hilo':       beep(0,700,0.25); beep(0.26,950,0.25); beep(0.52,700,0.25); beep(0.78,950,0.25); break;
        case 'pulse':      for(let i=0;i<6;i++){ beep(i*0.18,900,0.12,'square',0.18); } break;
        default:           beep(0,880,0.2);
      }
    } finally {
      setTimeout(()=>ctx.close(), 2000);
    }
  }
  function openSettings(){
    const isDark=!!localStorage.getItem('br_dark');
    const m=modal(`<h3 style="margin:0 0 .6rem">Einstellungen</h3>
      <div style="display:grid;gap:.6rem">
        <div><label><input type="checkbox" id="__br_dark_toggle"> Dark Mode (wirkt auch beim nächsten Start)</label></div>
        <div>
          <label>Tonauswahl (Timer)</label>
          <div style="display:flex;gap:.6rem;flex-wrap:wrap">
            <label><input type="radio" name="brtone" value="beep-short"> Beep kurz</label>
            <label><input type="radio" name="brtone" value="beep-long"> Beep lang</label>
            <label><input type="radio" name="brtone" value="alarm"> Alarm</label>
            <label><input type="radio" name="brtone" value="triple"> Triple</label>
            <label><input type="radio" name="brtone" value="hilo"> Hi-Lo</label>
            <label><input type="radio" name="brtone" value="pulse"> Puls</label>
            <button id="__br_tone_test" class="btn" style="padding:.4rem .8rem">Probeton</button>
          </div>
        </div>
      </div>`);
    const dark=m.querySelector('#__br_dark_toggle'); dark.checked=isDark;
    Array.from(m.querySelectorAll('input[name="brtone"]')).forEach(r=> r.checked=(r.value===getTone()));
    dark.onchange = ()=>{
      if(dark.checked){
        localStorage.setItem('br_dark','1'); applyTheme(true);
      }else{
        localStorage.removeItem('br_dark'); applyTheme(false);
      }
    };
    m.querySelector('#__br_tone_test').onclick=()=>playTone(getTone());
    m.querySelectorAll('input[name="brtone"]').forEach(r=> r.onchange=()=>setTone(r.value));
  }

  function hideStartPrompts(){
    const nodes=Array.from(document.querySelectorAll('div,section,dialog'));
    nodes.forEach(el=>{
      const t=(el.innerText||'').toLowerCase();
      const pos=getComputedStyle(el).position;
      if((/smartphone|tablet|laptop/.test(t) || /hell|dunkel/.test(t)) && (pos==='fixed' || pos==='absolute' || el.getBoundingClientRect().height > window.innerHeight*0.6)){
        el.style.display='none';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', ()=>{ try{ __ensureUI(); ensureSectionPdfButtons(); }catch(e){};
    lockScreen();
    applyTheme(!!localStorage.getItem('br_dark'));
    hideStartPrompts();
    __ensureUI();
  });
  addEventListener('load', ()=>{ __ensureUI(); });

  // Public API
  window.brOpenQRScanner=openQRScanner;

  // ---- Section PDF Exporter (Lagemeldung / Abschlussbericht / Auftrag) ----
  function __closestContainer(el){
    // Prefer nearest form/section/article/card-like container
    let cur = el;
    for(let depth=0; cur && depth<6; depth++){
      if(/^(FORM|SECTION|ARTICLE)$/.test(cur.tagName)) return cur;
      if(cur.classList && (cur.classList.contains('card') || cur.classList.contains('panel'))) return cur;
      cur = cur.parentElement;
    }
    return el.closest('div') || document.body;
  }
  function __fieldLabel(input){
    if(!input) return '';
    // label[for]
    if(input.id){
      const lab = document.querySelector(`label[for="${CSS.escape(input.id)}"]`);
      if(lab) return lab.textContent.trim();
    }
    // wrapped by label
    const lab2 = input.closest('label');
    if(lab2){
      const text = lab2.textContent || '';
      return text.replace(String(input.value||''),'').trim();
    }
    // previous sibling with text
    let p = input.previousElementSibling;
    if(p && /LABEL|TH|TD|DIV|SPAN/.test(p.tagName)){
      const t = p.textContent.trim();
      if(t) return t;
    }
    // name or id
    return (input.name || input.id || '').trim();
  }
  function __fieldValue(input){
    if(!input) return '';
    const t = (input.type||'').toLowerCase();
    if(t==='checkbox') return input.checked ? 'ja' : 'nein';
    if(t==='radio'){
      const g = input.name ? document.querySelector(`input[type="radio"][name="${CSS.escape(input.name)}"]:checked`) : (input.checked?input:null);
      return g ? (g.value || g.id || 'ja') : '';
    }
    if(input.tagName==='SELECT'){
      const opt = input.selectedOptions && input.selectedOptions[0];
      return opt ? (opt.textContent || opt.value || '') : (input.value || '');
    }
    return input.value || input.textContent || '';
  }
  function exportSectionByHeading(headingEl){
    const container = __closestContainer(headingEl);
    const title = (headingEl.textContent||'Export').trim() + ' – ' + new Date().toLocaleString();
    const fields = Array.from(container.querySelectorAll('input,select,textarea'));
    let lines = [];
    if(fields.length){
      for(const f of fields){
        const val = __fieldValue(f).toString().trim();
        if(!val) continue;
        const lab = __fieldLabel(f);
        lines.push((lab||'Feld')+': '+val);
      }
    }else{
      lines = (container.innerText||container.textContent||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    }
    window.brPDF(title, lines.join('\n'));
  }
  function ensureSectionPdfButtons(){
    const labels = ['Lagemeldung','Lage','Lagebericht','Abschlussbericht','Abschluss','Auftrag','Einsatzauftrag'];
    const candidates = document.querySelectorAll('h1,h2,h3,h4,button,[role="tab"],[role="button"]');
    labels.forEach(lbl=>{
      for(const el of candidates){
        const txt = (el.textContent||'').trim();
        if(!txt) continue;
        if(txt.toLowerCase().includes(lbl.toLowerCase())){
          if(el.querySelector('.__br_pdf_btn')) continue;
          const b = document.createElement('button');
          b.textContent = 'PDF';
          b.className = 'btn __br_pdf_btn';
          b.style.marginLeft = '.5rem';
          b.onclick = (ev)=>{ ev.stopPropagation(); exportSectionByHeading(el); };
          el.appendChild(b);
        }
      }
    });
  }
  window.BR_export = function(name){
    const candidates = Array.from(document.querySelectorAll('h1,h2,h3,h4,button,[role="tab"],[role="button"]'));
    const h = candidates.find(e => (e.textContent||'').toLowerCase().includes(String(name||'').toLowerCase()));
    if(h) exportSectionByHeading(h); else alert('Bereich nicht gefunden: '+name);
  };

  // Call ensure buttons on load and on DOM changes
  document.addEventListener('DOMContentLoaded', ensureSectionPdfButtons);
  addEventListener('load', ()=>{ try{ __ensureUI(); ensureSectionPdfButtons(); }catch(e){} });
  new MutationObserver(ensureSectionPdfButtons).observe(document.documentElement, {subtree:true, childList:true});

  window.brOpenQRGenerator=openQRGenerator;
})();