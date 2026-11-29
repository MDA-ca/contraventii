/* Asistent contravenții – acces doar cu invitație (Cloudflare Pages, mod avansat).
   - /api/hit        : numărătoare anonimă (neschimbată)
   - /api/activate   : activează un cod de invitație → licență (cookie + token)
   - /api/check      : verifică licența (folosită de aplicație)
   - /api/admin/*    : panoul de admin (doar cu parolă)
   - /admin          : pagina panoului
   - restul          : fișierele site-ului, doar pentru cine are licență valabilă
   Nu se păstrează textul căutat sau alte date din aplicație. Codurile de acces și licențele stau în D1. */
const GATE_HTML = "<!doctype html>\n<html lang=\"ro\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<meta name=\"robots\" content=\"noindex\">\n<meta name=\"theme-color\" content=\"#0a1f44\">\n<title>Asistent contravenții – acces</title>\n<style>\n*{box-sizing:border-box}\nbody{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0a1f44;color:#f1f5f9;font:16px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:20px}\nmain{width:100%;max-width:380px;text-align:center}\nimg{width:76px;height:76px;border-radius:18px;margin-bottom:10px}\nh1{font-size:22px;margin:0 0 6px}\np{margin:6px 0 16px;color:#cbd5e1}\ninput{width:100%;font:600 22px/1.2 ui-monospace,Consolas,monospace;letter-spacing:2px;text-align:center;text-transform:uppercase;padding:14px 10px;border-radius:12px;border:2px solid #334e8a;background:#0f2a5c;color:#fff;outline:none}\ninput:focus{border-color:#60a5fa}\nbutton,.btn{display:block;width:100%;margin-top:12px;padding:14px;border-radius:12px;border:0;background:#2563eb;color:#fff;font:600 17px system-ui,sans-serif;text-decoration:none;cursor:pointer}\nbutton:disabled{opacity:.6}\n.btn2{background:#0f766e}\n#m{min-height:24px;margin:12px 0 0;font-size:15px;color:#fca5a5}\n#m.ok{color:#86efac}\nsmall{display:block;margin-top:22px;color:#94a3b8;font-size:12.5px}\n.tut{margin-top:30px;padding-top:22px;border-top:1px solid #1e3a6e}\n.tut h2{font-size:17px;margin:0 0 12px}\n.tut video{display:block;width:100%;max-width:300px;aspect-ratio:9/16;margin:0 auto;border-radius:18px;background:#000;box-shadow:0 8px 28px rgba(0,0,0,.45)}\n.tut p{margin:10px 0 0;font-size:13.5px;color:#94a3b8}\n</style>\n</head>\n<body>\n<main>\n  <img src=\"/favicon.png\" alt=\"\">\n  <h1>Asistent contravenții</h1>\n  <div id=\"ask\">\n    <p>Acces doar cu invitație. Introdu codul primit.</p>\n    <form id=\"f\" autocomplete=\"off\">\n      <input id=\"c\" inputmode=\"text\" autocapitalize=\"characters\" autocorrect=\"off\" spellcheck=\"false\" placeholder=\"XXXX-XXXX-XXXX\" maxlength=\"14\" aria-label=\"Cod de invitație\">\n      <button id=\"b\" type=\"submit\">Activează</button>\n    </form>\n    <p id=\"m\" role=\"status\"></p>\n    <small>Codul este valabil o singură dată și doar o perioadă limitată.</small>\n    <section class=\"tut\" id=\"tut\">\n      <h2>Tutorial: cum se folosește aplicația</h2>\n      <video controls playsinline preload=\"none\" poster=\"/tutorial-poster.jpg\" src=\"/tutorial.mp4\" aria-label=\"Clip tutorial: cum se folosește aplicația\"></video>\n      <p>Un minut: căutarea, articolul, sancțiunea, fabula și notițele.</p>\n    </section>\n    <section class=\"tut\" id=\"tut2\">\n      <h2>Noutăți: modulul Cetățean</h2>\n      <video controls playsinline preload=\"none\" poster=\"/tutorial2-poster.jpg\" src=\"/tutorial2.mp4\" aria-label=\"Clip tutorial: amenda ta, contestația PDF, drepturi și acces pe module\"></video>\n      <p>Amenda și termenele, contestația în PDF, drepturile și obligațiile, zonele doar pentru polițiști.</p>\n    </section>\n  </div>\n  <div id=\"ok\" hidden>\n    <p style=\"color:#86efac;font-weight:600\">✓ Acces activat</p>\n    <a class=\"btn\" href=\"/\">Deschide aplicația</a>\n    <a class=\"btn btn2\" href=\"/apk\">Descarcă pentru Android (APK)</a>\n  </div>\n</main>\n<script>\n(function(){\n  var c=document.getElementById('c'), m=document.getElementById('m'), b=document.getElementById('b');\n  function fmt(v){ v=v.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,12); return v.replace(/(.{4})(?=.)/g,'$1-'); }\n  c.addEventListener('input',function(){ c.value=fmt(c.value); });\n  try{ var q=new URLSearchParams(location.search).get('c'); if(q){ c.value=fmt(q); history.replaceState(null,'','/'); } }catch(e){}\n  document.getElementById('f').addEventListener('submit',function(e){\n    e.preventDefault(); m.className=''; m.textContent='';\n    if(c.value.length<14){ m.textContent='Codul are 12 caractere (XXXX-XXXX-XXXX).'; return; }\n    b.disabled=true; b.textContent='Se verifică…';\n    fetch('/api/activate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:c.value}),credentials:'same-origin'})\n      .then(function(r){ return r.json().catch(function(){return {};}); })\n      .then(function(j){\n        if(j&&j.ok){\n          try{ localStorage.setItem('asistent_lic',JSON.stringify({t:j.token,exp:j.exp||0,chk:Date.now(),perms:j.perms})); localStorage.setItem('asistent_welcome','1'); }catch(e){}\n          try{ document.querySelectorAll('.tut video').forEach(function(v){ v.pause(); }); }catch(e){} document.getElementById('ask').hidden=true; document.getElementById('ok').hidden=false;\n        } else { m.textContent=(j&&j.msg)||'Cod invalid sau expirat.'; }\n      })\n      .catch(function(){ m.textContent='Fără internet. Încearcă din nou.'; })\n      .then(function(){ b.disabled=false; b.textContent='Activează'; });\n  });\n})();\n</script>\n</body>\n</html>\n";
const ADMIN_HTML = "<!doctype html>\n<html lang=\"ro\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<meta name=\"robots\" content=\"noindex,nofollow\">\n<meta name=\"theme-color\" content=\"#0a1f44\">\n<title>Admin – Asistent contravenții</title>\n<style>\n:root{--bg:#f1f5f9;--card:#fff;--tx:#0f172a;--mu:#64748b;--bd:#e2e8f0;--pr:#2563eb;--ok:#15803d;--bad:#b91c1c;--warn:#b45309}\n@media(prefers-color-scheme:dark){:root{--bg:#0b1220;--card:#131c2e;--tx:#e5e7eb;--mu:#94a3b8;--bd:#25324a;--pr:#3b82f6;--ok:#4ade80;--bad:#f87171;--warn:#fbbf24}}\n*{box-sizing:border-box}\nbody{margin:0;background:var(--bg);color:var(--tx);font:15px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}\nheader{background:#0a1f44;color:#fff;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px}\nheader b{font-size:17px}\nheader button{background:transparent;color:#cbd5e1;border:1px solid #334e8a;padding:6px 10px;border-radius:8px;font-size:13px}\nmain{max-width:760px;margin:0 auto;padding:14px}\n.card{background:var(--card);border:1px solid var(--bd);border-radius:14px;padding:14px;margin-bottom:14px}\nh2{font-size:16px;margin:0 0 10px}\nlabel{display:block;font-size:13px;color:var(--mu);margin:10px 0 4px}\ninput,select{width:100%;padding:11px 10px;border-radius:10px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit}\nbutton{font:inherit;cursor:pointer}\n.btn{width:100%;margin-top:14px;padding:12px;border:0;border-radius:10px;background:var(--pr);color:#fff;font-weight:600}\n.btn.sec{background:transparent;color:var(--pr);border:1px solid var(--pr)}\n.btn:disabled{opacity:.6}\n.sm{padding:6px 10px;border-radius:8px;border:1px solid var(--bd);background:transparent;color:var(--tx);font-size:13px}\n.sm.bad{color:var(--bad);border-color:var(--bad)}\n.row{display:grid;grid-template-columns:1fr 1fr;gap:10px}\n.msg{min-height:20px;margin-top:10px;font-size:14px;color:var(--bad)}\n.msg.ok{color:var(--ok)}\n.code{font:700 26px/1.2 ui-monospace,Consolas,monospace;letter-spacing:2px;text-align:center;padding:14px 8px;border-radius:12px;background:var(--bg);border:2px dashed var(--pr);margin:8px 0;user-select:all}\n.item{border-top:1px solid var(--bd);padding:10px 0}\n.item:first-child{border-top:0}\n.top{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}\n.mono{font-family:ui-monospace,Consolas,monospace;font-weight:600}\n.mu{color:var(--mu);font-size:13px}\n.tag{display:inline-block;padding:2px 8px;border-radius:99px;font-size:12px;font-weight:600;border:1px solid currentColor}\n.t-ok{color:var(--ok)}.t-bad{color:var(--bad)}.t-warn{color:var(--warn)}.t-mu{color:var(--mu)}\n.acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}\n.hide{display:none!important}\n.pm{border:1px solid var(--bd);border-radius:10px;padding:8px 10px;margin-top:6px;background:var(--bg)}\n.pm label{display:flex;align-items:center;gap:8px;margin:6px 0;font-size:14px;color:var(--tx)}\n.pm input{width:auto;margin:0}\n.chips{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}\n.chip{font-size:11px;padding:1px 7px;border-radius:99px;background:var(--bg);border:1px solid var(--bd);color:var(--mu)}\n.foot{display:flex;flex-direction:column;gap:8px}\n</style>\n</head>\n<body>\n<header><b>Admin · Asistent contravenții</b><span><button id=\"bRef\" class=\"hide\">↻</button> <button id=\"bOut\" class=\"hide\">Ieși</button></span></header>\n<main>\n  <!-- prima configurare -->\n  <section id=\"vSetup\" class=\"card hide\">\n    <h2>Prima configurare</h2>\n    <p class=\"mu\">Introdu cheia de configurare primită de la Claude și alege o parolă (minim 10 caractere). Cheia se folosește o singură dată.</p>\n    <label for=\"sKey\">Cheie de configurare</label><input id=\"sKey\" autocomplete=\"off\" autocapitalize=\"characters\" spellcheck=\"false\" placeholder=\"XXXX-XXXX-XXXX-XXXX\">\n    <label for=\"sPw\">Parolă nouă</label><input id=\"sPw\" type=\"password\" autocomplete=\"new-password\">\n    <label for=\"sPw2\">Repetă parola</label><input id=\"sPw2\" type=\"password\" autocomplete=\"new-password\">\n    <button class=\"btn\" id=\"bSetup\">Salvează</button><div class=\"msg\" id=\"mSetup\"></div>\n  </section>\n\n  <!-- autentificare -->\n  <section id=\"vLogin\" class=\"card hide\">\n    <h2>Autentificare</h2>\n    <label for=\"lPw\">Parola</label><input id=\"lPw\" type=\"password\" autocomplete=\"current-password\">\n    <button class=\"btn\" id=\"bLogin\">Intră</button><div class=\"msg\" id=\"mLogin\"></div>\n  </section>\n\n  <!-- panou -->\n  <div id=\"vMain\" class=\"hide\">\n    <section class=\"card\">\n      <h2>Cod nou de invitație</h2>\n      <label for=\"nLabel\">Pentru cine (notă)</label><input id=\"nLabel\" maxlength=\"60\" placeholder=\"ex.: Ion Popescu, secția 2\">\n      <div class=\"row\">\n        <div><label for=\"nAct\">Timp pentru activare</label>\n          <select id=\"nAct\"><option value=\"1\">1 oră</option><option value=\"6\">6 ore</option><option value=\"24\" selected>24 ore</option><option value=\"72\">3 zile</option><option value=\"168\">7 zile</option></select></div>\n        <div><label for=\"nDays\">Acces după activare</label>\n          <select id=\"nDays\"><option value=\"7\">7 zile</option><option value=\"30\">30 zile</option><option value=\"90\">90 zile</option><option value=\"180\">6 luni</option><option value=\"365\" selected>1 an</option><option value=\"0\">Nelimitat</option></select></div>\n      </div>\n      <label for=\"nDev\">Telefoane permise</label>\n      <select id=\"nDev\"><option value=\"1\" selected>1</option><option value=\"2\">2</option><option value=\"3\">3</option></select>\n      <label for=\"nPre\">Cine e persoana</label>\n      <select id=\"nPre\"><option value=\"pol\" selected>Polițist / agent constatator (acces la toate)</option><option value=\"cet\">Simplu cetățean (doar Cetățean + Indicatoare)</option><option value=\"alt\">Personalizat (aleg modulele)</option></select>\n      <div id=\"nPm\"></div>\n      <button class=\"btn\" id=\"bNew\">Creează codul</button><div class=\"msg\" id=\"mNew\"></div>\n      <div id=\"res\" class=\"hide\">\n        <div class=\"code\" id=\"resCode\"></div>\n        <div class=\"mu\" id=\"resInfo\"></div>\n        <div class=\"acts\" style=\"margin-top:10px\"><button class=\"sm\" id=\"bCopyCode\">Copiază codul</button><button class=\"sm\" id=\"bCopyInv\">Copiază invitația</button><button class=\"sm\" id=\"bShare\">Trimite…</button></div>\n      </div>\n    </section>\n\n    <section class=\"card\"><h2>Coduri create</h2><div id=\"invs\"></div></section>\n    <section class=\"card\"><h2>Telefoane cu acces</h2><div id=\"lics\"></div><div class=\"mu\" id=\"stat\" style=\"margin-top:8px\"></div></section>\n\n    <section class=\"card\">\n      <h2>Cont</h2>\n      <div class=\"foot\">\n        <button class=\"sm\" id=\"bPwToggle\">Schimbă parola</button>\n        <div id=\"pwBox\" class=\"hide\">\n          <label for=\"pOld\">Parola veche</label><input id=\"pOld\" type=\"password\" autocomplete=\"current-password\">\n          <label for=\"pNew\">Parola nouă (min. 10)</label><input id=\"pNew\" type=\"password\" autocomplete=\"new-password\">\n          <button class=\"btn\" id=\"bPw\">Salvează parola</button><div class=\"msg\" id=\"mPw\"></div>\n        </div>\n        <button class=\"sm bad\" id=\"bAll\">Deconectează toate dispozitivele de admin</button>\n      </div>\n    </section>\n  </div>\n</main>\n<script>\n(function(){\n  var $=function(s){return document.getElementById(s)};\n  var last=null;\n  var MODS=[['con','Contravențional (chat, articole, Legea 45)'],['pen','Penal'],['lex','Alte legi'],['bla','Blancuri și Permis (doar polițiști)'],['sem','Indicatoare'],['cet','Cetățean (amendă, contestație, drepturi)']];\n  var PRESET={pol:['con','pen','lex','bla','sem','cet'],cet:['cet','sem']};\n  function modName(k){ for(var i=0;i<MODS.length;i++) if(MODS[i][0]===k) return MODS[i][1].split(' (')[0]; return k; }\n  function permList(p){ return (p===null||p===undefined)?PRESET.pol.slice():String(p).split(',').filter(Boolean); }\n  function permsBox(sel,onChange){\n    var box=el('div','pm'), cbs={};\n    MODS.forEach(function(m){ var lb=el('label'), c=document.createElement('input'); c.type='checkbox'; c.checked=sel.indexOf(m[0])>=0; c.onchange=function(){ if(onChange) onChange(); }; cbs[m[0]]=c; lb.appendChild(c); lb.appendChild(document.createTextNode(m[1])); box.appendChild(lb); });\n    box.get=function(){ return MODS.filter(function(m){return cbs[m[0]].checked;}).map(function(m){return m[0];}); };\n    box.set=function(a){ MODS.forEach(function(m){ cbs[m[0]].checked=a.indexOf(m[0])>=0; }); };\n    return box;\n  }\n  function permChips(p){ var d=el('div','chips'); permList(p).forEach(function(k){ d.appendChild(el('span','chip',modName(k))); }); return d; }\n  function api(path,body){\n    return fetch('/api/admin/'+path,{method:body===undefined?'GET':'POST',headers:{'x-app':'1','Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),credentials:'same-origin'})\n      .then(function(r){return r.json().catch(function(){return {};}).then(function(j){return {s:r.status,j:j};});})\n      .catch(function(){return {s:0,j:{msg:'Fără internet.'}};});\n  }\n  function show(id){ ['vSetup','vLogin','vMain'].forEach(function(v){$(v).classList.toggle('hide',v!==id);}); $('bOut').classList.toggle('hide',id!=='vMain'); $('bRef').classList.toggle('hide',id!=='vMain'); }\n  function fmt(ts){ return ts?new Date(ts*1000).toLocaleString('ro-RO',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'}):'—'; }\n  function el(t,cls,txt){ var e=document.createElement(t); if(cls)e.className=cls; if(txt!==undefined)e.textContent=txt; return e; }\n  function say(id,t,ok){ var m=$(id); m.textContent=t||''; m.className='msg'+(ok?' ok':''); }\n  function copy(t,btn){\n    var done=function(){ var o=btn.textContent; btn.textContent='Copiat ✓'; setTimeout(function(){btn.textContent=o;},1400); };\n    if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(t).then(done,function(){ fallback(t); done(); }); } else { fallback(t); done(); }\n  }\n  function fallback(t){ var a=document.createElement('textarea'); a.value=t; document.body.appendChild(a); a.select(); try{document.execCommand('copy');}catch(e){} a.remove(); }\n  function inviteText(code,until){\n    return 'Invitație la „Asistent contravenții”.\\nLink: '+location.origin+'/?c='+code+'\\nCod: '+code+'\\nActivează-l până la '+fmt(until)+', altfel codul devine invalid.';\n  }\n\n  function init(){\n    api('status').then(function(r){\n      if(!r.j.setup) return show('vSetup');\n      if(!r.j.authed) return show('vLogin');\n      show('vMain'); load();\n    });\n  }\n  function load(){\n    api('state').then(function(r){\n      if(r.s===401){ show('vLogin'); return; }\n      if(!r.j.ok) return;\n      var now=r.j.now;\n      var box=$('invs'); box.textContent='';\n      if(!r.j.invites.length) box.appendChild(el('div','mu','Încă nu ai creat niciun cod.'));\n      r.j.invites.forEach(function(i){\n        var d=el('div','item'), top=el('div','top');\n        var left=el('div'); left.appendChild(el('div','mono',i.code)); left.appendChild(el('div','mu',i.label||'(fără notă)'));\n        var st,cls;\n        if(i.revoked){st='Revocat';cls='t-bad';}\n        else if(i.used>=i.max_devices){st='Activat';cls='t-ok';}\n        else if(i.used>0){st='Activat parțial';cls='t-warn';}\n        else if(i.activate_until<now){st='Expirat (neactivat)';cls='t-mu';}\n        else {st='Așteaptă activarea';cls='t-warn';}\n        top.appendChild(left); top.appendChild(el('span','tag '+cls,st)); d.appendChild(top);\n        var info='Telefoane: '+i.used+'/'+i.max_devices+' · acces '+(i.access_days?i.access_days+' zile':'nelimitat');\n        if(!i.revoked&&i.used<i.max_devices&&i.activate_until>=now) info+=' · activare până la '+fmt(i.activate_until);\n        d.appendChild(el('div','mu',info)); d.appendChild(permChips(i.perms));\n        var acts=el('div','acts');\n        if(!i.revoked){\n          if(i.activate_until>=now&&i.used<i.max_devices){ var cb=el('button','sm','Copiază invitația'); cb.onclick=function(){copy(inviteText(i.code,i.activate_until),cb);}; acts.appendChild(cb); }\n          var rb=el('button','sm bad',i.used>0?'Revocă (taie accesul)':'Anulează codul'); rb.onclick=function(){ if(confirm('Sigur? Codul '+i.code+(i.used>0?' și accesul telefoanelor lui vor fi blocate.':' va deveni invalid.'))) api('invite/revoke',{code:i.code}).then(load); }; acts.appendChild(rb);\n        }\n        if(i.revoked||(i.used===0&&i.activate_until<now)){ var db=el('button','sm bad','Șterge din listă'); db.onclick=function(){ if(confirm('Ștergi definitiv codul '+i.code+' din listă?')) api('invite/delete',{code:i.code}).then(function(r){ if(!r.j.ok) alert(r.j.msg||'Eroare.'); load(); }); }; acts.appendChild(db); }\n        d.appendChild(acts); box.appendChild(d);\n      });\n      var lb=$('lics'); lb.textContent='';\n      if(!r.j.licenses.length) lb.appendChild(el('div','mu','Niciun telefon activat încă.'));\n      r.j.licenses.forEach(function(l){\n        var d=el('div','item'), top=el('div','top');\n        var left=el('div'); left.appendChild(el('div','',l.label||'(fără notă)')); left.appendChild(el('div','mu mono',l.code));\n        var st,cls;\n        if(l.revoked){st='Blocat';cls='t-bad';} else if(l.expires&&l.expires<=now){st='Expirat';cls='t-mu';} else {st='Activ';cls='t-ok';}\n        top.appendChild(left); top.appendChild(el('span','tag '+cls,st)); d.appendChild(top);\n        var ua=(l.ua||'').indexOf('AsistentAPK')>=0?'aplicația Android':((/iPhone|iPad/.test(l.ua||''))?'iPhone':((/Android/.test(l.ua||''))?'Android (browser)':'computer/browser'));\n        d.appendChild(el('div','mu','Activat '+fmt(l.created)+' · ultima deschidere '+fmt(l.last_seen)+' · '+ua));\n        d.appendChild(el('div','mu','Acces până la: '+(l.expires?fmt(l.expires):'nelimitat')));\n        d.appendChild(permChips(l.perms));\n        var editBox=null, extBox=null, acts=el('div','acts'), expd=(l.expires&&l.expires<=now);\n        if(!l.revoked){\n          if(l.expires){ var xb=el('button','sm','Prelungește'); xb.onclick=function(){\n            if(extBox){ extBox.remove(); extBox=null; return; }\n            extBox=el('div'); var xr=el('div','acts'), xm=el('div','msg');\n            var go=function(body){ xm.textContent=''; api('license/extend',Object.assign({id:l.id},body)).then(function(r){ if(r.j.ok) load(); else xm.textContent=r.j.msg||'Eroare.'; }); };\n            [[30,'+30 zile'],[90,'+90 zile'],[365,'+1 an']].forEach(function(q){ var qb=el('button','sm',q[1]); qb.onclick=function(){ go({days:q[0]}); }; xr.appendChild(qb); });\n            var nb=el('button','sm','Nelimitat'); nb.onclick=function(){ if(confirm('Accesul devine nelimitat în timp. Continui?')) go({unlimited:true}); }; xr.appendChild(nb);\n            extBox.appendChild(xr);\n            var cr=el('div','acts'), ci=document.createElement('input'); ci.type='number'; ci.min='1'; ci.max='3650'; ci.placeholder='alt număr de zile'; ci.style.width='150px';\n            var cb2=el('button','sm','Adaugă zile'); cb2.onclick=function(){ go({days:Number(ci.value)}); }; cr.appendChild(ci); cr.appendChild(cb2); extBox.appendChild(cr); extBox.appendChild(xm); d.appendChild(extBox);\n          }; acts.appendChild(xb); }\n          var eb=el('button','sm','Modifică accesul'); eb.onclick=function(){\n            if(editBox){ editBox.remove(); editBox=null; return; }\n            editBox=el('div'); var pb=permsBox(permList(l.perms)); editBox.appendChild(pb);\n            var pr=el('div','acts'), p1=el('button','sm','Polițist (toate)'), p2=el('button','sm','Cetățean'), sv=el('button','sm','Salvează'), ms=el('div','msg');\n            p1.onclick=function(){ pb.set(PRESET.pol); }; p2.onclick=function(){ pb.set(PRESET.cet); };\n            sv.onclick=function(){ var s=pb.get(); if(!s.length){ ms.textContent='Alege cel puțin un modul.'; return; } sv.disabled=true; api('license/perms',{id:l.id,perms:s.join(',')}).then(function(r){ sv.disabled=false; if(r.j.ok) load(); else ms.textContent=r.j.msg||'Eroare.'; }); };\n            pr.appendChild(p1); pr.appendChild(p2); pr.appendChild(sv); editBox.appendChild(pr); editBox.appendChild(ms); d.appendChild(editBox);\n          }; acts.appendChild(eb);\n          var b=el('button','sm bad','Blochează'); b.onclick=function(){ if(confirm('Blochezi accesul acestui telefon?')) api('license/revoke',{id:l.id}).then(load); }; acts.appendChild(b);\n        }\n        if(l.revoked||expd){ var dl=el('button','sm bad','Șterge din listă'); dl.onclick=function(){ if(confirm('Ștergi definitiv acest telefon din listă?')) api('license/delete',{id:l.id}).then(function(r){ if(!r.j.ok) alert(r.j.msg||'Eroare.'); load(); }); }; acts.appendChild(dl); }\n        d.appendChild(acts);\n        lb.appendChild(d);\n      });\n      $('stat').textContent=(r.j.devices!==null?'Telefoane care au deschis vreodată aplicația (numărătoare anonimă): '+r.j.devices:'');\n    });\n  }\n\n  $('bSetup').onclick=function(){\n    var pw=$('sPw').value; if(pw!==$('sPw2').value) return say('mSetup','Parolele nu sunt la fel.');\n    $('bSetup').disabled=true;\n    api('setup',{key:$('sKey').value,password:pw}).then(function(r){ $('bSetup').disabled=false; if(r.j.ok){ $('sPw').value=$('sPw2').value=$('sKey').value=''; init(); } else say('mSetup',r.j.msg||'Eroare.'); });\n  };\n  $('bLogin').onclick=function(){\n    $('bLogin').disabled=true;\n    api('login',{password:$('lPw').value}).then(function(r){ $('bLogin').disabled=false; if(r.j.ok){ $('lPw').value=''; say('mLogin',''); init(); } else say('mLogin',r.j.msg||'Eroare.'); });\n  };\n  $('lPw').addEventListener('keydown',function(e){ if(e.key==='Enter') $('bLogin').click(); });\n  $('bRef').onclick=function(){ load(); };\n  setInterval(function(){ if(!document.hidden&&!$('vMain').classList.contains('hide')) load(); },30000);\n  $('bOut').onclick=function(){ api('logout',{}).then(function(){ show('vLogin'); }); };\n  var nPb=permsBox(PRESET.pol,function(){ $('nPre').value='alt'; }); $('nPm').appendChild(nPb); nPb.classList.add('hide');\n  $('nPre').onchange=function(){ var v=$('nPre').value; if(v!=='alt') nPb.set(PRESET[v]); nPb.classList.toggle('hide',v!=='alt'); };\n  $('bNew').onclick=function(){\n    $('bNew').disabled=true; say('mNew','');\n    var ps=nPb.get(); if(!ps.length){ $('bNew').disabled=false; return say('mNew','Alege cel puțin un modul.'); }\n    api('invite',{label:$('nLabel').value,activate_hours:$('nAct').value,access_days:$('nDays').value,max_devices:$('nDev').value,perms:ps.join(',')}).then(function(r){\n      $('bNew').disabled=false;\n      if(!r.j.ok){ if(r.s===401) show('vLogin'); return say('mNew',r.j.msg||'Eroare.'); }\n      last={code:r.j.code,until:r.j.activate_until};\n      $('resCode').textContent=r.j.code; $('resInfo').textContent='Trebuie activat până la '+fmt(r.j.activate_until)+'. După aceea devine invalid.';\n      $('res').classList.remove('hide'); $('nLabel').value=''; load();\n    });\n  };\n  $('bCopyCode').onclick=function(){ if(last) copy(last.code,$('bCopyCode')); };\n  $('bCopyInv').onclick=function(){ if(last) copy(inviteText(last.code,last.until),$('bCopyInv')); };\n  $('bShare').onclick=function(){ if(!last) return; var t=inviteText(last.code,last.until); if(navigator.share) navigator.share({text:t}).catch(function(){}); else copy(t,$('bShare')); };\n  $('bPwToggle').onclick=function(){ $('pwBox').classList.toggle('hide'); };\n  $('bPw').onclick=function(){\n    api('password',{old:$('pOld').value,password:$('pNew').value}).then(function(r){ if(r.j.ok){ $('pOld').value=$('pNew').value=''; say('mPw','Parola a fost schimbată.',true); } else say('mPw',r.j.msg||'Eroare.'); });\n  };\n  $('bAll').onclick=function(){ if(confirm('Toate telefoanele/calculatoarele conectate la admin vor trebui să se autentifice din nou. Continui?')) api('logout-all',{}).then(function(){ show('vLogin'); }); };\n  init();\n})();\n</script>\n</body>\n</html>\n";

const enc = new TextEncoder();
const NOW = () => Math.floor(Date.now() / 1000);
const COOKIE_L = 'asistent_s';   // licența utilizatorului
const COOKIE_A = 'asistent_a';   // sesiunea de admin
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const APP_ORIGINS = ['https://appassets.androidplatform.net'];
const PUBLIC_PATHS = new Set(['/sw.js', '/manifest.webmanifest', '/favicon.png', '/apple-touch-icon.png',
  '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png', '/robots.txt', '/tutorial.mp4', '/tutorial-poster.jpg', '/tutorial2.mp4', '/tutorial2-poster.jpg']);

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const unhex = s => new Uint8Array((s.match(/../g) || []).map(h => parseInt(h, 16)));
async function sha256(s) { return hex(await crypto.subtle.digest('SHA-256', enc.encode(s))); }
function rndBytes(n) { const a = new Uint8Array(n); crypto.getRandomValues(a); return a; }
function b64u(buf) { let s = ''; new Uint8Array(buf).forEach(c => s += String.fromCharCode(c)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function rndCode(groups) {
  const n = groups * 4, ch = [];
  while (ch.length < n) for (const b of rndBytes(32)) if (b < 248 && ch.length < n) ch.push(ALPHA[b % 31]);
  return ch.join('').replace(/(.{4})(?=.)/g, '$1-');
}
function normCode(s) {
  const r = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return r.length ? r.replace(/(.{4})(?=.)/g, '$1-') : '';
}
function eq(a, b) {           // comparație în timp constant
  a = String(a); b = String(b);
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
function getCookie(req, name) {
  const c = req.headers.get('Cookie') || '';
  for (const p of c.split(';')) { const i = p.indexOf('='); if (i > 0 && p.slice(0, i).trim() === name) return p.slice(i + 1).trim(); }
  return '';
}
function cookieStr(name, val, maxAge, sameSite) {
  return name + '=' + val + '; Path=/; HttpOnly; Secure; SameSite=' + sameSite + '; Max-Age=' + maxAge;
}
function corsFor(req, url) {
  const o = req.headers.get('Origin');
  const h = { 'Vary': 'Origin' };
  if (o && (o === url.origin || APP_ORIGINS.indexOf(o) >= 0)) {
    h['Access-Control-Allow-Origin'] = o;
    h['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, X-App';
    h['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    h['Access-Control-Max-Age'] = '86400';
  }
  return h;
}
function json(obj, status, extra) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, extra || {})
  });
}
function page(html, status, extra) {
  return new Response(html, {
    status: status || 200,
    headers: Object.assign({
      'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer'
    }, extra || {})
  });
}

/* ---------- D1: setări, limitare încercări ---------- */
async function getSet(env, k) {
  const r = await env.DB.prepare('SELECT v FROM settings WHERE k = ?').bind(k).first();
  return r ? r.v : null;
}
async function setSet(env, k, v) {
  await env.DB.prepare('INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').bind(k, v).run();
}
async function sessionKey(env) {
  let k = await getSet(env, 'session_key');
  if (!k) {
    await env.DB.prepare('INSERT OR IGNORE INTO settings (k, v) VALUES (?, ?)').bind('session_key', hex(rndBytes(32))).run();
    k = await getSet(env, 'session_key');
  }
  return k;
}
function clientIp(req) { return (req.headers.get('CF-Connecting-IP') || '').slice(0, 64); }
async function locked(env, kind, ip, perIp, total, windowSec) {
  const since = NOW() - windowSec;
  const a = await env.DB.prepare('SELECT COUNT(*) AS c FROM fails WHERE kind = ? AND ts > ? AND ip = ?').bind(kind, since, ip).first();
  if ((a ? a.c : 0) >= perIp) return true;
  const b = await env.DB.prepare('SELECT COUNT(*) AS c FROM fails WHERE kind = ? AND ts > ?').bind(kind, since).first();
  return (b ? b.c : 0) >= total;
}
async function fail(env, kind, ip) {
  await env.DB.prepare('INSERT INTO fails (ts, kind, ip) VALUES (?, ?, ?)').bind(NOW(), kind, ip).run();
  if (Math.random() < 0.05) await env.DB.prepare('DELETE FROM fails WHERE ts < ?').bind(NOW() - 86400).run();
}

/* ---------- parola de admin ---------- */
async function pbkdf2(pw, saltHex) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(saltHex), iterations: 100000 }, key, 256));
}
async function hmac(keyHex, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(keyHex), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
async function adminCookie(env) {
  const exp = NOW() + 30 * 86400;
  const ver = ((await getSet(env, 'admin_hash')) || '').slice(0, 12);
  const body = exp + '.' + ver;
  return body + '.' + await hmac(await sessionKey(env), 'A|' + body);
}
async function adminOk(req, env) {
  const c = getCookie(req, COOKIE_A);
  const p = c.split('.');
  if (p.length !== 3) return false;
  const exp = parseInt(p[0], 10);
  if (!exp || exp < NOW()) return false;
  const ver = ((await getSet(env, 'admin_hash')) || '').slice(0, 12);
  if (!ver || !eq(p[1], ver)) return false;
  return eq(p[2], await hmac(await sessionKey(env), 'A|' + p[0] + '.' + p[1]));
}

/* ---------- licențe ---------- */
function tokenOf(req, q) {
  const a = req.headers.get('Authorization') || '';
  if (/^Bearer\s+/i.test(a)) return a.replace(/^Bearer\s+/i, '').trim().slice(0, 100);
  return (getCookie(req, COOKIE_L) || String(q || '')).slice(0, 100);
}
/* module de acces: con = Contravențional (chat, articole, Legea 45, Permis, agenda), pen = Penal, lex = Alte legi,
   bla = Blancuri și Permis (doar polițiști), sem = Indicatoare, cet = Cetățean (amenda mea, contestație, drepturi). NULL = toate (licențele vechi). */
const MODS = ['con', 'pen', 'lex', 'bla', 'sem', 'cet'];
function cleanPerms(v) {
  const a = (Array.isArray(v) ? v : String(v == null ? '' : v).split(',')).map(x => String(x).trim()).filter(x => MODS.indexOf(x) >= 0);
  return MODS.filter(m => a.indexOf(m) >= 0).join(',');
}
let SCHEMA_OK = false;
async function ensureSchema(env) {
  if (SCHEMA_OK) return;
  for (const t of ['invites', 'licenses']) {
    try { await env.DB.prepare('SELECT perms FROM ' + t + ' LIMIT 1').first(); }
    catch (e) { try { await env.DB.prepare('ALTER TABLE ' + t + ' ADD COLUMN perms TEXT').run(); } catch (e2) { /* deja adăugată de o altă cerere */ } }
  }
  SCHEMA_OK = true;
}
async function licenseOf(req, env, q) {
  const t = tokenOf(req, q);
  if (!t) return { ok: false, reason: 'none' };
  const h = await sha256(t);
  await ensureSchema(env);
  const l = await env.DB.prepare('SELECT l.id, l.expires, l.revoked, l.last_seen, l.perms, i.revoked AS irev FROM licenses l LEFT JOIN invites i ON i.code = l.code WHERE l.token_hash = ?').bind(h).first();
  if (!l) return { ok: false, reason: 'none' };
  if (l.revoked || l.irev) return { ok: false, reason: 'revoked' };
  const now = NOW();
  if (l.expires && l.expires <= now) return { ok: false, reason: 'expired', exp: l.expires };
  if (now - (l.last_seen || 0) > 600) await env.DB.prepare('UPDATE licenses SET last_seen = ? WHERE id = ?').bind(now, l.id).run();
  return { ok: true, exp: l.expires || 0, perms: l.perms == null ? null : l.perms };
}

async function readJson(req, max) {
  try { return JSON.parse((await req.text()).slice(0, max || 2000)); } catch (e) { return null; }
}

/* ---------- API public ---------- */
async function apiActivate(req, env, url) {
  const cors = corsFor(req, url);
  const ip = clientIp(req);
  if (await locked(env, 'act', ip, 8, 60, 600)) return json({ ok: false, msg: 'Prea multe încercări. Așteaptă 10 minute.' }, 429, cors);
  const b = await readJson(req);
  const code = normCode(b && b.code);
  if (code.length !== 14) { await fail(env, 'act', ip); return json({ ok: false, msg: 'Cod invalid sau expirat. Cere un cod nou.' }, 403, cors); }
  await ensureSchema(env);
  const inv = await env.DB.prepare('SELECT code, activate_until, access_days, max_devices, revoked, perms FROM invites WHERE code = ?').bind(code).first();
  const now = NOW();
  if (!inv || inv.revoked || inv.activate_until < now) { await fail(env, 'act', ip); return json({ ok: false, msg: 'Cod invalid sau expirat. Cere un cod nou.' }, 403, cors); }
  const used = await env.DB.prepare('SELECT COUNT(*) AS c FROM licenses WHERE code = ? AND revoked = 0').bind(code).first();
  if ((used ? used.c : 0) >= inv.max_devices) return json({ ok: false, msg: 'Codul a fost deja folosit pe numărul maxim de telefoane.' }, 403, cors);
  const token = b64u(rndBytes(32));
  const exp = inv.access_days > 0 ? now + inv.access_days * 86400 : 0;
  const perms = inv.perms == null ? null : inv.perms;
  await env.DB.prepare('INSERT INTO licenses (code, token_hash, created, expires, last_seen, ua, perms) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(code, await sha256(token), now, exp, now, (req.headers.get('User-Agent') || '').slice(0, 160), perms).run();
  const maxAge = exp ? Math.max(60, exp - now) : 34560000;
  return json(perms == null ? { ok: true, token, exp } : { ok: true, token, exp, perms }, 200, Object.assign({ 'Set-Cookie': cookieStr(COOKIE_L, token, Math.min(maxAge, 34560000), 'Lax') }, cors));
}
let APK_MEMO = { t: 0, v: null };   // ultima versiune de APK publicată (din /downloads/version.json), reținută 60 s
async function apkInfo(env, url) {
  if (Date.now() - APK_MEMO.t < 60000) return APK_MEMO.v;
  let v = null;
  try {
    const r = await env.ASSETS.fetch(new Request(url.origin + '/downloads/version.json'));
    if (r.ok) { const j = await r.json(); if (Number(j.build) > 0) v = { build: Number(j.build) }; }
  } catch (e) { /* fără fișier */ }
  APK_MEMO = { t: Date.now(), v };
  return v;
}
async function apiCheck(req, env, url) {
  const cors = corsFor(req, url);
  const r = await licenseOf(req, env);
  if (r.ok) {
    const a = await apkInfo(env, url), o = { ok: true, exp: r.exp };
    if (r.perms != null) o.perms = r.perms;
    if (a) o.apk = a;
    return json(o, 200, cors);
  }
  return json({ ok: false, reason: r.reason }, 401, cors);
}

/* ---------- API admin ---------- */
async function apiAdmin(req, env, url) {
  const path = url.pathname.slice('/api/admin/'.length);
  const ip = clientIp(req);
  const o = req.headers.get('Origin');
  if (req.method === 'POST' && ((o && o !== url.origin) || req.headers.get('x-app') !== '1')) return json({ ok: false, msg: 'refuzat' }, 403);
  const done = await getSet(env, 'admin_hash');

  if (path === 'status' && req.method === 'GET') return json({ setup: !!done, authed: await adminOk(req, env) });

  if (path === 'setup' && req.method === 'POST') {
    if (done) return json({ ok: false, msg: 'Parola este deja setată.' }, 409);
    if (await locked(env, 'adm', ip, 5, 20, 900)) return json({ ok: false, msg: 'Prea multe încercări. Așteaptă 15 minute.' }, 429);
    const b = await readJson(req) || {};
    const sh = await getSet(env, 'setup_hash'), se = parseInt(await getSet(env, 'setup_exp') || '0', 10);
    const key = normCode(b.key);
    if (!sh || (se && se < NOW()) || !eq(await sha256(key), sh)) { await fail(env, 'adm', ip); return json({ ok: false, msg: 'Cheie de configurare greșită sau expirată.' }, 403); }
    const pw = String(b.password || '');
    if (pw.length < 10) return json({ ok: false, msg: 'Parola trebuie să aibă cel puțin 10 caractere.' }, 400);
    const salt = hex(rndBytes(16));
    await setSet(env, 'admin_hash', salt + ':' + await pbkdf2(pw, salt));
    await env.DB.prepare("DELETE FROM settings WHERE k IN ('setup_hash','setup_exp')").run();
    return json({ ok: true }, 200, { 'Set-Cookie': cookieStr(COOKIE_A, await adminCookie(env), 30 * 86400, 'Strict') });
  }

  if (path === 'login' && req.method === 'POST') {
    if (!done) return json({ ok: false, msg: 'Parola nu e setată încă.' }, 409);
    if (await locked(env, 'adm', ip, 5, 20, 900)) return json({ ok: false, msg: 'Prea multe încercări. Așteaptă 15 minute.' }, 429);
    const b = await readJson(req) || {};
    const [salt, hh] = done.split(':');
    if (!eq(await pbkdf2(String(b.password || ''), salt), hh)) { await fail(env, 'adm', ip); return json({ ok: false, msg: 'Parolă greșită.' }, 401); }
    return json({ ok: true }, 200, { 'Set-Cookie': cookieStr(COOKIE_A, await adminCookie(env), 30 * 86400, 'Strict') });
  }

  if (path === 'logout' && req.method === 'POST') return json({ ok: true }, 200, { 'Set-Cookie': cookieStr(COOKIE_A, '', 0, 'Strict') });

  if (!(await adminOk(req, env))) return json({ ok: false, msg: 'neautentificat' }, 401);

  await ensureSchema(env);
  if (path === 'state' && req.method === 'GET') {
    const inv = await env.DB.prepare('SELECT i.code, i.label, i.perms, i.created, i.activate_until, i.access_days, i.max_devices, i.revoked, (SELECT COUNT(*) FROM licenses l WHERE l.code = i.code AND l.revoked = 0) AS used FROM invites i ORDER BY i.created DESC LIMIT 200').all();
    const lic = await env.DB.prepare('SELECT l.id, l.code, l.created, l.expires, l.revoked, l.last_seen, l.ua, l.perms, i.label FROM licenses l LEFT JOIN invites i ON i.code = l.code ORDER BY l.created DESC LIMIT 200').all();
    let devices = null;
    try { const d = await env.DB.prepare('SELECT COUNT(*) AS c FROM devices').first(); devices = d ? d.c : 0; } catch (e) { /* tabel lipsă */ }
    return json({ ok: true, now: NOW(), invites: inv.results || [], licenses: lic.results || [], devices });
  }

  if (path === 'invite' && req.method === 'POST') {
    const b = await readJson(req) || {};
    const hours = Math.round(Number(b.activate_hours));
    const days = Math.round(Number(b.access_days));
    const dev = Math.round(Number(b.max_devices));
    if (!(hours >= 1 && hours <= 720) || !(days >= 0 && days <= 3650) || !(dev >= 1 && dev <= 10)) return json({ ok: false, msg: 'Valori invalide.' }, 400);
    const label = String(b.label || '').trim().slice(0, 60);
    let perms = null;
    if (b.perms !== undefined && b.perms !== null) { perms = cleanPerms(b.perms); if (!perms) return json({ ok: false, msg: 'Alege cel puțin un modul.' }, 400); if (perms.split(',').length === MODS.length) perms = null; }
    const now = NOW();
    for (let i = 0; i < 5; i++) {
      const code = rndCode(3);
      const r = await env.DB.prepare('INSERT OR IGNORE INTO invites (code, label, created, activate_until, access_days, max_devices, perms) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(code, label, now, now + hours * 3600, days, dev, perms).run();
      if (r && r.meta && r.meta.changes === 1) return json({ ok: true, code, activate_until: now + hours * 3600 });
    }
    return json({ ok: false, msg: 'Nu am putut genera codul. Încearcă din nou.' }, 500);
  }

  if (path === 'invite/revoke' && req.method === 'POST') {
    const b = await readJson(req) || {};
    const code = normCode(b.code);
    await env.DB.prepare('UPDATE invites SET revoked = 1 WHERE code = ?').bind(code).run();
    await env.DB.prepare('UPDATE licenses SET revoked = 1 WHERE code = ?').bind(code).run();
    return json({ ok: true });
  }

  if (path === 'license/perms' && req.method === 'POST') {
    const b = await readJson(req) || {};
    let perms = cleanPerms(b.perms);
    if (!perms) return json({ ok: false, msg: 'Alege cel puțin un modul.' }, 400);
    if (perms.split(',').length === MODS.length) perms = null;
    const id = Math.round(Number(b.id) || 0);
    await env.DB.prepare('UPDATE licenses SET perms = ? WHERE id = ?').bind(perms, id).run();
    return json({ ok: true });
  }

  /* prelungirea accesului unui telefon: +N zile (de la expirare, sau de azi dacă a expirat) sau nelimitat */
  if (path === 'license/extend' && req.method === 'POST') {
    const b = await readJson(req) || {};
    const id = Math.round(Number(b.id) || 0);
    const l = await env.DB.prepare('SELECT expires, revoked FROM licenses WHERE id = ?').bind(id).first();
    if (!l) return json({ ok: false, msg: 'Telefon negăsit.' }, 404);
    if (l.revoked) return json({ ok: false, msg: 'Accesul este blocat. Prelungirea nu are efect.' }, 400);
    if (b.unlimited === true) { await env.DB.prepare('UPDATE licenses SET expires = 0 WHERE id = ?').bind(id).run(); return json({ ok: true, expires: 0 }); }
    const days = Math.round(Number(b.days));
    if (!(days >= 1 && days <= 3650)) return json({ ok: false, msg: 'Alege între 1 și 3650 de zile.' }, 400);
    if (!l.expires) return json({ ok: false, msg: 'Accesul este deja nelimitat.' }, 400);
    const now = NOW(), base = l.expires > now ? l.expires : now, exp = base + days * 86400;
    await env.DB.prepare('UPDATE licenses SET expires = ? WHERE id = ?').bind(exp, id).run();
    return json({ ok: true, expires: exp });
  }

  /* ștergerea din listă: doar accesele blocate sau expirate */
  if (path === 'license/delete' && req.method === 'POST') {
    const b = await readJson(req) || {};
    const id = Math.round(Number(b.id) || 0);
    const l = await env.DB.prepare('SELECT expires, revoked FROM licenses WHERE id = ?').bind(id).first();
    if (!l) return json({ ok: false, msg: 'Telefon negăsit.' }, 404);
    if (!(l.revoked || (l.expires && l.expires <= NOW()))) return json({ ok: false, msg: 'Se pot șterge doar accesele blocate sau expirate.' }, 400);
    await env.DB.prepare('DELETE FROM licenses WHERE id = ?').bind(id).run();
    return json({ ok: true });
  }

  /* ștergerea unui cod: doar dacă e revocat, sau neactivat și expirat, sau fără niciun acces activ */
  if (path === 'invite/delete' && req.method === 'POST') {
    const b = await readJson(req) || {};
    const code = normCode(b.code), now = NOW();
    const inv = await env.DB.prepare('SELECT revoked, activate_until FROM invites WHERE code = ?').bind(code).first();
    if (!inv) return json({ ok: false, msg: 'Cod negăsit.' }, 404);
    const act = await env.DB.prepare('SELECT COUNT(*) AS c FROM licenses WHERE code = ? AND revoked = 0 AND (expires = 0 OR expires > ?)').bind(code, now).first();
    if (!(inv.revoked || ((act ? act.c : 0) === 0 && inv.activate_until < now))) return json({ ok: false, msg: 'Se pot șterge doar codurile revocate sau expirate.' }, 400);
    await env.DB.prepare('DELETE FROM licenses WHERE code = ?').bind(code).run();
    await env.DB.prepare('DELETE FROM invites WHERE code = ?').bind(code).run();
    return json({ ok: true });
  }

  if (path === 'license/revoke' && req.method === 'POST') {
    const b = await readJson(req) || {};
    await env.DB.prepare('UPDATE licenses SET revoked = 1 WHERE id = ?').bind(Math.round(Number(b.id) || 0)).run();
    return json({ ok: true });
  }

  if (path === 'password' && req.method === 'POST') {
    if (await locked(env, 'adm', ip, 5, 20, 900)) return json({ ok: false, msg: 'Prea multe încercări. Așteaptă 15 minute.' }, 429);
    const b = await readJson(req) || {};
    const [salt, hh] = done.split(':');
    if (!eq(await pbkdf2(String(b.old || ''), salt), hh)) { await fail(env, 'adm', ip); return json({ ok: false, msg: 'Parola veche e greșită.' }, 403); }
    const pw = String(b.password || '');
    if (pw.length < 10) return json({ ok: false, msg: 'Parola nouă trebuie să aibă cel puțin 10 caractere.' }, 400);
    const ns = hex(rndBytes(16));
    await setSet(env, 'admin_hash', ns + ':' + await pbkdf2(pw, ns));
    return json({ ok: true }, 200, { 'Set-Cookie': cookieStr(COOKIE_A, await adminCookie(env), 30 * 86400, 'Strict') });
  }

  if (path === 'logout-all' && req.method === 'POST') {
    await setSet(env, 'session_key', hex(rndBytes(32)));
    return json({ ok: true }, 200, { 'Set-Cookie': cookieStr(COOKIE_A, '', 0, 'Strict') });
  }

  return json({ ok: false, msg: 'necunoscut' }, 404);
}

/* ---------- numărătoarea anonimă (neschimbată) ---------- */
const HIT_CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400'
};
async function apiHit(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: HIT_CORS });
  if (request.method !== 'POST') return new Response('metoda nu e permisă', { status: 405, headers: HIT_CORS });
  try {
    const txt = (await request.text()).slice(0, 300);
    const b = JSON.parse(txt);
    const id = String(b.id || '');
    if (!/^[a-f0-9]{16,64}$/.test(id)) return new Response('cod invalid', { status: 400, headers: HIT_CORS });
    const kind = ['apk', 'pwa', 'web'].indexOf(b.kind) >= 0 ? b.kind : 'web';
    const day = new Date().toISOString().slice(0, 10);
    await env.DB.prepare(
      'INSERT INTO devices (id, kind, first, last, days) VALUES (?1, ?2, ?3, ?3, 1) ' +
      'ON CONFLICT(id) DO UPDATE SET kind = ?2, days = days + (CASE WHEN last <> ?3 THEN 1 ELSE 0 END), last = ?3'
    ).bind(id, kind, day).run();
    return new Response(null, { status: 204, headers: HIT_CORS });
  } catch (e) {
    return new Response('eroare', { status: 503, headers: HIT_CORS });
  }
}

/* ---------- poarta ---------- */
function wantsHtml(req, url) {
  const a = req.headers.get('Accept') || '';
  return url.pathname === '/' || url.pathname === '/index.html' || a.indexOf('text/html') >= 0 || req.headers.get('Sec-Fetch-Mode') === 'navigate';
}
function denied(req, url) {
  const h = { 'X-Gate': '1' };
  if (wantsHtml(req, url)) return page(GATE_HTML, 401, h);
  return new Response('Acces doar cu invitație.', { status: 401, headers: Object.assign({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }, h) });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;
    try {
      if (p === '/api/hit') return await apiHit(request, env);
      if (p.startsWith('/api/')) {
        if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsFor(request, url) });
        if (p === '/api/activate' && request.method === 'POST') return await apiActivate(request, env, url);
        if (p === '/api/check') return await apiCheck(request, env, url);
        if (p.startsWith('/api/admin/')) return await apiAdmin(request, env, url);
        return json({ ok: false, msg: 'necunoscut' }, 404);
      }
      if (p === '/admin' || p === '/admin/') return page(ADMIN_HTML, 200);
      if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('metoda nu e permisă', { status: 405 });
      if (PUBLIC_PATHS.has(p)) return env.ASSETS.fetch(request);

      const lic = await licenseOf(request, env, p === '/apk' ? url.searchParams.get('t') : '');
      if (!lic.ok) return denied(request, url);

      let res;
      if (p === '/apk') {
        res = await env.ASSETS.fetch(new Request(url.origin + '/downloads/asistent.apk', { method: request.method, headers: request.headers }));
        if (res.status !== 200) return new Response('Fișierul APK nu este încă disponibil.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
        res = new Response(res.body, res);
        res.headers.set('Content-Type', 'application/vnd.android.package-archive');
        res.headers.set('Content-Disposition', 'attachment; filename="asistent-contraventii.apk"');
      } else {
        res = await env.ASSETS.fetch(request);
        res = new Response(res.body, res);
      }
      res.headers.set('Cache-Control', 'private, no-cache');
      res.headers.set('Vary', 'Cookie, Authorization');
      return res;
    } catch (e) {
      return new Response('Serviciul nu este disponibil momentan. Încearcă din nou.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
    }
  }
};
