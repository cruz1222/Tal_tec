/* =====================================================================
   TalTec · Apps Script (servidor de la página)
   Pestañas que usa: Talleres, Inscripciones, Config, Ajustes, Alumnos,
                     Entrenadores, Constancias y (NUEVA) Expedientes.
   Convención de nombres: terminan en "_" las funciones internas
   (no se pueden llamar desde la página); las demás son menús o entradas web.
   ===================================================================== */

// OFICINA_NIP: oficina a la que el alumno acude si no puede recuperar su NIP solo. ► CÁMBIALA por la tuya ◄
const OFICINA_NIP = 'Servicios Escolares';


// SEXO: texto que se muestra en el expediente según el código guardado en la hoja.
const SEXO = { M: 'Mujer', H: 'Hombre' };

// BLOQ: mensaje cuando alguien falla muchas veces la contraseña.
const BLOQ = 'Demasiados intentos fallidos. Por seguridad, espera 10 minutos antes de intentar de nuevo.';

// FILA_AJUSTE: en qué fila de la pestaña Ajustes está cada valor (columna B).
// Así no se usan números sueltos por todo el código.
const FILA_AJUSTE = { claveJefatura: 2, inicio: 3, cierre: 4, horas: 5, institucion: 6, responsable: 7, claveMedicina: 8 };

// EXPEDIENTES: nombre de la pestaña médica y sus columnas (A..I).
const HOJA_EXPEDIENTES = 'Expedientes';
const COLUMNAS_EXPEDIENTES = ['Folio', 'Control', 'Nombre', 'Sangre', 'Condiciones', 'Alergias', 'Medicamentos', 'Contacto emergencia', 'Observaciones'];

// EXPEDIENTES_PRUEBA: ► AQUÍ puedes agregar o cambiar los registros de prueba ◄
// Cada fila sigue el orden de COLUMNAS_EXPEDIENTES. El Folio NO debe repetirse.
// Después ejecuta el menú TalTec > "Cargar expedientes de prueba".
const EXPEDIENTES_PRUEBA = [
  ['EXP-0001', '24660001', 'ALUMNO DE PRUEBA UNO (borrar)',   'O+',  'Asma',                     'Polen',      'Salbutamol (inhalador)', 'Madre: 4880000001', 'Lleva inhalador a entrenar'],
  ['EXP-0002', '24660002', 'ALUMNO DE PRUEBA DOS (borrar)',   'A+',  'Diabetes',                 'Ninguna',    'Insulina',               'Padre: 4880000002', 'Revisar glucosa antes del ejercicio'],
  ['EXP-0003', '24660003', 'ALUMNO DE PRUEBA TRES (borrar)',  'B+',  'Epilepsia',                'Ninguna',    'Carbamazepina',          'Tía: 4880000003',   'Avisar a Cruz Roja si hay crisis'],
  ['EXP-0004', '24660004', 'ALUMNO DE PRUEBA CUATRO (borrar)','O-',  'Problema del corazón',     'Ninguna',    'Ninguno',                'Madre: 4880000004', 'Sin ejercicio de alto esfuerzo'],
  ['EXP-0005', '24660005', 'ALUMNO DE PRUEBA CINCO (borrar)', 'AB+', 'Lesión en articulaciones', 'Penicilina', 'Ibuprofeno',             'Padre: 4880000005', 'Rodilla derecha, evitar saltos'],
  ['EXP-0006', '24660006', 'ALUMNO DE PRUEBA SEIS (borrar)',  'A-',  'Sin condiciones',          'Ninguna',    'Ninguno',                'Madre: 4880000006', '']
];

// ALUMNOS_PRUEBA: ► datos nuevos de alumnos para pruebas ◄ (editables).
// Orden: Control (8 dígitos), Nombre, Semestre (1-9), Sexo (H/M), Teléfono, NIP, Código de verificación (4 dígitos).
// Se cargan con el menú TalTec > Borrar / reiniciar datos > "Borrar TODO y cargar datos nuevos de prueba".
const ALUMNOS_PRUEBA = [
  ['24660001', 'ALUMNO DE PRUEBA UNO (borrar)',    3, 'M', '', '111111', '1111'],
  ['24660002', 'ALUMNO DE PRUEBA DOS (borrar)',    5, 'H', '', '222222', '2222'],
  ['24660003', 'ALUMNO DE PRUEBA TRES (borrar)',   1, 'M', '', '333333', '3333'],
  ['24660004', 'ALUMNO DE PRUEBA CUATRO (borrar)', 7, 'H', '', '444444', '4444'],
  ['24660005', 'ALUMNO DE PRUEBA CINCO (borrar)',  2, 'M', '', '555555', '5555'],
  ['24660006', 'ALUMNO DE PRUEBA SEIS (borrar)',   9, 'H', '', '666666', '6666']
];

/* ============ [M1] Menú y configuración inicial ============ */

// onOpen: se ejecuta sola al abrir el Excel/Sheets y crea el menú "TalTec".
function onOpen() {
  SpreadsheetApp.getUi().createMenu('TalTec')
    .addItem('Vincular expedientes por número de control', 'vincularExpedientes')
    .addItem('Crear / reparar columnas (Alumnos)', 'crearColumnas')
    .addItem('Generar códigos de verificación (4 dígitos)', 'generarCodigos')
    .addSeparator()
    .addItem('Reiniciar ciclo (borra inscripciones y horas)', 'reiniciarCiclo')
    .addItem('Cargar datos de prueba', 'cargarDatosPrueba')
    .addItem('Borrar todo y dejar solo datos de prueba', 'borrarTodoYDejarPrueba')
    .addToUi();
}
// Las demás herramientas (configurar, generarNips) siguen disponibles:
// ábrelas desde el editor de Apps Script con el selector de funciones y el botón "Ejecutar".

// configurar: crea las pestañas que falten. No borra nada de lo que ya existe.
function configurar() {
  const ss = SpreadsheetApp.getActive();
  const azul = '#1D3557';
  // cab: pinta el encabezado (fila 1) y lo deja fijo al hacer scroll.
  const cab = (sh, n) => {
    const r = sh.getRange(1, 1, 1, n);
    r.setBackground(azul).setFontColor('#FFFFFF').setFontWeight('bold').setFontFamily('Arial');
    sh.setFrozenRows(1);
  };
  // texto: formato "texto plano" para no perder ceros a la izquierda.
  const texto = (sh, col) => sh.getRange(2, col, 4999, 1).setNumberFormat('@');

  if (!ss.getSheetByName('Ajustes')) {
    const aj = ss.insertSheet('Ajustes');
    aj.getRange(1, 1, 1, 2).setValues([['Ajuste', 'Valor']]);
    aj.getRange(2, 1, 7, 2).setValues([
      ['Clave de jefatura (contraseña)', clave_(8)],
      ['Fecha de inicio de inscripciones (opcional)', ''],
      ['Fecha de cierre de inscripciones (opcional)', ''],
      ['Horas requeridas para la constancia', 50],
      ['Nombre de la institución', 'ESCRIBE AQUÍ EL NOMBRE DE TU INSTITUCIÓN'],
      ['Responsable que firma las constancias', 'ESCRIBE AQUÍ EL NOMBRE'],
      ['Clave de medicina (contraseña)', clave_(8)]
    ]);
    cab(aj, 2);
    aj.setColumnWidth(1, 330); aj.setColumnWidth(2, 360);
  }
  asegurarClaveMedicina_(); // si Ajustes ya existía sin la fila 8, la agrega

  if (!ss.getSheetByName('Alumnos')) {
    const al = ss.insertSheet('Alumnos');
    al.getRange(1, 1, 1, 10).setValues([['Control', 'Nombre', 'Semestre', 'Sexo', 'Teléfono', 'NIP', 'Expediente', 'Actualizado', 'Aviso privacidad', ENCABEZADO_CODIGO]]);
    cab(al, 10);
    texto(al, 1); texto(al, 5); texto(al, 6); texto(al, 7);
    al.getRange(2, 1, ALUMNOS_PRUEBA.length, 6).setValues(ALUMNOS_PRUEBA.map(r => r.slice(0, 6)));
    al.getRange(2, 3, 4999, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireNumberBetween(1, 9).setAllowInvalid(false).build());
    al.getRange(2, 4, 4999, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['H', 'M'], true).setAllowInvalid(false).build());
    [[1, 14], [2, 34], [3, 10], [4, 8], [5, 14], [6, 10], [7, 16], [8, 18], [9, 18], [10, 30]].forEach(p => al.setColumnWidth(p[0], p[1] * 8));
  }

  if (!ss.getSheetByName('Entrenadores')) {
    const en = ss.insertSheet('Entrenadores');
    en.getRange(1, 1, 1, 4).setValues([['Taller_ID', 'Taller', 'Entrenador', 'Clave (contraseña)']]);
    cab(en, 4);
    const t = talleres_();
    if (t.length) {
      en.getRange(2, 1, t.length, 1).setValues(t.map(x => [x.id]));
      // Fórmula: busca el nombre del taller por su ID en la pestaña Talleres.
      en.getRange(2, 2, t.length, 1).setFormulas(t.map((x, i) => ['=IFERROR(INDEX(Talleres!B:B,MATCH(A' + (i + 2) + ',Talleres!A:A,0)),"")']));
      en.getRange(2, 4, t.length, 1).setNumberFormat('@').setValues(t.map(() => [clave_(6)]));
    }
    en.setColumnWidth(2, 220); en.setColumnWidth(3, 220); en.setColumnWidth(4, 160);
  }

  if (!ss.getSheetByName('Constancias')) {
    const co = ss.insertSheet('Constancias');
    co.getRange(1, 1, 1, 7).setValues([['Folio', 'Fecha', 'Control', 'Nombre', 'Taller_ID', 'Taller', 'Horas']]);
    cab(co, 7);
    texto(co, 1); texto(co, 3);
    co.setColumnWidth(4, 260); co.setColumnWidth(6, 200);
  }

  crearHojaExpedientes_(); // pestaña médica (si no existe) con registros de prueba
  ss.toast('Listo: se crearon las pestañas que faltaban. Revisa Ajustes, Alumnos, Entrenadores y Expedientes.', 'TalTec', 8);
}

// asegurarClaveMedicina_: agrega la fila "Clave de medicina" en Ajustes si falta (útil si ya tenías Ajustes).
function asegurarClaveMedicina_() {
  const aj = hoja_('Ajustes');
  if (!aj) return;
  if (String(aj.getRange(FILA_AJUSTE.claveMedicina, 1).getValue()).trim() === '') {
    aj.getRange(FILA_AJUSTE.claveMedicina, 1, 1, 2).setValues([['Clave de medicina (contraseña)', clave_(8)]]);
  }
}

// crearHojaExpedientes_: crea la pestaña con encabezados, formato y reglas. Devuelve la hoja.
function crearHojaExpedientes_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(HOJA_EXPEDIENTES);
  if (sh) return sh;
  sh = ss.insertSheet(HOJA_EXPEDIENTES);
  const n = COLUMNAS_EXPEDIENTES.length;
  sh.getRange(1, 1, 1, n).setValues([COLUMNAS_EXPEDIENTES])
    .setBackground('#1D3557').setFontColor('#FFFFFF').setFontWeight('bold').setFontFamily('Arial');
  sh.setFrozenRows(1);
  // Folio y Control como texto plano (no pierden ceros ni se vuelven fecha).
  sh.getRange(2, 1, 4999, 2).setNumberFormat('@');
  // Regla: el Folio no se puede repetir (la celda se rechaza si ya existe).
  sh.getRange(2, 1, 4999, 1).setDataValidation(
    SpreadsheetApp.newDataValidation()
      .requireFormulaSatisfied('=COUNTIF($A$2:$A$5000,A2)=1')
      .setAllowInvalid(false).setHelpText('Este folio ya existe. Cada expediente debe tener un folio único.').build());
  sh.getRange('A1').setNote('Folio único, ej. EXP-0007. No se puede repetir.');
  sh.getRange('B1').setNote('Número de control del alumno (8 dígitos). Debe existir en la pestaña Alumnos.');
  sh.getRange('A2').setNote('► Agrega tus expedientes a partir de esta fila, uno por renglón.');
  [[1, 12], [2, 12], [3, 34], [4, 8], [5, 28], [6, 18], [7, 24], [8, 26], [9, 36]].forEach(p => sh.setColumnWidth(p[0], p[1] * 8));
  return sh;
}

// cargarExpedientesPrueba: (menú) agrega los EXPEDIENTES_PRUEBA que todavía no estén, sin duplicar folios.
function cargarExpedientesPrueba() {
  const sh = crearHojaExpedientes_();
  asegurarClaveMedicina_();
  const n = Math.max(0, sh.getLastRow() - 1);
  const existentes = n ? sh.getRange(2, 1, n, 1).getValues().map(r => String(r[0]).trim()) : [];
  const nuevos = EXPEDIENTES_PRUEBA.filter(r => existentes.indexOf(r[0]) < 0);
  if (nuevos.length) sh.getRange(sh.getLastRow() + 1, 1, nuevos.length, COLUMNAS_EXPEDIENTES.length).setValues(nuevos);
  SpreadsheetApp.getActive().toast('Expedientes de prueba agregados: ' + nuevos.length + ' (los folios que ya existían no se repiten).', 'TalTec', 6);
}

// generarNips: crea un NIP de 6 dígitos a los alumnos que no tienen.
function generarNips() {
  const sh = hoja_('Alumnos');
  const n = sh.getLastRow() - 1;
  if (n < 1) return;
  const v = sh.getRange(2, 1, n, 6).getValues();
  let k = 0; // k: cuántos NIP nuevos se generaron
  const nips = v.map(r => {
    if (String(r[0]) !== '' && String(r[5]).trim() === '') { k++; return [String(100000 + Math.floor(Math.random() * 900000))]; }
    return [String(r[5])];
  });
  sh.getRange(2, 6, n, 1).setNumberFormat('@').setValues(nips);
  SpreadsheetApp.getActive().toast('NIP generados para ' + k + ' alumno(s) que no tenían.', 'TalTec', 6);
}

/* ============ Código de verificación de 4 dígitos (columna J de Alumnos) ============ */
// Sirve para "Recuperar NIP": el alumno escribe su control + este código y, si coinciden, se le muestra su NIP.
// Se genera con el menú TalTec o con el botón del panel de jefatura, y se puede cambiar desde la página.
const COL_CODIGO = 10;                       // columna J
const ENCABEZADO_CODIGO = 'Código de verificación';
// codigoTxt_: normaliza lo que hay en la celda; si Sheets convirtió "0123" en el número 123, le regresa el cero.
function codigoTxt_(v) {
  const t = String(v == null ? '' : v).trim();
  return /^\d{1,4}$/.test(t) ? t.padStart(4, '0') : t;
}
function codigoValido_(v) { return /^\d{4}$/.test(codigoTxt_(v)); }
function codigoNuevo_() { return String(Math.floor(Math.random() * 10000)).padStart(4, '0'); }

// vincularExpedientes: llena la columna G (Expediente) de Alumnos con el folio de Expedientes que tenga el mismo número de control.
// La página ya lo hace sola al entrar un alumno; esto sirve para ver todos los vínculos en la hoja de una vez.
function vincularExpedientes() {
  const sh = hoja_('Alumnos');
  const n = sh.getLastRow() - 1;
  if (n < 1) return;
  const folios = {};
  expedientes_().forEach(e => { folios[e.c] = e.folio; });
  const ctrl = sh.getRange(2, 1, n, 1).getValues();
  const col = ctrl.map(r => [folios[String(r[0]).trim()] || '']);
  sh.getRange(2, 7, n, 1).setNumberFormat('@').setValues(col);
  const k = col.filter(r => r[0]).length;
  SpreadsheetApp.getActive().toast(k + ' de ' + n + ' alumno(s) con expediente vinculado.', 'TalTec', 6);
}

// crearColumnas: crea las pestañas que falten (configurar) y deja Alumnos con sus 10 columnas, formato texto y validación.
function crearColumnas() {
  configurar();
  const sh = hoja_('Alumnos');
  const enc = ['Control', 'Nombre', 'Semestre', 'Sexo', 'Teléfono', 'NIP', 'Expediente', 'Actualizado', 'Aviso privacidad', ENCABEZADO_CODIGO];
  sh.getRange(1, 1, 1, enc.length).setValues([enc]).setBackground('#1D3557').setFontColor('#FFFFFF').setFontWeight('bold').setFontFamily('Arial');
  sh.setFrozenRows(1);
  const filas = Math.max(1, sh.getMaxRows() - 1);
  [1, 5, 6, 7, COL_CODIGO].forEach(c => sh.getRange(2, c, filas, 1).setNumberFormat('@')); // texto: conserva ceros a la izquierda
  sh.getRange(2, COL_CODIGO, filas, 1).setDataValidation(SpreadsheetApp.newDataValidation()
    .requireFormulaSatisfied('=REGEXMATCH(TO_TEXT(J2),"^\\d{4}$")').setAllowInvalid(false)
    .setHelpText('El código debe tener exactamente 4 dígitos.').build());
  sh.setColumnWidth(COL_CODIGO, 200);
  SpreadsheetApp.getActive().toast('Columnas de Alumnos listas. Ahora usa TalTec > Generar códigos de verificación.', 'TalTec', 8);
}

// generarCodigosFaltantes_: pone un código de 4 dígitos a cada alumno que no tenga uno válido (vacío o con otro formato,
// por ejemplo los antiguos PAGO-0001). Los que ya tienen código válido NO se tocan. Devuelve cuántos se generaron.
function generarCodigosFaltantes_() {
  const sh = hoja_('Alumnos');
  const n = sh.getLastRow() - 1;
  if (n < 1) return 0;
  const v = sh.getRange(2, 1, n, COL_CODIGO).getValues();
  let k = 0;
  const cods = v.map(r => {
    const actual = codigoTxt_(r[COL_CODIGO - 1]);
    if (String(r[0]).trim() !== '' && !codigoValido_(actual)) { k++; return [codigoNuevo_()]; }
    return [actual];
  });
  sh.getRange(2, COL_CODIGO, n, 1).setNumberFormat('@').setValues(cods);
  return k;
}
function generarCodigos() {
  const k = generarCodigosFaltantes_();
  SpreadsheetApp.getActive().toast('Códigos generados para ' + k + ' alumno(s) que no tenían uno válido.', 'TalTec', 6);
}

// codigo_: acción "codigo" (solo jefatura). op: "generar" (faltantes), "ver" (control) o "poner" (control + código; vacío = al azar).
function codigo_(d) {
  const m = jefaOk_(d.clave);
  if (m) return { ok: false, msg: m };
  if (d.op === 'generar') {
    const k = generarCodigosFaltantes_();
    anexar_('Bitacora', ['Fecha', 'Área', 'Acción'], [ahora_(), 'Códigos de verificación', 'Generados desde la página: ' + k]);
    return { ok: true, msg: 'Códigos generados para ' + k + ' alumno(s) que no tenían uno válido.' };
  }
  const c = String(d.c || '').trim();
  if (!/^\d{8}$/.test(c)) return { ok: false, msg: 'El número de control debe tener 8 dígitos.' };
  const sh = hoja_('Alumnos');
  const n = sh.getLastRow() - 1;
  const v = n >= 1 ? sh.getRange(2, 1, n, 1).getValues() : [];
  const i = v.findIndex(r => String(r[0]).trim() === c);
  if (i < 0) return { ok: false, msg: 'El número de control ' + c + ' no está registrado.' };
  const celda = sh.getRange(i + 2, COL_CODIGO);
  if (d.op === 'ver') {
    const act = codigoTxt_(celda.getValue());
    return codigoValido_(act) ? { ok: true, codigo: act, msg: 'Código del control ' + c + ': ' + act }
                              : { ok: true, codigo: '', msg: 'El control ' + c + ' todavía no tiene código. Usa «Guardar código» vacío para generarle uno.' };
  }
  if (d.op === 'poner') {
    const nuevo = String(d.codigo || '').trim() || codigoNuevo_();
    if (!codigoValido_(nuevo)) return { ok: false, msg: 'El código debe tener exactamente 4 dígitos.' };
    celda.setNumberFormat('@').setValue(nuevo);
    anexar_('Bitacora', ['Fecha', 'Área', 'Acción'], [ahora_(), 'Códigos de verificación', 'Código cambiado al control ' + c]);
    return { ok: true, codigo: nuevo, msg: 'Código del control ' + c + ' guardado: ' + nuevo };
  }
  return { ok: false, msg: 'Operación no válida.' };
}

// clave_: genera una contraseña aleatoria de n caracteres (letras y números en mayúscula).
function clave_(n) {
  return Utilities.getUuid().replace(/-/g, '').slice(0, n).toUpperCase();
}

/* ============ [M2] Entradas web (lo que llama la página) ============ */

// doPost: recibe {a: acción, ...datos} desde la página y responde JSON.
function doPost(e) {
  let r;
  try {
    const d = JSON.parse(e.postData.contents);
    r = servidor(d.a, d);
  } catch (err) {
    r = { ok: false, msg: 'Error inesperado en el servidor (' + err.message + '). Intenta de nuevo; si continúa, avisa a Extraescolares.' };
  }
  return salida_(r);
}

// doGet: abrir la URL en el navegador devuelve el estado (sirve para probar que funciona).
// VERSION: se muestra al abrir la dirección /exec en el navegador; sirve para comprobar que la implementación es la nueva.
const VERSION = 'v3 · recuperar NIP con código de 4 dígitos';
function doGet() {
  return salida_(servidor('estado', {}));
}

// salida_: convierte un objeto a respuesta JSON.
function salida_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// servidor: reparte cada acción a su función. "estado" es pública; las demás usan candado
// (LockService) para que dos personas no escriban la hoja al mismo tiempo.
function servidor(a, d) {
  d = d || {};
  if (a === 'estado') return Object.assign({ version: VERSION }, estado_());
  if (a === 'nip') return recuperarNip_(d);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    switch (a) {
      case 'login':      return login_(d);
      case 'inscribir':  return inscribir_(d);
      case 'cambiar':    return cambiar_(d);
      case 'contacto':   return guardarContacto_(d); // teléfono
      case 'constancia': return constancia_(d);
      case 'jefa':       return jefa_(d);
      case 'periodo':    return periodo_(d);
      case 'ent':        return ent_(d);
      case 'sesion':     return sesion_(d);
      case 'codigo':     return codigo_(d);  // jefatura: generar / ver / cambiar el código de 4 dígitos
      case 'med':        return med_(d);   // NUEVO: expedientes médicos (validación por folio)
      default:           return { ok: false, msg: 'El servidor no reconoce esa acción. Actualiza la página (Ctrl + F5) e intenta de nuevo.' };
    }
  } finally {
    lock.releaseLock();
  }
}

/* ============ [M3] Lectura de hojas ============ */

function hoja_(nombre) { return SpreadsheetApp.getActive().getSheetByName(nombre); }
// ajuste_: lee un valor de la pestaña Ajustes por número de fila (usa FILA_AJUSTE).
function ajuste_(fila) { return hoja_('Ajustes').getRange(fila, 2).getValue(); }
function metaHoras_() { return Number(ajuste_(FILA_AJUSTE.horas)) || 50; }

// talleres_: lista de talleres. Campos: id, n=nombre, t=tipo, h=horario, s=franja de clases, c=cupo, m=mínimo.
function talleres_() {
  const sh = hoja_('Talleres');
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, 7).getValues()
    .filter(r => r[1] !== '')
    .map(r => ({ id: Number(r[0]), n: String(r[1]), t: String(r[2]), h: String(r[3]),
                 s: String(r[4]), c: Number(r[5]), m: Number(r[6]) }));
}

// inscRaw_: todas las filas de Inscripciones (incluye vacías). inscV_: solo las que tienen control.
function inscRaw_() {
  const sh = hoja_('Inscripciones');
  const n = sh.getLastRow() - 1;
  return n < 1 ? [] : sh.getRange(2, 1, n, 7).getValues();
}
function inscV_() { return inscRaw_().filter(r => String(r[0]) !== ''); }

// abierto_: ¿están abiertas las inscripciones? Requiere Config!B2 = SI y estar dentro de las fechas de Ajustes.
function abierto_() {
  if (String(hoja_('Config').getRange(2, 2).getValue()).toUpperCase() !== 'SI') return false;
  const hoy = new Date();
  const ini = hoja_('Ajustes').getRange(FILA_AJUSTE.inicio, 2).getValue();
  const fin = hoja_('Ajustes').getRange(FILA_AJUSTE.cierre, 2).getValue();
  if (ini instanceof Date && hoy < ini) return false;
  if (fin instanceof Date) { const f = new Date(fin); f.setHours(23, 59, 59, 999); if (hoy > f) return false; }
  return true;
}

// estado_: datos públicos para el catálogo (talleres con inscritos, periodo, meta de horas).
function estado_() {
  const cnt = {}; // cnt: inscritos por taller, {idTaller: cantidad}
  inscV_().forEach(r => { const t = Number(r[5]); cnt[t] = (cnt[t] || 0) + 1; });
  const tal = talleres_().map(t => Object.assign(t, { ins: cnt[t.id] || 0 }));
  return { ok: true, talleres: tal, abierto: abierto_(), meta: metaHoras_(), inst: String(ajuste_(FILA_AJUSTE.institucion) || '') };
}

/* ============ [M4] Seguridad (límite de intentos y contraseñas) ============ */

// bloqueado_/falla_/limpia_: cuentan fallos por 10 min en caché; con 5 fallos se bloquea esa llave k.
function bloqueado_(k) { return Number(CacheService.getScriptCache().get('f' + k) || 0) >= 5; }
function falla_(k) {
  const c = CacheService.getScriptCache();
  c.put('f' + k, String(Number(c.get('f' + k) || 0) + 1), 600);
}
function limpia_(k) { CacheService.getScriptCache().remove('f' + k); }

// jefaOk_: devuelve '' si la contraseña de jefatura es correcta; si no, el mensaje de error.
function jefaOk_(clave) {
  const k = 'jefa';
  if (bloqueado_(k)) return BLOQ;
  const real = String(ajuste_(FILA_AJUSTE.claveJefatura) || '').trim();
  if (!real) return 'Falta la clave de jefatura: escríbela en la hoja Ajustes, fila 2, columna B.';
  if (String(clave || '').trim() === real) { limpia_(k); return ''; }
  falla_(k);
  return 'Contraseña de jefatura incorrecta.';
}

// entOk_: contraseña del entrenador de un taller (también acepta la de jefatura).
function entOk_(t, clave) {
  const k = 'ent' + t;
  if (bloqueado_(k)) return BLOQ;
  clave = String(clave || '').trim();
  const fila = hoja_('Entrenadores').getDataRange().getValues().slice(1).find(r => Number(r[0]) === Number(t));
  const real = fila ? String(fila[3]).trim() : '';
  const jefa = String(ajuste_(FILA_AJUSTE.claveJefatura) || '').trim();
  if (clave && ((real && clave === real) || (jefa && clave === jefa))) { limpia_(k); return ''; }
  falla_(k);
  return 'Contraseña del taller incorrecta.';
}

// medOk_: contraseña de servicios médicos (Ajustes fila 8). Es propia: la de jefatura ya NO abre esta área.
function medOk_(clave) {
  const k = 'med';
  if (bloqueado_(k)) return BLOQ;
  const real = String(ajuste_(FILA_AJUSTE.claveMedicina) || '').trim();
  if (!real) return 'Falta la clave de servicios médicos: escríbela en la hoja Ajustes, fila 8, columna B.';
  if (String(clave || '').trim() === real) { limpia_(k); return ''; }
  falla_(k);
  return 'Contraseña de servicios médicos incorrecta.';
}

// alumno_: valida control + NIP. Devuelve {err, field} o {fila, r}.
// field indica qué campo falló ('lc' = control, 'ln' = NIP) para que la página marque el correcto.
function alumno_(c, nip) {
  c = String(c || '').trim();
  const k = 'al' + c;
  if (bloqueado_(k)) return { err: BLOQ, field: 'ln' };
  if (!/^\d{8}$/.test(c)) return { err: 'El número de control debe tener exactamente 8 dígitos.', field: 'lc' };
  const sh = hoja_('Alumnos');
  const n = sh.getLastRow() - 1;
  const v = n >= 1 ? sh.getRange(2, 1, n, 10).getValues() : [];
  const i = v.findIndex(r => String(r[0]).trim() === c);
  if (i < 0) return { err: 'El número de control ' + c + ' no está registrado. Revisa que esté bien escrito o acude a ' + OFICINA_NIP + '.', field: 'lc' };
  const real = String(v[i][5]).trim();
  if (!real) return { err: 'Tu número de control aún no tiene NIP. Usa "Recuperar NIP" o acude a ' + OFICINA_NIP + '.', field: 'ln' };
  if (real === String(nip || '').trim()) { limpia_(k); return { fila: i + 2, r: v[i] }; }
  falla_(k); // solo cuenta como intento fallido cuando el control existe y el NIP está mal
  return { err: 'El NIP es incorrecto. Si lo olvidaste, usa "Recuperar NIP" o acude a ' + OFICINA_NIP + '.', field: 'ln' };
}

// recuperarNip_: acción "nip". Comprueba control + CÓDIGO DE VERIFICACIÓN de 4 dígitos (columna J de Alumnos) y,
// si coinciden, devuelve el NIP para mostrarlo en la página. Si el alumno aún no tenía NIP, se le genera y se guarda.
// El error hacia el alumno es siempre el mismo (no revela qué controles existen); el motivo real queda en Bitacora
// cuando es un problema de configuración (control no registrado o sin código). Tope: 5 intentos por control por hora y
// un tope global. Con solo 10,000 combinaciones, ese tope de intentos es lo que protege el código.
function recuperarNip_(d) {
  const c = String(d.c || '').trim(), codigo = String(d.codigo || d.pago || '').trim(); // d.pago: por si el navegador aún tiene la página vieja en caché
  if (!/^\d{8}$/.test(c)) return { ok: false, msg: 'El número de control debe tener exactamente 8 dígitos.', field: 'rc' };
  if (!/^\d{4}$/.test(codigo)) return { ok: false, msg: 'Escribe tu código de verificación de 4 dígitos.', field: 'rp' };
  const cache = CacheService.getScriptCache();
  const global = Number(cache.get('rnG') || 0), intentos = Number(cache.get('rn' + c) || 0);
  if (global >= 60 || intentos >= 5) return { ok: false, msg: BLOQ, field: 'rp' };
  cache.put('rnG', String(global + 1), 600);
  cache.put('rn' + c, String(intentos + 1), 600);
  const generico = { ok: false, msg: 'El número de control o el código no coinciden con los registrados. Si no lo tienes, acude a ' + OFICINA_NIP + '.', field: 'rp' };
  const sh = hoja_('Alumnos');
  const n = sh.getLastRow() - 1;
  const v = n >= 1 ? sh.getRange(2, 1, n, 10).getValues() : [];
  const i = v.findIndex(r => String(r[0]).trim() === c);
  if (i < 0) { anexar_('Bitacora', ['Fecha', 'Área', 'Acción'], [ahora_(), 'Recuperación de NIP', 'Control no registrado en Alumnos: ' + c]); return generico; }
  const real = codigoTxt_(v[i][COL_CODIGO - 1]);
  if (!codigoValido_(real)) { anexar_('Bitacora', ['Fecha', 'Área', 'Acción'], [ahora_(), 'Recuperación de NIP', 'El control ' + c + ' no tiene código de 4 dígitos (ejecuta Generar códigos de verificación)']); return generico; }
  if (real !== codigo) return generico;
  let nip = String(v[i][5]).trim();
  if (!nip) { // aún no tenía NIP: se genera ahora y se guarda en la hoja
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const celda = sh.getRange(i + 2, 6);
      nip = String(celda.getValue()).trim();
      if (!nip) { nip = String(100000 + Math.floor(Math.random() * 900000)); celda.setNumberFormat('@').setValue(nip); }
    } finally { lock.releaseLock(); }
  }
  cache.remove('rn' + c);
  anexar_('Bitacora', ['Fecha', 'Área', 'Acción'], [ahora_(), 'Recuperación de NIP', 'NIP mostrado al control ' + c]);
  return { ok: true, nip: nip };
}

/* ============ [M5] Expediente (reemplaza a la antigua sección de salud) ============ */
// Toda la información médica vive SOLO en la pestaña Expedientes, unida al alumno por su número de control.

// expPorControl_: {control: expediente} para unir rápido el expediente a cada alumno.
function expPorControl_() {
  const m = {};
  expedientes_().forEach(e => { m[e.c] = e; });
  return m;
}

// folioDe_: el expediente se vincula SOLO, por número de control: si Servicios Médicos / enfermería registró un
// expediente con ese control en la pestaña Expedientes, ese es el del alumno. El alumno ya no escribe nada.
function folioDe_(control) {
  const c = String(control == null ? '' : control).trim();
  const e = c ? expedientes_().find(x => x.c === c) : null;
  return e ? e.folio : '';
}

// Privacidad: cada rol recibe SOLO lo que necesita (el filtrado se hace aquí, en el servidor, no en la pantalla).
// medParaEntrenador_: folio, condiciones, alergias y contacto de emergencia (para cuidar al alumno en la práctica).
function medParaEntrenador_(map, control) {
  const e = map[String(control).trim()];
  return e ? { folio: e.folio, cond: e.cond, alergias: e.alergias, contacto: e.contacto } : null;
}
// medParaJefatura_: solo el folio (para saber que existe expediente). Sin datos médicos.
function medParaJefatura_(map, control) {
  const e = map[String(control).trim()];
  return e ? { folio: e.folio } : null;
}

/* ============ [M6] Perfil ============ */

// perfil_: datos del alumno que ve la página. sem=semestre, x=sexo, tel=teléfono.
function perfil_(r) {
  return { c: String(r[0]), n: String(r[1]), sem: r[2] === '' ? '' : Number(r[2]), x: String(r[3] || ''),
           tel: String(r[4] || ''), exp: folioDe_(r[0]) };
}
// mis_: inscripciones de un alumno: [{t: id del taller, h: horas}].
function mis_(c) {
  return inscV_().filter(r => String(r[0]).trim() === c).map(r => ({ t: Number(r[5]), h: Number(r[6]) || 0 }));
}
// guardaPerfil_: escribe semestre, sexo, teléfono, el folio de expediente (que se busca solo por control) y la fecha.
function guardaPerfil_(fila, o) {
  const sh = hoja_('Alumnos');
  sh.getRange(fila, 3, 1, 3).setValues([[o.sem, o.x, o.tel]]);
  sh.getRange(fila, 7, 1, 2).setValues([[folioDe_(sh.getRange(fila, 1).getValue()), new Date()]]);
  return perfil_(sh.getRange(fila, 1, 1, 10).getValues()[0]);
}
// fechaLarga_: "24 de noviembre de 2026".
function fechaLarga_(d) {
  d = d || new Date();
  const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const tz = SpreadsheetApp.getActive().getSpreadsheetTimeZone();
  return Utilities.formatDate(d, tz, 'd') + ' de ' + meses[Number(Utilities.formatDate(d, tz, 'M')) - 1] + ' de ' + Utilities.formatDate(d, tz, 'yyyy');
}

/* ============ [M7] Acciones del alumno ============ */

function login_(d) {
  const a = alumno_(d.c, d.nip);
  if (a.err) return { ok: false, msg: a.err, field: a.field };
  return { ok: true, perfil: perfil_(a.r), mis: mis_(String(d.c).trim()) };
}

function inscribir_(d) {
  const a = alumno_(d.c, d.nip);
  if (a.err) return { ok: false, msg: a.err, field: a.field };
  if (!abierto_()) return { ok: false, msg: 'Las inscripciones están cerradas. Consulta con Extraescolares.' };
  const c = String(d.c).trim();
  const p = a.r; // p: fila del alumno en la hoja
  const tel = String(d.tel || '');
  if (!/^\d{10}$/.test(tel)) return { ok: false, msg: 'El teléfono debe tener exactamente 10 dígitos, sin espacios ni guiones.' };
  const sem = p[2] !== '' ? Number(p[2]) : Number(d.sem);
  if (!(sem >= 1 && sem <= 9)) return { ok: false, msg: 'Elige tu semestre (del 1 al 9).' };
  const x = String(p[3] || d.x || '');
  if (x !== 'H' && x !== 'M') return { ok: false, msg: 'Elige tu sexo: Mujer u Hombre.' };

  const T = talleres_().find(t => t.id === Number(d.t));
  if (!T) return { ok: false, msg: 'El taller elegido ya no existe. Regresa a la lista de talleres y actualiza la página.' };
  const v = inscV_();
  if (v.some(r => String(r[0]).trim() === c && Number(r[5]) === T.id)) return { ok: false, msg: 'Ya estás inscrito en este taller.' };
  if (v.filter(r => Number(r[5]) === T.id).length >= T.c) return { ok: false, msg: 'Este taller ya no tiene lugares disponibles. Elige otro.' };

  const sh = hoja_('Inscripciones');
  sh.getRange(sh.getLastRow() + 1, 1, 1, 7).setValues([[c, String(p[1]), sem, x, tel, T.id, 0]]);
  const perfil = guardaPerfil_(a.fila, { sem: sem, x: x, tel: tel });
  return { ok: true, fecha: fechaLarga_(), perfil: perfil, mis: mis_(c) };
}

function cambiar_(d) {
  const a = alumno_(d.c, d.nip);
  if (a.err) return { ok: false, msg: a.err, field: a.field };
  if (!abierto_()) return { ok: false, msg: 'El periodo de cambios está cerrado. Consulta con Extraescolares.' };
  const c = String(d.c).trim();
  const v = inscRaw_();
  const i = v.findIndex(r => String(r[0]).trim() === c && Number(r[5]) === Number(d.t0)); // i: posición de la inscripción actual
  if (i < 0) return { ok: false, msg: 'No tienes inscripción en el taller que quieres cambiar. Actualiza la página.' };
  if (v.some(r => String(r[0]).trim() === c && Number(r[5]) === Number(d.t))) return { ok: false, msg: 'Ya estás inscrito en el taller al que quieres cambiarte.' };
  const T = talleres_().find(t => t.id === Number(d.t));
  if (!T) return { ok: false, msg: 'El taller elegido ya no existe. Regresa a la lista de talleres y actualiza la página.' };
  if (v.filter(r => String(r[0]) !== '' && Number(r[5]) === T.id).length >= T.c) return { ok: false, msg: 'El taller al que quieres cambiarte ya no tiene lugares disponibles.' };
  hoja_('Inscripciones').getRange(i + 2, 6).setValue(T.id);
  return { ok: true, fecha: fechaLarga_(), mis: mis_(c) };
}

// guardarContacto_: el alumno actualiza su teléfono y/o su número de expediente.
function guardarContacto_(d) {
  const a = alumno_(d.c, d.nip);
  if (a.err) return { ok: false, msg: a.err, field: a.field };
  const tel = String(d.tel || '');
  if (!/^\d{10}$/.test(tel)) return { ok: false, msg: 'El teléfono debe tener exactamente 10 dígitos, sin espacios ni guiones.' };
  const p = a.r;
  const perfil = guardaPerfil_(a.fila, { sem: p[2], x: p[3], tel: tel });
  return { ok: true, perfil: perfil };
}

// constancia_: genera (o recupera) la constancia con folio TT-AAAA-0001 cuando el alumno llega a la meta de horas.
function constancia_(d) {
  const a = alumno_(d.c, d.nip);
  if (a.err) return { ok: false, msg: a.err, field: a.field };
  const c = String(d.c).trim();
  const t = Number(d.t);
  const fila = inscV_().find(r => String(r[0]).trim() === c && Number(r[5]) === t);
  if (!fila) return { ok: false, msg: 'No estás inscrito en ese taller, así que no se puede generar su constancia.' };
  const meta = metaHoras_();
  const h = Number(fila[6]) || 0;
  if (h < meta) return { ok: false, msg: 'Aún no completas las ' + meta + ' horas requeridas (llevas ' + h + ').' };
  const T = talleres_().find(x => x.id === t);
  const sh = hoja_('Constancias');
  const n = Math.max(0, sh.getLastRow() - 1);
  let folio = '', fecha = '';
  if (n >= 1) { // si ya se emitió, devuelve la misma (no duplica folios)
    const f = sh.getRange(2, 1, n, 7).getValues().find(r => String(r[2]).trim() === c && Number(r[4]) === t);
    if (f) { folio = String(f[0]); fecha = fechaLarga_(f[1] instanceof Date ? f[1] : new Date()); }
  }
  if (!folio) {
    const ahora = new Date();
    folio = 'TT-' + ahora.getFullYear() + '-' + String(n + 1).padStart(4, '0');
    sh.getRange(sh.getLastRow() + 1, 1, 1, 7).setValues([[folio, ahora, c, String(a.r[1]), t, T ? T.n : '', h]]);
    fecha = fechaLarga_(ahora);
  }
  return { ok: true, folio: folio, fecha: fecha, c: c, nombre: String(a.r[1]), taller: T ? T.n : '', tipo: T ? T.t : '',
           horas: h, meta: meta, inst: String(ajuste_(FILA_AJUSTE.institucion) || ''), resp: String(ajuste_(FILA_AJUSTE.responsable) || '') };
}

/* ============ [M8] Jefatura y entrenadores ============ */

function jefa_(d) {
  const m = jefaOk_(d.clave);
  if (m) return { ok: false, msg: m };
  const sm = expPorControl_(); // expedientes por control
  const insc = inscV_().map(r => {
    return { c: String(r[0]), n: String(r[1]), sem: Number(r[2]), x: String(r[3]), tel: String(r[4]),
             t: Number(r[5]), h: Number(r[6]) || 0, med: medParaJefatura_(sm, r[0]) };
  });
  return { ok: true, insc: insc };
}

function periodo_(d) {
  const m = jefaOk_(d.clave);
  if (m) return { ok: false, msg: m };
  hoja_('Config').getRange(2, 2).setValue(d.abierto ? 'SI' : 'NO');
  return { ok: true };
}

function ent_(d) {
  const m = entOk_(d.t, d.clave);
  if (m) return { ok: false, msg: m };
  const sm = expPorControl_(); // expedientes por control
  const insc = inscV_().filter(r => Number(r[5]) === Number(d.t)).map(r => {
    return { c: String(r[0]), n: String(r[1]), tel: String(r[4]), h: Number(r[6]) || 0, med: medParaEntrenador_(sm, r[0]) };
  });
  return { ok: true, insc: insc };
}

// sesion_: registra horas. El servidor revisa TODO (no confía en la página):
// horas entre 0.25 y 12 en pasos de 0.25; solo alumnos inscritos en ese taller; una sesión por alumno, taller y día.
function sesion_(d) {
  const m = entOk_(d.t, d.clave);
  if (m) return { ok: false, msg: m };
  const horas = Number(d.horas);
  if (!(horas >= 0.25 && horas <= 12) || (horas * 4) % 1 !== 0) return { ok: false, msg: 'Las horas deben estar entre 0.25 y 12, en pasos de 15 minutos (0.25).' };
  const t = Number(d.t);
  const pedidos = {}; // pedidos: controles marcados por el entrenador
  (d.controles || []).forEach(c => { pedidos[String(c).trim()] = true; });
  if (!Object.keys(pedidos).length) return { ok: false, msg: 'Marca al menos un alumno.' };
  const hoy = hoy_();
  const log = hoja_('Sesiones'); // Sesiones: Fecha, Taller_ID, Control, Horas
  const previos = {};            // previos: controles que ya tienen sesión hoy en este taller
  if (log && log.getLastRow() > 1) log.getRange(2, 1, log.getLastRow() - 1, 3).getDisplayValues().forEach(r => { if (r[0].slice(0, 10) === hoy && Number(r[1]) === t) previos[r[2]] = true; });
  const sh = hoja_('Inscripciones');
  const n = sh.getLastRow() - 1;
  if (n < 1) return { ok: false, msg: 'No hay alumnos inscritos.' };
  const v = sh.getRange(2, 1, n, 7).getValues();
  const registrados = [], omitidos = [], inscritos = {};
  v.forEach(r => {
    if (Number(r[5]) !== t) return;
    const c = String(r[0]).trim();
    inscritos[c] = true;
    if (!pedidos[c]) return;
    if (previos[c]) { omitidos.push(c); return; }
    r[6] = (Number(r[6]) || 0) + horas;
    registrados.push(c);
  });
  const noInscritos = Object.keys(pedidos).filter(c => !inscritos[c]);
  sh.getRange(2, 7, n, 1).setValues(v.map(r => [r[6]]));
  registrados.forEach(c => anexar_('Sesiones', ['Fecha', 'Taller_ID', 'Control', 'Horas'], [ahora_(), t, c, horas]));
  return { ok: true, registrados: registrados.length, omitidos: omitidos, noInscritos: noInscritos };
}

/* ============ [M9] Expedientes médicos (NUEVO) ============ */

// expedientes_: lee la pestaña Expedientes y la vuelve lista de objetos.
// Campos: folio, c=control, n=nombre, sangre, cond=condiciones, alergias, meds=medicamentos, contacto, obs=observaciones.
// getDisplayValues devuelve el texto tal como se ve (respeta ceros y formatos).
function expedientes_() {
  const sh = hoja_(HOJA_EXPEDIENTES);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, COLUMNAS_EXPEDIENTES.length).getDisplayValues()
    .filter(r => String(r[0]).trim() !== '')
    .map(r => ({ folio: r[0].trim(), c: r[1].trim(), n: r[2], sangre: r[3], cond: r[4],
                 alergias: r[5], meds: r[6], contacto: r[7], obs: r[8] }));
}

// med_: valida la contraseña de medicina y entrega cada expediente YA UNIDO con lo que tiene el alumno:
// semestre, sexo, teléfono y taller(es) con horas. Así, al escribir el folio, la página muestra todo.
function med_(d) {
  const m = medOk_(d.clave);
  if (m) return { ok: false, msg: m };
  anexar_('Bitacora', ['Fecha', 'Área', 'Acción'], [ahora_(), 'Servicios médicos', 'Consulta de expedientes']); // queda registro de cada consulta
  const alumnos = {}; // alumnos: {control: {sem, x, tel}}
  const sa = hoja_('Alumnos');
  const n = sa.getLastRow() - 1;
  if (n >= 1) sa.getRange(2, 1, n, 6).getValues().forEach(r => { alumnos[String(r[0]).trim()] = { sem: r[2], x: String(r[3] || ''), tel: String(r[4] || '') }; });
  const nombres = {}; // nombres: {idTaller: nombre}
  talleres_().forEach(t => { nombres[t.id] = t.n; });
  const talleres = {}; // talleres: {control: ["Fútbol (12 h)", ...]}
  inscV_().forEach(r => {
    const c = String(r[0]).trim();
    (talleres[c] = talleres[c] || []).push((nombres[Number(r[5])] || 'Taller') + ' (' + (Number(r[6]) || 0) + ' h)');
  });
  const regs = expedientes_().map(e => {
    const a = alumnos[e.c] || {};
    return Object.assign({}, e, { sem: a.sem === undefined ? '' : String(a.sem), x: SEXO[a.x] || '', tel: a.tel || '',
                                  talleres: (talleres[e.c] || []).join('; ') || 'Sin taller' });
  });
  return { ok: true, regs: regs };
}

/* ============ [M10] Los 3 botones del menú TalTec ============ */

// vaciar_: borra el contenido desde la fila 2 y conserva encabezados, formatos y reglas. Si la pestaña no existe, no hace nada.
function vaciar_(nombre) {
  const sh = hoja_(nombre);
  if (!sh || sh.getMaxRows() < 2 || sh.getLastColumn() < 1) return 0;
  const filas = Math.max(0, sh.getLastRow() - 1);
  sh.getRange(2, 1, sh.getMaxRows() - 1, sh.getLastColumn()).clearContent();
  return filas;
}

// confirmar_: pide escribir BORRAR para evitar borrados por accidente. true = confirmado.
function confirmar_(que) {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('⚠ Acción irreversible', 'Se borrará: ' + que + '.\n' +
    'Antes se guarda una copia de respaldo en tu Drive.\n\nEscribe BORRAR para continuar:', ui.ButtonSet.OK_CANCEL);
  return r.getSelectedButton() === ui.Button.OK && r.getResponseText().trim() === 'BORRAR';
}

// respaldo_: copia todo el archivo antes de borrar. Si falla, NO se borra nada.
function respaldo_() {
  const ss = SpreadsheetApp.getActive();
  ss.copy('Respaldo TalTec ' + Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd HH-mm'));
}

// borrarPestanas_: confirmar → respaldo → vaciar → avisar. Devuelve true si borró.
function borrarPestanas_(nombres, descripcion) {
  if (!confirmar_(descripcion)) { SpreadsheetApp.getActive().toast('Cancelado: no escribiste BORRAR, así que no se borró nada.', 'TalTec', 5); return false; }
  const lock = LockService.getScriptLock();
  lock.waitLock(20000); // evita que alguien se inscriba justo mientras se borra
  try {
    respaldo_();
    const total = nombres.reduce((suma, n) => suma + vaciar_(n), 0);
    CacheService.getScriptCache().removeAll(['fjefa', 'fmed']); // limpia bloqueos de contraseña
    SpreadsheetApp.getActive().toast('Listo: se borraron ' + total + ' filas de datos. La copia de respaldo quedó en tu Drive.', 'TalTec', 8);
    return true;
  } finally {
    lock.releaseLock();
  }
}

// cargarAlumnosPrueba_: escribe ALUMNOS_PRUEBA (solo los que no existan), con su código de verificación
// (1111 al 6666) para probar "Recuperar NIP".
function cargarAlumnosPrueba_() {
  const sh = hoja_('Alumnos');
  const n = Math.max(0, sh.getLastRow() - 1);
  const existentes = n ? sh.getRange(2, 1, n, 1).getValues().map(r => String(r[0]).trim()) : [];
  const nuevos = ALUMNOS_PRUEBA.filter(r => existentes.indexOf(r[0]) < 0);
  if (!nuevos.length) return 0;
  const inicio = sh.getLastRow() + 1;
  sh.getRange(inicio, 1, nuevos.length, 6).setNumberFormat('@').setValues(nuevos.map(r => r.slice(0, 6)));
  sh.getRange(inicio, 3, nuevos.length, 1).setNumberFormat('0'); // semestre como número
  sh.getRange(inicio, 10, nuevos.length, 1).setNumberFormat('@').setValues(nuevos.map(r => [r[6] || ''])); // código de verificación (de prueba)
  return nuevos.length;
}

// ► BOTÓN 1 ◄ Reiniciar ciclo: deja a todos sin inscripciones ni horas. Conserva alumnos, expedientes y talleres.
function reiniciarCiclo() {
  borrarPestanas_(['Constancias', 'Inscripciones', 'Sesiones'],
    'todas las inscripciones, horas, sesiones y constancias (alumnos, expedientes y talleres se conservan)');
}

// ► BOTÓN 2 ◄ Cargar datos de prueba: agrega alumnos y expedientes de prueba sin borrar nada.
function cargarDatosPrueba() {
  const a = cargarAlumnosPrueba_();
  cargarExpedientesPrueba();
  SpreadsheetApp.getActive().toast('Datos de prueba cargados. Alumnos nuevos: ' + a + '.', 'TalTec', 8);
}

// ► BOTÓN 3 ◄ Borrar todo y dejar solo datos de prueba.
function borrarTodoYDejarPrueba() {
  if (!borrarPestanas_(['Constancias', 'Inscripciones', 'Sesiones', 'Bitacora', 'Expedientes', 'Alumnos'],
    'TODOS los alumnos, inscripciones, horas, constancias, expedientes y registros (queda solo lo de prueba)')) return;
  cargarDatosPrueba();
}

/* ============ [M11] Registros auxiliares ============ */

// ahora_/hoy_: fecha-hora y fecha en texto (zona horaria de la hoja).
function ahora_() { return Utilities.formatDate(new Date(), SpreadsheetApp.getActive().getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm'); }
function hoy_() { return ahora_().slice(0, 10); }

// anexar_: agrega una fila a una pestaña auxiliar (la crea con encabezados si no existe). Todo se guarda como texto.
function anexar_(nombre, encabezados, fila) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(nombre);
  if (!sh) {
    sh = ss.insertSheet(nombre);
    sh.getRange(1, 1, 1, encabezados.length).setValues([encabezados]).setBackground('#1D3557').setFontColor('#FFFFFF').setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  sh.getRange(sh.getLastRow() + 1, 1, 1, fila.length).setNumberFormat('@').setValues([fila.map(String)]);
}

/* ============ Diagnóstico (se ejecutan desde el editor de Apps Script: ▶ Ejecutar, y se ve en "Registro de ejecución") ============ */
// diagnostico: dice cuántos alumnos están listos para recuperar su NIP y da un control + código de ejemplo para probar.
function diagnostico() {
  const sh = hoja_('Alumnos');
  const n = sh.getLastRow() - 1;
  if (n < 1) { Logger.log('La hoja Alumnos no tiene alumnos.'); return; }
  const v = sh.getRange(2, 1, n, COL_CODIGO).getValues().filter(r => String(r[0]).trim() !== '');
  const sinNip = v.filter(r => String(r[5]).trim() === '');
  const sinCodigo = v.filter(r => !codigoValido_(r[COL_CODIGO - 1]));
  Logger.log('Versión del código: ' + VERSION);
  Logger.log('Alumnos: ' + v.length + ' · sin NIP: ' + sinNip.length + ' · sin código de 4 dígitos: ' + sinCodigo.length);
  const ok = v.find(r => codigoValido_(r[COL_CODIGO - 1]));
  if (ok) Logger.log('Para probar en la página → control ' + String(ok[0]).trim() + ' · código ' + codigoTxt_(ok[COL_CODIGO - 1]));
  else Logger.log('Ningún alumno tiene código válido: ejecuta generarCodigos.');
}
// limpiarIntentos: borra los bloqueos por intentos fallidos de "Recuperar NIP" (5 por control, 60 en total cada 10 min).
function limpiarIntentos() {
  const sh = hoja_('Alumnos');
  const n = sh.getLastRow() - 1;
  const ids = n >= 1 ? sh.getRange(2, 1, n, 1).getValues().map(r => String(r[0]).trim()).filter(Boolean) : [];
  const claves = ['rnG', 'fjefa'].concat(ids.map(c => 'rn' + c)).concat(ids.map(c => 'fal' + c));
  for (let i = 0; i < claves.length; i += 100) CacheService.getScriptCache().removeAll(claves.slice(i, i + 100));
  Logger.log('Intentos borrados para ' + ids.length + ' alumno(s).');
}
