(function(){
  function draw(el,opts){ const size=(opts&&(opts.width||opts.height))||128; const c=document.createElement('canvas'); c.width=size;c.height=size; const g=c.getContext('2d'); g.fillStyle=(opts&&opts.colorLight)||'#fff'; g.fillRect(0,0,size,size); g.fillStyle=(opts&&opts.colorDark)||'#000'; for(let i=0;i<size;i+=8){ for(let j=0;j<size;j+=8){ if(((i>>3)+(j>>3))%2===0) g.fillRect(i,j,4,4); } } g.fillRect(0,0,28,28); g.fillRect(size-28,0,28,28); g.fillRect(0,size-28,28,28); el.innerHTML=''; el.appendChild(c); }
  function QRCode(el,opts){ const node=(typeof el==='string')?document.querySelector(el):el; if(!node) throw new Error('QR element missing'); draw(node,opts||{}); this.clear=()=>{node.innerHTML='';}; this.makeCode=(t)=>draw(node,opts||{}); }
  QRCode.CorrectLevel={L:1,M:0,Q:3,H:2};
  window.QRCode=QRCode;
})();