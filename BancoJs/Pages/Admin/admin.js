// admin.js — lógica del Panel Administrador
import { cargarClientes, guardarClientes } from "../../models/storage.js";
import Cliente       from "../../models/Cliente.js";
import CuentaAhorros from "../../models/CuentaAhorros.js";

// ----- Cargar clientes desde localStorage -----
var clientes   = cargarClientes();
var contadorId = clientes.length > 0 ? Math.max.apply(null, clientes.map(function(c){ return c.id; })) + 1 : 1;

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

function buscarPorUsuario(usuario) {
  for (var i = 0; i < clientes.length; i++) {
    if (clientes[i].usuario === usuario) return clientes[i];
  }
  return null;
}

function buscarPorCedula(cedula) {
  for (var i = 0; i < clientes.length; i++) {
    if (clientes[i].identificacion === cedula) return clientes[i];
  }
  return null;
}

// ----- Dibujar la tabla de clientes -----
function dibujarTabla() {
  var tbody = el("tabla-cuerpo");
  tbody.innerHTML = "";

  el("total-clientes").textContent = clientes.length;

  for (var i = 0; i < clientes.length; i++) {
    var c = clientes[i];

    // Crear la fila <tr>
    var fila = document.createElement("tr");

    // Columna #
    var tdNum = document.createElement("td");
    tdNum.textContent = c.id;
    tdNum.style.color = "var(--texto3)";

    // Columna cédula
    var tdCedula = document.createElement("td");
    tdCedula.textContent = c.identificacion;

    // Columna nombre
    var tdNombre = document.createElement("td");
    tdNombre.textContent    = c.nombreCompleto;
    tdNombre.style.fontWeight = "600";

    // Columna usuario
    var tdUsuario = document.createElement("td");
    tdUsuario.textContent = "@" + c.usuario;
    tdUsuario.style.color = "var(--indigo)";

    // Columna estado (badge activo o bloqueado)
    var tdEstado = document.createElement("td");
    var badge    = document.createElement("span");
    badge.className   = c.bloqueado ? "badge-bloqueado" : "badge-activo";
    badge.textContent = c.bloqueado ? "🔒 Bloqueado" : "✅ Activo";
    tdEstado.appendChild(badge);

    // Columna acciones (botones)
    var tdAcciones = document.createElement("td");
    var divBotones = document.createElement("div");
    divBotones.className = "tabla-acciones";

    // Botón desbloquear (solo si está bloqueado)
    if (c.bloqueado) {
      var btnDes = document.createElement("button");
      btnDes.className   = "btn-desbloquear";
      btnDes.textContent = "Desbloquear";

      // Guardar el id del cliente en el botón para usarlo al hacer clic
      btnDes.setAttribute("data-id", c.id);

      btnDes.addEventListener("click", function() {
        var idCliente = parseInt(this.getAttribute("data-id"));
        var cliente   = clientes.find(function(x) { return x.id === idCliente; });
        if (cliente) {
          cliente.desbloquear();
          guardarClientes(clientes);
          dibujarTabla(); // redibujar la tabla con el nuevo estado
        }
      });

      divBotones.appendChild(btnDes);
    }

    // Botón eliminar
    var btnDel = document.createElement("button");
    btnDel.className   = "btn-eliminar";
    btnDel.textContent = "Eliminar";
    btnDel.setAttribute("data-id", c.id);

    btnDel.addEventListener("click", function() {
      if (!confirm("¿Seguro que quieres eliminar este cliente?")) return;

      var idCliente = parseInt(this.getAttribute("data-id"));
      var indice    = clientes.findIndex(function(x) { return x.id === idCliente; });

      if (indice > -1) {
        clientes.splice(indice, 1); // eliminar del array
        guardarClientes(clientes);
        dibujarTabla();             // redibujar la tabla
      }
    });

    divBotones.appendChild(btnDel);
    tdAcciones.appendChild(divBotones);

    // Agregar todas las celdas a la fila
    fila.appendChild(tdNum);
    fila.appendChild(tdCedula);
    fila.appendChild(tdNombre);
    fila.appendChild(tdUsuario);
    fila.appendChild(tdEstado);
    fila.appendChild(tdAcciones);

    tbody.appendChild(fila);
  }
}

// ----- Botón crear cliente -----
el("btn-crear").addEventListener("click", function() {
  var cedula     = el("adm-cedula").value.trim();
  var nombre     = el("adm-nombre").value.trim();
  var celular    = el("adm-celular").value.trim();
  var usuario    = el("adm-usuario").value.trim();
  var contrasena = el("adm-contrasena").value;

  ocultarAlerta("alerta-admin");

  // Validar campos obligatorios
  if (!cedula || !nombre || !celular || !usuario || !contrasena) {
    mostrarAlerta("alerta-admin", "alerta-error", "⚠️ Todos los campos son obligatorios.");
    return;
  }

  // Verificar que no exista ya
  if (buscarPorUsuario(usuario)) {
    mostrarAlerta("alerta-admin", "alerta-error", "❌ El usuario \"" + usuario + "\" ya existe.");
    return;
  }
  if (buscarPorCedula(cedula)) {
    mostrarAlerta("alerta-admin", "alerta-error", "❌ Ya existe un cliente con esa cédula.");
    return;
  }

  // Crear el cliente y darle cuenta de ahorros por defecto
  var nuevo     = new Cliente(contadorId++, cedula, nombre, celular, usuario, contrasena);
  var numCuenta = "AHO-" + String(contadorId).padStart(3, "0");
  nuevo.agregarCuenta(new CuentaAhorros(numCuenta, 0));
  clientes.push(nuevo);
  guardarClientes(clientes);

  mostrarAlerta("alerta-admin", "alerta-ok", "✅ Cliente " + nombre + " creado correctamente.");

  // Limpiar el formulario
  el("adm-cedula").value     = "";
  el("adm-nombre").value     = "";
  el("adm-celular").value    = "";
  el("adm-usuario").value    = "";
  el("adm-contrasena").value = "";

  // Redibujar la tabla con el nuevo cliente
  dibujarTabla();
});

// ----- Cargar la tabla al abrir la página -----
dibujarTabla();
