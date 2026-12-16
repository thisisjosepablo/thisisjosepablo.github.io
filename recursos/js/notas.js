// Lista de notas: botones de grupo (Todas, Apuntes…) y filtrado dentro de las series.
// Quarto ya crea la lista, con su buscador y sus categorías (List.js); aquí solo se añade lo que falta.
// La lista la dibuja _sistema/plantillas/notas.ejs.

function iniciar() {
  const lista = window["quarto-listings"]?.["listing-listing"];
  if (!lista) return;

  const botones = [...document.querySelectorAll(".notas-grupos button")];
  const buscador = document.querySelector(".quarto-listing-filter .search");
  const categoriaActiva = () => document.querySelector(".quarto-listing-category .category.active");
  const marcar = (grupo) => {
    for (const b of botones) b.setAttribute("aria-pressed", String(b.dataset.grupo === grupo));
  };

  // Grupo y categoría no se combinan: elegir uno quita el otro, para no acabar en listas vacías.
  // Quarto llama a lista.filter al elegir una categoría: en ese momento se vuelve a "Todas".
  const filtrar = lista.filter;
  lista.filter = (...condicion) => {
    marcar("");
    return filtrar(...condicion);
  };
  for (const boton of botones) {
    boton.addEventListener("click", () => {
      const { grupo } = boton.dataset;
      categoriaActiva()?.classList.remove("active");
      if (location.hash) history.replaceState(null, "", location.pathname + location.search);
      marcar(grupo);
      if (grupo) filtrar((entrada) => entrada.elm.dataset.grupo === grupo);
      else filtrar();
    });
  }

  // Al buscar o elegir una categoría, cada serie se abre y enseña solo las notas que coinciden
  const ajustarSeries = () => {
    const categoria = categoriaActiva()?.dataset.category || "";
    const palabras = (buscador?.value || "").toLowerCase().split(/\s+/).filter(Boolean);
    const hayFiltro = Boolean(categoria || palabras.length);

    for (const serie of document.querySelectorAll(".nota-serie details")) {
      const notas = [...serie.querySelectorAll(".serie-nota")];
      const coinciden = notas.filter((nota) => {
        const etiquetas = nota.dataset.etiquetas.split(" ");
        const texto = nota.textContent.toLowerCase();
        return (!categoria || etiquetas.includes(categoria)) && palabras.every((p) => texto.includes(p));
      });
      // Si lo que coincide es la serie (su título o resumen) y ninguna nota, se enseñan todas
      for (const nota of notas) nota.hidden = coinciden.length > 0 && !coinciden.includes(nota);

      if (hayFiltro && !serie.open) {
        serie.open = true;
        serie.dataset.abiertaPorFiltro = "";
      } else if (!hayFiltro && "abiertaPorFiltro" in serie.dataset) {
        serie.open = false;
        delete serie.dataset.abiertaPorFiltro;
      }
    }
  };
  lista.on("updated", ajustarSeries);
  ajustarSeries();   // por si se entra con una categoría ya puesta en la dirección (#category=…)
}

// Quarto crea la lista en DOMContentLoaded; el setTimeout espera a que haya terminado
document.addEventListener("DOMContentLoaded", () => setTimeout(iniciar));
