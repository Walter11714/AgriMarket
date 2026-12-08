document.addEventListener("DOMContentLoaded", () => {
  const btnRegistrar = document.querySelector(".btn-registrarse");

  const inputNombres = document.getElementById("input-nombres");
  const inputApellidos = document.getElementById("input-apellidos");
  const inputTelefono = document.getElementById("input-telefono");
  const inputEmail = document.getElementById("input-email");
  const inputPassword = document.getElementById("input-contraseña");
  const inputsPassword = document.querySelectorAll('input[type="password"]');
  const inputConfirmPassword = inputsPassword[1]; // Segundo input password
  const selectTipoDoc = document.querySelector(".registro-bottom select");
  const inputNumDoc = document.getElementById("input-numero--documento");
  const inputDireccion = document.getElementById("input-direccion");

  const STORAGE_KEY = "agrimarket_usuarios";

  btnRegistrar.addEventListener("click", (e) => {
    e.preventDefault();

    const nombres = inputNombres.value.trim();
    const apellidos = inputApellidos.value.trim();
    const telefono = inputTelefono.value.trim();
    const email = inputEmail.value.trim().toLowerCase();
    const password = inputPassword.value;
    const confirmPassword = inputConfirmPassword ? inputConfirmPassword.value : "";
    const tipoDocumento = selectTipoDoc.value;
    const numeroDocumento = inputNumDoc.value.trim();
    const direccion = inputDireccion.value.trim();

    // Validación básica de campos obligatorios
    if (!nombres || !apellidos || !email || !password || !tipoDocumento || !numeroDocumento) {
      alert("Por favor completa todos los campos obligatorios (*).");
      return;
    }

    if (password !== confirmPassword) {
      alert("Las contraseñas no coinciden.");
      return;
    }

    // Obtener array actual de usuarios desde localStorage
    const usuariosGuardados = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

    // Evitar correos duplicados
    const existeUsuario = usuariosGuardados.some((usuario) => usuario.email === email);
    if (existeUsuario) {
      alert("Este correo electrónico ya está registrado.");
      return;
    }

    const nuevoUsuario = {
      id: Date.now(),
      nombres,
      apellidos,
      telefono,
      email,
      password,
      tipoDocumento,
      numeroDocumento,
      direccion
    };

    usuariosGuardados.push(nuevoUsuario);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(usuariosGuardados));

    alert("¡Registro exitoso! Ahora puedes iniciar sesión.");
    window.location.href = "login.html";
  });
});