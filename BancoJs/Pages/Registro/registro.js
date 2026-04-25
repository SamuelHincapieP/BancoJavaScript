// registro.js — lógica de la pantalla de registro
import Cliente       from "../../models/Cliente.js";
import CuentaAhorros from "../../models/CuentaAhorros.js";
import { cargarClientes, guardarClientes } from "../../models/storage.js";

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

// Botón ojo
el("btn-ojo").addEventListener("click", function() {
  var input = el("reg-contrasena");
  input.type = input.type === "password" ? "text" : "password";
});

// Botón crear cuenta
el("btn-registrar").addEventListener("click", function() {
  var cedula     = el("reg-cedula").value.trim();
  var nombre     = el("reg-nombre").value.trim();
  var celular    = el("reg-celular").value.trim();
  var usuario    = el("reg-usuario").value.trim();
  var contrasena = el("reg-contrasena").value;
  var confirmar  = el("reg-confirmar").value;

  ocultarAlerta("alerta-registro");

  // Validaciones
  if (!cedula || !nombre || !celular || !usuario || !contrasena || !confirmar) {
    mostrarAlerta("alerta-registro", "alerta-error", "⚠️ Todos los campos son obligatorios.");
    return;
  }
  if (contrasena.length < 4) {
    mostrarAlerta("alerta-registro", "alerta-error", "⚠️ La contraseña debe tener al menos 4 caracteres.");
    return;
  }
  if (contrasena !== confirmar) {
    mostrarAlerta("alerta-registro", "alerta-error", "⚠️ Las contraseñas no coinciden.");
    return;
  }
  if (celular.length < 10) {
    mostrarAlerta("alerta-registro", "alerta-error", "⚠️ El celular debe tener 10 dígitos.");
    return;
  }

  // Cargar clientes actuales y verificar que el usuario no exista
  var clientesActuales = cargarClientes();
  var existe = clientesActuales.some(function(c) { return c.usuario === usuario; });
  if (existe) {
    mostrarAlerta("alerta-registro", "alerta-error", "❌ El usuario \"" + usuario + "\" ya existe.");
    return;
  }

  // Crear nuevo cliente con cuenta de ahorros por defecto
  var nuevoId   = clientesActuales.length > 0
    ? Math.max.apply(null, clientesActuales.map(function(c){ return c.id; })) + 1
    : 1;
  var numCuenta = "AHO-" + String(nuevoId).padStart(3, "0");
  var nuevo     = new Cliente(nuevoId, cedula, nombre, celular, usuario, contrasena);
  nuevo.agregarCuenta(new CuentaAhorros(numCuenta, 0));
  clientesActuales.push(nuevo);
  guardarClientes(clientesActuales);

  mostrarAlerta("alerta-registro", "alerta-ok",
    "✅ ¡Cuenta creada! Bienvenido, " + nombre + ". Ahora inicia sesión.");

  // Limpiar campos
  el("reg-cedula").value      = "";
  el("reg-nombre").value      = "";
  el("reg-celular").value     = "";
  el("reg-usuario").value     = "";
  el("reg-contrasena").value  = "";
  el("reg-confirmar").value   = "";

  // Ir al login después de 2 segundos
  setTimeout(function() {
    window.location.href = "../Iniciar/iniciar.html";
  }, 2000);
});
