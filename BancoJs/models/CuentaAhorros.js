import Cuenta from "./Cuenta.js";

export default class CuentaAhorros extends Cuenta {
  constructor(numeroCuenta, saldo) {
    super(numeroCuenta, saldo);
    this._tasaInteres = 0.015; // 1.5% mensual
  }

  get tasaInteres() {
    return this._tasaInteres;
  }

  // Polimorfismo: no permite sobregiro, cobra 1.5% de interes
  retirar(monto) {
    if (monto <= 0) {
      throw new Error("El monto debe ser mayor a cero.");
    }
    if (monto > this._saldo) {
      throw new Error("Saldo insuficiente. La cuenta de ahorros no permite sobregiro.");
    }

    const interes = this.calcularIntereses(monto);
    const totalDescontar = monto + interes;

    if (totalDescontar > this._saldo) {
      throw new Error(
        `Saldo insuficiente al incluir el interés de $${interes.toFixed(0)}.`
      );
    }

    this._saldo -= totalDescontar;
    this.registrarMovimiento("RETIRO", monto);
  }

  calcularIntereses(monto) {
    return monto * this._tasaInteres;
  }

  // Transferir: descuenta directo sin cobrar interes
  transferir(destino, monto) {
    if (destino.numeroCuenta === this._numeroCuenta) {
      throw new Error("No puedes transferir a la misma cuenta.");
    }
    if (monto <= 0) {
      throw new Error("El monto debe ser mayor a cero.");
    }
    if (monto > this._saldo) {
      throw new Error("Saldo insuficiente para la transferencia.");
    }

    this._saldo -= monto;
    this.registrarMovimiento("TRANSFERENCIA_OUT", monto);
    destino.consignar(monto);
  }

  validarDestino(destino) {
    return destino.numeroCuenta !== this._numeroCuenta;
  }
}
