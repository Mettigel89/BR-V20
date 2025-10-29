/*! jsQR loader: tries jsDelivr → UNPKG → cdnjs; caches via SW. */
(function(){
  const SOURCES=['assets/vendor/jsQR.min.js',
    'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js',
    'https://unpkg.com/jsqr@1.4.0/dist/jsQR.js',
    'https://cdnjs.cloudflare.com/ajax/libs/jsqr/1.4.0/jsQR.min.js'];
  function loadScript(src){ return new Promise((resolve,reject)=>{ const s=document.createElement('script'); s.src=src; s.async=true; s.onload=()=>resolve(src); s.onerror=()=>reject(src); document.head.appendChild(s); }); }
  async function ensureJSQR(){
    if(window.jsQR){ window.__JSQR_VENDOR__='existing'; return true; }
    for(const src of SOURCES){ try{ await loadScript(src); if(window.jsQR){ window.__JSQR_VENDOR__=src; return true; } }catch(_){ } }
    window.__JSQR_VENDOR__='unavailable';
    return false;
  }
  window.jsqrReady = ensureJSQR();
})();