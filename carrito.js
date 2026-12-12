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

// Código para el manejo de datos de productos y compra
document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "agrimarket_usuarios";
  const SESSION_KEY = "agrimarket_sesion_activa";
  const CART_KEY = "agrimarket_carrito";

  const btnLogin = document.querySelector(".btn-login");
  const contenedorSesion = document.getElementById("sesion-usuario");
  const listaCarrito = document.querySelector(".carrito-lista");
  const badgeCarrito = document.querySelector(".carrito span");
  const precioTotalHeader = document.querySelector(".precio");
  const formPago = document.querySelector(".form-pago");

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

  function actualizarHeaderCarrito(carrito) {
    const totalProductos = carrito.length;
    const totalCOP = carrito.reduce(
      (acc, item) => acc + Number(item.precio) * Number(item.cantidad),
      0
    );

    if (badgeCarrito) {
      badgeCarrito.textContent = totalProductos;
    }

    if (precioTotalHeader) {
      precioTotalHeader.innerHTML = `<sup>$</sup>${formatearCOP(totalCOP)}<small> / cop</small>`;
    }
  }

  function cambiarCantidad(idProducto, delta) {
    if (delta > 0 && !estaConectado()) {
      alert("Inicia sesión para sumar productos en el carrito.");
      return;
    }

    const carrito = obtenerCarrito();
    const indice = carrito.findIndex((item) => String(item.id) === String(idProducto));
    if (indice < 0) return;

    const nuevaCantidad = Number(carrito[indice].cantidad) + delta;

    if (nuevaCantidad <= 0) {
      carrito.splice(indice, 1);
    } else {
      carrito[indice].cantidad = nuevaCantidad;
    }

    guardarCarrito(carrito);
    renderizarCarrito();
  }

  function eliminarProducto(idProducto) {
    const carritoActualizado = obtenerCarrito().filter(
      (item) => String(item.id) !== String(idProducto)
    );
    guardarCarrito(carritoActualizado);
    renderizarCarrito();
  }

  function renderizarCarrito() {
    const carrito = obtenerCarrito();
    const conectado = estaConectado();
    actualizarHeaderCarrito(carrito);

    if (!listaCarrito) return;

    if (carrito.length === 0) {
      listaCarrito.innerHTML = `
        <div class="carrito-vacio" style="padding: 2rem; border: 1px solid #e2e2e2; border-radius: .8rem; background: #fff;">
          <p>Tu carrito está vacío. Selecciona productos en <a href="index.html" style="color: #2e7d32; font-weight: 600;">Agrimarket</a>.</p>
        </div>
      `;
      return;
    }

    listaCarrito.innerHTML = "";

    carrito.forEach((producto) => {
      const cantidad = Number(producto.cantidad) || 0;
      const subtotal = (Number(producto.precio) || 0) * cantidad;
      const rutaImagen = (producto.imagen || "assets/logo.png").replace(/\\/g, "/");

      const article = document.createElement("article");
      article.className = "carrito-item";
      article.dataset.id = producto.id;

      article.innerHTML = `
        <div class="item-img">
          <img src="${rutaImagen}" alt="${producto.nombre}">
        </div>
        <div class="item-info">
          <h3>${producto.nombre}</h3>
          <p>${producto.descripcion || "Producto fresco de Agrimarket"}</p>
          <span class="cantidad-label"><strong>Cant.</strong> ${cantidad}</span>
          <div class="item-precio">$${formatearCOP(subtotal)} <small>cop</small></div>
        </div>
        <div class="item-acciones">
          <button type="button" class="btn-icono btn-borrar" title="Eliminar producto" aria-label="Eliminar producto">🗑</button>
          <button type="button" class="btn-icono btn-sumar" title="Sumar unidad" aria-label="Sumar unidad" ${!conectado ? "disabled" : ""}>+</button>
          <button type="button" class="btn-icono btn-restar" title="Restar unidad" aria-label="Restar unidad">-</button>
        </div>
      `;

      article.querySelector(".btn-borrar").addEventListener("click", () => eliminarProducto(producto.id));
      article.querySelector(".btn-sumar").addEventListener("click", () => cambiarCantidad(producto.id, 1));
      article.querySelector(".btn-restar").addEventListener("click", () => cambiarCantidad(producto.id, -1));

      listaCarrito.appendChild(article);
    });
  }

  function cerrarSesion() {
    guardarCarrito(obtenerCarrito());
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(CART_KEY);

    renderizarEstadoSesion();
    renderizarCarrito();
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

  function obtenerLabelFecha() {
    if (!formPago) return null;
    const labels = Array.from(formPago.querySelectorAll(".pago-campo label"));
    return labels.find((lbl) => lbl.textContent.toLowerCase().includes("fecha")) || null;
  }

  function esOpcionDomicilio() {
    if (!formPago) return false;
    const seleccionada = formPago.querySelector('input[name="entrega"]:checked');
    if (!seleccionada) return false;
    const texto = seleccionada.closest("label")
      ? seleccionada.closest("label").textContent
      : seleccionada.parentElement.textContent;
    return texto.toLowerCase().includes("domicilio");
  }

  function actualizarTextoFecha() {
    const labelFecha = obtenerLabelFecha();
    if (!labelFecha) return;
    labelFecha.textContent = esOpcionDomicilio() ? "Fecha de entrega" : "Fecha de recogida";
  }

  if (formPago) {
    const radiosEntrega = formPago.querySelectorAll('input[name="entrega"]');
    const labelsEntrega = formPago.querySelectorAll(".opcion-entrega label");

    radiosEntrega.forEach((radio) => {
      radio.addEventListener("change", actualizarTextoFecha);
      radio.addEventListener("click", () => setTimeout(actualizarTextoFecha, 0));
    });

    labelsEntrega.forEach((lbl) => {
      lbl.addEventListener("click", () => setTimeout(actualizarTextoFecha, 0));
    });

    formPago.addEventListener("reset", () => {
      setTimeout(actualizarTextoFecha, 0);
    });

    formPago.addEventListener("submit", (e) => {
      e.preventDefault();

      const camposTexto = Array.from(formPago.querySelectorAll('input[type="text"]'));
      const algunCampoVacio = camposTexto.some((input) => input.value.trim() === "");

      if (algunCampoVacio) {
        alert("Por favor completa todos los campos antes de pagar.");
        return;
      }

      if (obtenerCarrito().length === 0) {
        alert("Tu carrito está vacío.");
        return;
      }

      const domicilio = esOpcionDomicilio();

      guardarCarrito([]);
      renderizarCarrito();
      formPago.reset();
      setTimeout(actualizarTextoFecha, 0);

      if (domicilio) {
        alert("Compra exitosa, tu pedido llegará pronto.");
      } else {
        alert("Compra exitosa, tu pedido ya se está alistando.");
      }
    });
  }

  actualizarTextoFecha();
  renderizarEstadoSesion();
  renderizarCarrito();
});