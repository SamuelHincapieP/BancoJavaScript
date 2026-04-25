// panel.js — lógica del dashboard
import { cargarClientes } from "../../models/storage.js";

// Cargar clientes con saldos reales desde localStorage
const clientes = cargarClientes();

// ----- Saber quién está logueado -----
var usuarioActivo = sessionStorage.getItem("sesion_usuario") || "samuel";
var sesion = null;

for (var i = 0; i < clientes.length; i++) {
  if (clientes[i].usuario === usuarioActivo) {
    sesion = clientes[i];
    break;
  }
}

// Si no hay sesión, volver al login
if (!sesion) {
  window.location.href = "../Iniciar/iniciar.html";
}

// ----- Helpers -----
function el(id)  { return document.getElementById(id); }

function fmt(n) {
  return "$ " + Math.round(n).toLocaleString("es-CO");
}

function mask(s) {
  var solo = s.replace(/[^A-Z0-9]/gi, "");
  if (solo.length <= 4) return solo;
  return "**** **** **** " + solo.slice(-4).toUpperCase();
}

// ----- Rellenar datos del header -----
var nombreCorto = sesion.nombreCompleto.split(" ")[0];
el("chip-inicial").textContent = sesion.nombreCompleto.charAt(0);
el("chip-nombre").textContent  = nombreCorto;

// ----- Saludo y fecha -----
el("saludo-texto").textContent = "👋 Hola, " + nombreCorto + "!";
el("saludo-fecha").textContent = new Date().toLocaleDateString("es-CO", {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric"
});

// ----- Rellenar banner con la primera cuenta -----
var cuentas = sesion.cuentas;
var primera = cuentas[0];

function rellenarBanner(cuenta) {
  var tipo = cuenta.constructor.name;

  if (tipo === "TarjetaCredito") {
    el("banner-label").textContent = "Cupo Disponible";
    el("banner-valor").textContent = fmt(cuenta.cupoDisponible);
    el("banner-extra").innerHTML =
      "Cupo total: <span>" + fmt(cuenta.cupo) + "</span>" +
      " &nbsp;·&nbsp; Deuda: <span style='color:#fca5a5'>" + fmt(cuenta.deuda) + "</span>";

  } else if (tipo === "CuentaCorriente") {
    el("banner-label").textContent = "Saldo Disponible";
    el("banner-valor").textContent = fmt(cuenta.saldo);
    el("banner-extra").innerHTML =
      "Sobregiro disponible: <span>" + fmt(cuenta.calcularLimiteSobregiro()) + "</span>";

  } else {
    el("banner-label").textContent = "Saldo";
    el("banner-valor").textContent = fmt(cuenta.saldo);
    el("banner-extra").innerHTML = "Tasa de interés al retirar: <span>1.5%</span>";
  }

  el("banner-numero").textContent = mask(cuenta.numeroCuenta);
}

rellenarBanner(primera);

// ----- Generar tarjetas de productos -----
var grid = el("productos-grid");

for (var j = 0; j < cuentas.length; j++) {
  var cuenta = cuentas[j];
  var tipo   = cuenta.constructor.name;

  var icono, colorFondo, colorLinea, nombreTipo, valorPrincipal, detalle;

  if (tipo === "CuentaAhorros") {
    icono          = "💰";
    colorFondo     = "#dbeafe";
    colorLinea     = "#2563eb";
    nombreTipo     = "Cuenta Ahorros";
    valorPrincipal = fmt(cuenta.saldo);
    detalle        = "1.5% al retirar";

  } else if (tipo === "CuentaCorriente") {
    icono          = "🏛️";
    colorFondo     = "#ede9fe";
    colorLinea     = "#7c3aed";
    nombreTipo     = "Cta. Corriente";
    valorPrincipal = fmt(cuenta.saldo);
    detalle        = "Sobregiro: " + fmt(cuenta.calcularLimiteSobregiro());

  } else {
    icono          = "💳";
    colorFondo     = "#cffafe";
    colorLinea     = "#0891b2";
    nombreTipo     = "Tarjeta Crédito";
    valorPrincipal = fmt(cuenta.cupoDisponible);
    detalle        = "Deuda: " + fmt(cuenta.deuda);
  }

  // Crear el elemento <div> de la tarjeta
  var tarjeta = document.createElement("div");
  tarjeta.className = "producto-card";

  tarjeta.innerHTML =
    '<div class="producto-linea" style="background:' + colorLinea + ';"></div>' +
    '<div class="producto-top">' +
      '<div class="producto-icono-div" style="background:' + colorFondo + ';">' + icono + '</div>' +
      '<span class="badge-activa">ACTIVA</span>' +
    '</div>' +
    '<p class="producto-tipo">'   + nombreTipo     + '</p>' +
    '<p class="producto-numero">' + mask(cuenta.numeroCuenta) + '</p>' +
    '<p class="producto-valor">'  + valorPrincipal + '</p>' +
    '<p class="producto-detalle">' + detalle       + '</p>';

  // Al hacer clic: actualizar el banner con esa cuenta
  (function(c) {
    tarjeta.addEventListener("click", function() {
      rellenarBanner(c);
    });
  })(cuenta);

  grid.appendChild(tarjeta);
}
