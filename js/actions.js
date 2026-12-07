/* actions.js — Acciones de los botones y envío de formularios. */

/* ===== 8. ACCIONES (un solo switch) ===== */
async function act(a,v){switch(a){
 case"retry":return load();
 case"clear":Object.assign(S,{q:"",type:"Todos",slot:""});break;
 case"shownip":S.showNip=!S.showNip;break;
 case"type":S.type=v;break;
 case"gologin":Object.assign(S,{after:"catalog",view:"login",err:{},f:{}});break;
 case"logout":me=null;Object.assign(S,{view:"catalog",pick:null,slot:"",f:{}});break;
 case"back":Object.assign(S,{view:"catalog",err:{}});break;
 case"pick":S.pick=+v;S.err={};if(me){resetForm();S.view="form"}else Object.assign(S,{after:"form",view:"login",f:{}});break;
 case"mine":S.err={};if(!me){Object.assign(S,{after:"mine",view:"login",f:{}});break}
  {const r=await call("login",{c:me.c,nip:me.nip},"Cargando");if(r.ok){me.p=r.perfil;me.mis=r.mis}resetForm();S.view="mine"}break;
 case"gorecover":Object.assign(S,{view:"recover",err:{},f:{},nipMsg:""});break;
 case"recover":return doRecover();
 case"login":return doLogin();
 case"usenip":return useNip();
 case"genCodes":case"seeCode":case"setCode":return doCodes(a);
 case"send":return doSend();
 case"change":return doChange();
 case"saveContact":return doContact();
 case"cert":return doCert(+v);
 case"print":return print();
 case"slogin":return doStaffLogin();
 case"slogout":delete staff[S.role];Object.assign(S,{sq:"",wf:"",f:{hrs:"1"},att:{}});break;
 case"period":{const r=await call("periodo",{clave:staff.jefatura.clave,abierto:!S.open},"Guardando");if(!r.ok)return toast(r.msg||"No se pudo cambiar");await load();toast(S.open?"Periodo abierto":"Periodo cerrado")}break;
 case"copy":{const L=staff.jefatura.data.filter(e=>(!S.wf||e.t==S.wf)&&e.c.includes(S.sq));
  try{await navigator.clipboard.writeText(L.map(e=>[e.c,e.n,e.sem,e.x,e.tel,shop(e.t).n,e.h,e.med?e.med.folio:""].join("\t")).join("\n"));toast("Lista copiada")}catch(x){toast("No se pudo copiar")}return}
 case"hours":S.f.hrs=v;break;
 case"all":staff.entrenador.data.forEach(e=>S.att[e.c]=true);break;
 case"session":return doSession()}
 draw()}

function resetForm(){const p=me.p;S.f={tel:p.tel||"",sem:p.sem||"",x:p.x||""};S.err={}}
async function doLogin(){const c=(S.f.lc||"").trim(),nip=(S.f.ln||"").trim();
 S.err={};if(!/^\d{8}$/.test(c))S.err.lc="Escribe tu número de control (8 dígitos).";if(!nip)S.err.ln="Escribe tu NIP.";
 if(Object.keys(S.err).length)return draw();
 const r=await call("login",{c,nip},"Verificando");if(!r.ok){S.err={[r.field||"ln"]:r.msg||"No se pudo entrar."};return draw()}
 me={c,nip,p:r.perfil,mis:r.mis};resetForm();S.view=S.after==="catalog"?"catalog":S.after==="mine"?"mine":"form";draw()}
async function doRecover(){const c=(S.f.rc||"").trim(),codigo=(S.f.rp||"").trim();S.err={};S.tech="";
 if(!/^\d{8}$/.test(c))S.err.rc="Escribe tu número de control (8 dígitos).";if(!/^\d{4}$/.test(codigo))S.err.rp="El código de verificación tiene 4 dígitos.";
 if(Object.keys(S.err).length)return draw();
 const r=await call("nip",{c,codigo},"Verificando");
 S.tech=JSON.stringify(Object.assign({},r,r.nip?{nip:"(oculto)"}:{}),null,1);
 if(!r.ok){S.err={[r.field||"rp"]:r.msg};return draw()}
 S.nipMsg=r.nip;S.recC=c;draw()}
// useNip: entra directo con el NIP que se acaba de mostrar
async function useNip(){S.f={lc:S.recC,ln:S.nipMsg};S.nipMsg="";S.tech="";Object.assign(S,{after:"catalog",view:"login"});return doLogin()}
// doCodes: jefatura genera los códigos que faltan, ve el código de un alumno o lo cambia
async function doCodes(a){const op={genCodes:"generar",seeCode:"ver",setCode:"cambiar"}[a],c=(S.f.cc||"").trim(),nuevo=(S.f.cn||"").trim();
 if(op!=="generar"&&!/^\d{8}$/.test(c)){S.codeMsg={ok:false,msg:"Escribe el número de control (8 dígitos)."};return draw()}
 if(op==="cambiar"&&!/^\d{4}$/.test(nuevo)){S.codeMsg={ok:false,msg:"El código nuevo debe tener 4 dígitos."};return draw()}
 const r=await call("codigos",{clave:staff.jefatura.clave,op,c,codigo:nuevo},"Guardando");
 if(!r.ok)S.codeMsg={ok:false,msg:r.msg};
 else switch(op){
  case"generar":S.codeMsg={ok:true,msg:`Códigos generados: ${r.generados}.`};break;
  case"ver":S.codeMsg={ok:true,msg:r.codigo?`Código de ${r.nombre}: ${r.codigo}`:`${r.nombre} aún no tiene código. Usa «Generar los que faltan».`};break;
  default:S.codeMsg={ok:true,msg:`Código de ${r.nombre} cambiado a ${r.codigo}.`}}
 draw()}
async function doSend(){const f=S.f,p=me.p;S.err={};
 if(!phoneOk(f.tel))S.err.tel="Escribe tu teléfono a 10 dígitos.";
 if(!p.sem&&!f.sem)S.err.sem="Elige tu semestre.";if(!p.x&&!f.x)S.err.x="Elige una opción.";
 if(Object.keys(S.err).length)return draw();
 const r=await call("inscribir",{c:me.c,nip:me.nip,t:S.pick,tel:f.tel,sem:f.sem,x:f.x},"Guardando");
 if(!r.ok){toast(r.msg||"No se pudo guardar");S.view="catalog";await load();return draw()}
 me.p=r.perfil;me.mis=r.mis;S.done={t:S.pick,fecha:r.fecha};S.view="done";toast("Inscripción registrada");draw();load()}
async function doChange(){const t=+$("[data-f=chg]").value;
 const r=await call("cambiar",{c:me.c,nip:me.nip,t0:S.done.t,t},"Guardando");
 if(!r.ok){toast(r.msg||"No se pudo cambiar");await load();return draw()}
 me.mis=r.mis;S.done={t,fecha:r.fecha};toast("Cambio registrado");draw();load()}
async function doContact(){const f=S.f;S.err={};if(!phoneOk(f.tel))S.err.tel="Escribe tu teléfono a 10 dígitos.";if(Object.keys(S.err).length)return draw();
 const r=await call("contacto",{c:me.c,nip:me.nip,tel:f.tel},"Guardando");
 if(!r.ok)return toast(r.msg||"No se pudo guardar");
 me.p=r.perfil;resetForm();toast("Datos guardados");draw()}
async function doCert(t){const r=await call("constancia",{c:me.c,nip:me.nip,t},"Generando constancia");
 if(!r.ok)return toast(r.msg||"No se pudo generar");S.cert=r;S.view="cert";draw()}
async function doStaffLogin(){const role=S.role,clave=S.f.key||"",t=+(S.f.t||(W[0]&&W[0].id)||0);
 if(!clave){S.err={key:"Escribe la contraseña."};return draw()}
 const r=await call(STAFF[role].act,{clave,t},"Verificando");if(!r.ok){S.err={key:r.msg||"No se pudo entrar."};return draw()}
 staff[role]={clave,t,data:r.insc||r.regs};S.err={};S.f={hrs:"1"};draw()}
async function doSession(){const s=staff.entrenador,h=Math.round(parseFloat(String(S.f.hrs).replace(",","."))*4)/4;
 if(!(h>=0.25&&h<=12))return toast("Escribe horas entre 0.25 y 12.");
 const who=s.data.filter(e=>S.att[e.c]).map(e=>e.c);if(!who.length)return toast("Marca al menos un alumno.");
 const r=await call("sesion",{t:s.t,clave:s.clave,controles:who,horas:h},"Guardando");if(!r.ok)return toast(r.msg||"No se pudo guardar");
 S.att={};toast(`Sesión de ${h} h registrada para ${r.registrados} alumno(s).`+(r.omitidos.length?` Ya tenían sesión hoy: ${r.omitidos.length}.`:"")+(r.noInscritos.length?` No inscritos: ${r.noInscritos.length}.`:""));await pullStaff("entrenador");draw()}
