/**
 * carrito.js — Carrito de compras (carrito.html)
 * Depende de: comun.js, productos.js, componente-producto.js
 */
document.addEventListener("DOMContentLoaded", () => {
  const { Util, Sesion, Carrito, ComponenteProducto } = window.AgriMarket;

  const listaCarrito = document.querySelector(".carrito-lista");
  const formPago = document.getElementById("form-pago");
  const labelFecha = document.getElementById("label-fecha-entrega");

  /* ----------------------------- Carrito ----------------------------- */
  function cambiarCantidad(producto, delta) {
    const resultado = Carrito.cambiarCantidad(producto, delta);
    if (!resultado.ok) {
      alert("Inicia sesión para sumar productos en el carrito.");
      return;
    }
    renderizarCarrito();
  }

  function eliminarProducto(producto) {
    Carrito.eliminar(producto.id);
    renderizarCarrito();
  }

  function renderizarCarrito() {
    const carrito = Carrito.obtener();
    Carrito.actualizarHeader();

    if (!listaCarrito) return;

    if (carrito.length === 0) {
      listaCarrito.innerHTML = `
        <div class="carrito-vacio" style="padding: 2rem; border: 1px solid #e2e2e2; border-radius: .8rem; background: #fff;">
          <p>Tu carrito está vacío. Selecciona productos en <a href="index.html" style="color: #2e7d32; font-weight: 600;">Agrimarket</a>.</p>
        </div>`;
      return;
    }

    listaCarrito.innerHTML = "";
    const conectado = Sesion.estaConectado();

    // Mismo componente de producto que la tienda, variante "carrito"
    carrito.forEach((item) => {
      listaCarrito.appendChild(
        ComponenteProducto.crear(item, {
          variante: "carrito",
          cantidad: item.cantidad,
          conectado,
          onEliminar: eliminarProducto,
          onSumar: (p) => cambiarCantidad(p, 1),
          onRestar: (p) => cambiarCantidad(p, -1)
        })
      );
    });
  }

  /* ------------------------------- Pago ------------------------------- */
  const radiosEntrega = document.querySelectorAll('input[name="entrega"]');
const bloqueBolsaTienda = document.getElementById('opcion-bolsa-tienda');

function actualizarOpcionBolsa() {
    const seleccionada = document.querySelector('input[name="entrega"]:checked');
    const esTienda = seleccionada && seleccionada.value === 'tienda';
    bloqueBolsaTienda.style.display = esTienda ? 'flex' : 'none';
}

radiosEntrega.forEach((radio) => {
    radio.addEventListener('change', actualizarOpcionBolsa);
});

actualizarOpcionBolsa();
  const esDomicilio = () => formPago?.elements["entrega"]?.value === "domicilio";

  function actualizarTextoFecha() {
    if (labelFecha) labelFecha.textContent = esDomicilio() ? "Fecha de entrega" : "Fecha de recogida";
  }

  if (formPago) {
    formPago.querySelectorAll('input[name="entrega"]').forEach((radio) => {
      radio.addEventListener("change", actualizarTextoFecha);
    });

    formPago.addEventListener("reset", () => setTimeout(actualizarTextoFecha, 0));

    formPago.addEventListener("submit", (e) => {
      e.preventDefault();

      const algunCampoVacio = Array.from(formPago.querySelectorAll('input[type="text"]')).some(
        (input) => input.value.trim() === ""
      );
      if (algunCampoVacio) {
        alert("Por favor completa todos los campos antes de pagar.");
        return;
      }

      if (Carrito.obtener().length === 0) {
        alert("Tu carrito está vacío.");
        return;
      }

      const domicilio = esDomicilio();

      Carrito.guardar([]);
      renderizarCarrito();
      formPago.reset();

      alert(
        domicilio
          ? "Compra exitosa, tu pedido llegará pronto."
          : "Compra exitosa, tu pedido ya se está alistando."
      );
    });
  }

  /* ------------------------------ Inicio ------------------------------ */
  actualizarTextoFecha();
  Sesion.renderizarHeader(renderizarCarrito);
  renderizarCarrito();
});
