const STORAGE_KEY = "agrimarket_usuarios";
const SESSION_KEY = "agrimarket_sesion_activa";
const CART_KEY = "agrimarket_carrito";
const PRODUCTS_KEY = "agrimarket_productos";

const IMAGEN_POR_DEFECTO = "data:image/svg+xml;utf8," + encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56">
        <rect width="56" height="56" fill="#eeeeee"/>
        <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#666" font-family="Arial" font-size="10">Sin img</text>
      </svg>
    `);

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

function normalizarProducto(prod = {}) {
    const tagsNormalizados = Array.isArray(prod.tags)
        ? prod.tags.map((t) => String(t).trim()).filter(Boolean)
        : typeof prod.tags === "string"
            ? prod.tags.split(",").map((t) => t.trim()).filter(Boolean)
            : [];

    return {
        id: Number(prod.id) || 0,
        nombre: String(prod.nombre || prod.titulo || "Producto").trim(),
        precio: Number(prod.precio ?? prod.precio_cop ?? 0),
        imagen: String(prod.imagen ?? prod.imagen_url ?? "").replace(/\\/g, "/").trim(),
        descripcion: String(prod.descripcion || "").trim(),
        tags: tagsNormalizados
    };
}

function leerJSON(clave) {
    try {
        return JSON.parse(localStorage.getItem(clave) || "[]");
    } catch {
        return [];
    }
}

function guardarJSON(clave, datos) {
    localStorage.setItem(clave, JSON.stringify(datos));
    actualizarVistaJSON();
}

function obtenerSesion() {
    try {
        return JSON.parse(localStorage.getItem(SESSION_KEY));
    } catch {
        return null;
    }
}

// Desconexión automática al redireccionar al panel de admin
function desconectarYRedirigirAdmin(destinoHref) {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(CART_KEY);
    renderizarEstadoSesion();
    if (destinoHref) {
        window.location.href = destinoHref;
    }
}

const btnLogin = document.querySelector(".btn-login");
const contenedorSesion = document.getElementById("sesion-usuario");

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

            document.getElementById("btn-logout").addEventListener("click", () => {
                localStorage.removeItem(SESSION_KEY);
                localStorage.removeItem(CART_KEY);
                renderizarEstadoSesion();
            });
        }
    } else {
        if (btnLogin) btnLogin.style.display = "";
        if (contenedorSesion) {
            contenedorSesion.style.display = "none";
            contenedorSesion.innerHTML = "";
        }
    }
}

document.querySelectorAll('[data-ir-admin], a[href*="admin"]').forEach((enlace) => {
    enlace.addEventListener("click", (e) => {
        const href = enlace.getAttribute("href");
        if (href) {
            e.preventDefault();
            desconectarYRedirigirAdmin(href);
        }
    });
});

function actualizarVistaJSON() {
    const estadoActual = {
        productos: catalogoActual.map(normalizarProducto),
        // Lee estrictamente lo que esté registrado en localStorage (agrimarket_usuarios)
        usuarios: leerJSON(STORAGE_KEY)
    };
    document.getElementById("json-output").textContent = JSON.stringify(estadoActual, null, 2);
}

function siguienteId(lista) {
    if (!lista.length) return 1;
    return Math.max(...lista.map((item) => Number(item.id) || 0)) + 1;
}

// Cambio de pestaña entre Productos y Usuarios
document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(`panel-${btn.dataset.tab}`).classList.add("active");
    });
});

// ================= PRODUCTOS =================
let catalogoActual = [];

const formProd = document.getElementById("form-producto");
const prodId = document.getElementById("prod-id");
const prodNombre = document.getElementById("prod-nombre");
const prodPrecio = document.getElementById("prod-precio");
const prodImagen = document.getElementById("prod-imagen");
const prodDescripcion = document.getElementById("prod-descripcion");
const prodTags = document.getElementById("prod-tags");
const prodSubmit = document.getElementById("prod-submit");
const prodCancelar = document.getElementById("prod-cancelar");
const tbodyProd = document.getElementById("tbody-productos");

function cargarCatalogoProductos(forzarIniciales = false) {
    if (forzarIniciales || !localStorage.getItem(PRODUCTS_KEY)) {
        catalogoActual = PRODUCTOS_INICIALES.map(normalizarProducto);
        guardarJSON(PRODUCTS_KEY, catalogoActual);
    } else {
        catalogoActual = leerJSON(PRODUCTS_KEY).map(normalizarProducto);
    }
    renderProductos();
}

function renderProductos() {
    tbodyProd.innerHTML = "";

    catalogoActual.forEach((p) => {
        const srcImg = p.imagen ? p.imagen : IMAGEN_POR_DEFECTO;
        const tagsHtml = p.tags.map((tag) => `<span class="tag-badge">${tag}</span>`).join("");

        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${p.id}</td>
          <td>
            <img
              class="prod-thumb"
              src="${srcImg}"
              alt="${p.nombre}"
              onerror="this.onerror=null; this.src='${IMAGEN_POR_DEFECTO}';"
            />
          </td>
          <td>${p.nombre}</td>
          <td>${p.precio}</td>
          <td>${p.descripcion}</td>
          <td>${tagsHtml}</td>
          <td>
            <button class="mini" type="button" onclick="editarProducto(${p.id})">Editar</button>
            <button class="mini" type="button" onclick="borrarProducto(${p.id})">Eliminar</button>
          </td>
        `;
        tbodyProd.appendChild(tr);
    });
}

formProd.addEventListener("submit", (e) => {
    e.preventDefault();
    const idActual = Number(prodId.value);

    const registro = normalizarProducto({
        id: idActual || siguienteId(catalogoActual),
        nombre: prodNombre.value,
        precio: prodPrecio.value,
        imagen: prodImagen.value,
        descripcion: prodDescripcion.value,
        tags: prodTags.value
    });

    if (idActual) {
        const idx = catalogoActual.findIndex((p) => Number(p.id) === idActual);
        if (idx !== -1) catalogoActual[idx] = registro;
    } else {
        catalogoActual.push(registro);
    }

    guardarJSON(PRODUCTS_KEY, catalogoActual);
    resetFormProducto();
    renderProductos();
});

window.editarProducto = function (id) {
    const prod = catalogoActual.find((p) => Number(p.id) === Number(id));
    if (!prod) return;
    prodId.value = prod.id;
    prodNombre.value = prod.nombre;
    prodPrecio.value = prod.precio;
    prodImagen.value = prod.imagen;
    prodDescripcion.value = prod.descripcion;
    prodTags.value = prod.tags.join(", ");
    prodSubmit.textContent = "Actualizar producto";
    prodCancelar.style.display = "inline-block";
};

window.borrarProducto = function (id) {
    catalogoActual = catalogoActual.filter((p) => Number(p.id) !== Number(id));
    guardarJSON(PRODUCTS_KEY, catalogoActual);
    renderProductos();
};

function resetFormProducto() {
    formProd.reset();
    prodId.value = "";
    prodSubmit.textContent = "Guardar producto";
    prodCancelar.style.display = "none";
}

prodCancelar.addEventListener("click", resetFormProducto);
function resetFormProducto() {
    formProd.reset();
    prodId.value = "";
    prodSubmit.textContent = "Crear producto";
    prodCancelar.style.display = "none";
}
// ================= USUARIOS (SOLO DESDE agrimarket_usuarios) =================
const formUser = document.getElementById("form-usuario");
const userId = document.getElementById("user-id");
const userNombres = document.getElementById("user-nombres");
const userApellidos = document.getElementById("user-apellidos");
const userEmail = document.getElementById("user-email");
const userTelefono = document.getElementById("user-telefono");
const userTipoDoc = document.getElementById("user-tipo-doc");
const userNumDoc = document.getElementById("user-num-doc");
const userDireccion = document.getElementById("user-direccion");
const userSubmit = document.getElementById("user-submit");
const userCancelar = document.getElementById("user-cancelar");
const tbodyUser = document.getElementById("tbody-usuarios");

function renderUsuarios() {
    const usuarios = leerJSON(STORAGE_KEY);
    tbodyUser.innerHTML = "";

    usuarios.forEach((u) => {
        const docTexto = [u.tipoDocumento, u.numeroDocumento].filter(Boolean).join(": ");
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${u.id ?? ""}</td>
          <td>${u.nombres ?? ""}</td>
          <td>${u.apellidos ?? ""}</td>
          <td>${u.email ?? ""}</td>
          <td>${u.telefono ?? ""}</td>
          <td>${docTexto}</td>
          <td>${u.direccion ?? ""}</td>
          <td>
            <button class="mini" type="button" onclick="editarUsuario('${u.id}')">Editar</button>
            <button class="mini" type="button" onclick="borrarUsuario('${u.id}')">Eliminar</button>
          </td>
        `;
        tbodyUser.appendChild(tr);
    });
}

formUser.addEventListener("submit", (e) => {
    e.preventDefault();
    const usuarios = leerJSON(STORAGE_KEY);
    const idActual = userId.value;
    const idxExistente = idActual
        ? usuarios.findIndex((u) => String(u.id) === String(idActual))
        : -1;

    const previo = idxExistente >= 0 ? usuarios[idxExistente] : {};

    const registro = {
        ...previo,
        id: idxExistente >= 0 ? previo.id : siguienteId(usuarios),
        nombres: userNombres.value.trim(),
        apellidos: userApellidos.value.trim(),
        email: userEmail.value.trim().toLowerCase(),
        telefono: userTelefono.value.trim(),
        tipoDocumento: userTipoDoc.value,
        numeroDocumento: userNumDoc.value.trim(),
        direccion: userDireccion.value.trim(),
        carrito: Array.isArray(previo.carrito) ? previo.carrito : []
    };

    if (idxExistente >= 0) {
        usuarios[idxExistente] = registro;
    } else {
        usuarios.push(registro);
    }

    guardarJSON(STORAGE_KEY, usuarios);

    // Si el usuario editado es quien tiene la sesión activa, sincroniza su sesión y header
    const sesion = obtenerSesion();
    if (sesion && String(sesion.id) === String(registro.id)) {
        localStorage.setItem(SESSION_KEY, JSON.stringify({ ...sesion, ...registro }));
        renderizarEstadoSesion();
    }

    resetFormUsuario();
    renderUsuarios();
});

window.editarUsuario = function (id) {
    const user = leerJSON(STORAGE_KEY).find((u) => String(u.id) === String(id));
    if (!user) return;
    userId.value = user.id;
    userNombres.value = user.nombres || "";
    userApellidos.value = user.apellidos || "";
    userEmail.value = user.email || "";
    userTelefono.value = user.telefono || "";
    userTipoDoc.value = user.tipoDocumento || "";
    userNumDoc.value = user.numeroDocumento || "";
    userDireccion.value = user.direccion || "";
    userSubmit.textContent = "Actualizar usuario";
    userCancelar.style.display = "inline-block";
};

window.borrarUsuario = function (id) {
    const filtrados = leerJSON(STORAGE_KEY).filter((u) => String(u.id) !== String(id));
    guardarJSON(STORAGE_KEY, filtrados);
    renderUsuarios();
};

function resetFormUsuario() {
    formUser.reset();
    userId.value = "";
    userSubmit.textContent = "Guardar usuario";
    userCancelar.style.display = "none";
}

userCancelar.addEventListener("click", resetFormUsuario);

document.getElementById("btn-exportar-json").addEventListener("click", actualizarVistaJSON);
document.getElementById("btn-reset-productos").addEventListener("click", () => {
    cargarCatalogoProductos(true);
    actualizarVistaJSON();
});
document.getElementById("btn-limpiar-usuarios").addEventListener("click", () => {
    guardarJSON(STORAGE_KEY, []);
    renderUsuarios();
});

// Sincroniza si se registra o cambia algo en otra pestaña
window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
        renderUsuarios();
        actualizarVistaJSON();
    }
    if (e.key === SESSION_KEY) {
        renderizarEstadoSesion();
    }
    if (e.key === PRODUCTS_KEY) {
        cargarCatalogoProductos(false);
        actualizarVistaJSON();
    }
});

// Inicio
renderizarEstadoSesion();
cargarCatalogoProductos(false);
renderUsuarios();
actualizarVistaJSON();
document.addEventListener("DOMContentLoaded", () => {
    const STORAGE_KEY = "agrimarket_usuarios";
    const SESSION_KEY = "agrimarket_sesion_activa";
    const CART_KEY = "agrimarket_carrito";

    const btnLogin = document.querySelector(".btn-login");
    const contenedorSesion = document.getElementById("sesion-usuario");
    const listaCarrito = document.querySelector(".carrito-lista");
    const badgeCarrito = document.querySelector(".carrito span");
    const precioTotalHeader = document.querySelector(".precio");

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
        const totalCOP = carrito.reduce((acc, item) => acc + Number(item.precio) * Number(item.cantidad), 0);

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
    const btnNuevoProd = document.getElementById("btn-nuevo-producto");

    function prepararNuevoProducto() {
        resetFormProducto(); // Limpia id, campos y vuelve el botón a "Guardar producto"
        prodSubmit.textContent = "Crear producto";
        prodNombre?.focus();
    }

    btnNuevoProd?.addEventListener("click", prepararNuevoProducto);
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

    renderizarEstadoSesion();
    renderizarCarrito();
});