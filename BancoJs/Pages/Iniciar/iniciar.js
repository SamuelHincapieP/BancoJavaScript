// iniciar.js — lógica del login
import { cargarClientes, guardarClientes } from "../../models/storage.js";

// Cargar clientes desde localStorage (o iniciales si es primera vez)
const clientes = cargarClientes();

// ----- Helpers -----
function el(id) { return document.getElementById(id); }

function mostrarAlerta(id, tipo, texto) {
  var div = el(id);
  div.className  = "alerta " + tipo;
  div.textContent = texto;
}

function ocultarAlerta(id) {
  var div = el(id);
  div.className  = "alerta oculto";
  div.textContent = "";
}

// ----- Botón ojo: mostrar / ocultar contraseña -----
el("btn-ojo").addEventListener("click", function() {
  var input = el("login-contrasena");
  input.type = input.type === "password" ? "text" : "password";
});

// ----- Login al presionar Enter -----
el("login-contrasena").addEventListener("keypress", function(e) {
  if (e.key === "Enter") ejecutarLogin();
});

el("login-usuario").addEventListener("keypress", function(e) {
  if (e.key === "Enter") ejecutarLogin();
});

// ----- Botón ingresar -----
el("btn-ingresar").addEventListener("click", ejecutarLogin);

function ejecutarLogin() {
  var usuario    = el("login-usuario").value.trim();
  var contrasena = el("login-contrasena").value;

  ocultarAlerta("alerta-login");
  ocultarAlerta("alerta-intentos");

  // Validar que no estén vacíos
  if (!usuario || !contrasena) {
    mostrarAlerta("alerta-login", "alerta-error", "⚠️ Ingresa usuario y contraseña.");
    return;
  }

  // Buscar el cliente
  var cliente = null;
  for (var i = 0; i < clientes.length; i++) {
    if (clientes[i].usuario === usuario) {
      cliente = clientes[i];
      break;
    }
  }

  if (!cliente) {
    mostrarAlerta("alerta-login", "alerta-error", "❌ Usuario no encontrado.");
    return;
  }

  // Intentar autenticar
  try {
    var ok = cliente.autenticar(usuario, contrasena);

    if (ok) {
      // Login exitoso: guardar el usuario en sessionStorage
      sessionStorage.setItem("sesion_usuario", cliente.usuario);
      sessionStorage.setItem("sesion_nombre",  cliente.nombreCompleto);

      // Guardar clientes (para actualizar intentos reseteados)
      guardarClientes(clientes);

      mostrarAlerta("alerta-login", "alerta-ok",
        "✅ Bienvenido, " + cliente.nombreCompleto + "!");

      // Ir al Panel después de 700ms
      setTimeout(function() {
        window.location.href = "../Panel/panel.html";
      }, 700);

    } else {
      var intentos = cliente.intentosFallidos;

      // Guardar el intento fallido en localStorage
      guardarClientes(clientes);

      mostrarAlerta("alerta-login", "alerta-error", "❌ Contraseña incorrecta.");
      mostrarAlerta("alerta-intentos", "alerta-aviso",
        "⚠️ Intentos fallidos: " + intentos + "/3" +
        (intentos >= 3 ? " — Cuenta bloqueada" : ""));

      if (intentos >= 3) {
        el("btn-ingresar").disabled = true;
      }
    }

  } catch (error) {
    mostrarAlerta("alerta-login", "alerta-error", "🔒 " + error.message);
    el("btn-ingresar").disabled = true;
  }
}
