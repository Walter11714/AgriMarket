(function (global) {
  "use strict";

  const { Util } = global.AgriMarket;
  const esc = Util.escaparHTML;
  const IMAGEN_FALLBACK = "assets/logo.png";

  const srcDe = (p, o) => esc(p.imagen || o.imagenFallback || IMAGEN_FALLBACK);

  // Enlaza un botón (por selector) con un callback que recibe el producto
  function enlazar(el, selector, callback, producto) {
    const nodo = el.querySelector(selector);
    if (nodo && typeof callback === "function") {
      nodo.addEventListener("click", () => callback(producto));
    }
  }

  const VARIANTES = {
    /* ---------- Tienda: tarjeta del catálogo ---------- */
    tarjeta: {
      tag: "article",
      clase: "card",
      html: (p, o) => {
        const cantidad = Number(o.cantidad) || 0;
        return `
          <div class="img"><img src="${srcDe(p, o)}" alt="${esc(p.nombre)}"></div>
          <p>${esc(p.nombre)}</p>
          <b>$${Util.formatearCOP(p.precio)}</b>
          <div class="card-controles">
            <button type="button" class="btn-cant btn-cant-menos" aria-label="Restar cantidad" ${cantidad <= 0 ? "disabled" : ""}>-</button>
            <span class="card-cant-valor">${cantidad}</span>
            <button type="button" class="btn-cant btn-cant-mas" aria-label="Sumar cantidad" ${!o.conectado ? "disabled" : ""}>+</button>
          </div>`;
      },
      eventos: (el, p, o) => {
        enlazar(el, ".btn-cant-menos", o.onRestar, p);
        enlazar(el, ".btn-cant-mas", o.onSumar, p);
      }
    },

    /* ---------- Carrito: línea del pedido ---------- */
    carrito: {
      tag: "article",
      clase: "carrito-item",
      html: (p, o) => {
        const cantidad = Number(o.cantidad ?? p.cantidad) || 0;
        const subtotal = (Number(p.precio) || 0) * cantidad;
        return `
          <div class="item-img"><img src="${srcDe(p, o)}" alt="${esc(p.nombre)}"></div>
          <div class="item-info">
            <h3>${esc(p.nombre)}</h3>
            <p>${esc(p.descripcion || "Producto fresco de Agrimarket")}</p>
            <span class="cantidad-label"><strong>Cant.</strong> ${cantidad}</span>
            <div class="item-precio">$${Util.formatearCOP(subtotal)} <small>cop</small></div>
          </div>
          <div class="item-acciones">
            <button type="button" class="btn-icono btn-borrar" title="Eliminar producto" aria-label="Eliminar producto">🗑</button>
            <button type="button" class="btn-icono btn-sumar" title="Sumar unidad" aria-label="Sumar unidad" ${!o.conectado ? "disabled" : ""}>+</button>
            <button type="button" class="btn-icono btn-restar" title="Restar unidad" aria-label="Restar unidad">-</button>
          </div>`;
      },
      eventos: (el, p, o) => {
        enlazar(el, ".btn-borrar", o.onEliminar, p);
        enlazar(el, ".btn-sumar", o.onSumar, p);
        enlazar(el, ".btn-restar", o.onRestar, p);
      }
    },

    /* ---------- Admin: fila de la tabla ---------- */
    fila: {
      tag: "tr",
      clase: "",
      html: (p, o) => {
        const tags = (p.tags || []).map((t) => `<span class="tag-badge">${esc(t)}</span>`).join("");
        return `
          <td>${esc(p.id)}</td>
          <td><img class="prod-thumb" src="${srcDe(p, o)}" alt="${esc(p.nombre)}"></td>
          <td>${esc(p.nombre)}</td>
          <td>${esc(p.precio)}</td>
          <td>${esc(p.descripcion)}</td>
          <td>${tags}</td>
          <td>
            <button class="mini btn-editar" type="button">Editar</button>
            <button class="mini btn-eliminar" type="button">Eliminar</button>
          </td>`;
      },
      eventos: (el, p, o) => {
        enlazar(el, ".btn-editar", o.onEditar, p);
        enlazar(el, ".btn-eliminar", o.onEliminar, p);
      }
    },

    /* ---------- Tienda: resultado del buscador lateral ---------- */
    resultado: {
      tag: "div",
      clase: "item",
      html: (p) => `
          <div class="av">${esc((p.nombre || "A").charAt(0).toUpperCase())}</div>
          <div>
            <b>${esc(p.nombre)}</b>
            <p>${esc(p.descripcion || "Producto fresco de Agrimarket")} — <strong>$${Util.formatearCOP(p.precio)}</strong></p>
          </div>`,
      eventos: (el, p, o) => {
        el.style.cursor = "pointer";
        el.addEventListener("click", () => {
          if (typeof o.onSeleccionar === "function") o.onSeleccionar(p);
        });
      }
    }
  };

  /** Crea el elemento DOM de un producto según la variante pedida. */
  function crear(producto, opciones = {}) {
    const variante = VARIANTES[opciones.variante || "tarjeta"];
    if (!variante) throw new Error(`Variante de producto desconocida: ${opciones.variante}`);

    const el = document.createElement(variante.tag);
    if (variante.clase) el.className = variante.clase;
    el.dataset.id = producto.id;
    el.innerHTML = variante.html(producto, opciones);

    // Si una imagen falla (URL rota, archivo faltante) se cambia por la de respaldo
    el.querySelectorAll("img").forEach((img) => {
      img.addEventListener("error", () => {
        if (img.dataset.fallback) return;
        img.dataset.fallback = "1";
        img.src = opciones.imagenFallback || IMAGEN_FALLBACK;
      });
    });

    variante.eventos(el, producto, opciones);
    return el;
  }

  /** Actualiza solo los controles de una tarjeta (sin volver a dibujarla). */
  function actualizarControles(tarjeta, cantidad, conectado) {
    if (!tarjeta) return;
    const valor = tarjeta.querySelector(".card-cant-valor");
    const menos = tarjeta.querySelector(".btn-cant-menos");
    const mas = tarjeta.querySelector(".btn-cant-mas");
    if (valor) valor.textContent = cantidad;
    if (menos) menos.disabled = cantidad <= 0;
    if (mas) mas.disabled = !conectado;
  }

  global.AgriMarket.ComponenteProducto = { crear, actualizarControles };
})(window);
