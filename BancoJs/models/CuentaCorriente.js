import Cuenta from "./Cuenta.js";

export default class CuentaCorriente extends Cuenta {
  constructor(numeroCuenta, saldo) {
    super(numeroCuenta, saldo);
    this._porcentajeSobregiro = 0.2; // 20%
    this._limiteSobregiro = 0;
  }

  get porcentajeSobregiro() {
    return this._porcentajeSobregiro;
  }

  calcularLimiteSobregiro() {
    if (this._saldo <= 0) return 0;
    return this._saldo * this._porcentajeSobregiro;
  }

  // Polimorfismo: permite sobregiro del 20%
  retirar(monto) {
    if (monto <= 0) {
      throw new Error("El monto debe ser mayor a cero.");
    }

    const disponible = this._saldo + this.calcularLimiteSobregiro();

    if (monto > disponible) {
      throw new Error(
        `Límite excedido. Disponible con sobregiro: $${disponible.toFixed(0)}`
      );
    }

    this._saldo -= monto;
    this.registrarMovimiento("RETIRO", monto);
  }

  transferir(destino, monto) {
    if (destino.numeroCuenta === this._numeroCuenta) {
      throw new Error("No puedes transferir a la misma cuenta.");
    }
    if (monto <= 0) {
      throw new Error("El monto debe ser mayor a cero.");
    }

    const disponible = this._saldo + this.calcularLimiteSobregiro();
    if (monto > disponible) {
      throw new Error(
        `Saldo insuficiente. Disponible: $${disponible.toFixed(0)}`
      );
    }

    this._saldo -= monto;
    this.registrarMovimiento("TRANSFERENCIA_OUT", monto);
    destino.consignar(monto);
  }

  validarDestino(destino) {
    return destino.numeroCuenta !== this._numeroCuenta;
  }
}
