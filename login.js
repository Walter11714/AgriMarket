document.addEventListener("DOMContentLoaded", () => {
  const inputEmail = document.getElementById("login-email");
  const inputPassword = document.getElementById("login-password");
  const btnIngresar = document.getElementById("btn-ingresar");

  const STORAGE_KEY = "agrimarket_usuarios";
  const SESSION_KEY = "agrimarket_sesion_activa";
  const CART_KEY = "agrimarket_carrito";

  function validarLogin() {
    const email = inputEmail.value.trim().toLowerCase();
    const password = inputPassword.value;

    if (!email || !password) {
      alert("Por favor ingresa tu correo electrónico y contraseña.");
      return;
    }

    const usuarios = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

    const usuarioEncontrado = usuarios.find(
      (usuario) => usuario.email === email && usuario.password === password
    );

    if (!usuarioEncontrado) {
      alert("Correo electrónico o contraseña incorrectos.");
      return;
    }

    // Guarda la sesión activa
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        id: usuarioEncontrado.id,
        nombres: usuarioEncontrado.nombres,
        apellidos: usuarioEncontrado.apellidos,
        email: usuarioEncontrado.email,
        tipoDocumento: usuarioEncontrado.tipoDocumento,
        numeroDocumento: usuarioEncontrado.numeroDocumento
      })
    );

    // Restaura el carrito guardado en el perfil del usuario (o [] si es la primera vez)
    const carritoPerfil = Array.isArray(usuarioEncontrado.carrito)
      ? usuarioEncontrado.carrito
      : [];
    localStorage.setItem(CART_KEY, JSON.stringify(carritoPerfil));

    window.location.href = "index.html";
  }

  if (btnIngresar) {
    btnIngresar.addEventListener("click", validarLogin);
  }

  [inputEmail, inputPassword].forEach((input) => {
    if (!input) return;
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        validarLogin();
      }
    });
  });
});