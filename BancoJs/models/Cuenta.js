import Movimiento from "./Movimiento.js";

export default class Cuenta {
  constructor(numeroCuenta, saldo) {
    this._numeroCuenta = numeroCuenta;
    this._saldo = saldo;
    this._fechaApertura = new Date();
    this._estado = "ACTIVA";
    this._movimientos = [];
  }

  get numeroCuenta() {
    return this._numeroCuenta;
  }

  get saldo() {
    return this._saldo;
  }

  get fechaApertura() {
    return this._fechaApertura;
  }

  get estado() {
    return this._estado;
  }

  get movimientos() {
    return [...this._movimientos];
  }

  consignar(monto) {
    if (monto <= 0) return;

    this._saldo += monto;
    this.registrarMovimiento("CONSIGNACION", monto);
  }

  retirar(monto) {
    throw new Error("Metodo abstracto");
  }

  registrarMovimiento(tipo, monto) {
    const mov = new Movimiento(tipo, monto, this._saldo);
    this._movimientos.push(mov);
  }

  // Retorna los movimientos del mas reciente al mas antiguo
  obtenerMovimientos() {
    return [...this._movimientos].reverse();
  }

  consultarSaldo() {
    return this._saldo;
  }
}
