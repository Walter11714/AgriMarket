(function (global) {
  "use strict";

  const KEYS = Object.freeze({
    USUARIOS: "agrimarket_usuarios",
    SESION: "agrimarket_sesion_activa",
    CARRITO: "agrimarket_carrito",
    PRODUCTOS: "agrimarket_productos",
    PRODUCTOS_VERSION: "agrimarket_productos_version"
  });

  /* ---------------------------- Utilidades ---------------------------- */
  const Util = {
    leer(clave, porDefecto = null) {
      try {
        const raw = localStorage.getItem(clave);
        if (raw === null) return porDefecto;
        const valor = JSON.parse(raw);
        return valor ?? porDefecto;
      } catch {
        return porDefecto;
      }
    },

    escribir(clave, valor) {
      localStorage.setItem(clave, JSON.stringify(valor));
    },

    formatearCOP(valor) {
      return Number(valor || 0).toLocaleString("es-CO");
    },

    // Evita que un nombre/descripcion con <, >, " rompa el HTML (o inyecte código)
    escaparHTML(valor) {
      const mapa = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
      return String(valor ?? "").replace(/[&<>"']/g, (c) => mapa[c]);
    },

    normalizarTexto(texto) {
      return String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
    }
  };

  /* ------------------------------ Sesión ------------------------------ */
  const Sesion = {
    obtener() {
      return Util.leer(KEYS.SESION, null);
    },

    estaConectado() {
      const sesion = this.obtener();
      return Boolean(sesion && sesion.nombres);
    },

    cerrar() {
      Carrito.guardar(Carrito.obtener()); // deja el carrito guardado en el usuario
      localStorage.removeItem(KEYS.SESION);
      localStorage.removeItem(KEYS.CARRITO);
    },

    /**
     * Pinta el header: botón "Iniciar Sesión" o nombre + "Desconectarse".
     * @param {Function} [alCambiar] se ejecuta después de cerrar sesión
     */
    renderizarHeader(alCambiar) {
      const btnLogin = document.querySelector(".btn-login");
      const contenedor = document.getElementById("sesion-usuario");
      const sesion = this.obtener();

      if (sesion && sesion.nombres) {
        if (btnLogin) btnLogin.style.display = "none";
        if (!contenedor) return;

        contenedor.style.display = "flex";
        contenedor.style.alignItems = "center";
        contenedor.style.gap = "8px";
        contenedor.innerHTML = `
          <span class="nombre-usuario">${Util.escaparHTML(`${sesion.nombres} ${sesion.apellidos || ""}`.trim())}</span>
          <button type="button" class="btn-logout" id="btn-logout">Desconectarse</button>
        `;

        contenedor.querySelector("#btn-logout").addEventListener("click", () => {
          Sesion.cerrar();
          Sesion.renderizarHeader(alCambiar);
          if (typeof alCambiar === "function") alCambiar();
        });
      } else {
        if (btnLogin) btnLogin.style.display = "";
        if (contenedor) {
          contenedor.style.display = "none";
          contenedor.innerHTML = "";
        }
      }
    }
  };

  /* ------------------------------ Carrito ------------------------------ */
  const Carrito = {
    obtener() {
      const carrito = Util.leer(KEYS.CARRITO, []);
      return Array.isArray(carrito) ? carrito : [];
    },

    guardar(carrito) {
      Util.escribir(KEYS.CARRITO, carrito);

      // Copia el carrito dentro del registro del usuario conectado
      const sesion = Sesion.obtener();
      if (sesion && sesion.email) {
        const usuarios = Util.leer(KEYS.USUARIOS, []);
        const idx = usuarios.findIndex((u) => u.email === sesion.email);
        if (idx >= 0) {
          usuarios[idx].carrito = carrito;
          Util.escribir(KEYS.USUARIOS, usuarios);
        }
      }
    },

    cantidadDe(idProducto) {
      const item = this.obtener().find((p) => String(p.id) === String(idProducto));
      return item ? Number(item.cantidad) || 0 : 0;
    },

    /**
     * Suma o resta unidades de un producto.
     * @returns {{ok: boolean, cantidad: number, motivo?: string}}
     */
    cambiarCantidad(producto, delta) {
      if (delta > 0 && !Sesion.estaConectado()) {
        return { ok: false, motivo: "sesion", cantidad: this.cantidadDe(producto.id) };
      }

      const carrito = this.obtener();
      const indice = carrito.findIndex((item) => String(item.id) === String(producto.id));
      const actual = indice >= 0 ? Number(carrito[indice].cantidad) || 0 : 0;
      const nueva = Math.max(0, actual + delta);

      if (nueva === 0) {
        if (indice >= 0) carrito.splice(indice, 1);
      } else if (indice >= 0) {
        carrito[indice].cantidad = nueva;
      } else {
        carrito.push({
          id: producto.id,
          nombre: producto.nombre,
          precio: producto.precio,
          imagen: producto.imagen,
          descripcion: producto.descripcion,
          cantidad: nueva
        });
      }

      this.guardar(carrito);
      return { ok: true, cantidad: nueva };
    },

    eliminar(idProducto) {
      this.guardar(this.obtener().filter((item) => String(item.id) !== String(idProducto)));
    },

    totales() {
      const carrito = this.obtener();
      return {
        cantidadProductos: carrito.length,
        totalCOP: carrito.reduce((acc, i) => acc + Number(i.precio) * Number(i.cantidad), 0)
      };
    },

    // Actualiza el globo con la cantidad y el total que aparecen en el header
    actualizarHeader() {
      const { cantidadProductos, totalCOP } = this.totales();
      const badge = document.querySelector(".carrito span");
      const precio = document.querySelector(".precio");

      if (badge) badge.textContent = cantidadProductos;
      if (precio) precio.innerHTML = `<sup>$</sup>${Util.formatearCOP(totalCOP)}<small> / cop</small>`;
    }
  };

  global.AgriMarket = Object.assign(global.AgriMarket || {}, { KEYS, Util, Sesion, Carrito });
})(window);
