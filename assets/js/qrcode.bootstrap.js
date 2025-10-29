/*! QRCode loader: tries UNPKG → jsDelivr → cdnjs; caches via SW; falls back to local placeholder. */
(function(){
  const SOURCES=['assets/vendor/qrcode.min.js',
    'https://unpkg.com/qrcodejs@1.0.0/qrcode.min.js',
    'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'];
  function loadScript(src){ return new Promise((resolve,reject)=>{ const s=document.createElement('script'); s.src=src; s.async=true; s.onload=()=>resolve(src); s.onerror=()=>reject(src); document.head.appendChild(s); }); }
  async function ensureQRCode(){
    if(window.QRCode){ window.__QRCODE_VENDOR__='existing'; return true; }
    for(const src of SOURCES){ try{ await loadScript(src); if(window.QRCode){ window.__QRCODE_VENDOR__=src; return true; } }catch(_){ } }
    await loadScript('/assets/js/qrcode.placeholder.js'); window.__QRCODE_VENDOR__='placeholder'; return !!window.QRCode;
  }
  window.qrcodeReady = ensureQRCode();
})();