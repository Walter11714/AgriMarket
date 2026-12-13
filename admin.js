(function () {
  "use strict";
  const { KEYS, Util, Sesion, Productos, ComponenteProducto } = window.AgriMarket;
  const IMAGEN_POR_DEFECTO =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56">
        <rect width="56" height="56" fill="#eeeeee"/>
        <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#666" font-family="Arial" font-size="10">Sin img</text>
      </svg>`);

  const $ = (id) => document.getElementById(id);

  /* ---------------------------- Vista JSON ---------------------------- */
  let catalogoActual = [];

  function actualizarVistaJSON() {
    $("json-output").textContent = JSON.stringify(
      {
        productos: catalogoActual,
        usuarios: Util.leer(KEYS.USUARIOS, [])
      },
      null,
      2
    );
  }

  function siguienteId(lista) {
    return lista.length ? Math.max(...lista.map((i) => Number(i.id) || 0)) + 1 : 1;
  }

  /* ----------------------------- Pestañas ----------------------------- */
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      $(`panel-${btn.dataset.tab}`).classList.add("active");
    });
  });

  /* ============================ PRODUCTOS ============================ */
  const formProd = $("form-producto");
  const prodId = $("prod-id");
  const prodNombre = $("prod-nombre");
  const prodPrecio = $("prod-precio");
  const prodImagen = $("prod-imagen");
  const prodDescripcion = $("prod-descripcion");
  const prodTags = $("prod-tags");
  const prodSubmit = $("prod-submit");
  const prodCancelar = $("prod-cancelar");
  const tbodyProd = $("tbody-productos");

  function cargarCatalogo() {
    catalogoActual = Productos.obtenerTodos();
    renderProductos();
  }

  function persistirCatalogo() {
    Productos.guardar(catalogoActual);
    renderProductos();
    actualizarVistaJSON();
  }

  // Cada fila es el MISMO componente que usa la tienda (variante "fila")
  function renderProductos() {
    tbodyProd.innerHTML = "";
    catalogoActual.forEach((producto) => {
      tbodyProd.appendChild(
        ComponenteProducto.crear(producto, {
          variante: "fila",
          imagenFallback: IMAGEN_POR_DEFECTO,
          onEditar: editarProducto,
          onEliminar: borrarProducto
        })
      );
    });
  }

  function resetFormProducto() {
    formProd.reset();
    prodId.value = "";
    prodSubmit.textContent = "Guardar producto";
    prodCancelar.style.display = "none";
  }

  function editarProducto(producto) {
    prodId.value = producto.id;
    prodNombre.value = producto.nombre;
    prodPrecio.value = producto.precio;
    prodImagen.value = producto.imagen;
    prodDescripcion.value = producto.descripcion;
    prodTags.value = producto.tags.join(", ");
    prodSubmit.textContent = "Actualizar producto";
    prodCancelar.style.display = "inline-block";
    prodNombre.focus();
  }

  function borrarProducto(producto) {
    catalogoActual = catalogoActual.filter((p) => p.id !== producto.id);
    persistirCatalogo();
  }

  formProd.addEventListener("submit", (e) => {
    e.preventDefault();
    const idActual = Number(prodId.value);

    const registro = Productos.normalizar({
      id: idActual || Productos.siguienteId(catalogoActual),
      nombre: prodNombre.value,
      precio: prodPrecio.value,
      imagen: prodImagen.value,
      descripcion: prodDescripcion.value,
      tags: prodTags.value
    });

    const idx = idActual ? catalogoActual.findIndex((p) => p.id === idActual) : -1;
    if (idx !== -1) catalogoActual[idx] = registro;
    else catalogoActual.push(registro);

    persistirCatalogo();
    resetFormProducto();
  });

  prodCancelar.addEventListener("click", resetFormProducto);

  $("btn-nuevo-producto")?.addEventListener("click", () => {
    resetFormProducto();
    prodSubmit.textContent = "Crear producto";
    prodNombre.focus();
  });

  /* ============================ USUARIOS ============================ */
  const formUser = $("form-usuario");
  const userId = $("user-id");
  const userNombres = $("user-nombres");
  const userApellidos = $("user-apellidos");
  const userEmail = $("user-email");
  const userTelefono = $("user-telefono");
  const userTipoDoc = $("user-tipo-doc");
  const userNumDoc = $("user-num-doc");
  const userDireccion = $("user-direccion");
  const userSubmit = $("user-submit");
  const userCancelar = $("user-cancelar");
  const tbodyUser = $("tbody-usuarios");

  const leerUsuarios = () => Util.leer(KEYS.USUARIOS, []);

  function guardarUsuarios(usuarios) {
    Util.escribir(KEYS.USUARIOS, usuarios);
    actualizarVistaJSON();
  }

  function renderUsuarios() {
    const esc = Util.escaparHTML;
    tbodyUser.innerHTML = "";

    leerUsuarios().forEach((u) => {
      const docTexto = [u.tipoDocumento, u.numeroDocumento].filter(Boolean).join(": ");
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${esc(u.id)}</td>
        <td>${esc(u.nombres)}</td>
        <td>${esc(u.apellidos)}</td>
        <td>${esc(u.email)}</td>
        <td>${esc(u.telefono)}</td>
        <td>${esc(docTexto)}</td>
        <td>${esc(u.direccion)}</td>
        <td>
          <button class="mini" type="button" data-accion="editar" data-id="${esc(u.id)}">Editar</button>
          <button class="mini" type="button" data-accion="borrar" data-id="${esc(u.id)}">Eliminar</button>
        </td>`;
      tbodyUser.appendChild(tr);
    });
  }

  // Un solo listener para todos los botones de la tabla (delegación de eventos)
  tbodyUser.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-accion]");
    if (!btn) return;
    if (btn.dataset.accion === "editar") editarUsuario(btn.dataset.id);
    if (btn.dataset.accion === "borrar") borrarUsuario(btn.dataset.id);
  });

  function editarUsuario(id) {
    const user = leerUsuarios().find((u) => String(u.id) === String(id));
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
  }

  function borrarUsuario(id) {
    guardarUsuarios(leerUsuarios().filter((u) => String(u.id) !== String(id)));
    renderUsuarios();
  }

  function resetFormUsuario() {
    formUser.reset();
    userId.value = "";
    userSubmit.textContent = "Guardar usuario";
    userCancelar.style.display = "none";
  }

  formUser.addEventListener("submit", (e) => {
    e.preventDefault();
    const usuarios = leerUsuarios();
    const idActual = userId.value;
    const idxExistente = idActual ? usuarios.findIndex((u) => String(u.id) === String(idActual)) : -1;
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

    if (idxExistente >= 0) usuarios[idxExistente] = registro;
    else usuarios.push(registro);

    guardarUsuarios(usuarios);

    // Si se editó al usuario con sesión activa, sincroniza su sesión y el header
    const sesion = Sesion.obtener();
    if (sesion && String(sesion.id) === String(registro.id)) {
      Util.escribir(KEYS.SESION, { ...sesion, ...registro });
      Sesion.renderizarHeader();
    }

    resetFormUsuario();
    renderUsuarios();
  });

  userCancelar.addEventListener("click", resetFormUsuario);

  /* ============================ BARRA / SYNC ============================ */
  $("btn-exportar-json").addEventListener("click", actualizarVistaJSON);

  $("btn-reset-productos").addEventListener("click", () => {
    catalogoActual = Productos.restablecer();
    renderProductos();
    actualizarVistaJSON();
  });

  $("btn-limpiar-usuarios").addEventListener("click", () => {
    guardarUsuarios([]);
    renderUsuarios();
  });

  // Si algo cambia en otra pestaña (registro de usuario, sesión, productos)
  window.addEventListener("storage", (e) => {
    if (e.key === KEYS.USUARIOS) {
      renderUsuarios();
      actualizarVistaJSON();
    }
    if (e.key === KEYS.SESION) Sesion.renderizarHeader();
    if (e.key === KEYS.PRODUCTOS) {
      cargarCatalogo();
      actualizarVistaJSON();
    }
  });

  /* ------------------------------ Inicio ------------------------------ */
  Sesion.renderizarHeader();
  cargarCatalogo();
  renderUsuarios();
  actualizarVistaJSON();
})();
