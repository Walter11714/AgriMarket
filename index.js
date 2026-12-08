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

  const PRODUCTOS_INICIALES = [
    { id: 1, nombre: "Mojarra Fresca x libra", precio: 12500, imagen: "assets/mojarra.png", descripcion: "Pescado entero, fresco del día, directo de piscicultores locales" },
    { id: 2, nombre: "Maiz (grano)", precio: 3500, imagen: "assets/maiz.jpg", descripcion: "Granos de maíz dulce, ideales para arepas o mazamorra" },
    { id: 3, nombre: "Marzorca", precio: 2000, imagen: "assets/maiz2.jpg", descripcion: "Mazorca fresca de cosecha reciente natural del campo" },
    { id: 4, nombre: "Paq. verduras variadas", precio: 15000, imagen: "assets/surtidovegetales.webp", descripcion: "Variedad de vegetales frescos del campo a tu cocina" },
    { id: 5, nombre: "Tomates x Libra", precio: 2800, imagen: "assets/tomates.jpg", descripcion: "Tomate fresco, rojo y firme, perfecto para tus guisos y ensaladas" },
    { id: 6, nombre: "Cebolla larga x libra", precio: 4000, imagen: "assets/cebolla larga.webp", descripcion: "Cebolla larga fresca cosechada en la región" }
  ];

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
    const item = obtenerCarrito().find((p) => p.id === productoId);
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
    const indice = carrito.findIndex((item) => item.id === producto.id);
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

    if (spanCant) {
      spanCant.textContent = cantidad;
    }
    if (btnRestar) {
      btnRestar.disabled = cantidad <= 0;
    }
  }

  function renderizarProductos(listaProductos) {
    if (!gridProductos) return;

    const conectado = estaConectado();
    const productos = listaProductos.map(normalizarProducto);
    gridProductos.innerHTML = "";

    productos.forEach((producto) => {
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

  function cerrarSesion() {
    guardarCarrito(obtenerCarrito());
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(CART_KEY);

    renderizarEstadoSesion();
    renderizarProductos(PRODUCTOS_INICIALES);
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

  renderizarEstadoSesion();
  renderizarProductos(PRODUCTOS_INICIALES);
  actualizarResumenHeader();
});