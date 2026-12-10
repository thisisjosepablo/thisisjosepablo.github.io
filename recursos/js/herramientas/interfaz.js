// Componentes de interfaz comunes a todas las herramientas (herramientas/<nombre>/index.qmd).
// Se importan desde una celda OJS de herramientas/<nombre>/index.qmd, con ruta relativa:
//   import {deslizador, numero, casillas, ...} from "../../recursos/js/herramientas/interfaz.js"
// Cada control es un elemento con una propiedad .value que avisa con un evento "input" cuando
// cambia: así funciona "viewof". Usan las clases de Bootstrap de la web, así que heredan sus
// colores en modo claro y oscuro (estilos propios en recursos/css/herramientas.css, prefijo herr-).
// No dependen de ninguna librería externa: la herramienta abre al momento.

// ---------------------------------------------------------------- utilidades

// Crea un elemento: h("p", {class: "small"}, "texto", otroElemento)
export function h(etiqueta, atributos = {}, ...hijos) {
  const el = document.createElement(etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) {
    if (valor === false || valor == null) continue;
    if (nombre.startsWith("on")) el.addEventListener(nombre.slice(2), valor);
    else el.setAttribute(nombre, valor === true ? "" : valor);
  }
  for (const hijo of hijos.flat()) {
    if (hijo == null || hijo === false) continue;
    el.append(hijo instanceof Node ? hijo : document.createTextNode(String(hijo)));
  }
  return el;
}

// Números a la española: 2577, 20,8, 1.234.567 (como mucho dos decimales).
const formato = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 });
export const num = (x) => formato.format(x);
export const intervalo = (a, b) => `${num(a)} – ${num(b)}`;

let contador = 0;
const nuevoId = (base) => `${base}-${++contador}`;

// ---------------------------------------------------------------- controles

// Subida de un CSV. value: el File elegido o null.
// El <input type="file"> del navegador no respeta el modo oscuro y su texto ("Ningún archivo
// seleccionado") no cabe en el panel: queda oculto a la vista (sigue funcionando con teclado y
// lector de pantalla) y en su lugar se ve un botón propio con el nombre del archivo al lado.
export function selectorArchivo({ etiqueta, ayuda, boton = "Elegir archivo…", vacio = "Sin archivo" }) {
  const id = nuevoId("archivo");
  const input = h("input", { id, type: "file", class: "visually-hidden", accept: ".csv,text/csv" });
  const nombre = h("span", { class: "herr-archivo-nombre" }, vacio);
  const control = h("div", { class: "mb-3 herr-control" },
    h("div", { class: "form-label" }, etiqueta),
    h("div", { class: "herr-archivo" }, input, h("label", { for: id, class: "btn btn-sm herr-archivo-boton" }, boton), nombre),
    ayuda ? h("div", { class: "form-text" }, ayuda) : null);
  control.value = null;
  const actualiza = () => {
    control.value = input.files[0] || null;
    nombre.textContent = control.value ? control.value.name : vacio;
    nombre.title = nombre.textContent;
  };
  input.addEventListener("input", actualiza);
  input.addEventListener("change", () => {           // algunos navegadores solo emiten "change"
    if (control.value !== (input.files[0] || null)) {
      actualiza();
      control.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
  return control;
}

// Número entero. value: el número, o el valor por defecto si la casilla se vacía.
export function numero({ etiqueta, valor, min = 1, paso = 1 }) {
  const id = nuevoId("numero");
  const input = h("input", { id, type: "number", class: "form-control form-control-sm", value: valor, min, step: paso });
  const control = h("div", { class: "mb-3 herr-control" }, h("label", { for: id, class: "form-label" }, etiqueta), input);
  control.value = valor;
  input.addEventListener("input", () => {
    const x = Number(input.value);
    control.value = input.value !== "" && Number.isFinite(x) ? Math.max(min, x) : valor;
  });
  return control;
}

// Deslizador con su valor a la vista. value: el número elegido.
export function deslizador({ etiqueta, valor, min, max, paso = 1, sufijo = "" }) {
  const id = nuevoId("deslizador");
  const input = h("input", { id, type: "range", class: "form-range", value: valor, min, max, step: paso });
  const muestra = h("span", { class: "herr-valor" }, `${valor}${sufijo}`);
  const control = h("div", { class: "mb-3 herr-control" },
    h("label", { for: id, class: "form-label d-flex justify-content-between" }, h("span", {}, etiqueta), muestra),
    input);
  control.value = valor;
  input.addEventListener("input", () => {
    control.value = Number(input.value);
    muestra.textContent = `${input.value}${sufijo}`;
  });
  return control;
}

// Lista de casillas. opciones: [{clave, etiqueta}]; value: claves marcadas.
export function casillas({ etiqueta, opciones, marcadas = [], ayuda, vacio }) {
  const control = h("fieldset", { class: "mb-3 herr-control" }, h("legend", { class: "form-label" }, etiqueta));
  const elegidas = new Set(marcadas);
  const inputs = opciones.map((op) => {
    const id = nuevoId("casilla");
    const input = h("input", { id, type: "checkbox", class: "form-check-input", value: op.clave, checked: elegidas.has(op.clave) });
    control.append(h("div", { class: "form-check" }, input, h("label", { for: id, class: "form-check-label" }, op.etiqueta)));
    return input;
  });
  if (opciones.length === 0 && vacio) control.append(h("p", { class: "form-text mt-0" }, vacio));
  if (ayuda) control.append(h("div", { class: "form-text" }, ayuda));
  control.value = inputs.filter((i) => i.checked).map((i) => i.value);
  control.addEventListener("input", () => { control.value = inputs.filter((i) => i.checked).map((i) => i.value); }, true);
  return control;
}

// ---------------------------------------------------------------- resultados

export const aviso = (texto, tipo = "danger") => h("div", { class: `alert alert-${tipo} herr-aviso`, role: "alert" }, texto);

// Tabla cruzada con totales. contenido(f, c) da el texto de cada celda interior y
// clase(f, c) una clase CSS opcional (las celdas suprimidas se colorean así).
export function tablaCruzada(tabla, { contenido, clase = () => null }) {
  const cabecera = h("tr", {}, h("th", {}, ""), tabla.columnas.map((c) => h("th", { class: "text-end" }, c)),
    h("th", { class: "text-end" }, "Total"));
  const filas = tabla.filas.map((f) => h("tr", {}, h("th", {}, f),
    tabla.columnas.map((c) => h("td", { class: ["text-end", clase(f, c)].filter(Boolean).join(" ") }, contenido(f, c))),
    h("td", { class: "text-end" }, num(tabla.totalFila(f)))));
  const totales = h("tr", { class: "herr-totales" }, h("th", {}, "Total"),
    tabla.columnas.map((c) => h("td", { class: "text-end" }, num(tabla.totalColumna(c)))),
    h("td", { class: "text-end" }, num(tabla.total)));
  return h("div", { class: "table-responsive" },
    h("table", { class: "table table-sm herr-tabla" }, h("thead", {}, cabecera), h("tbody", {}, filas, totales)));
}

// Tabla sencilla: columnas = [{titulo, valor: fila => texto, clase?}]
export function tablaSimple(columnas, filas) {
  return h("div", { class: "table-responsive" },
    h("table", { class: "table table-sm herr-tabla" },
      h("thead", {}, h("tr", {}, columnas.map((col) => h("th", { class: col.clase || null }, col.titulo)))),
      h("tbody", {}, filas.map((fila) => h("tr", {}, columnas.map((col) => h("td", { class: col.clase || null }, col.valor(fila))))))));
}

// Cifras destacadas en cajas: cifras([{titulo: "Total", valor: "2577"}, ...])
export function cifras(lista) {
  return h("div", { class: "herr-cifras" }, lista.map(({ titulo, valor }) =>
    h("div", { class: "herr-cifra" }, h("div", { class: "herr-cifra-titulo" }, titulo),
      h("div", { class: "herr-cifra-valor" }, valor))));
}

// Tarjeta con cabecera: tarjeta("Diagnóstico", tabla, nota)
export function tarjeta(titulo, ...contenido) {
  return h("div", { class: "card h-100" }, h("div", { class: "card-header" }, titulo),
    h("div", { class: "card-body" }, ...contenido));
}
