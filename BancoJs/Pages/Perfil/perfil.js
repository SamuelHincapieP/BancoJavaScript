// perfil.js — lógica del perfil
import { cargarClientes, guardarClientes } from "../../models/storage.js";

// Cargar clientes con datos reales desde localStorage
const clientes = cargarClientes();

// Sesión activa
var usuarioActivo = sessionStorage.getItem("sesion_usuario") || "samuel";
var sesion = null;

for (var i = 0; i < clientes.length; i++) {
  if (clientes[i].usuario === usuarioActivo) {
    sesion = clientes[i];
    break;
  }
}

if (!sesion) {
  window.location.href = "../Iniciar/iniciar.html";
}

// ----- Helpers -----
function el(id) { return document.getElementById(id); }

function mostrarAlerta(id, tipo, texto) {
  var div = el(id);
  div.className   = "alerta " + tipo;
  div.textContent = texto;
}

function ocultarAlerta(id) {
  var div = el(id);
  div.className   = "alerta oculto";
  div.textContent = "";
}

// ----- Rellenar datos del perfil -----
el("perfil-avatar").textContent  = sesion.nombreCompleto.charAt(0);
el("perfil-nombre").textContent  = sesion.nombreCompleto;
el("perfil-usuario").textContent = "@" + sesion.usuario;
el("perfil-cedula").textContent  = sesion.identificacion;
el("perfil-user").textContent    = "@" + sesion.usuario;
el("perfil-cel").textContent     = sesion.celular;
el("perfil-cuentas").textContent = sesion.cuentas.length + " cuenta(s)";

// ----- Cambiar contraseña -----
el("btn-cambiar").addEventListener("click", function() {
  var antigua   = el("p-antigua").value;
  var nueva     = el("p-nueva").value;
  var confirmar = el("p-confirmar").value;

  ocultarAlerta("alerta-perfil");

  if (!antigua || !nueva || !confirmar) {
    mostrarAlerta("alerta-perfil", "alerta-error", "⚠️ Completa todos los campos.");
    return;
  }
  if (nueva !== confirmar) {
    mostrarAlerta("alerta-perfil", "alerta-error", "⚠️ Las contraseñas nuevas no coinciden.");
    return;
  }

  try {
    sesion.cambiarContrasena(antigua, nueva);
    guardarClientes(clientes);
    mostrarAlerta("alerta-perfil", "alerta-ok", "✅ Contraseña cambiada exitosamente.");
    el("p-antigua").value   = "";
    el("p-nueva").value     = "";
    el("p-confirmar").value = "";
  } catch (e) {
    mostrarAlerta("alerta-perfil", "alerta-error", "❌ " + e.message);
  }
});
