// storage.js — Manejo de persistencia con localStorage
// Serializa y deserializa los objetos Cliente, Cuenta y Movimiento
// para que los saldos, movimientos e historial persistan entre páginas.

import Cliente         from "./Cliente.js";
import CuentaAhorros   from "./CuentaAhorros.js";
import CuentaCorriente from "./CuentaCorriente.js";
import TarjetaCredito  from "./TarjetaCredito.js";
import Movimiento      from "./Movimiento.js";

const CLAVE_CLIENTES = "banco_clientes_v1";

// ----- Datos iniciales (se usan solo si localStorage está vacío) -----
function crearClientesIniciales() {
  var clientes = [];

  var samuel = new Cliente(1, "1001234567", "Samuel Hincapié", "3001234567", "samuel", "1234");
  samuel.agregarCuenta(new CuentaAhorros("AHO-7890", 2500000));
  samuel.agregarCuenta(new CuentaCorriente("CTE-4321", 1800000));
  samuel.agregarCuenta(new TarjetaCredito("TC-8888", 5000000));
  samuel.cuentas[0].consignar(500000);
  samuel.cuentas[1].consignar(300000);
  clientes.push(samuel);

  var maria = new Cliente(2, "1009876543", "María García", "3109876543", "maria", "abcd");
  maria.agregarCuenta(new CuentaAhorros("AHO-002", 800000));
  maria.agregarCuenta(new TarjetaCredito("TC-002", 3000000));
  clientes.push(maria);

  return clientes;
}

// ----- Serializar un Movimiento a objeto plano -----
function serializarMovimiento(mov) {
  return {
    _id:            mov.id,
    _fechaHora:     mov.fechaHora.toISOString(),
    _tipo:          mov.tipo,
    _valor:         mov.valor,
    _saldoPosterior: mov.saldoPosterior
  };
}

// ----- Deserializar un objeto plano a Movimiento -----
function deserializarMovimiento(datos) {
  var mov = Object.create(Movimiento.prototype);
  mov._id            = datos._id;
  mov._fechaHora     = new Date(datos._fechaHora);
  mov._tipo          = datos._tipo;
  mov._valor         = datos._valor;
  mov._saldoPosterior = datos._saldoPosterior;
  return mov;
}

// ----- Serializar una Cuenta a objeto plano -----
function serializarCuenta(cuenta) {
  var tipo = cuenta.constructor.name;
  var datos = {
    _tipo:          tipo,
    _numeroCuenta:  cuenta.numeroCuenta,
    _fechaApertura: cuenta.fechaApertura.toISOString(),
    _estado:        cuenta.estado,
    _movimientos:   cuenta.movimientos.map(serializarMovimiento)
  };

  if (tipo === "TarjetaCredito") {
    datos._cupo  = cuenta.cupo;
    datos._deuda = cuenta.deuda;
  } else {
    datos._saldo = cuenta.saldo;
  }

  if (tipo === "CuentaCorriente") {
    datos._porcentajeSobregiro = cuenta.porcentajeSobregiro;
  }
  if (tipo === "CuentaAhorros") {
    datos._tasaInteres = cuenta.tasaInteres;
  }

  return datos;
}

// ----- Deserializar un objeto plano a la subclase correcta -----
function deserializarCuenta(datos) {
  var cuenta;

  if (datos._tipo === "CuentaAhorros") {
    cuenta = new CuentaAhorros(datos._numeroCuenta, datos._saldo);
    cuenta._tasaInteres = datos._tasaInteres;

  } else if (datos._tipo === "CuentaCorriente") {
    cuenta = new CuentaCorriente(datos._numeroCuenta, datos._saldo);
    cuenta._porcentajeSobregiro = datos._porcentajeSobregiro;

  } else if (datos._tipo === "TarjetaCredito") {
    cuenta = new TarjetaCredito(datos._numeroCuenta, datos._cupo);
    cuenta._deuda = datos._deuda;

  } else {
    return null;
  }

  cuenta._fechaApertura = new Date(datos._fechaApertura);
  cuenta._estado        = datos._estado;
  cuenta._movimientos   = datos._movimientos.map(deserializarMovimiento);

  return cuenta;
}

// ----- Serializar un Cliente a objeto plano -----
function serializarCliente(cliente) {
  return {
    _id:              cliente.id,
    _identificacion:  cliente.identificacion,
    _nombreCompleto:  cliente.nombreCompleto,
    _celular:         cliente.celular,
    _usuario:         cliente.usuario,
    _contrasena:      cliente._contrasena,
    _intentosFallidos: cliente.intentosFallidos,
    _bloqueado:       cliente.bloqueado,
    _cuentas:         cliente.cuentas.map(serializarCuenta)
  };
}

// ----- Deserializar un objeto plano a Cliente -----
function deserializarCliente(datos) {
  var c = new Cliente(
    datos._id,
    datos._identificacion,
    datos._nombreCompleto,
    datos._celular,
    datos._usuario,
    datos._contrasena
  );
  c._intentosFallidos = datos._intentosFallidos;
  c._bloqueado        = datos._bloqueado;
  c._cuentas          = datos._cuentas.map(deserializarCuenta).filter(Boolean);
  return c;
}

// ----- API pública -----

/**
 * Carga todos los clientes desde localStorage.
 * Si no hay datos guardados, crea y guarda los datos iniciales.
 */
export function cargarClientes() {
  try {
    var raw = localStorage.getItem(CLAVE_CLIENTES);
    if (raw) {
      var arr = JSON.parse(raw);
      return arr.map(deserializarCliente);
    }
  } catch (e) {
    console.warn("Error leyendo localStorage, se usan datos iniciales:", e);
  }

  // Primera vez: crear datos iniciales y guardarlos
  var iniciales = crearClientesIniciales();
  guardarClientes(iniciales);
  return iniciales;
}

/**
 * Guarda todos los clientes en localStorage.
 */
export function guardarClientes(clientes) {
  try {
    var datos = clientes.map(serializarCliente);
    localStorage.setItem(CLAVE_CLIENTES, JSON.stringify(datos));
  } catch (e) {
    console.error("Error guardando en localStorage:", e);
  }
}

/**
 * Borra todos los datos guardados (útil para reiniciar).
 */
export function resetearDatos() {
  localStorage.removeItem(CLAVE_CLIENTES);
}
