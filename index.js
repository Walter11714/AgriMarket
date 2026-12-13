document.addEventListener("DOMContentLoaded", () => {
  const { KEYS, Util, Sesion, Carrito, Productos, ComponenteProducto } = window.AgriMarket;
  const ITEMS_POR_PAGINA = 6;

  const gridProductos = document.querySelector(".grid");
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
  let catalogoActual = Productos.obtenerTodos();

  const textoBusqueda = () => inputBusquedaAside?.value || "";

  /* ------------------------- Filtros y orden ------------------------- */
  function obtenerFiltrosActivos() {
    return Array.from(document.querySelectorAll(".filtro-check:checked")).map((chk) => chk.value.toLowerCase());
  }

  function filtrarProductos(termino) {
    const query = Util.normalizarTexto(termino);
    const filtrosActivos = obtenerFiltrosActivos();

    return catalogoActual.filter((producto) => {
      const coincideTexto =
        !query ||
        Util.normalizarTexto(producto.nombre).includes(query) ||
        Util.normalizarTexto(producto.descripcion).includes(query);

      const coincideTags =
        filtrosActivos.length === 0 || filtrosActivos.some((filtro) => producto.tags.includes(filtro));

      return coincideTexto && coincideTags && producto.precio <= precioMaximo;
    });
  }

  function aplicarOrdenamiento(lista) {
    const copia = [...lista];
    if (ordenActual === "mayor") return copia.sort((a, b) => b.precio - a.precio);
    if (ordenActual === "menor") return copia.sort((a, b) => a.precio - b.precio);
    if (ordenActual === "calificacion") return copia.sort((a, b) => Number(b.id) - Number(a.id));
    return copia;
  }

  /* ---------------------------- Carrito ---------------------------- */
  function cambiarCantidadProducto(producto, delta) {
    const resultado = Carrito.cambiarCantidad(producto, delta);

    if (!resultado.ok) {
      alert("Inicia sesión para agregar productos al carrito.");
      return;
    }

    Carrito.actualizarHeader();
    ComponenteProducto.actualizarControles(
      gridProductos?.querySelector(`.card[data-id="${producto.id}"]`),
      resultado.cantidad,
      Sesion.estaConectado()
    );
  }

  /* --------------------------- Paginación --------------------------- */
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
    if (paginaActual > totalPaginas) paginaActual = totalPaginas;

    nav.innerHTML = "";

    const crearBoton = (texto, deshabilitado, alClick) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = texto;
      btn.disabled = deshabilitado;
      btn.addEventListener("click", alClick);
      return btn;
    };

    nav.appendChild(
      crearBoton("← Previous", paginaActual <= 1, () => {
        paginaActual--;
        renderizarProductos(listaFiltradaActual);
      })
    );

    const visibles = new Set([1, totalPaginas, paginaActual - 1, paginaActual, paginaActual + 1]);
    const ordenadas = Array.from(visibles)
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

      const btnNum = crearBoton(String(num), false, () => {
        paginaActual = num;
        renderizarProductos(listaFiltradaActual);
        gridProductos?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      if (num === paginaActual) {
        btnNum.classList.add("activa", "on");
        btnNum.setAttribute("aria-current", "page");
      }
      nav.appendChild(btnNum);
      previa = num;
    });

    nav.appendChild(
      crearBoton("Next →", paginaActual >= totalPaginas, () => {
        paginaActual++;
        renderizarProductos(listaFiltradaActual);
      })
    );
  }

  /* ------------------------ Render de productos ------------------------ */
  function renderizarProductos(listaProductos) {
    if (!gridProductos) return;

    const ordenada = aplicarOrdenamiento(listaProductos);
    listaFiltradaActual = ordenada;

    const totalPaginas = Math.max(1, Math.ceil(ordenada.length / ITEMS_POR_PAGINA));
    if (paginaActual > totalPaginas) paginaActual = totalPaginas;

    const inicio = (paginaActual - 1) * ITEMS_POR_PAGINA;
    const paginaItems = ordenada.slice(inicio, inicio + ITEMS_POR_PAGINA);

    renderizarPaginacion(ordenada.length);
    gridProductos.innerHTML = "";

    if (paginaItems.length === 0) {
      gridProductos.innerHTML = `<p style="grid-column: 1/-1; text-align: center; padding: 2rem;">No hay productos que coincidan con los filtros.</p>`;
      return;
    }

    const conectado = Sesion.estaConectado();
    paginaItems.forEach((producto) => {
      gridProductos.appendChild(
        ComponenteProducto.crear(producto, {
          variante: "tarjeta",
          cantidad: Carrito.cantidadDe(producto.id),
          conectado,
          onSumar: (p) => cambiarCantidadProducto(p, 1),
          onRestar: (p) => cambiarCantidadProducto(p, -1)
        })
      );
    });
  }

  function renderizarResultadosAside(termino = "") {
    if (!contenedorResultadosAside) return;

    const coincidencias = aplicarOrdenamiento(filtrarProductos(termino));
    contenedorResultadosAside.innerHTML = "";

    if (coincidencias.length === 0) {
      contenedorResultadosAside.innerHTML = `
        <div class="item busqueda-vacia">
          <div>
            <b>Sin resultados</b>
            <p>No se encontraron productos con "${Util.escaparHTML(termino)}".</p>
          </div>
        </div>`;
      return;
    }

    coincidencias.forEach((producto) => {
      contenedorResultadosAside.appendChild(
        ComponenteProducto.crear(producto, {
          variante: "resultado",
          onSeleccionar: (p) => {
            const indice = listaFiltradaActual.findIndex((x) => String(x.id) === String(p.id));
            if (indice >= 0) {
              paginaActual = Math.floor(indice / ITEMS_POR_PAGINA) + 1;
              renderizarProductos(listaFiltradaActual);
            }

            setTimeout(() => {
              const card = gridProductos?.querySelector(`.card[data-id="${p.id}"]`);
              if (!card) return;
              card.scrollIntoView({ behavior: "smooth", block: "center" });
              card.classList.add("card-destacada");
              setTimeout(() => card.classList.remove("card-destacada"), 1400);
            }, 50);
          }
        })
      );
    });
  }

  // Vuelve a pintar grilla + buscador con los filtros actuales
  function refrescarVista() {
    renderizarProductos(filtrarProductos(textoBusqueda()));
    renderizarResultadosAside(textoBusqueda());
  }

  function sincronizarCatalogoDesdeAdmin() {
    const anteriores = catalogoActual.length;
    catalogoActual = Productos.obtenerTodos();

    // Si el admin agregó productos, salta a la última página para verlos
    if (catalogoActual.length > anteriores) {
      paginaActual = Math.max(1, Math.ceil(catalogoActual.length / ITEMS_POR_PAGINA));
    }
    refrescarVista();
  }

  function alCambiarSesion() {
    renderizarProductos(filtrarProductos(textoBusqueda()));
    Carrito.actualizarHeader();
  }

  /* ----------------------------- Eventos ----------------------------- */
  inputBusquedaAside?.addEventListener("input", (e) => {
    paginaActual = 1;
    renderizarResultadosAside(e.target.value);
    renderizarProductos(filtrarProductos(e.target.value));
  });

  document.querySelectorAll(".filtro-check").forEach((chk) => {
    chk.addEventListener("change", () => {
      paginaActual = 1;
      document.querySelector(`.chip[data-filtro="${chk.value}"]`)?.classList.toggle("activo", chk.checked);
      refrescarVista();
    });
  });

  document.querySelectorAll(".chip[data-filtro]").forEach((chip) => {
    chip.addEventListener("click", () => {
      const checkbox = document.querySelector(`.filtro-check[value="${chip.dataset.filtro}"]`);
      if (!checkbox) return;
      paginaActual = 1;
      checkbox.checked = !checkbox.checked;
      chip.classList.toggle("activo", checkbox.checked);
      refrescarVista();
    });
  });

  botonesOrden.forEach((btn) => {
    btn.addEventListener("click", () => {
      paginaActual = 1;
      botonesOrden.forEach((b) => b.classList.remove("on"));
      btn.classList.add("on");
      ordenActual = btn.dataset.orden;
      refrescarVista();
    });
  });

  sliderPrecio?.addEventListener("input", (e) => {
    paginaActual = 1;
    precioMaximo = Number(e.target.value);
    if (precioRangoTexto) precioRangoTexto.textContent = `$0 - $${Util.formatearCOP(precioMaximo)}`;
    refrescarVista();
  });

  function limpiarBusqueda() {
    paginaActual = 1;
    if (inputBusquedaAside) {
      inputBusquedaAside.value = "";
      inputBusquedaAside.focus();
    }
    refrescarVista();
  }

  btnLimpiarAside?.addEventListener("click", limpiarBusqueda);
  btnVolverAside?.addEventListener("click", limpiarBusqueda);
  btnBuscarTop?.addEventListener("click", () => inputBusquedaAside?.focus());

  // Cambios hechos en OTRA pestaña (por ejemplo, el panel admin)
  window.addEventListener("storage", (e) => {
    if (e.key === KEYS.PRODUCTOS) sincronizarCatalogoDesdeAdmin();
    if (e.key === KEYS.SESION || e.key === KEYS.CARRITO) {
      Sesion.renderizarHeader(alCambiarSesion);
      alCambiarSesion();
    }
  });

  window.addEventListener("focus", () => {
    sincronizarCatalogoDesdeAdmin();
    Sesion.renderizarHeader(alCambiarSesion);
    Carrito.actualizarHeader();
  });

  /* ------------------------------ Inicio ------------------------------ */
  Sesion.renderizarHeader(alCambiarSesion);
  refrescarVista();
  Carrito.actualizarHeader();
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