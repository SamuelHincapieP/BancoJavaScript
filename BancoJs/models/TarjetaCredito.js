import Cuenta from "./Cuenta.js";

export default class TarjetaCredito extends Cuenta {
  constructor(numeroCuenta, cupo) {
    super(numeroCuenta, 0);
    this._cupo = cupo;
    this._deuda = 0;
  }

  get cupo() {
    return this._cupo;
  }

  get deuda() {
    return this._deuda;
  }

  get cupoDisponible() {
    return this._cupo - this._deuda;
  }

  // Polimorfismo: retirar = avance en efectivo
  retirar(monto) {
    if (monto <= 0) {
      throw new Error("El monto debe ser mayor a cero.");
    }
    if (monto > this.cupoDisponible) {
      throw new Error(
        `Cupo insuficiente. Cupo disponible: $${this.cupoDisponible.toFixed(0)}`
      );
    }

    this._deuda += monto;
    this.registrarMovimiento("RETIRO", monto);
  }

  // Compra en cuotas - retorna la cuota mensual calculada
  comprar(monto, cuotas) {
    if (monto <= 0) {
      throw new Error("El monto debe ser mayor a cero.");
    }
    if (cuotas < 1) {
      throw new Error("El número de cuotas debe ser mínimo 1.");
    }
    if (monto > this.cupoDisponible) {
      throw new Error(
        `Cupo insuficiente. Disponible: $${this.cupoDisponible.toFixed(0)}`
      );
    }

    this._deuda += monto;
    const tasa = this.calcularTasa(cuotas);
    const cuotaMensual = this.calcularCuotaMensual(monto, cuotas);
    this.registrarMovimiento("COMPRA_TC", monto);
    return cuotaMensual;
  }

  // Pagar deuda de la tarjeta
  pagar(monto) {
    if (monto <= 0) {
      throw new Error("El monto debe ser mayor a cero.");
    }
    if (monto > this._deuda) {
      throw new Error(
        `El pago supera la deuda actual de $${this._deuda.toFixed(0)}.`
      );
    }

    this._deuda -= monto;
    this.registrarMovimiento("PAGO_TC", monto);
  }

  // Tasa segun cuotas (del PDF del profe)
  // <=2: 0%, 3-6: 1.9% mensual, >=7: 2.3% mensual
  calcularTasa(cuotas) {
    if (cuotas <= 2) return 0;
    if (cuotas <= 6) return 0.019;
    return 0.023;
  }

  // Formula de cuota mensual amortizada (del PDF)
  // Cuota = Capital * tasa / (1 - (1 + tasa)^-n)
  calcularCuotaMensual(capital, cuotas) {
    const tasa = this.calcularTasa(cuotas);
    if (tasa === 0) {
      return capital / cuotas;
    }
    return (capital * tasa) / (1 - Math.pow(1 + tasa, -cuotas));
  }

  transferir(destino, monto) {
    if (destino.numeroCuenta === this._numeroCuenta) {
      throw new Error("No puedes transferir a la misma cuenta.");
    }
    if (monto <= 0) {
      throw new Error("El monto debe ser mayor a cero.");
    }
    if (monto > this.cupoDisponible) {
      throw new Error(
        `Cupo insuficiente. Disponible: $${this.cupoDisponible.toFixed(0)}`
      );
    }

    this._deuda += monto;
    this.registrarMovimiento("TRANSFERENCIA_OUT", monto);
    destino.consignar(monto);
  }

  validarDestino(destino) {
    return destino.numeroCuenta !== this._numeroCuenta;
  }
}
