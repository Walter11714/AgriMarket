//codigo para el manejo de datos de usuario
document.addEventListener("DOMContentLoaded", () => {
  const SESSION_KEY = "agrimarket_sesion_activa";
  const btnLogin = document.querySelector(".btn-login");
  const contenedorSesion = document.getElementById("sesion-usuario");

  function renderizarEstadoSesion() {
    const sesion = JSON.parse(localStorage.getItem(SESSION_KEY));

    if (sesion && sesion.nombres) {
      // Oculta el botón de iniciar sesión
      if (btnLogin) {
        btnLogin.style.display = "none";
      }

      // Muestra nombre del usuario y botón para desconectarse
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
      // Sin sesión: muestra "Iniciar Sesión" y oculta el bloque de usuario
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
//codigo para le manejo de datos de productos
document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "agrimarket_usuarios";
  const SESSION_KEY = "agrimarket_sesion_activa";
  const CART_KEY = "agrimarket_carrito";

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

  // Elementos para los filtros superiores y laterales
  const botonesOrden = document.querySelectorAll(".orden span");
  const sliderPrecio = document.getElementById("slider-precio");
  const precioRangoTexto = document.getElementById("precio-rango-texto");

  // Estado global para el ordenamiento y precio
  let ordenActual = "nuevo"; 
  let precioMaximo = 500000;

  // Productos con sistema de etiquetas (tags) para los filtros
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

  let catalogoActual = PRODUCTOS_INICIALES.map(normalizarProducto);

  function normalizarProducto(raw) {
    return {
      id: raw.id ?? raw.id_producto,
      nombre: raw.nombre ?? raw.titulo ?? "Producto",
      precio: Number(raw.precio ?? raw.precio_cop ?? 0),
      imagen: (raw.imagen ?? raw.imagen_url ?? "assets/logo.png").replace(/\\/g, "/"),
      descripcion: raw.descripcion ?? "",
      tags: raw.tags ?? []
    };
  }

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
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  }

  function estaConectado() {
    const sesion = obtenerSesion();
    return Boolean(sesion && sesion.nombres);
  }

  function obtenerCarrito() {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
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

  // --- LÓGICA DE FILTRADO Y ORDENAMIENTO ---
  
  function obtenerFiltrosActivos() {
    const checkboxes = document.querySelectorAll('.filtro-check:checked');
    return Array.from(checkboxes).map(chk => chk.value);
  }

  function filtrarProductos(termino) {
    const query = normalizarTexto(termino);
    const filtrosActivos = obtenerFiltrosActivos();

    return catalogoActual.filter((producto) => {
      // 1. Filtro por texto
      const coincideTexto = !query || 
        normalizarTexto(producto.nombre).includes(query) || 
        normalizarTexto(producto.descripcion).includes(query);

      // 2. Filtro por categorías (tags)
      const coincideTags = filtrosActivos.length === 0 || 
        filtrosActivos.some(filtro => producto.tags.includes(filtro));

      // 3. Filtro por precio (Slider)
      const coincidePrecio = producto.precio <= precioMaximo;

      return coincideTexto && coincideTags && coincidePrecio;
    });
  }

  // Función para ordenar la lista resultante
  function aplicarOrdenamiento(lista) {
    const listaCopia = [...lista];
    
    if (ordenActual === "mayor") {
      return listaCopia.sort((a, b) => b.precio - a.precio);
    } else if (ordenActual === "menor") {
      return listaCopia.sort((a, b) => a.precio - b.precio);
    } else if (ordenActual === "calificacion") {
        // Como no tenemos calificación en los datos, ordenamos por ID descendente
        return listaCopia.sort((a, b) => b.id - a.id);
    }
    
    // "nuevo" (por defecto, orden de inserción o ID descendente)
    return listaCopia; 
  }

  function renderizarResultadosAside(termino = "") {
    if (!contenedorResultadosAside) return;

    let coincidencias = filtrarProductos(termino);
    coincidencias = aplicarOrdenamiento(coincidencias); // Aplicamos el orden también aquí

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
        const cardDestino = gridProductos?.querySelector(`.card[data-id="${producto.id}"]`);
        if (cardDestino) {
          cardDestino.scrollIntoView({ behavior: "smooth", block: "center" });
          cardDestino.classList.add("card-destacada");
          setTimeout(() => cardDestino.classList.remove("card-destacada"), 1400);
        }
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

    // Aplicamos el ordenamiento antes de dibujar
    normalizados = aplicarOrdenamiento(normalizados);

    const conectado = estaConectado();
    gridProductos.innerHTML = "";

    if (normalizados.length === 0) {
        gridProductos.innerHTML = `<p style="grid-column: 1/-1; text-align: center; padding: 2rem;">No hay productos que coincidan con los filtros.</p>`;
        return;
    }

    normalizados.forEach((producto) => {
      const cantidadInicial = obtenerCantidadProducto(producto.id);
      const card = document.createElement("article");
      card.className = "card";
      card.dataset.id = producto.id;

      card.innerHTML = `
        <div class="img"><img src="${producto.imagen}" alt="${producto.nombre}"></div>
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

  async function cargarProductosDesdeAPI(url) {
    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error("Error al consultar productos");
      const data = await resp.json();
      const lista = Array.isArray(data) ? data : data.productos || [];
      renderizarProductos(lista, true);
      renderizarResultadosAside(inputBusquedaAside?.value || "");
    } catch (error) {
      console.error(error);
      renderizarProductos(PRODUCTOS_INICIALES, true);
      renderizarResultadosAside(inputBusquedaAside?.value || "");
    }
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

  // --- EVENT LISTENERS ---
  
  // Buscador
  if (inputBusquedaAside) {
    inputBusquedaAside.addEventListener("input", (e) => {
      const texto = e.target.value;
      renderizarResultadosAside(texto);
      renderizarProductos(filtrarProductos(texto), false);
    });
  }

  // Checkboxes de filtros
  const checkboxesFiltro = document.querySelectorAll('.filtro-check');
  checkboxesFiltro.forEach(chk => {
    chk.addEventListener('change', () => {
      const chipAsociado = document.querySelector(`.chip[data-filtro="${chk.value}"]`);
      if (chipAsociado) {
        chipAsociado.classList.toggle('activo', chk.checked);
      }
      renderizarProductos(filtrarProductos(inputBusquedaAside?.value || ""), false);
    });
  });

  // Chips de palabras clave
  const chips = document.querySelectorAll('.chip[data-filtro]');
  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      const filtro = chip.dataset.filtro;
      const checkboxAsociado = document.querySelector(`.filtro-check[value="${filtro}"]`);
      
      if (checkboxAsociado) {
        checkboxAsociado.checked = !checkboxAsociado.checked;
        chip.classList.toggle('activo', checkboxAsociado.checked);
        renderizarProductos(filtrarProductos(inputBusquedaAside?.value || ""), false);
      }
    });
  });

  // --- LISTENERS DE ORDENAMIENTO Y SLIDER ---

  // Botones de ordenamiento superior
  botonesOrden.forEach(btn => {
    btn.addEventListener("click", () => {
      botonesOrden.forEach(b => b.classList.remove("on"));
      btn.classList.add("on");

      ordenActual = btn.dataset.orden;
      renderizarProductos(filtrarProductos(inputBusquedaAside?.value || ""), false);
      renderizarResultadosAside(inputBusquedaAside?.value || "");
    });
  });

  // Slider de precios
  if (sliderPrecio) {
    sliderPrecio.addEventListener("input", (e) => {
      precioMaximo = Number(e.target.value);
      
      if (precioRangoTexto) {
        precioRangoTexto.textContent = `$0 - $${formatearCOP(precioMaximo)}`;
      }

      renderizarProductos(filtrarProductos(inputBusquedaAside?.value || ""), false);
      renderizarResultadosAside(inputBusquedaAside?.value || "");
    });
  }

  function limpiarBusqueda() {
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

  // Inicialización
  renderizarEstadoSesion();
  renderizarProductos(PRODUCTOS_INICIALES, true);
  renderizarResultadosAside("");
  actualizarResumenHeader();
});

//modal trigger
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

        <img src="assets/logo.png" alt="Logo AgriMarket" class="perfil-logo">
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