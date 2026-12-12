// codigo para el manejo de datos de usuario
document.addEventListener("DOMContentLoaded", () => {
  const SESSION_KEY = "agrimarket_sesion_activa";
  const btnLogin = document.querySelector(".btn-login");
  const contenedorSesion = document.getElementById("sesion-usuario");

  function renderizarEstadoSesion() {
    const sesion = JSON.parse(localStorage.getItem(SESSION_KEY));

    if (sesion && sesion.nombres) {
      if (btnLogin) {
        btnLogin.style.display = "none";
      }

      if (contenedorSesion) {
        contenedorSesion.style.display = "flex";
        contenedorSesion.style.alignItems = "center";
        contenedorSesion.style.gap = "8px";
        contenedorSesion.innerHTML = `
          <span class="nombre-usuario">${sesion.nombres} ${sesion.apellidos || ""}</span>
          <button type="button" class="btn-logout" id="btn-logout">Desconectarse</button>
        `;

        const btnLogout = document.getElementById("btn-logout");
        btnLogout.addEventListener("click", () => {
          localStorage.removeItem(SESSION_KEY);
          renderizarEstadoSesion();
        });
      }
    } else {
      if (btnLogin) {
        btnLogin.style.display = "";
      }
      if (contenedorSesion) {
        contenedorSesion.style.display = "none";
        contenedorSesion.innerHTML = "";
      }
    }
  }

  renderizarEstadoSesion();
});

// codigo para el manejo de datos de productos, paginacion (6 por pagina) y pestañas
document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "agrimarket_usuarios";
  const SESSION_KEY = "agrimarket_sesion_activa";
  const CART_KEY = "agrimarket_carrito";
  const PRODUCTS_KEY = "agrimarket_productos";
  const ITEMS_POR_PAGINA = 6;

  const btnLogin = document.querySelector(".btn-login");
  const contenedorSesion = document.getElementById("sesion-usuario");
  const gridProductos = document.querySelector(".grid");
  const badgeCarrito = document.querySelector(".carrito span");
  const precioTotalHeader = document.querySelector(".precio");

  const asideBusqueda = document.querySelector("aside.busqueda");
  const inputBusquedaAside = asideBusqueda?.querySelector(".txt-busqueda");
  const btnLimpiarAside = asideBusqueda?.querySelector(".x");
  const btnVolverAside = asideBusqueda?.querySelector(".btn-volver-busqueda");
  const contenedorResultadosAside = asideBusqueda?.querySelector(".busqueda-resultados");
  const btnBuscarTop = document.querySelector(".main .search");

  const botonesOrden = document.querySelectorAll(".orden span");
  const sliderPrecio = document.getElementById("slider-precio");
  const precioRangoTexto = document.getElementById("precio-rango-texto");

  let ordenActual = "nuevo";
  let precioMaximo = sliderPrecio ? Number(sliderPrecio.value) || 500000 : 500000;
  let paginaActual = 1;
  let listaFiltradaActual = [];

  const PRODUCTOS_INICIALES = [
    {
      id: 1,
      nombre: "Mojarra Fresca x libra",
      precio: 12500,
      imagen: "assets/mojarra.png",
      descripcion: "Pescado fresco del día. Disponible entero o arreglado, por kilo.",
      tags: ["fresco"]
    },
    {
      id: 2,
      nombre: "Maiz (grano)",
      precio: 3500,
      imagen: "assets/maiz.jpg",
      descripcion: "Granos de maíz dulce, ideales para arepas o mazamorra.",
      tags: ["vegetales"]
    },
    {
      id: 3,
      nombre: "Marzorca",
      precio: 2000,
      imagen: "assets/maiz2.jpg",
      descripcion: "Mazorca fresca de cosecha reciente natural del campo.",
      tags: ["fresco", "vegetales"]
    },
    {
      id: 4,
      nombre: "Paq. verduras variadas",
      precio: 15000,
      imagen: "assets/surtidovegetales.webp",
      descripcion: "Variedad de vegetales frescos del campo a tu cocina.",
      tags: ["fresco", "vegetales"]
    },
    {
      id: 5,
      nombre: "Tomates x Libra",
      precio: 2800,
      imagen: "assets/tomates.jpg",
      descripcion: "Tomate fresco, rojo y firme, perfecto para tus guisos y ensaladas.",
      tags: ["fresco", "vegetales"]
    },
    {
      id: 6,
      nombre: "Cebolla larga x libra",
      precio: 4000,
      imagen: "assets/cebolla larga.webp",
      descripcion: "Cebolla larga fresca cosechada en la región.",
      tags: ["fresco", "vegetales"]
    }
  ];

  function normalizarProducto(raw = {}) {
    const tagsNormalizados = Array.isArray(raw.tags)
      ? raw.tags.map((t) => String(t).trim()).filter(Boolean)
      : typeof raw.tags === "string"
        ? raw.tags.split(",").map((t) => t.trim()).filter(Boolean)
        : [];

    const imagenLimpia = String(raw.imagen ?? raw.imagen_url ?? "").replace(/\\/g, "/").trim();

    return {
      id: raw.id ?? raw.id_producto ?? Date.now(),
      nombre: String(raw.nombre ?? raw.titulo ?? "Producto").trim(),
      precio: Number(raw.precio ?? raw.precio_cop ?? 0),
      imagen: imagenLimpia || "assets/logo.png",
      descripcion: String(raw.descripcion ?? "").trim(),
      tags: tagsNormalizados
    };
  }

  function obtenerProductosGuardados() {
    try {
      const raw = localStorage.getItem(PRODUCTS_KEY);
      if (raw === null) {
        const inicialesNormalizados = PRODUCTOS_INICIALES.map(normalizarProducto);
        localStorage.setItem(PRODUCTS_KEY, JSON.stringify(inicialesNormalizados));
        return inicialesNormalizados;
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(normalizarProducto) : [];
    } catch {
      return PRODUCTOS_INICIALES.map(normalizarProducto);
    }
  }

  let catalogoActual = obtenerProductosGuardados();

  function formatearCOP(valor) {
    return Number(valor || 0).toLocaleString("es-CO");
  }

  function normalizarTexto(texto) {
    return String(texto || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  function obtenerSesion() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY));
    } catch {
      return null;
    }
  }

  function estaConectado() {
    const sesion = obtenerSesion();
    return Boolean(sesion && sesion.nombres);
  }

  function obtenerCarrito() {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch {
      return [];
    }
  }

  function guardarCarrito(carrito) {
    localStorage.setItem(CART_KEY, JSON.stringify(carrito));

    const sesion = obtenerSesion();
    if (sesion && sesion.email) {
      const usuarios = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
      const idx = usuarios.findIndex((u) => u.email === sesion.email);
      if (idx >= 0) {
        usuarios[idx].carrito = carrito;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(usuarios));
      }
    }
  }

  function obtenerCantidadProducto(productoId) {
    const item = obtenerCarrito().find((p) => String(p.id) === String(productoId));
    return item ? Number(item.cantidad) || 0 : 0;
  }

  function actualizarResumenHeader() {
    const carrito = obtenerCarrito();
    const cantidadProductos = carrito.length;
    const totalCOP = carrito.reduce((acc, item) => acc + Number(item.precio) * Number(item.cantidad), 0);

    if (badgeCarrito) {
      badgeCarrito.textContent = cantidadProductos;
    }

    if (precioTotalHeader) {
      precioTotalHeader.innerHTML = `<sup>$</sup>${formatearCOP(totalCOP)}<small>/ cop</small>`;
    }
  }

  function cambiarCantidadProducto(producto, delta) {
    if (delta > 0 && !estaConectado()) {
      alert("Inicia sesión para agregar productos al carrito.");
      return;
    }

    const carrito = obtenerCarrito();
    const indice = carrito.findIndex((item) => String(item.id) === String(producto.id));
    const cantidadActual = indice >= 0 ? Number(carrito[indice].cantidad) || 0 : 0;
    const nuevaCantidad = Math.max(0, cantidadActual + delta);

    if (nuevaCantidad === 0) {
      if (indice >= 0) {
        carrito.splice(indice, 1);
      }
    } else if (indice >= 0) {
      carrito[indice].cantidad = nuevaCantidad;
    } else {
      carrito.push({
        id: producto.id,
        nombre: producto.nombre,
        precio: producto.precio,
        imagen: producto.imagen,
        descripcion: producto.descripcion,
        cantidad: nuevaCantidad
      });
    }

    guardarCarrito(carrito);
    actualizarResumenHeader();
    refrescarControlesTarjeta(producto.id, nuevaCantidad);
  }

  function refrescarControlesTarjeta(productoId, cantidad) {
    const card = gridProductos?.querySelector(`.card[data-id="${productoId}"]`);
    if (!card) return;

    const spanCant = card.querySelector(".card-cant-valor");
    const btnRestar = card.querySelector(".btn-cant-menos");
    const btnSumar = card.querySelector(".btn-cant-mas");

    if (spanCant) {
      spanCant.textContent = cantidad;
    }
    if (btnRestar) {
      btnRestar.disabled = cantidad <= 0;
    }
    if (btnSumar) {
      btnSumar.disabled = !estaConectado();
    }
  }

  function obtenerFiltrosActivos() {
    const checkboxes = document.querySelectorAll(".filtro-check:checked");
    return Array.from(checkboxes).map((chk) => chk.value);
  }

  function filtrarProductos(termino) {
    const query = normalizarTexto(termino);
    const filtrosActivos = obtenerFiltrosActivos();

    return catalogoActual.filter((producto) => {
      const coincideTexto =
        !query ||
        normalizarTexto(producto.nombre).includes(query) ||
        normalizarTexto(producto.descripcion).includes(query);

      const coincideTags =
        filtrosActivos.length === 0 ||
        filtrosActivos.some((filtro) => producto.tags.includes(filtro));

      const coincidePrecio = producto.precio <= precioMaximo;

      return coincideTexto && coincideTags && coincidePrecio;
    });
  }

  function aplicarOrdenamiento(lista) {
    const listaCopia = [...lista];

    if (ordenActual === "mayor") {
      return listaCopia.sort((a, b) => b.precio - a.precio);
    } else if (ordenActual === "menor") {
      return listaCopia.sort((a, b) => a.precio - b.precio);
    } else if (ordenActual === "calificacion") {
      return listaCopia.sort((a, b) => Number(b.id) - Number(a.id));
    }

    return listaCopia;
  }

  function obtenerContenedorPaginacion() {
    let nav = document.querySelector(".paginacion, .pagination");
    if (!nav && gridProductos && gridProductos.parentElement) {
      nav = document.createElement("nav");
      nav.className = "paginacion";
      nav.setAttribute("aria-label", "Paginación de productos");
      gridProductos.insertAdjacentElement("afterend", nav);
    }
    return nav;
  }

  function renderizarPaginacion(totalItems) {
    const nav = obtenerContenedorPaginacion();
    if (!nav) return;

    const totalPaginas = Math.max(1, Math.ceil(totalItems / ITEMS_POR_PAGINA));
    if (paginaActual > totalPaginas) {
      paginaActual = totalPaginas;
    }

    nav.innerHTML = "";

    const btnPrev = document.createElement("button");
    btnPrev.type = "button";
    btnPrev.textContent = "← Previous";
    btnPrev.disabled = paginaActual <= 1;
    btnPrev.addEventListener("click", () => {
      if (paginaActual > 1) {
        paginaActual--;
        renderizarProductos(listaFiltradaActual, false);
      }
    });
    nav.appendChild(btnPrev);

    const paginasVisibles = new Set([
      1,
      totalPaginas,
      paginaActual - 1,
      paginaActual,
      paginaActual + 1
    ]);

    const ordenadas = Array.from(paginasVisibles)
      .filter((p) => p >= 1 && p <= totalPaginas)
      .sort((a, b) => a - b);

    let previa = 0;
    ordenadas.forEach((num) => {
      if (num - previa > 1) {
        const puntos = document.createElement("span");
        puntos.className = "puntos";
        puntos.textContent = "...";
        nav.appendChild(puntos);
      }

      const btnNum = document.createElement("button");
      btnNum.type = "button";
      btnNum.textContent = String(num);
      if (num === paginaActual) {
        btnNum.classList.add("activa", "on");
        btnNum.setAttribute("aria-current", "page");
      }

      btnNum.addEventListener("click", () => {
        paginaActual = num;
        renderizarProductos(listaFiltradaActual, false);
        gridProductos?.scrollIntoView({ behavior: "smooth", block: "start" });
      });

      nav.appendChild(btnNum);
      previa = num;
    });

    const btnNext = document.createElement("button");
    btnNext.type = "button";
    btnNext.textContent = "Next →";
    btnNext.disabled = paginaActual >= totalPaginas;
    btnNext.addEventListener("click", () => {
      if (paginaActual < totalPaginas) {
        paginaActual++;
        renderizarProductos(listaFiltradaActual, false);
      }
    });
    nav.appendChild(btnNext);
  }

  function renderizarResultadosAside(termino = "") {
    if (!contenedorResultadosAside) return;

    let coincidencias = filtrarProductos(termino);
    coincidencias = aplicarOrdenamiento(coincidencias);

    contenedorResultadosAside.innerHTML = "";

    if (coincidencias.length === 0) {
      contenedorResultadosAside.innerHTML = `
        <div class="item busqueda-vacia">
          <div>
            <b>Sin resultados</b>
            <p>No se encontraron productos con "${termino}".</p>
          </div>
        </div>
      `;
      return;
    }

    coincidencias.forEach((producto) => {
      const inicial = (producto.nombre || "A").charAt(0).toUpperCase();
      const item = document.createElement("div");
      item.className = "item";
      item.dataset.id = producto.id;
      item.style.cursor = "pointer";

      item.innerHTML = `
        <div class="av">${inicial}</div>
        <div>
          <b>${producto.nombre}</b>
          <p>${producto.descripcion || "Producto fresco de Agrimarket"} — <strong>$${formatearCOP(producto.precio)}</strong></p>
        </div>
      `;

      item.addEventListener("click", () => {
        const indiceEnLista = listaFiltradaActual.findIndex((p) => String(p.id) === String(producto.id));
        if (indiceEnLista >= 0) {
          paginaActual = Math.floor(indiceEnLista / ITEMS_POR_PAGINA) + 1;
          renderizarProductos(listaFiltradaActual, false);
        }

        setTimeout(() => {
          const cardDestino = gridProductos?.querySelector(`.card[data-id="${producto.id}"]`);
          if (cardDestino) {
            cardDestino.scrollIntoView({ behavior: "smooth", block: "center" });
            cardDestino.classList.add("card-destacada");
            setTimeout(() => cardDestino.classList.remove("card-destacada"), 1400);
          }
        }, 50);
      });

      contenedorResultadosAside.appendChild(item);
    });
  }

  function renderizarProductos(listaProductos, actualizarCatalogo = false) {
    if (!gridProductos) return;

    let normalizados = listaProductos.map(normalizarProducto);

    if (actualizarCatalogo) {
      catalogoActual = normalizados;
    }

    normalizados = aplicarOrdenamiento(normalizados);
    listaFiltradaActual = normalizados;

    const totalItems = normalizados.length;
    const totalPaginas = Math.max(1, Math.ceil(totalItems / ITEMS_POR_PAGINA));
    if (paginaActual > totalPaginas) {
      paginaActual = totalPaginas;
    }

    const inicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
    const paginaItems = normalizados.slice(inicio, inicio + ITEMS_POR_PAGINA);

    renderizarPaginacion(totalItems);

    const conectado = estaConectado();
    gridProductos.innerHTML = "";

    if (paginaItems.length === 0) {
      gridProductos.innerHTML = `<p style="grid-column: 1/-1; text-align: center; padding: 2rem;">No hay productos que coincidan con los filtros.</p>`;
      return;
    }

    paginaItems.forEach((producto) => {
      const cantidadInicial = obtenerCantidadProducto(producto.id);
      const card = document.createElement("article");
      card.className = "card";
      card.dataset.id = producto.id;

      card.innerHTML = `
        <div class="img"><img src="${producto.imagen}" alt="${producto.nombre}" onerror="this.onerror=null;this.src='assets/logo.png';"></div>
        <p>${producto.nombre}</p>
        <b>$${formatearCOP(producto.precio)}</b>
        <div class="card-controles">
          <button type="button" class="btn-cant btn-cant-menos" aria-label="Restar cantidad" ${cantidadInicial <= 0 ? "disabled" : ""}>-</button>
          <span class="card-cant-valor">${cantidadInicial}</span>
          <button type="button" class="btn-cant btn-cant-mas" aria-label="Sumar cantidad" ${!conectado ? "disabled" : ""}>+</button>
        </div>
      `;

      card.querySelector(".btn-cant-menos").addEventListener("click", () => cambiarCantidadProducto(producto, -1));
      card.querySelector(".btn-cant-mas").addEventListener("click", () => cambiarCantidadProducto(producto, 1));

      gridProductos.appendChild(card);
    });
  }

  function sincronizarCatalogoDesdeAdmin() {
    const anteriores = catalogoActual.length;
    catalogoActual = obtenerProductosGuardados();

    // Si se añadieron productos nuevos y estabas en la última página, ajusta para ver los añadidos
    const nuevoTotalPaginas = Math.max(1, Math.ceil(catalogoActual.length / ITEMS_POR_PAGINA));
    if (catalogoActual.length > anteriores) {
      paginaActual = nuevoTotalPaginas;
    }

    renderizarProductos(filtrarProductos(inputBusquedaAside?.value || ""), false);
    renderizarResultadosAside(inputBusquedaAside?.value || "");
  }

  function cerrarSesion() {
    guardarCarrito(obtenerCarrito());
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(CART_KEY);

    renderizarEstadoSesion();
    renderizarProductos(filtrarProductos(inputBusquedaAside?.value || ""), false);
    actualizarResumenHeader();
  }

  function renderizarEstadoSesion() {
    const sesion = obtenerSesion();

    if (sesion && sesion.nombres) {
      if (btnLogin) btnLogin.style.display = "none";

      if (contenedorSesion) {
        contenedorSesion.style.display = "flex";
        contenedorSesion.style.alignItems = "center";
        contenedorSesion.style.gap = "8px";
        contenedorSesion.innerHTML = `
          <span class="nombre-usuario">${sesion.nombres} ${sesion.apellidos || ""}</span>
          <button type="button" class="btn-logout" id="btn-logout">Desconectarse</button>
        `;

        document.getElementById("btn-logout").addEventListener("click", cerrarSesion);
      }
    } else {
      if (btnLogin) btnLogin.style.display = "";
      if (contenedorSesion) {
        contenedorSesion.style.display = "none";
        contenedorSesion.innerHTML = "";
      }
    }
  }

  // Botón inferior para abrir en nueva pestaña (y desconectar si va a admin)
  document.querySelectorAll("[data-nueva-pestana], #btn-ir-nueva-pestana").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const destino = btn.dataset.nuevaPestana || btn.getAttribute("href") || "admin.html";
      if (!destino) return;
      e.preventDefault();

      if (destino.toLowerCase().includes("admin")) {
        localStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(CART_KEY);
        renderizarEstadoSesion();
      }

      window.open(destino, "_blank", "noopener,noreferrer");
    });
  });

  // Enlaces directos a admin: desconecta automáticamente
  document.querySelectorAll('[data-ir-admin], a[href*="admin"]').forEach((enlace) => {
    if (enlace.hasAttribute("data-nueva-pestana")) return;
    enlace.addEventListener("click", (e) => {
      const href = enlace.getAttribute("href");
      if (href) {
        e.preventDefault();
        localStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(CART_KEY);
        renderizarEstadoSesion();
        window.location.href = href;
      }
    });
  });

  if (inputBusquedaAside) {
    inputBusquedaAside.addEventListener("input", (e) => {
      paginaActual = 1;
      const texto = e.target.value;
      renderizarResultadosAside(texto);
      renderizarProductos(filtrarProductos(texto), false);
    });
  }

  document.querySelectorAll(".filtro-check").forEach((chk) => {
    chk.addEventListener("change", () => {
      paginaActual = 1;
      const chipAsociado = document.querySelector(`.chip[data-filtro="${chk.value}"]`);
      if (chipAsociado) {
        chipAsociado.classList.toggle("activo", chk.checked);
      }
      renderizarProductos(filtrarProductos(inputBusquedaAside?.value || ""), false);
    });
  });

  document.querySelectorAll(".chip[data-filtro]").forEach((chip) => {
    chip.addEventListener("click", () => {
      paginaActual = 1;
      const filtro = chip.dataset.filtro;
      const checkboxAsociado = document.querySelector(`.filtro-check[value="${filtro}"]`);
      if (checkboxAsociado) {
        checkboxAsociado.checked = !checkboxAsociado.checked;
        chip.classList.toggle("activo", checkboxAsociado.checked);
        renderizarProductos(filtrarProductos(inputBusquedaAside?.value || ""), false);
      }
    });
  });

  botonesOrden.forEach((btn) => {
    btn.addEventListener("click", () => {
      paginaActual = 1;
      botonesOrden.forEach((b) => b.classList.remove("on"));
      btn.classList.add("on");
      ordenActual = btn.dataset.orden;
      renderizarProductos(filtrarProductos(inputBusquedaAside?.value || ""), false);
      renderizarResultadosAside(inputBusquedaAside?.value || "");
    });
  });

  if (sliderPrecio) {
    sliderPrecio.addEventListener("input", (e) => {
      paginaActual = 1;
      precioMaximo = Number(e.target.value);
      if (precioRangoTexto) {
        precioRangoTexto.textContent = `$0 - $${formatearCOP(precioMaximo)}`;
      }
      renderizarProductos(filtrarProductos(inputBusquedaAside?.value || ""), false);
      renderizarResultadosAside(inputBusquedaAside?.value || "");
    });
  }

  function limpiarBusqueda() {
    paginaActual = 1;
    if (inputBusquedaAside) {
      inputBusquedaAside.value = "";
      inputBusquedaAside.focus();
    }
    renderizarResultadosAside("");
    renderizarProductos(catalogoActual, false);
  }

  btnLimpiarAside?.addEventListener("click", limpiarBusqueda);
  btnVolverAside?.addEventListener("click", limpiarBusqueda);

  btnBuscarTop?.addEventListener("click", () => {
    inputBusquedaAside?.focus();
  });

  window.addEventListener("storage", (e) => {
    if (e.key === PRODUCTS_KEY) {
      sincronizarCatalogoDesdeAdmin();
    }
    if (e.key === SESSION_KEY || e.key === CART_KEY) {
      renderizarEstadoSesion();
      renderizarProductos(filtrarProductos(inputBusquedaAside?.value || ""), false);
      actualizarResumenHeader();
    }
  });

  window.addEventListener("focus", () => {
    sincronizarCatalogoDesdeAdmin();
    renderizarEstadoSesion();
    actualizarResumenHeader();
  });

  renderizarEstadoSesion();
  renderizarProductos(catalogoActual, true);
  renderizarResultadosAside("");
  actualizarResumenHeader();
});

// modal trigger
(() => {
  const STORAGE_KEY = "agrimarket_usuarios";
  const SESSION_KEY = "agrimarket_sesion_activa";

  function obtenerSesion() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY));
    } catch {
      return null;
    }
  }

  function obtenerUsuarios() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function guardarUsuarios(usuarios) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(usuarios));
  }

  function obtenerDatosCompletosUsuario() {
    const sesion = obtenerSesion();
    if (!sesion) return null;

    const usuarios = obtenerUsuarios();
    const registro = usuarios.find(
      (u) =>
        (sesion.id && String(u.id) === String(sesion.id)) ||
        (sesion.email && String(u.email).toLowerCase() === String(sesion.email).toLowerCase())
    );

    const base = registro || sesion;
    return {
      id: base.id ?? sesion.id ?? Date.now(),
      nombres: base.nombres ?? "",
      apellidos: base.apellidos ?? "",
      telefono: base.telefono ?? "",
      email: base.email ?? "",
      tipoDocumento: base.tipoDocumento ?? "",
      numeroDocumento: base.numeroDocumento ?? "",
      direccion: base.direccion ?? "",
      carrito: Array.isArray(registro?.carrito) ? registro.carrito : []
    };
  }

  function actualizarNombreEnHeader(sesionActualizada) {
    const spanNombre = document.querySelector(".sesion-usuario .nombre-usuario");
    if (spanNombre && sesionActualizada?.nombres) {
      spanNombre.textContent = `${sesionActualizada.nombres} ${sesionActualizada.apellidos || ""}`.trim();
    }
  }

  function guardarDatosUsuario(datosEditados) {
    const sesionAnterior = obtenerSesion() || {};
    const usuarios = obtenerUsuarios();

    const idx = usuarios.findIndex(
      (u) =>
        (sesionAnterior.id && String(u.id) === String(sesionAnterior.id)) ||
        (sesionAnterior.email && String(u.email).toLowerCase() === String(sesionAnterior.email).toLowerCase())
    );

    const emailLimpio = datosEditados.email.trim().toLowerCase();

    const correoEnUsoPorOtro = usuarios.some(
      (u, i) =>
        i !== idx &&
        String(u.email || "").toLowerCase() === emailLimpio
    );

    if (correoEnUsoPorOtro) {
      return { ok: false, mensaje: "Ese correo electrónico ya está registrado en otra cuenta." };
    }

    if (idx >= 0) {
      usuarios[idx] = {
        ...usuarios[idx],
        nombres: datosEditados.nombres.trim(),
        apellidos: datosEditados.apellidos.trim(),
        telefono: datosEditados.telefono.trim(),
        email: emailLimpio,
        tipoDocumento: datosEditados.tipoDocumento,
        numeroDocumento: datosEditados.numeroDocumento.trim(),
        direccion: datosEditados.direccion.trim()
      };
    } else {
      usuarios.push({
        id: sesionAnterior.id ?? Date.now(),
        nombres: datosEditados.nombres.trim(),
        apellidos: datosEditados.apellidos.trim(),
        telefono: datosEditados.telefono.trim(),
        email: emailLimpio,
        password: sesionAnterior.password ?? "",
        tipoDocumento: datosEditados.tipoDocumento,
        numeroDocumento: datosEditados.numeroDocumento.trim(),
        direccion: datosEditados.direccion.trim(),
        carrito: []
      });
    }

    guardarUsuarios(usuarios);

    const nuevaSesion = {
      ...sesionAnterior,
      id: idx >= 0 ? usuarios[idx].id : sesionAnterior.id,
      nombres: datosEditados.nombres.trim(),
      apellidos: datosEditados.apellidos.trim(),
      telefono: datosEditados.telefono.trim(),
      email: emailLimpio,
      tipoDocumento: datosEditados.tipoDocumento,
      numeroDocumento: datosEditados.numeroDocumento.trim(),
      direccion: datosEditados.direccion.trim()
    };

    localStorage.setItem(SESSION_KEY, JSON.stringify(nuevaSesion));
    actualizarNombreEnHeader(nuevaSesion);

    return { ok: true, mensaje: "Información del perfil guardada correctamente." };
  }

  function crearModalPerfil() {
    let overlay = document.getElementById("perfil-modal-overlay");
    if (overlay) return overlay;

    overlay = document.createElement("div");
    overlay.id = "perfil-modal-overlay";
    overlay.className = "perfil-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Perfil de usuario");
    overlay.style.display = "none";

    overlay.innerHTML = `
      <div class="perfil-modal">
        <button type="button" class="perfil-modal-close" id="perfil-cerrar" aria-label="Cerrar perfil">X</button>
        <img src="assets/logo.png" alt="Logo AgriMarket" class="perfil-logo" style="width:48px;height:48px;border-radius:50%;">
        <p class="perfil-subtitulo">Cuenta Agrimarket</p>
        <h2 class="perfil-titulo">Mi Perfil</h2>

        <form id="perfil-form" class="perfil-form" novalidate>
          <div class="perfil-grid">
            <div class="perfil-campo">
              <label for="perfil-nombres">Nombre(s) <span class="req">*</span></label>
              <input type="text" id="perfil-nombres" name="nombres" required>
            </div>

            <div class="perfil-campo">
              <label for="perfil-apellidos">Apellido(s) <span class="req">*</span></label>
              <input type="text" id="perfil-apellidos" name="apellidos" required>
            </div>

            <div class="perfil-campo">
              <label for="perfil-telefono">Número de celular</label>
              <input type="text" id="perfil-telefono" name="telefono">
            </div>

            <div class="perfil-campo">
              <label for="perfil-email">Correo electrónico <span class="req">*</span></label>
              <input type="email" id="perfil-email" name="email" required>
            </div>

            <div class="perfil-campo">
              <label for="perfil-tipo-doc">Tipo de documento <span class="req">*</span></label>
              <select id="perfil-tipo-doc" name="tipoDocumento" required>
                <option value="">Selecciona un documento válido</option>
                <option value="cc">Cédula de Ciudadanía</option>
                <option value="ce">Cédula de Extranjería</option>
                <option value="nit">NIT</option>
              </select>
            </div>

            <div class="perfil-campo">
              <label for="perfil-num-doc">Número de documento <span class="req">*</span></label>
              <input type="text" id="perfil-num-doc" name="numeroDocumento" required>
            </div>

            <div class="perfil-campo perfil-campo-full">
              <label for="perfil-direccion">Dirección de residencia</label>
              <input type="text" id="perfil-direccion" name="direccion">
            </div>
          </div>

          <p class="perfil-estado" id="perfil-estado" aria-live="polite"></p>

          <div class="perfil-acciones">
            <button type="button" class="perfil-btn-cancelar" id="perfil-cancelar">Cancelar</button>
            <button type="submit" class="perfil-btn-guardar">Guardar cambios</button>
          </div>
        </form>

        <div id="perfil-sin-sesion" class="perfil-sin-sesion" style="display: none;">
          <p>No has iniciado sesión. Ingresa a tu cuenta para ver y editar tu información.</p>
          <a href="login.html" class="perfil-btn-login">Iniciar Sesión</a>
        </div>
      </div>
    `;

    const destino = document.querySelector(".page") || document.body;
    destino.appendChild(overlay);

    const form = overlay.querySelector("#perfil-form");
    const sinSesionBox = overlay.querySelector("#perfil-sin-sesion");
    const estadoMsg = overlay.querySelector("#perfil-estado");
    const btnCerrar = overlay.querySelector("#perfil-cerrar");
    const btnCancelar = overlay.querySelector("#perfil-cancelar");

    function cerrarModal() {
      overlay.style.display = "none";
      if (estadoMsg) {
        estadoMsg.textContent = "";
        estadoMsg.className = "perfil-estado";
      }
    }

    btnCerrar.addEventListener("click", cerrarModal);
    btnCancelar.addEventListener("click", cerrarModal);

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) {
        cerrarModal();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && overlay.style.display === "flex") {
        cerrarModal();
      }
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();

      const datos = {
        nombres: overlay.querySelector("#perfil-nombres").value,
        apellidos: overlay.querySelector("#perfil-apellidos").value,
        telefono: overlay.querySelector("#perfil-telefono").value,
        email: overlay.querySelector("#perfil-email").value,
        tipoDocumento: overlay.querySelector("#perfil-tipo-doc").value,
        numeroDocumento: overlay.querySelector("#perfil-num-doc").value,
        direccion: overlay.querySelector("#perfil-direccion").value
      };

      if (!datos.nombres.trim() || !datos.apellidos.trim() || !datos.email.trim() || !datos.tipoDocumento || !datos.numeroDocumento.trim()) {
        estadoMsg.textContent = "Completa todos los campos obligatorios (*).";
        estadoMsg.className = "perfil-estado error";
        return;
      }

      const resultado = guardarDatosUsuario(datos);
      if (!resultado.ok) {
        estadoMsg.textContent = resultado.mensaje;
        estadoMsg.className = "perfil-estado error";
        return;
      }

      estadoMsg.textContent = resultado.mensaje;
      estadoMsg.className = "perfil-estado ok";
      setTimeout(cerrarModal, 700);
    });

    return overlay;
  }

  function abrirModalPerfil() {
    const overlay = crearModalPerfil();
    const form = overlay.querySelector("#perfil-form");
    const sinSesionBox = overlay.querySelector("#perfil-sin-sesion");
    const estadoMsg = overlay.querySelector("#perfil-estado");

    if (estadoMsg) {
      estadoMsg.textContent = "";
      estadoMsg.className = "perfil-estado";
    }

    const datosUsuario = obtenerDatosCompletosUsuario();

    if (!datosUsuario) {
      form.style.display = "none";
      sinSesionBox.style.display = "flex";
    } else {
      form.style.display = "block";
      sinSesionBox.style.display = "none";

      overlay.querySelector("#perfil-nombres").value = datosUsuario.nombres;
      overlay.querySelector("#perfil-apellidos").value = datosUsuario.apellidos;
      overlay.querySelector("#perfil-telefono").value = datosUsuario.telefono;
      overlay.querySelector("#perfil-email").value = datosUsuario.email;
      overlay.querySelector("#perfil-tipo-doc").value = datosUsuario.tipoDocumento;
      overlay.querySelector("#perfil-num-doc").value = datosUsuario.numeroDocumento;
      overlay.querySelector("#perfil-direccion").value = datosUsuario.direccion;
    }

    overlay.style.display = "flex";
  }

  function initAvatarTrigger() {
    const avatares = document.querySelectorAll(".avatar");
    avatares.forEach((avatar) => {
      if (avatar.dataset.perfilBound === "true") return;
      avatar.dataset.perfilBound = "true";
      avatar.style.cursor = "pointer";
      avatar.setAttribute("title", "Ver o editar perfil");
      avatar.setAttribute("role", "button");
      avatar.setAttribute("tabindex", "0");

      avatar.addEventListener("click", abrirModalPerfil);
      avatar.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          abrirModalPerfil();
        }
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAvatarTrigger);
  } else {
    initAvatarTrigger();
  }

  window.AgriMarketPerfilModal = {
    abrir: abrirModalPerfil,
    refrescarTriggers: initAvatarTrigger
  };
})();
document.getElementById('ir-admin').addEventListener('click', function (e) {
  e.preventDefault();
  e.stopPropagation();

  const CODIGO_ADMIN = 'admin123'; 

  const confirmar = confirm('⚠️ Estas entrando al panel de administrador.\n\n¿Deseas continuar?');
  if (!confirmar) return;

  const codigo = prompt('🔑 Ingresa el código único de administrador:');
  if (codigo === null) return; 

  if (codigo === CODIGO_ADMIN) {
    localStorage.removeItem('usuario');
    window.location.href = 'admin.html';
  } else {
    alert('❌ Código incorrecto. No se te permitirá el acceso.');
  }
});