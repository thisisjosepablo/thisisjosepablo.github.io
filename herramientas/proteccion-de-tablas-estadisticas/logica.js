// Protección de tablas estadísticas: la lógica, sin interfaz (equivale a funciones.R de la práctica).
// (Se llamaba sdc.js, pero los bloqueadores de anuncios bloquean ese nombre: es el de un rastreador.)
// Todo se calcula en el navegador de quien usa la herramienta; no depende de ninguna librería externa.
//
// Flujo: texto CSV → leerCSV → tiposColumnas → aRegistros → tablaMagnitud
//        → intervalosProteccion (celdas sensibles) → intervalosFactibilidad (programación lineal)
//        → diagnostico → resumen

// ---------------------------------------------------------------- lectura y validación

// Convierte un valor de texto en número; "" o texto no numérico dan NaN.
function aNumero(texto, decimal) {
  const limpio = decimal === "," ? texto.replace(",", ".") : texto;
  return limpio === "" ? NaN : Number(limpio);
}

// Parte una línea CSV respetando los campos entre comillas ("a;b" es un solo campo).
function partirLinea(linea, separador) {
  const campos = [];
  let actual = "", entreComillas = false;
  for (let i = 0; i < linea.length; i++) {
    const car = linea[i];
    if (car === '"') {
      if (entreComillas && linea[i + 1] === '"') { actual += '"'; i++; }   // "" dentro de comillas
      else entreComillas = !entreComillas;
    } else if (car === separador && !entreComillas) {
      campos.push(actual); actual = "";
    } else {
      actual += car;
    }
  }
  campos.push(actual);
  return campos.map((campo) => campo.trim());
}

// Lee un CSV separado por comas o por punto y coma (con ";" los decimales van con ","),
// quita la marca BOM de Excel y la columna id, y decide qué columnas son numéricas.
export function leerCSV(texto) {
  const lineas = texto.replace(/^﻿/, "").replace(/\r\n?/g, "\n")
    .split("\n").filter((linea) => linea.trim() !== "");
  if (lineas.length === 0) throw new Error("El archivo está vacío.");

  const cabecera = lineas[0];
  const nPuntoYComa = (cabecera.match(/;/g) || []).length;
  const nComas = (cabecera.match(/,/g) || []).length;
  const separador = nPuntoYComa > nComas ? ";" : ",";
  const decimal = separador === ";" ? "," : ".";

  let nombres = partirLinea(cabecera, separador);
  let filas = lineas.slice(1).map((linea) => partirLinea(linea, separador));

  const posId = nombres.findIndex((nombre) => nombre.toLowerCase() === "id");   // una columna id solo numera filas
  if (posId >= 0) {
    nombres = nombres.filter((_, j) => j !== posId);
    filas = filas.map((fila) => fila.filter((_, j) => j !== posId));
  }
  const mal = filas.findIndex((fila) => fila.length !== nombres.length);
  if (mal >= 0) {
    throw new Error(`La fila ${mal + 2} del archivo no tiene ${nombres.length} valores, como la cabecera.`);
  }

  // Una columna es numérica si todos sus valores no vacíos son números (como read.csv en R)
  const columnas = nombres.map((nombre, j) => {
    const textos = filas.map((fila) => fila[j]);
    const numeros = textos.map((t) => aNumero(t, decimal));
    const numerica = textos.some((t) => t !== "") &&
      textos.every((t, i) => t === "" || !Number.isNaN(numeros[i]));
    return { nombre, numerica, valores: numerica ? numeros : textos };
  });
  return { columnas, n: filas.length };
}

// Comprueba el formato y devuelve el nombre de la columna numérica y de las dos categóricas
// (la primera categórica forma las filas de la tabla; la segunda, las columnas).
// Los mensajes de error están pensados para quien usa la herramienta.
export function tiposColumnas(datos) {
  const { columnas } = datos;
  if (columnas.length !== 3) {
    throw new Error(`El archivo debe tener 3 columnas (dos categóricas y una numérica) y tiene ` +
      `${columnas.length}: ${columnas.map((c) => c.nombre).join(", ")}.`);
  }
  const numericas = columnas.filter((c) => c.numerica);
  if (numericas.length !== 1) {
    throw new Error(`Debe haber exactamente una columna numérica y hay ${numericas.length}. ` +
      "Si una categoría usa códigos numéricos, conviértelos en texto (R1, R2…).");
  }
  if (datos.n === 0) throw new Error("El archivo no tiene filas de datos.");
  const vacias = columnas.some((c) => c.valores.some((v) => (c.numerica ? Number.isNaN(v) : v === "")));
  if (vacias) throw new Error("Hay celdas vacías en el archivo.");
  if (numericas[0].valores.some((v) => v < 0)) {
    throw new Error("La columna numérica no puede tener valores negativos.");
  }
  const categoricas = columnas.filter((c) => !c.numerica).map((c) => c.nombre);
  return { numerica: numericas[0].nombre, categoricas };
}

// Un registro por fila del archivo: la celda a la que aporta (fila, columna) y su valor.
export function aRegistros(datos, tipos) {
  const col = (nombre) => datos.columnas.find((c) => c.nombre === nombre).valores;
  const filas = col(tipos.categoricas[0]), columnas = col(tipos.categoricas[1]), valores = col(tipos.numerica);
  return valores.map((valor, i) => ({ fila: filas[i], columna: columnas[i], valor }));
}

// ---------------------------------------------------------------- tablas

// Clave única de una celda (sirve también de valor en las casillas de la interfaz).
export const clave = (fila, columna) => JSON.stringify([fila, columna]);

const ordenar = (valores) => [...new Set(valores)].sort((a, b) => a.localeCompare(b, "es"));
const redondea = (x) => Math.round(x * 100) / 100;

// Tabla de magnitud y de frecuencias a la vez: para cada celda, la suma de sus valores,
// el número de registros y la lista de aportaciones (la regla p% las necesita).
export function tablaMagnitud(registros) {
  const filas = ordenar(registros.map((r) => r.fila));
  const columnas = ordenar(registros.map((r) => r.columna));
  const celdas = new Map();
  for (const f of filas) for (const c of columnas) celdas.set(clave(f, c), { suma: 0, n: 0, aportaciones: [] });
  for (const r of registros) {
    const celda = celdas.get(clave(r.fila, r.columna));
    celda.suma += r.valor; celda.n += 1; celda.aportaciones.push(r.valor);
  }
  const valor = (f, c) => celdas.get(clave(f, c)).suma;
  const frecuencia = (f, c) => celdas.get(clave(f, c)).n;
  const totalFila = (f) => columnas.reduce((s, c) => s + valor(f, c), 0);
  const totalColumna = (c) => filas.reduce((s, f) => s + valor(f, c), 0);
  return {
    filas, columnas, valor, frecuencia, totalFila, totalColumna,
    aportaciones: (f, c) => celdas.get(clave(f, c)).aportaciones,
    total: filas.reduce((s, f) => s + totalFila(f), 0),
  };
}

// Todas las celdas interiores (sin totales), recorriendo fila a fila.
function interiores(tabla) {
  return tabla.filas.flatMap((fila) => tabla.columnas.map((columna) => ({ fila, columna })));
}

// ---------------------------------------------------------------- reglas de sensibilidad

// Regla de frecuencia mínima: sensible si tiene menos de nMin registros (y alguno: una celda
// vacía no revela a nadie). Intervalo de protección: valor ± q %.
export function reglaFrecuencia(tabla, nMin = 3, q = 10) {
  return interiores(tabla)
    .filter(({ fila, columna }) => { const n = tabla.frecuencia(fila, columna); return n > 0 && n < nMin; })
    .map(({ fila, columna }) => {
      const valor = tabla.valor(fila, columna);
      return { fila, columna, valor, regla: "frecuencia",
               inferior: redondea(valor * (1 - q / 100)), superior: redondea(valor * (1 + q / 100)) };
    });
}

// d de la regla p% para las aportaciones x de UNA celda.
export function dReglaP(x, p) {
  const orden = [...x].sort((a, b) => b - a);
  const x1 = orden[0], x2 = orden.length > 1 ? orden[1] : 0;     // con un solo registro, x2 = 0
  const suma = orden.reduce((s, v) => s + v, 0);
  return x1 * p / 100 - (suma - x1 - x2);
}

// Regla p%: sensible si d > 0. Intervalo de protección: valor ± d.
export function reglaP(tabla, p = 20) {
  return interiores(tabla)
    .filter(({ fila, columna }) => tabla.frecuencia(fila, columna) > 0)
    .map(({ fila, columna }) => ({ fila, columna, valor: tabla.valor(fila, columna),
                                   d: dReglaP(tabla.aportaciones(fila, columna), p) }))
    .filter((celda) => celda.d > 0)
    .map(({ fila, columna, valor, d }) => ({ fila, columna, valor, regla: "p%",
                                             inferior: redondea(valor - d), superior: redondea(valor + d) }));
}

// Junta las dos reglas: una fila por celda sensible, con el intervalo más ancho
// (los dos están centrados en el valor, así que el ancho contiene al estrecho).
export function intervalosProteccion(tabla, { nMin = 3, q = 10, p = 20 } = {}) {
  const porCelda = new Map();
  for (const intervalo of [...reglaFrecuencia(tabla, nMin, q), ...reglaP(tabla, p)]) {
    const k = clave(intervalo.fila, intervalo.columna);
    const previo = porCelda.get(k);
    if (!previo) { porCelda.set(k, intervalo); continue; }
    const masAncho = intervalo.superior - intervalo.inferior > previo.superior - previo.inferior ? intervalo : previo;
    porCelda.set(k, { ...masAncho, regla: "ambas" });
  }
  return [...porCelda.values()].sort((a, b) => a.fila.localeCompare(b.fila, "es") || a.columna.localeCompare(b.columna, "es"));
}

// Celdas interiores que se pueden suprimir además de las sensibles.
export function candidatasSecundarias(tabla, sensibles) {
  const sensible = new Set(sensibles.map((s) => clave(s.fila, s.columna)));
  return interiores(tabla)
    .filter(({ fila, columna }) => !sensible.has(clave(fila, columna)))
    .map(({ fila, columna }) => ({ fila, columna, clave: clave(fila, columna), etiqueta: `${fila} · ${columna}` }));
}

// ---------------------------------------------------------------- programación lineal

// Método símplex en dos fases: minimiza c·x sujeto a A·x = b y x ≥ 0.
// Usa la regla de Bland (el índice más bajo) para no entrar en ciclos: las tablas
// estadísticas dan problemas muy degenerados. Devuelve { estado, valor, x }.
export function simplexMin(c, A, b) {
  const EPS = 1e-9;
  const m = A.length, n = c.length;
  const T = A.map((fila, i) => {                      // tabla del símplex: [A | artificiales | b], con b ≥ 0
    const signo = b[i] < 0 ? -1 : 1;
    const artificiales = Array.from({ length: m }, (_, j) => (i === j ? 1 : 0));
    return [...fila.map((v) => signo * v), ...artificiales, signo * b[i]];
  });
  const base = Array.from({ length: m }, (_, i) => n + i);
  const rhs = n + m;

  const pivota = (r, s) => {
    const piv = T[r][s];
    T[r] = T[r].map((v) => v / piv);
    for (let i = 0; i < m; i++) {
      if (i !== r && Math.abs(T[i][s]) > EPS) {
        const factor = T[i][s];
        T[i] = T[i].map((v, j) => v - factor * T[r][j]);
      }
    }
    base[r] = s;
  };

  const optimiza = (coste, candidatas) => {
    for (let iter = 0; iter < 10000; iter++) {
      let entra = -1;
      for (const j of candidatas) {                    // coste reducido negativo → mejora
        let d = coste[j];
        for (let i = 0; i < m; i++) d -= coste[base[i]] * T[i][j];
        if (d < -EPS) { entra = j; break; }
      }
      if (entra < 0) return "optimo";
      let sale = -1, mejor = Infinity;
      for (let i = 0; i < m; i++) {
        if (T[i][entra] <= EPS) continue;
        const razon = T[i][rhs] / T[i][entra];
        if (razon < mejor - EPS || (Math.abs(razon - mejor) <= EPS && base[i] < base[sale])) {
          mejor = razon; sale = i;
        }
      }
      if (sale < 0) return "no acotado";
      pivota(sale, entra);
    }
    return "sin convergencia";
  };

  // Fase 1: encontrar un punto factible minimizando la suma de las artificiales
  const todas = Array.from({ length: n + m }, (_, j) => j);
  optimiza([...Array(n).fill(0), ...Array(m).fill(1)], todas);
  const residuo = base.reduce((s, j, i) => s + (j >= n ? T[i][rhs] : 0), 0);
  if (residuo > 1e-7) return { estado: "inviable" };
  for (let i = 0; i < m; i++) {                        // sacar de la base las artificiales que queden a 0
    if (base[i] < n) continue;
    const s = todas.slice(0, n).find((j) => Math.abs(T[i][j]) > EPS);
    if (s !== undefined) pivota(i, s);                 // si no hay, la ecuación sobraba: se queda a 0
  }

  // Fase 2: optimizar el objetivo real (las artificiales ya no pueden entrar)
  const estado = optimiza([...c, ...Array(m).fill(0)], todas.slice(0, n));
  const x = Array(n).fill(0);
  base.forEach((j, i) => { if (j < n) x[j] = T[i][rhs]; });
  return { estado, valor: c.reduce((s, cj, j) => s + cj * x[j], 0), x };
}

// Para cada celda suprimida, entre qué valores puede estar según lo publicado
// (los valores de las celdas visibles y todos los totales).
export function intervalosFactibilidad(tabla, suprimidas) {
  const incognitas = [...new Map(suprimidas.map((s) => [clave(s.fila, s.columna), s])).values()];
  const n = incognitas.length;
  if (n === 0) return [];
  const oculta = new Set(incognitas.map((s) => clave(s.fila, s.columna)));

  // Una ecuación por fila y columna con alguna incógnita:
  // suma de sus incógnitas = total - suma de sus celdas publicadas
  const A = [], b = [];
  for (const f of tabla.filas) {
    if (!incognitas.some((s) => s.fila === f)) continue;
    A.push(incognitas.map((s) => (s.fila === f ? 1 : 0)));
    b.push(tabla.totalFila(f) - tabla.columnas
      .filter((c) => !oculta.has(clave(f, c))).reduce((s, c) => s + tabla.valor(f, c), 0));
  }
  for (const c of tabla.columnas) {
    if (!incognitas.some((s) => s.columna === c)) continue;
    A.push(incognitas.map((s) => (s.columna === c ? 1 : 0)));
    b.push(tabla.totalColumna(c) - tabla.filas
      .filter((f) => !oculta.has(clave(f, c))).reduce((s, f) => s + tabla.valor(f, c), 0));
  }

  // Minimizar y maximizar cada incógnita (máximo de x = −mínimo de −x)
  return incognitas.map((s, i) => {
    const objetivo = Array.from({ length: n }, (_, j) => (j === i ? 1 : 0));
    const mini = simplexMin(objetivo, A, b);
    const maxi = simplexMin(objetivo.map((v) => -v), A, b);
    if (mini.estado !== "optimo" || maxi.estado !== "optimo") {
      throw new Error("El problema lineal no tiene solución: revisa que los datos sean coherentes.");
    }
    return { fila: s.fila, columna: s.columna, minimo: redondea(mini.valor), maximo: redondea(-maxi.valor) };
  });
}

// ---------------------------------------------------------------- diagnóstico

// Une protección y factibilidad: una celda está protegida si su intervalo de
// factibilidad contiene por completo a su intervalo de protección.
export function diagnostico(sensibles, factibilidad) {
  const porCelda = new Map(factibilidad.map((f) => [clave(f.fila, f.columna), f]));
  return sensibles
    .filter((s) => porCelda.has(clave(s.fila, s.columna)))
    .map((s) => {
      const { minimo, maximo } = porCelda.get(clave(s.fila, s.columna));
      return { ...s, minimo, maximo, protegida: minimo <= s.inferior && maximo >= s.superior };
    });
}

// Cifras para el resumen: protección conseguida y coste de la supresión.
export function resumen(diag, suprimidas, tabla) {
  const unicas = [...new Map(suprimidas.map((s) => [clave(s.fila, s.columna), s])).values()];
  return {
    protegidas: diag.filter((d) => d.protegida).length,
    sensibles: diag.length,
    suprimidas: unicas.length,
    valorOculto: redondea(unicas.reduce((suma, s) => suma + tabla.valor(s.fila, s.columna), 0)),
  };
}
