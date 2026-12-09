/* Runs inside a page after it has been unlocked.  Holds no secret: the key
   lives only in the reader's browser storage, put there by the lock screen. */
(function(){
  var me = document.currentScript, root = me.src.replace(/assets\/lock\.js(\?.*)?$/, '');
  var NAME = 'upstream.key';
  function stored(){
    try { return sessionStorage.getItem(NAME) || localStorage.getItem(NAME); } catch (e) { return null; }
  }
  function bytes(b64){
    var s = atob(b64), a = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return a;
  }
  function lock(){
    try { sessionStorage.removeItem(NAME); localStorage.removeItem(NAME); } catch (e) {}
    location.reload();
  }
  // Data files are stored encrypted as <name>.enc: fetch, decrypt and hand over as a download.
  document.addEventListener('click', function(ev){
    var a = ev.target.closest && ev.target.closest('a[href]');
    if (!a || a.origin !== location.origin || a.href.indexOf(root) !== 0) return;
    if (!/\.(json|txt)$/.test(a.pathname)) return;
    ev.preventDefault();
    var k = stored(), path = decodeURIComponent(a.href.slice(root.length).split(/[?#]/)[0]);
    if (!k) return lock();
    Promise.all([
      crypto.subtle.importKey('raw', bytes(k), 'AES-GCM', false, ['decrypt']),
      fetch(root + path + '.enc').then(function(r){ if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    ]).then(function(v){
      var buf = new Uint8Array(v[1]);
      return crypto.subtle.decrypt({name: 'AES-GCM', iv: buf.slice(0, 12), additionalData: new TextEncoder().encode(path)},
                                   v[0], buf.slice(12));
    }).then(function(plain){
      var type = /\.json$/.test(path) ? 'application/json' : 'text/plain;charset=utf-8';
      var url = URL.createObjectURL(new Blob([plain], {type: type})), dl = document.createElement('a');
      dl.href = url; dl.download = path.split('/').pop();
      document.body.appendChild(dl); dl.click(); dl.remove();
      setTimeout(function(){ URL.revokeObjectURL(url); }, 60000);
    }).catch(function(){ lock(); });
  });
  // A "lock" button in the footer, so a shared computer can be left safely.
  var foot = document.querySelector('footer .wrap') || document.querySelector('footer');
  if (foot) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'lockbtn'; b.textContent = me.getAttribute('data-lock') || 'Lock';
    b.addEventListener('click', lock);
    foot.appendChild(b);
  }
  // The page was written into the document after the address was set: jump to the section asked for.
  if (location.hash.length > 1) {
    var el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el) el.scrollIntoView();
  }
})();
