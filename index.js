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

  const PRODUCTOS_INICIALES = [
    {
      id: 1,
      nombre: "Mojarra Fresca x libra",
      precio: 12500,
      imagen: "assets/mojarra.png",
      descripcion: "Pescado fresco del día. Disponible entero o arreglado, por kilo."
    },
    {
      id: 2,
      nombre: "Maiz (grano)",
      precio: 3500,
      imagen: "assets/maiz.jpg",
      descripcion: "Granos de maíz dulce, ideales para arepas o mazamorra."
    },
    {
      id: 3,
      nombre: "Marzorca",
      precio: 2000,
      imagen: "assets/maiz2.jpg",
      descripcion: "Mazorca fresca de cosecha reciente natural del campo."
    },
    {
      id: 4,
      nombre: "Paq. verduras variadas",
      precio: 15000,
      imagen: "assets/surtidovegetales.webp",
      descripcion: "Variedad de vegetales frescos del campo a tu cocina."
    },
    {
      id: 5,
      nombre: "Tomates x Libra",
      precio: 2800,
      imagen: "assets/tomates.jpg",
      descripcion: "Tomate fresco, rojo y firme, perfecto para tus guisos y ensaladas."
    },
    {
      id: 6,
      nombre: "Cebolla larga x libra",
      precio: 4000,
      imagen: "assets/cebolla larga.webp",
      descripcion: "Cebolla larga fresca cosechada en la región."
    }
  ];

  let catalogoActual = PRODUCTOS_INICIALES.map(normalizarProducto);

  // Adaptador para recibir campos de MySQL / API sin modificar la vista
  function normalizarProducto(raw) {
    return {
      id: raw.id ?? raw.id_producto,
      nombre: raw.nombre ?? raw.titulo ?? "Producto",
      precio: Number(raw.precio ?? raw.precio_cop ?? 0),
      imagen: (raw.imagen ?? raw.imagen_url ?? "assets/logo.png").replace(/\\/g, "/"),
      descripcion: raw.descripcion ?? ""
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

  function filtrarProductos(termino) {
    const query = normalizarTexto(termino);
    if (!query) return catalogoActual;

    return catalogoActual.filter((producto) => {
      const enNombre = normalizarTexto(producto.nombre).includes(query);
      const enDescripcion = normalizarTexto(producto.descripcion).includes(query);
      return enNombre || enDescripcion;
    });
  }

  function renderizarResultadosAside(termino = "") {
    if (!contenedorResultadosAside) return;

    const coincidencias = filtrarProductos(termino);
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

    const normalizados = listaProductos.map(normalizarProducto);
    if (actualizarCatalogo) {
      catalogoActual = normalizados;
    }

    const conectado = estaConectado();
    gridProductos.innerHTML = "";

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

  // Lista preparada para cuando conectes tu endpoint de MySQL / backend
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

  if (inputBusquedaAside) {
    inputBusquedaAside.addEventListener("input", (e) => {
      const texto = e.target.value;
      renderizarResultadosAside(texto);
      renderizarProductos(filtrarProductos(texto), false);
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

  renderizarEstadoSesion();
  renderizarProductos(PRODUCTOS_INICIALES, true);
  renderizarResultadosAside("");
  actualizarResumenHeader();
});