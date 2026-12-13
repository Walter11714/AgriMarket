(function (global) {
  "use strict";

  const { KEYS, Util } = global.AgriMarket;

  const CATALOGO_VERSION = 2; // <- súbelo cada vez que cambies PRODUCTOS_INICIALES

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
    },
    {
      id: 7,
      nombre: "Platano Arton",
      precio: 2000,
      imagen: "https://megatiendas.vtexassets.com/arquivos/ids/155787/4002.jpg?v=638284059073870000",
      descripcion: "Platano verde natural",
      tags: ["natural", "organico", "fresco"]
    },
      {
      id: 8,
      nombre: "Yuca",
      precio: 2500,
      imagen: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ_aGX__Sr6NNI1eZH_PdjfNCZSf7mKczSl9lQp93i0-g&s=10",
      descripcion: "Yuca blanca",
      tags: ["natural", "organico", "fresco"]
    },
      {
      id: 9,
      nombre: "Naranja Valencia",
      precio: 5000,
      imagen: "https://www.mercaboy.com/9927-large_default/naranja-valencia-500-gr.jpg",
      descripcion: "Naranja dulce",
      tags: ["natural", "organico", "citricos"]
    },
      {
      id: 10,
      nombre: "Mandarina",
      precio: 4000,
      imagen: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTsiICcARPuAVZCCEIXOxUByzLY1Senpv5X9Splp9GF1CRRLLC8cIFu3Wrt&s=10",
      descripcion: "Mandarina dulce",
      tags: ["natural", "organico", "citricos"]
    },
      {
      id: 11,
      nombre: "Aguacate",
      precio: 6000,
      imagen: "https://d1tiendas.vtexassets.com/arquivos/ids/200852/aguacate-la-huerta-1und-12002754-01.png.png?v=639179669944270000",
      descripcion: "Aguacate campesino",
      tags: ["natural", "organico", "ensalada"]
    },
      {
      id: 12,
      nombre: "Pepino Cocombro",
      precio: 2000,
      imagen: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQVhKA2zA8RIqq5GAWJsyzdZHsr8_fdt8wLWHIroIm4aefzltMDfmiXmsuy&s=10",
      descripcion: "Pepino",
      tags: ["natural", "organico", "ensalada"]
    }
  ];

  /** Deja cualquier producto con la misma forma (admin, index y carrito usan esta función). */
  function normalizar(raw = {}) {
    const tagsBrutos = Array.isArray(raw.tags)
      ? raw.tags
      : typeof raw.tags === "string"
        ? raw.tags.split(",")
        : [];

    // Tags en minúscula y sin repetidos: "Fresco" y "fresco" ahora filtran igual
    const tags = [...new Set(tagsBrutos.map((t) => String(t).trim().toLowerCase()).filter(Boolean))];

    return {
      id: Number(raw.id ?? raw.id_producto) || 0,
      nombre: String(raw.nombre ?? raw.titulo ?? "Producto").trim(),
      precio: Number(raw.precio ?? raw.precio_cop ?? 0) || 0,
      imagen: String(raw.imagen ?? raw.imagen_url ?? "").replace(/\\/g, "/").trim(),
      descripcion: String(raw.descripcion ?? "").trim(),
      tags
    };
  }

  function guardar(lista) {
    Util.escribir(KEYS.PRODUCTOS, lista.map(normalizar));
    localStorage.setItem(KEYS.PRODUCTOS_VERSION, String(CATALOGO_VERSION));
  }

  function restablecer() {
    const lista = PRODUCTOS_INICIALES.map(normalizar);
    guardar(lista);
    return lista;
  }

  function obtenerTodos() {
    const guardados = Util.leer(KEYS.PRODUCTOS, null);
    if (!Array.isArray(guardados)) return restablecer();

    const lista = guardados.map(normalizar);
    const versionGuardada = Number(localStorage.getItem(KEYS.PRODUCTOS_VERSION)) || 0;

    if (versionGuardada < CATALOGO_VERSION) {
      const ids = new Set(lista.map((p) => p.id));
      PRODUCTOS_INICIALES.forEach((inicial) => {
        if (!ids.has(inicial.id)) lista.push(normalizar(inicial));
      });
      guardar(lista);
    }

    return lista;
  }

  function siguienteId(lista) {
    if (!lista.length) return 1;
    return Math.max(...lista.map((p) => Number(p.id) || 0)) + 1;
  }

  global.AgriMarket.Productos = {
    normalizar,
    obtenerTodos,
    guardar,
    restablecer,
    siguienteId
  };
})(window);
