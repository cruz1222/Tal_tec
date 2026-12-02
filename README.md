<div align="center">

# 🏃‍♂️ TalTec
### Inscripción a talleres extraescolares · TecNM Campus Matehuala

Página web ligera + Google Sheets como base de datos.  
Sin servidores que pagar, sin instalar nada: **GitHub Pages + Apps Script**.

![HTML](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![Google Apps Script](https://img.shields.io/badge/Apps%20Script-4285F4?style=flat&logo=google&logoColor=white)
![Google Sheets](https://img.shields.io/badge/Google%20Sheets-34A853?style=flat&logo=googlesheets&logoColor=white)

</div>

---

## ✨ ¿Qué hace?

- 📝 **Los alumnos se inscriben solos** a un taller con su número de control y NIP.
- 🔐 **Recuperar NIP sin correo**: número de control + **código de verificación de 4 dígitos** (columna J de la hoja). Si coinciden, se muestra el NIP.
- 🩺 **Expediente médico automático**: se vincula por número de control cuando enfermería lo registra. El alumno no escribe nada.
- 🧑‍🏫 **Entrenadores** pasan lista y registran las horas de cada sesión.
- 🗂️ **Jefatura** abre/cierra el periodo, ve inscritos, copia listas y administra los códigos de verificación.
- 🏥 **Servicios médicos** consulta expedientes y verifica folios.
- 🎓 **Constancia** lista para imprimir o guardar en PDF cuando el alumno cumple las horas.
- 🌗 Modo claro y oscuro automático, pensado para el celular.

## 👥 Roles

| Rol | Entra con | Puede |
|---|---|---|
| **Alumno** | Control + NIP | Inscribirse, cambiar de taller, ver horas, descargar constancia |
| **Entrenador** | Contraseña del taller | Pasar lista, registrar sesiones |
| **Jefatura** | Contraseña de jefatura | Periodo, listas, códigos de verificación |
| **Servicios médicos** | Contraseña propia | Consultar y verificar expedientes |

## 📁 Estructura

```
taltec/
├── index.html            ← la página
├── css/style.css         ← estilos (claro/oscuro)
├── js/
│   ├── config.js         ← URL de la API, listas y estado
│   ├── utils.js          ← utilidades
│   ├── api.js            ← comunicación con la hoja
│   ├── views.js          ← pantallas
│   ├── actions.js        ← botones y formularios
│   └── events.js         ← eventos y arranque
└── apps-script/
    └── Code.gs           ← el "servidor" (se pega en Apps Script)
```

> `apps-script/Code.gs` **no** se publica con la página: vive dentro de tu hoja de Google.

## 🚀 Puesta en marcha

### 1. La hoja y el servidor
1. Crea una hoja de cálculo de Google.
2. **Extensiones → Apps Script**, pega todo `apps-script/Code.gs` y guarda.
3. Recarga la hoja: aparecerá el menú **TalTec**.
4. En el menú: **Crear / reparar columnas** y luego **Generar códigos de verificación**.
5. **Implementar → Nueva implementación → Aplicación web**  
   Ejecutar como: *yo* · Acceso: *Cualquier persona*. Copia la URL que termina en `/exec`.

### 2. La página
1. Pega esa URL en `js/config.js`, en la constante `API`.
2. Sube todo (menos `apps-script/` si quieres) a un repositorio de GitHub.
3. **Settings → Pages →** rama `main`, carpeta raíz.

### 3. Cada vez que cambies `Code.gs`
Crea una **Nueva versión** de la implementación (Implementar → Administrar implementaciones → ✏️ → Nueva versión). Guardar no basta.

## 🧰 Menú TalTec en la hoja

| Opción | Para qué |
|---|---|
| Crear / reparar columnas | Deja *Alumnos* con sus 10 columnas y validación |
| Generar códigos de verificación | Da un código de 4 dígitos a quien no lo tenga |
| Vincular expedientes por número de control | Llena la columna *Expediente* de todos de una vez |
| Cargar datos de prueba | Alumnos de ejemplo para probar |
| Reiniciar ciclo | Borra inscripciones y horas (conserva alumnos y expedientes) |

## 🗃️ Hoja *Alumnos*

| A | B | C | D | E | F | G | H | I | **J** |
|---|---|---|---|---|---|---|---|---|---|
| Control | Nombre | Semestre | Sexo | Teléfono | NIP | Expediente | Actualizado | *(sin uso)* | **Código de verificación** |

## 🔑 Flujo de "Recuperar NIP"

```
Alumno ──► control + código (4 dígitos)
              │
              ▼
        ¿coincide con la columna J?
          │ sí                │ no
          ▼                   ▼
   Se muestra el NIP     Mensaje genérico
   (si no tenía, se      (máx. 5 intentos
    genera y se guarda)   por hora)
```

## 🛡️ Seguridad, en corto

- Un código de 4 dígitos son solo 10,000 combinaciones: lo protege el **límite de 5 intentos** por alumno.
- Las contraseñas del personal están en la hoja, no en la página.
- La URL de la API es visible en el repositorio: no es una contraseña, pero cualquiera con ella puede llamar al servidor.
- Entrenadores solo ven lo necesario del expediente (condiciones, alergias, contacto de emergencia). Jefatura solo ve si existe.

## 🩹 Si algo no jala

| Síntoma | Causa probable |
|---|---|
| La página muestra mensajes viejos | Falta **Nueva versión** de la implementación |
| "No coinciden" siempre | El alumno no tiene código en la columna J (*Generar códigos*) |
| "Demasiados intentos" | Espera 10 minutos |
| No se ven los cambios al subir a GitHub | Recarga con **Ctrl + F5** |
| No se ven los logos | Sube `logo-tec.png.jfif` y `logo-tecnm.png` a la raíz |

---

<div align="center">

Hecho con ☕ en el **TecNM Campus Matehuala**

</div>
