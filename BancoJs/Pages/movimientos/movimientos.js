// movimientos.js — lógica de transacciones
import { cargarClientes, guardarClientes } from "../../models/storage.js";

// ----- Cargar clientes con saldos reales desde localStorage -----
const clientes = cargarClientes();

// ----- Sesión activa -----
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

var cuentas = sesion.cuentas;

// ----- Helpers -----
function el(id) { return document.getElementById(id); }

function fmt(n) {
  return "$ " + Math.round(n).toLocaleString("es-CO");
}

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

function buscarCuentaEnTodos(numero) {
  for (var i = 0; i < clientes.length; i++) {
    for (var j = 0; j < clientes[i].cuentas.length; j++) {
      if (clientes[i].cuentas[j].numeroCuenta === numero) {
        return clientes[i].cuentas[j];
      }
    }
  }
  return null;
}

// ----- Detectar qué sección abrir por URL -----
// Si venimos del panel con ?seccion=consignar, abrimos esa sección
var params  = new URLSearchParams(window.location.search);
var seccion = params.get("seccion") || "menu";

// ----- Mostrar / Ocultar sub-secciones -----
var SECCIONES = ["menu", "consignar", "retirar", "transferir", "historial", "comprar", "pagar"];

function mostrarSeccion(nombre) {
  // Ocultar todas
  for (var i = 0; i < SECCIONES.length; i++) {
    el("sec-" + SECCIONES[i]).classList.add("oculto");
  }
  // Mostrar la que se pidió
  el("sec-" + nombre).classList.remove("oculto");

  // Marcar la pestaña activa
  var tabs = document.querySelectorAll(".sub-tab");
  for (var j = 0; j < tabs.length; j++) {
    tabs[j].classList.remove("activo");
    if (tabs[j].getAttribute("data-sec") === nombre) {
      tabs[j].classList.add("activo");
    }
  }

  // Inicializar datos de la sección
  if (nombre === "consignar")  iniciarConsignar();
  if (nombre === "retirar")    iniciarRetirar();
  if (nombre === "transferir") iniciarTransferir();
  if (nombre === "historial")  iniciarHistorial();
  if (nombre === "comprar")    iniciarComprar();
  if (nombre === "pagar")      iniciarPagar();
}

// Conectar los botones de las sub-pestañas
var tabs = document.querySelectorAll(".sub-tab");
for (var t = 0; t < tabs.length; t++) {
  tabs[t].addEventListener("click", function() {
    mostrarSeccion(this.getAttribute("data-sec"));
  });
}

// Conectar las cards del menú
el("ir-consignar").addEventListener("click",  function() { mostrarSeccion("consignar");  });
el("ir-retirar").addEventListener("click",    function() { mostrarSeccion("retirar");    });
el("ir-transferir").addEventListener("click", function() { mostrarSeccion("transferir"); });
el("ir-historial").addEventListener("click",  function() { mostrarSeccion("historial");  });
el("ir-comprar").addEventListener("click",    function() { mostrarSeccion("comprar");    });
el("ir-pagar").addEventListener("click",      function() { mostrarSeccion("pagar");      });

// ----- Llenar selects de cuentas -----
function llenarSelect(idSelect, soloTC) {
  var sel = el(idSelect);
  sel.innerHTML = "";

  for (var i = 0; i < cuentas.length; i++) {
    var cuenta = cuentas[i];
    // Si soloTC es true, solo agregar tarjetas de crédito
    if (soloTC && cuenta.constructor.name !== "TarjetaCredito") continue;

    var opcion = document.createElement("option");
    opcion.value = i; // índice real en el array
    if (cuenta.constructor.name === "TarjetaCredito") {
      opcion.textContent = "TC — " + cuenta.numeroCuenta +
        " | Disp: " + fmt(cuenta.cupoDisponible) +
        " | Deuda: " + fmt(cuenta.deuda);
    } else {
      opcion.textContent = cuenta.constructor.name + " — " + cuenta.numeroCuenta;
    }
    sel.appendChild(opcion);
  }
}

// ----- Texto de saldo disponible -----
function textoSaldo(cuenta) {
  var tipo = cuenta.constructor.name;
  if (tipo === "CuentaCorriente") {
    var disp = cuenta.saldo + cuenta.calcularLimiteSobregiro();
    return "💡 Saldo: <strong>" + fmt(cuenta.saldo) +
           "</strong> · Con sobregiro: <strong>" + fmt(disp) + "</strong>";
  }
  if (tipo === "TarjetaCredito") {
    return "💡 Cupo disponible: <strong>" + fmt(cuenta.cupoDisponible) + "</strong>";
  }
  return "💡 Saldo disponible: <strong>" + fmt(cuenta.saldo) + "</strong>";
}

// ----- Texto de info de TC -----
function textoTC(tc) {
  var colorDeuda = tc.deuda > 0 ? "#dc2626" : "#059669";
  return "<strong>Cupo total:</strong> " + fmt(tc.cupo) +
    " &nbsp;·&nbsp; <strong>Disponible:</strong> " + fmt(tc.cupoDisponible) +
    " &nbsp;·&nbsp; <strong>Deuda:</strong> <span style='color:" + colorDeuda + ";'>" +
    fmt(tc.deuda) + "</span>";
}

// ======================
//  CONSIGNAR
// ======================
function iniciarConsignar() {
  llenarSelect("cons-cuenta", false);
  actualizarInfoCons();
  el("cons-cuenta").onchange = actualizarInfoCons;
}

function actualizarInfoCons() {
  var idx    = parseInt(el("cons-cuenta").value);
  var cuenta = cuentas[idx];
  if (!cuenta) return;
  var saldo = cuenta.constructor.name === "TarjetaCredito"
    ? fmt(cuenta.cupoDisponible) : fmt(cuenta.saldo);
  el("cons-info").innerHTML = "💡 Saldo actual: <strong>" + saldo + "</strong>";
}

el("btn-consignar").addEventListener("click", function() {
  ocultarAlerta("alerta-consignar");
  var idx   = parseInt(el("cons-cuenta").value);
  var monto = parseFloat(el("cons-monto").value);

  if (!monto || monto <= 0) {
    mostrarAlerta("alerta-consignar", "alerta-error", "⚠️ Ingresa un monto válido mayor a cero.");
    return;
  }
  try {
    cuentas[idx].consignar(monto);
    guardarClientes(clientes);
    mostrarAlerta("alerta-consignar", "alerta-ok", "✅ Consignación de " + fmt(monto) + " exitosa.");
    el("cons-monto").value = "";
    actualizarInfoCons();
  } catch (e) {
    mostrarAlerta("alerta-consignar", "alerta-error", "❌ " + e.message);
  }
});

// ======================
//  RETIRAR
// ======================
function iniciarRetirar() {
  llenarSelect("ret-cuenta", false);
  actualizarInfoRet();
  el("ret-cuenta").onchange = actualizarInfoRet;
}

function actualizarInfoRet() {
  var idx    = parseInt(el("ret-cuenta").value);
  var cuenta = cuentas[idx];
  if (cuenta) el("ret-info").innerHTML = textoSaldo(cuenta);
}

el("btn-retirar").addEventListener("click", function() {
  ocultarAlerta("alerta-retirar");
  var idx   = parseInt(el("ret-cuenta").value);
  var monto = parseFloat(el("ret-monto").value);

  if (!monto || monto <= 0) {
    mostrarAlerta("alerta-retirar", "alerta-error", "⚠️ Ingresa un monto válido mayor a cero.");
    return;
  }
  try {
    cuentas[idx].retirar(monto);
    guardarClientes(clientes);
    mostrarAlerta("alerta-retirar", "alerta-ok", "✅ Retiro de " + fmt(monto) + " exitoso.");
    el("ret-monto").value = "";
    actualizarInfoRet();
  } catch (e) {
    mostrarAlerta("alerta-retirar", "alerta-error", "❌ " + e.message);
  }
});

// ======================
//  TRANSFERIR
// ======================
function iniciarTransferir() {
  llenarSelect("trf-origen", false);
  actualizarInfoTrf();
  el("trf-origen").onchange = actualizarInfoTrf;
}

function actualizarInfoTrf() {
  var idx    = parseInt(el("trf-origen").value);
  var cuenta = cuentas[idx];
  if (cuenta) el("trf-info").innerHTML = textoSaldo(cuenta);
}

el("btn-transferir").addEventListener("click", function() {
  ocultarAlerta("alerta-transferir");
  var idx     = parseInt(el("trf-origen").value);
  var destino = el("trf-destino").value.trim().toUpperCase();
  var monto   = parseFloat(el("trf-monto").value);

  if (!monto || monto <= 0) {
    mostrarAlerta("alerta-transferir", "alerta-error", "⚠️ Ingresa un monto válido mayor a cero.");
    return;
  }
  if (!destino) {
    mostrarAlerta("alerta-transferir", "alerta-error", "⚠️ Ingresa el número de cuenta destino.");
    return;
  }

  var cuentaDestino = buscarCuentaEnTodos(destino);
  if (!cuentaDestino) {
    mostrarAlerta("alerta-transferir", "alerta-error", "❌ Cuenta \"" + destino + "\" no encontrada.");
    return;
  }
  if (cuentaDestino.numeroCuenta === cuentas[idx].numeroCuenta) {
    mostrarAlerta("alerta-transferir", "alerta-error", "❌ No puedes transferir a la misma cuenta.");
    return;
  }

  try {
    cuentas[idx].transferir(cuentaDestino, monto);
    guardarClientes(clientes);
    mostrarAlerta("alerta-transferir", "alerta-ok",
      "✅ Transferencia de " + fmt(monto) + " a " + destino + " exitosa.");
    el("trf-monto").value   = "";
    el("trf-destino").value = "";
    actualizarInfoTrf();
  } catch (e) {
    mostrarAlerta("alerta-transferir", "alerta-error", "❌ " + e.message);
  }
});

// ======================
//  HISTORIAL
// ======================
var ICONOS = {
  CONSIGNACION: "📥", RETIRO: "📤",
  TRANSFERENCIA_OUT: "📤", TRANSFERENCIA_IN: "📥",
  COMPRA_TC: "🛍️", PAGO_TC: "💳"
};
var SALIDAS = ["RETIRO", "TRANSFERENCIA_OUT", "COMPRA_TC"];

function iniciarHistorial() {
  llenarSelect("hist-cuenta", false);
  dibujarHistorial();
  el("hist-cuenta").onchange = dibujarHistorial;
}

function dibujarHistorial() {
  var idx    = parseInt(el("hist-cuenta").value) || 0;
  var cuenta = cuentas[idx];
  var lista  = el("hist-lista");
  lista.innerHTML = "";

  if (!cuenta) return;

  var movs = cuenta.obtenerMovimientos();

  if (movs.length === 0) {
    var p = document.createElement("p");
    p.className   = "historial-vacio";
    p.textContent = "📭 Sin movimientos aún";
    lista.appendChild(p);
    return;
  }

  for (var i = 0; i < movs.length; i++) {
    var mov      = movs[i];
    var esSalida = SALIDAS.indexOf(mov.tipo) !== -1;

    var fila = document.createElement("div");
    fila.className = "historial-fila";

    var iconoDiv       = document.createElement("div");
    iconoDiv.className = "historial-icono " + (esSalida ? "historial-icono-salida" : "historial-icono-entrada");
    iconoDiv.textContent = ICONOS[mov.tipo] || "💱";

    var infoDiv  = document.createElement("div");
    infoDiv.className = "historial-info";

    var tipoP    = document.createElement("p");
    tipoP.className   = "historial-tipo";
    tipoP.textContent = mov.tipo;

    var fechaP   = document.createElement("p");
    fechaP.className   = "historial-fecha";
    fechaP.textContent = mov.fechaFormateada;

    infoDiv.appendChild(tipoP);
    infoDiv.appendChild(fechaP);

    var montoDiv = document.createElement("div");
    montoDiv.className = "historial-monto";

    var valorP   = document.createElement("p");
    valorP.className   = "historial-valor " + (esSalida ? "historial-valor-salida" : "historial-valor-entrada");
    valorP.textContent = (esSalida ? "–" : "+") + fmt(mov.valor);

    var saldoP   = document.createElement("p");
    saldoP.className   = "historial-saldo";
    saldoP.textContent = "Saldo: " + fmt(mov.saldoPosterior);

    montoDiv.appendChild(valorP);
    montoDiv.appendChild(saldoP);

    fila.appendChild(iconoDiv);
    fila.appendChild(infoDiv);
    fila.appendChild(montoDiv);
    lista.appendChild(fila);
  }
}

// ======================
//  COMPRAR TC
// ======================
function iniciarComprar() {
  llenarSelect("comp-tc", true);
  actualizarInfoTC_Comprar();
  el("comp-tc").onchange = actualizarInfoTC_Comprar;
}

function actualizarInfoTC_Comprar() {
  var idx = parseInt(el("comp-tc").value);
  var tc  = cuentas[idx];
  if (tc) el("comp-info").innerHTML = textoTC(tc);
}

el("comp-monto").addEventListener("input", calcularCuotaPreview);
el("comp-cuotas").addEventListener("change", calcularCuotaPreview);

function calcularCuotaPreview() {
  var monto  = parseFloat(el("comp-monto").value) || 0;
  var cuotas = parseInt(el("comp-cuotas").value)  || 1;
  var idx    = parseInt(el("comp-tc").value);
  var tc     = cuentas[idx];
  var prev   = el("cuota-preview");

  if (monto > 0 && tc && tc.constructor.name === "TarjetaCredito") {
    var cuota = tc.calcularCuotaMensual(monto, cuotas);
    var tasa  = tc.calcularTasa(cuotas);

    el("cuota-valor").textContent = fmt(cuota) + " / mes";
    el("cuota-extra").textContent = tasa === 0
      ? "¡Sin interés! 🎉"
      : "Tasa: " + (tasa * 100).toFixed(1) + "% mensual · Total: " + fmt(cuota * cuotas);

    prev.classList.remove("oculto");
  } else {
    prev.classList.add("oculto");
  }
}

el("btn-comprar").addEventListener("click", function() {
  ocultarAlerta("alerta-comprar");
  var idx    = parseInt(el("comp-tc").value);
  var monto  = parseFloat(el("comp-monto").value);
  var cuotas = parseInt(el("comp-cuotas").value);

  if (!monto || monto <= 0) {
    mostrarAlerta("alerta-comprar", "alerta-error", "⚠️ Ingresa un monto válido mayor a cero.");
    return;
  }
  try {
    var cuota = cuentas[idx].comprar(monto, cuotas);
    guardarClientes(clientes);
    mostrarAlerta("alerta-comprar", "alerta-ok",
      "✅ Compra de " + fmt(monto) + " en " + cuotas + " cuota(s). Cuota: " + fmt(cuota) + "/mes");
    el("comp-monto").value = "";
    el("cuota-preview").classList.add("oculto");
    actualizarInfoTC_Comprar();
  } catch (e) {
    mostrarAlerta("alerta-comprar", "alerta-error", "❌ " + e.message);
  }
});

// ======================
//  PAGAR TC
// ======================
function iniciarPagar() {
  llenarSelect("pag-tc", true);
  actualizarInfoTC_Pagar();
  el("pag-tc").onchange = actualizarInfoTC_Pagar;
}

function actualizarInfoTC_Pagar() {
  var idx = parseInt(el("pag-tc").value);
  var tc  = cuentas[idx];
  if (tc) el("pag-info").innerHTML = textoTC(tc);
}

el("btn-pagar").addEventListener("click", function() {
  ocultarAlerta("alerta-pagar");
  var idx   = parseInt(el("pag-tc").value);
  var monto = parseFloat(el("pag-monto").value);

  if (!monto || monto <= 0) {
    mostrarAlerta("alerta-pagar", "alerta-error", "⚠️ Ingresa un monto válido mayor a cero.");
    return;
  }
  try {
    cuentas[idx].pagar(monto);
    guardarClientes(clientes);
    mostrarAlerta("alerta-pagar", "alerta-ok",
      "✅ Pago de " + fmt(monto) + " aplicado. Deuda restante: " + fmt(cuentas[idx].deuda));
    el("pag-monto").value = "";
    actualizarInfoTC_Pagar();
  } catch (e) {
    mostrarAlerta("alerta-pagar", "alerta-error", "❌ " + e.message);
  }
});

// ----- Abrir la sección correcta al cargar -----
mostrarSeccion(seccion);
