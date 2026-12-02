/* ==========================================================
   Tienda El Ahorro - Sistema de ventas
   Estudiante: Jade Oroná - 7mo 5ta - EET N°1 Coronel Brandsen
   Docente: Carabelli

   Qué hace este archivo:
   1. Registra productos (con validación)
   2. Arma el carrito de compras (agregar, modificar, quitar)
   3. Calcula subtotal, descuentos, IVA y total
   4. Genera el ticket de venta
   5. Prepara los datos para enviarlos a procesar_venta.php
   ========================================================== */

// ==========================================================
// CONSTANTES (const): valores que no cambian durante el programa
// ==========================================================
const IVA = 0.21;                     // 21% de IVA
const DESCUENTO_CONTADO = 0.10;       // 10% por pago al contado
const DESCUENTO_MONTO_ALTO = 0.15;    // 15% por compras mayores al monto mínimo
const DESCUENTO_FRECUENTE = 0.05;     // 5% por ser cliente frecuente
const DESCUENTO_MAXIMO = 0.20;        // los descuentos son acumulables hasta 20%
const MONTO_PARA_DESCUENTO = 50000;   // monto desde el cual se aplica el 15%
const STOCK_BAJO = 5;                 // desde este stock se marca en rojo
const CLAVE_PRODUCTOS = 'elahorro_productos';
const CLAVE_TICKET = 'elahorro_contador_ticket';

// OBJETO con los datos de la tienda
const TIENDA = {
  nombre: 'Tienda El Ahorro',
  ciudad: 'Coronel Brandsen',
  leyenda: 'Gracias por su compra'
};

// ARRAY de objetos: productos de ejemplo para poder probar el sistema
const PRODUCTOS_EJEMPLO = [
  { codigo: 'A001', nombre: 'Yerba mate 1kg', precio: 4200, stock: 40, categoria: 'Almacén' },
  { codigo: 'A002', nombre: 'Fideos tirabuzón 500g', precio: 1500, stock: 60, categoria: 'Almacén' },
  { codigo: 'B001', nombre: 'Gaseosa cola 2,25L', precio: 3100, stock: 35, categoria: 'Bebidas' },
  { codigo: 'L001', nombre: 'Leche entera 1L', precio: 1400, stock: 50, categoria: 'Lácteos' },
  { codigo: 'H001', nombre: 'Detergente 750ml', precio: 2300, stock: 25, categoria: 'Limpieza' },
  { codigo: 'E001', nombre: 'Microondas 20L', precio: 185000, stock: 5, categoria: 'Electro' }
];

// ==========================================================
// VARIABLES GLOBALES (let): cambian mientras se usa el sistema
// ==========================================================
let productos = [];        // ARRAY 1: todos los productos registrados
let carrito = [];          // ARRAY 2: productos que el cliente va a comprar
let contadorTicket = 1;    // número del próximo ticket
let ultimaVenta = null;    // datos de la última venta finalizada

// ==========================================================
// FUNCIONES AUXILIARES
// ==========================================================

// Convierte un número en precio con formato argentino: $ 1.234,50
function formatearPrecio(valor) {
  return valor.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
}

// Redondea a 2 decimales para evitar errores de coma flotante
function redondear(valor) {
  return Math.round(valor * 100) / 100;
}

// Evita que un texto escrito por el usuario se interprete como HTML
function escaparHTML(texto) {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Muestra un mensaje debajo de un formulario (tipo: 'ok' o 'error')
function mostrarMensaje(idElemento, texto, tipo) {
  const elemento = document.getElementById(idElemento);
  elemento.textContent = texto;
  elemento.className = 'mensaje ' + tipo;
}

// Marca un campo con error (borde rojo)
function marcarInvalido(idCampo) {
  document.getElementById(idCampo).classList.add('invalido');
}

// Quita las marcas de error de todos los campos de un formulario
function limpiarErrores(idFormulario) {
  const marcados = document.querySelectorAll('#' + idFormulario + ' .invalido');
  marcados.forEach(function (campo) {
    campo.classList.remove('invalido');
  });
}

// Busca un producto por código usando un bucle for. Devuelve null si no existe
function buscarProducto(codigo) {
  for (let i = 0; i < productos.length; i++) {
    if (productos[i].codigo === codigo) {
      return productos[i];
    }
  }
  return null;
}

// Guarda productos y número de ticket en el navegador (funciona sin internet)
function guardarDatos() {
  try {
    localStorage.setItem(CLAVE_PRODUCTOS, JSON.stringify(productos));
    localStorage.setItem(CLAVE_TICKET, String(contadorTicket));
  } catch (error) {
    console.warn('No se pudieron guardar los datos en el navegador:', error);
  }
}

// Carga lo guardado. Si no hay nada, usa los productos de ejemplo
function cargarDatos() {
  let productosGuardados = null;
  let ticketGuardado = null;

  try {
    productosGuardados = localStorage.getItem(CLAVE_PRODUCTOS);
    ticketGuardado = localStorage.getItem(CLAVE_TICKET);
    if (productosGuardados) {
      productos = JSON.parse(productosGuardados);
    }
  } catch (error) {
    console.warn('No se pudieron leer los datos guardados:', error);
    productosGuardados = null;
  }

  if (!productosGuardados) {
    // Copiamos cada objeto de ejemplo para no modificar la constante original
    productos = PRODUCTOS_EJEMPLO.map(function (p) {
      return Object.assign({}, p);
    });
  }

  if (ticketGuardado) {
    contadorTicket = parseInt(ticketGuardado, 10) || 1;
  }
}

// ==========================================================
// 1. REGISTRO DE PRODUCTOS
// ==========================================================

// Valida el formulario y agrega un producto nuevo al array "productos"
function agregarProducto(evento) {
  evento.preventDefault(); // evita que la página se recargue
  limpiarErrores('form-producto');

  // Leemos los valores de los campos
  const codigo = document.getElementById('prod-codigo').value.trim().toUpperCase();
  const nombre = document.getElementById('prod-nombre').value.trim();
  const precio = parseFloat(document.getElementById('prod-precio').value);
  const stock = parseInt(document.getElementById('prod-stock').value, 10);
  const categoria = document.getElementById('prod-categoria').value;
  let errores = [];

  // Validaciones (if - else if - else)
  if (codigo === '') {
    errores.push('Ingresá un código.');
    marcarInvalido('prod-codigo');
  } else if (buscarProducto(codigo) !== null) {
    errores.push('Ya existe un producto con el código ' + codigo + '.');
    marcarInvalido('prod-codigo');
  }

  if (nombre.length < 2) {
    errores.push('El nombre debe tener al menos 2 letras.');
    marcarInvalido('prod-nombre');
  }

  if (isNaN(precio) || precio <= 0) {
    errores.push('El precio debe ser mayor a 0.');
    marcarInvalido('prod-precio');
  }

  if (isNaN(stock) || stock < 0) {
    errores.push('El stock debe ser 0 o más.');
    marcarInvalido('prod-stock');
  }

  if (categoria === '') {
    errores.push('Elegí una categoría.');
    marcarInvalido('prod-categoria');
  }

  // Si hubo errores, los mostramos y no guardamos nada
  if (errores.length > 0) {
    mostrarMensaje('msg-producto', errores.join(' '), 'error');
    return;
  }

  // OBJETO que representa al producto nuevo
  const productoNuevo = {
    codigo: codigo,
    nombre: nombre,
    precio: precio,
    stock: stock,
    categoria: categoria
  };

  productos.push(productoNuevo);
  guardarDatos();
  mostrarProductos();
  document.getElementById('form-producto').reset();
  mostrarMensaje('msg-producto', 'Producto "' + nombre + '" guardado.', 'ok');
}

// Dibuja la tabla de productos disponibles usando forEach
function mostrarProductos() {
  const cuerpo = document.getElementById('lista-productos');
  let filas = '';

  if (productos.length === 0) {
    cuerpo.innerHTML = '<tr><td colspan="7">No hay productos registrados.</td></tr>';
    return;
  }

  productos.forEach(function (producto) {
    const sinStock = producto.stock === 0;
    const claseStock = producto.stock <= STOCK_BAJO ? 'stock-bajo' : '';
    const codigoSeguro = escaparHTML(producto.codigo);

    filas += '<tr>' +
      '<td>' + codigoSeguro + '</td>' +
      '<td>' + escaparHTML(producto.nombre) + '</td>' +
      '<td>' + escaparHTML(producto.categoria) + '</td>' +
      '<td>' + formatearPrecio(producto.precio) + '</td>' +
      '<td class="' + claseStock + '">' + producto.stock + '</td>' +
      '<td><input type="number" min="1" max="' + producto.stock + '" value="1"' +
        (sinStock ? ' disabled' : '') + ' aria-label="Cantidad de ' + escaparHTML(producto.nombre) + '"></td>' +
      '<td><button type="button" class="btn btn-principal btn-chico" data-codigo="' + codigoSeguro + '"' +
        (sinStock ? ' disabled' : '') + '>' + (sinStock ? 'Sin stock' : 'Agregar') + '</button></td>' +
      '</tr>';
  });

  cuerpo.innerHTML = filas;
}

// Se ejecuta al hacer clic en la tabla de productos (botones "Agregar")
function clickEnProductos(evento) {
  const boton = evento.target.closest('button[data-codigo]');
  if (!boton) {
    return; // el clic no fue en un botón
  }
  const fila = boton.closest('tr');
  const cantidad = parseInt(fila.querySelector('input').value, 10);
  agregarAlCarrito(boton.dataset.codigo, cantidad);
}

// ==========================================================
// 2. CARRITO DE COMPRAS
// ==========================================================

// Agrega una cantidad de un producto al carrito, controlando el stock
function agregarAlCarrito(codigo, cantidad) {
  const producto = buscarProducto(codigo);
  let itemEnCarrito = null;

  if (producto === null) {
    mostrarMensaje('msg-carrito', 'El producto no existe.', 'error');
    return;
  }

  if (isNaN(cantidad) || cantidad < 1) {
    mostrarMensaje('msg-carrito', 'La cantidad debe ser 1 o más.', 'error');
    return;
  }

  // Buscamos si el producto ya está en el carrito (bucle for)
  for (let i = 0; i < carrito.length; i++) {
    if (carrito[i].codigo === codigo) {
      itemEnCarrito = carrito[i];
    }
  }

  const cantidadActual = itemEnCarrito !== null ? itemEnCarrito.cantidad : 0;

  // No se puede llevar más que el stock disponible
  if (cantidadActual + cantidad > producto.stock) {
    mostrarMensaje('msg-carrito',
      'Stock insuficiente: de "' + producto.nombre + '" quedan ' + producto.stock +
      ' y ya tenés ' + cantidadActual + ' en el carrito.', 'error');
    return;
  }

  if (itemEnCarrito !== null) {
    itemEnCarrito.cantidad += cantidad;      // ya estaba: sumamos
  } else {
    carrito.push({                           // OBJETO nuevo en el carrito
      codigo: producto.codigo,
      nombre: producto.nombre,
      precio: producto.precio,
      cantidad: cantidad
    });
  }

  mostrarMensaje('msg-carrito', 'Agregaste ' + cantidad + ' x ' + producto.nombre + '.', 'ok');
  mostrarCarrito();
}

// Cambia la cantidad de un producto que ya está en el carrito
function cambiarCantidad(codigo, textoCantidad) {
  const nuevaCantidad = parseInt(textoCantidad, 10);
  const producto = buscarProducto(codigo);

  if (isNaN(nuevaCantidad) || nuevaCantidad < 1) {
    mostrarMensaje('msg-carrito', 'La cantidad debe ser 1 o más. Para sacarlo usá "Quitar".', 'error');
  } else if (nuevaCantidad > producto.stock) {
    mostrarMensaje('msg-carrito', 'Solo hay ' + producto.stock + ' unidades de "' + producto.nombre + '".', 'error');
  } else {
    carrito.forEach(function (item) {
      if (item.codigo === codigo) {
        item.cantidad = nuevaCantidad;
      }
    });
    mostrarMensaje('msg-carrito', '', 'ok');
  }

  mostrarCarrito(); // se vuelve a dibujar (restaura el valor si hubo error)
}

// Elimina un producto del carrito
function quitarDelCarrito(codigo) {
  carrito = carrito.filter(function (item) {
    return item.codigo !== codigo;
  });
  mostrarMensaje('msg-carrito', 'Producto quitado del carrito.', 'ok');
  mostrarCarrito();
}

// Deja el carrito sin productos
function vaciarCarrito() {
  carrito = [];
  mostrarMensaje('msg-carrito', 'Carrito vaciado.', 'ok');
  mostrarCarrito();
}

// Dibuja el carrito en pantalla y actualiza el total en tiempo real
function mostrarCarrito() {
  const cuerpo = document.getElementById('lista-carrito');
  const tabla = document.getElementById('tabla-carrito');
  const aviso = document.getElementById('carrito-vacio');
  let filas = '';
  let totalParcial = 0;

  // Si no hay productos mostramos el aviso y ocultamos la tabla
  tabla.hidden = carrito.length === 0;
  aviso.hidden = carrito.length > 0;

  carrito.forEach(function (item) {
    const subtotalItem = item.precio * item.cantidad;
    totalParcial += subtotalItem;
    const codigoSeguro = escaparHTML(item.codigo);

    filas += '<tr>' +
      '<td>' + escaparHTML(item.nombre) + '</td>' +
      '<td>' + formatearPrecio(item.precio) + '</td>' +
      '<td><input type="number" min="1" value="' + item.cantidad + '" data-codigo="' + codigoSeguro +
        '" aria-label="Cantidad de ' + escaparHTML(item.nombre) + '"></td>' +
      '<td>' + formatearPrecio(subtotalItem) + '</td>' +
      '<td><button type="button" class="btn btn-peligro btn-chico" data-accion="quitar" data-codigo="' +
        codigoSeguro + '">Quitar</button></td>' +
      '</tr>';
  });

  cuerpo.innerHTML = filas;
  document.getElementById('total-parcial').textContent = formatearPrecio(totalParcial);
  mostrarTotales();
}

// Clic en el carrito: botón "Quitar"
function clickEnCarrito(evento) {
  const boton = evento.target.closest('button[data-accion="quitar"]');
  if (boton) {
    quitarDelCarrito(boton.dataset.codigo);
  }
}

// Cambio en el carrito: se modificó una cantidad
function cambioEnCarrito(evento) {
  const campo = evento.target;
  if (campo.matches('input[data-codigo]')) {
    cambiarCantidad(campo.dataset.codigo, campo.value);
  }
}

// ==========================================================
// 3. CÁLCULO DE TOTALES Y DESCUENTOS
// ==========================================================

// Calcula subtotal, descuentos, IVA y total. Devuelve un OBJETO con los resultados
function calcularTotales() {
  let subtotal = 0;
  let porcentaje = 0;          // suma de los porcentajes de descuento
  let detalle = [];            // texto que explica cada descuento
  const formaPago = document.getElementById('forma-pago').value;
  const esFrecuente = document.getElementById('cli-frecuente').checked;

  // Subtotal: recorremos el carrito con un bucle for
  for (let i = 0; i < carrito.length; i++) {
    subtotal += carrito[i].precio * carrito[i].cantidad;
  }
  subtotal = redondear(subtotal);

  // Descuento según la forma de pago (switch)
  switch (formaPago) {
    case 'contado':
      porcentaje += DESCUENTO_CONTADO;
      detalle.push('10% por pago al contado');
      break;
    case 'debito':
    case 'credito':
      detalle.push('Pago con tarjeta: sin descuento por forma de pago');
      break;
    default:
      detalle.push('Elegí la forma de pago para ver si tiene descuento');
  }

  // Descuento según el monto de la compra (if - else if - else)
  if (subtotal > MONTO_PARA_DESCUENTO) {
    porcentaje += DESCUENTO_MONTO_ALTO;
    detalle.push('15% por compra mayor a ' + formatearPrecio(MONTO_PARA_DESCUENTO));
  } else if (subtotal > 0) {
    detalle.push('Compras mayores a ' + formatearPrecio(MONTO_PARA_DESCUENTO) + ' tienen 15% de descuento');
  } else {
    detalle.push('Agregá productos para calcular los descuentos');
  }

  // Descuento por cliente frecuente (operador lógico &&)
  if (esFrecuente && subtotal > 0) {
    porcentaje += DESCUENTO_FRECUENTE;
    detalle.push('5% por cliente frecuente');
  }

  // Los descuentos se acumulan, pero nunca pasan del 20%
  if (porcentaje > DESCUENTO_MAXIMO) {
    porcentaje = DESCUENTO_MAXIMO;
    detalle.push('Se aplicó el tope de descuentos acumulables: 20%');
  }

  // Cálculos finales (operadores aritméticos)
  const montoDescuento = redondear(subtotal * porcentaje);
  const baseImponible = redondear(subtotal - montoDescuento);
  const montoIva = redondear(baseImponible * IVA);
  const total = redondear(baseImponible + montoIva);

  return {
    subtotal: subtotal,
    porcentaje: porcentaje,
    descuento: montoDescuento,
    baseImponible: baseImponible,
    iva: montoIva,
    total: total,
    detalle: detalle
  };
}

// Muestra los totales en pantalla (se llama cada vez que algo cambia)
function mostrarTotales() {
  const totales = calcularTotales();
  const lista = document.getElementById('detalle-descuentos');

  document.getElementById('res-subtotal').textContent = formatearPrecio(totales.subtotal);
  document.getElementById('res-porcentaje').textContent = Math.round(totales.porcentaje * 100);
  document.getElementById('res-descuento').textContent = '-' + formatearPrecio(totales.descuento);
  document.getElementById('res-iva').textContent = formatearPrecio(totales.iva);
  document.getElementById('res-total').textContent = formatearPrecio(totales.total);

  lista.innerHTML = '';
  totales.detalle.forEach(function (texto) {
    const item = document.createElement('li');
    item.textContent = texto;
    lista.appendChild(item);
  });
}

// ==========================================================
// 4. FINALIZAR VENTA Y TICKET
// ==========================================================

// Valida los datos del cliente y del carrito. Devuelve true si todo está bien
function validarVenta() {
  limpiarErrores('form-venta');

  const nombre = document.getElementById('cli-nombre').value.trim();
  const dni = document.getElementById('cli-dni').value.trim();
  const email = document.getElementById('cli-email').value.trim();
  const formaPago = document.getElementById('forma-pago').value;
  const patronDni = /^\d{7,8}$/;                   // 7 u 8 números
  const patronEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // formato básico de email
  let errores = [];

  if (carrito.length === 0) {
    errores.push('El carrito está vacío.');
  }

  if (nombre === '' || nombre.length < 3) {
    errores.push('Ingresá el nombre del cliente (mínimo 3 letras).');
    marcarInvalido('cli-nombre');
  }

  if (!patronDni.test(dni)) {
    errores.push('El DNI debe tener 7 u 8 números.');
    marcarInvalido('cli-dni');
  }

  if (!patronEmail.test(email)) {
    errores.push('Ingresá un email válido.');
    marcarInvalido('cli-email');
  }

  if (formaPago === '') {
    errores.push('Elegí la forma de pago.');
    marcarInvalido('forma-pago');
  }

  if (errores.length > 0) {
    mostrarMensaje('msg-venta', errores.join(' '), 'error');
    return false;
  }

  mostrarMensaje('msg-venta', '', 'ok');
  return true;
}

// Confirma la venta: descuenta stock, genera el ticket y vacía el carrito
function finalizarVenta() {
  if (!validarVenta()) {
    return; // si hay errores no se sigue
  }

  const totales = calcularTotales();
  const fechaVenta = new Date();

  // OBJETO con todos los datos de la venta
  const venta = {
    numero: contadorTicket,
    fecha: fechaVenta,
    cliente: {
      nombre: document.getElementById('cli-nombre').value.trim(),
      dni: document.getElementById('cli-dni').value.trim(),
      email: document.getElementById('cli-email').value.trim(),
      pago: document.getElementById('forma-pago').value,
      frecuente: document.getElementById('cli-frecuente').checked,
      observaciones: document.getElementById('cli-obs').value.trim()
    },
    items: carrito.map(function (item) {
      return Object.assign({}, item); // copia de cada producto del carrito
    }),
    totales: totales
  };

  // Descontamos del stock lo que se vendió
  venta.items.forEach(function (item) {
    const producto = buscarProducto(item.codigo);
    if (producto !== null) {
      producto.stock -= item.cantidad;
    }
  });

  ultimaVenta = venta;
  contadorTicket++;
  guardarDatos();

  generarTicket(venta);

  carrito = [];
  mostrarProductos();
  mostrarCarrito();
  mostrarMensaje('msg-venta',
    'Venta registrada. Ticket N° ' + String(venta.numero).padStart(4, '0') + ' generado.', 'ok');
}

// Arma el ticket de venta y lo muestra en pantalla
function generarTicket(venta) {
  const ticket = document.getElementById('ticket');
  const nombresPago = { contado: 'Contado', debito: 'Tarjeta de débito', credito: 'Tarjeta de crédito' };
  let html = '';

  html += '<h3>' + escaparHTML(TIENDA.nombre) + '</h3>';
  html += '<p class="centro">' + escaparHTML(TIENDA.ciudad) + '</p>';
  html += '<p class="centro">Ticket N° ' + String(venta.numero).padStart(4, '0') + '</p>';
  html += '<p class="centro">' + venta.fecha.toLocaleString('es-AR') + '</p>';
  html += '<hr>';
  html += '<p>Cliente: ' + escaparHTML(venta.cliente.nombre) + '</p>';
  html += '<p>DNI: ' + escaparHTML(venta.cliente.dni) + '</p>';
  html += '<p>Pago: ' + nombresPago[venta.cliente.pago] + '</p>';
  html += '<hr>';

  // Detalle de productos (forEach)
  venta.items.forEach(function (item) {
    html += '<div class="linea"><span>' + item.cantidad + ' x ' + escaparHTML(item.nombre) +
      '</span><span>' + formatearPrecio(item.precio * item.cantidad) + '</span></div>';
  });

  html += '<hr>';
  html += '<div class="linea"><span>Subtotal</span><span>' + formatearPrecio(venta.totales.subtotal) + '</span></div>';
  html += '<div class="linea"><span>Descuento (' + Math.round(venta.totales.porcentaje * 100) + '%)</span><span>-' +
    formatearPrecio(venta.totales.descuento) + '</span></div>';
  html += '<div class="linea"><span>IVA (21%)</span><span>' + formatearPrecio(venta.totales.iva) + '</span></div>';
  html += '<div class="linea linea-total"><span>TOTAL</span><span>' + formatearPrecio(venta.totales.total) + '</span></div>';
  html += '<hr>';
  html += '<p class="centro">' + escaparHTML(TIENDA.leyenda) + '</p>';

  ticket.innerHTML = html;
  ticket.hidden = false;
  document.getElementById('ticket-vacio').hidden = true;
  document.getElementById('btn-imprimir').hidden = false;
  ticket.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ==========================================================
// 5. ENVÍO AL SERVIDOR (PHP)
// ==========================================================

// Antes de enviar el formulario a procesar_venta.php completa los campos ocultos
function prepararEnvioPHP(evento) {
  if (ultimaVenta === null) {
    evento.preventDefault(); // no se envía nada
    mostrarMensaje('msg-venta', 'Primero finalizá la venta para generar el ticket.', 'error');
    return;
  }

  // Los campos visibles se igualan a los de la venta ya confirmada
  document.getElementById('cli-nombre').value = ultimaVenta.cliente.nombre;
  document.getElementById('cli-dni').value = ultimaVenta.cliente.dni;
  document.getElementById('cli-email').value = ultimaVenta.cliente.email;
  document.getElementById('forma-pago').value = ultimaVenta.cliente.pago;
  document.getElementById('cli-frecuente').checked = ultimaVenta.cliente.frecuente;
  document.getElementById('cli-obs').value = ultimaVenta.cliente.observaciones;

  // Campos ocultos con los montos y el detalle de la venta
  document.getElementById('h-subtotal').value = ultimaVenta.totales.subtotal;
  document.getElementById('h-descuento').value = ultimaVenta.totales.descuento;
  document.getElementById('h-items').value = JSON.stringify(ultimaVenta.items);
}

// ==========================================================
// INICIO DEL PROGRAMA: event listeners
// ==========================================================
function iniciar() {
  cargarDatos();
  mostrarProductos();
  mostrarCarrito();

  document.getElementById('form-producto').addEventListener('submit', agregarProducto);
  document.getElementById('lista-productos').addEventListener('click', clickEnProductos);
  document.getElementById('lista-carrito').addEventListener('click', clickEnCarrito);
  document.getElementById('lista-carrito').addEventListener('change', cambioEnCarrito);
  document.getElementById('btn-vaciar').addEventListener('click', vaciarCarrito);
  document.getElementById('forma-pago').addEventListener('change', mostrarTotales);
  document.getElementById('cli-frecuente').addEventListener('change', mostrarTotales);
  document.getElementById('btn-finalizar').addEventListener('click', finalizarVenta);
  document.getElementById('form-venta').addEventListener('submit', prepararEnvioPHP);
  document.getElementById('btn-imprimir').addEventListener('click', function () {
    window.print();
  });
}

iniciar();
