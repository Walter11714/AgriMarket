document.addEventListener("DOMContentLoaded", () => {
  const inputEmail = document.getElementById("login-email");
  const inputPassword = document.getElementById("login-password");
  const btnIngresar = document.getElementById("btn-ingresar");

  const STORAGE_KEY = "agrimarket_usuarios";
  const SESSION_KEY = "agrimarket_sesion_activa";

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

    // Guarda la sesión activa para mostrar nombre o estado en index.html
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

    window.location.href = "index.html";
  }

  btnIngresar.addEventListener("click", validarLogin);

  // Permite iniciar sesión presionando Enter en cualquiera de los dos inputs
  [inputEmail, inputPassword].forEach((input) => {
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        validarLogin();
      }
    });
  });
});