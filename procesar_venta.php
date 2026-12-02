<?php
/* ==========================================================
   Tienda El Ahorro - Procesamiento de la venta (servidor)
   Estudiante: Jade Oroná - 7mo 5ta - EET N°1 Coronel Brandsen
   Docente: Carabelli

   Qué hace este archivo:
   1. Recibe los datos del formulario (método POST)
   2. Valida los datos
   3. Muestra un mensaje de confirmación
   4. Calcula el IVA y muestra el resumen de la venta

   Para probarlo: copiar la carpeta a htdocs de XAMPP, iniciar Apache
   y abrir http://localhost/ejercicio_orona/index.html
   ========================================================== */

// ---------- CONSTANTES ----------
define('IVA', 0.21);                      // 21% de IVA
define('NOMBRE_TIENDA', 'Tienda El Ahorro');

// ---------- FUNCIÓN: da formato a los precios ----------
function formatearPrecio($valor)
{
    return '$ ' . number_format($valor, 2, ',', '.');
}

// ---------- FUNCIÓN: escribe un texto de forma segura en HTML ----------
function seguro($texto)
{
    return htmlspecialchars($texto, ENT_QUOTES, 'UTF-8');
}

// ---------- VARIABLES (con $) ----------
$errores = array();          // acá se guardan los mensajes de error
$items = array();            // productos de la venta
$cliente = '';
$dni = '';
$email = '';
$pago = '';
$frecuente = 'no';
$observaciones = '';
$subtotal = 0;
$descuento = 0;

// ---------- 1. RECIBIR LOS DATOS DEL POST ----------
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    $errores[] = 'Esta página se abre desde el formulario de la tienda.';
} else {
    $cliente = isset($_POST['cliente']) ? trim($_POST['cliente']) : '';
    $dni = isset($_POST['dni']) ? trim($_POST['dni']) : '';
    $email = isset($_POST['email']) ? trim($_POST['email']) : '';
    $pago = isset($_POST['pago']) ? $_POST['pago'] : '';
    $frecuente = isset($_POST['frecuente']) ? 'si' : 'no';
    $observaciones = isset($_POST['observaciones']) ? trim($_POST['observaciones']) : '';
    $subtotal = isset($_POST['subtotal']) ? floatval($_POST['subtotal']) : 0;
    $descuento = isset($_POST['descuento']) ? floatval($_POST['descuento']) : 0;

    // Los productos llegan como texto JSON: lo convertimos en un array
    $itemsTexto = isset($_POST['items']) ? $_POST['items'] : '[]';
    $items = json_decode($itemsTexto, true);
    if (!is_array($items)) {
        $items = array();
    }

    // ---------- 2. VALIDAR LOS DATOS ----------
    if ($cliente === '' || strlen($cliente) < 3) {
        $errores[] = 'El nombre del cliente es obligatorio (mínimo 3 letras).';
    }

    if (!preg_match('/^[0-9]{7,8}$/', $dni)) {
        $errores[] = 'El DNI debe tener 7 u 8 números.';
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errores[] = 'El email no es válido.';
    }

    if ($pago !== 'contado' && $pago !== 'debito' && $pago !== 'credito') {
        $errores[] = 'La forma de pago no es válida.';
    }

    if (count($items) === 0) {
        $errores[] = 'La venta no tiene productos.';
    }

    if ($subtotal <= 0) {
        $errores[] = 'El subtotal debe ser mayor a 0.';
    }

    if ($descuento < 0 || $descuento > $subtotal) {
        $errores[] = 'El descuento no es válido.';
    }
}

// ---------- NOMBRE LEGIBLE DE LA FORMA DE PAGO ----------
if ($pago === 'contado') {
    $nombrePago = 'Contado';
} elseif ($pago === 'debito') {
    $nombrePago = 'Tarjeta de débito';
} elseif ($pago === 'credito') {
    $nombrePago = 'Tarjeta de crédito';
} else {
    $nombrePago = 'Sin definir';
}

// ---------- CÁLCULO DEL IVA (solo si no hubo errores) ----------
$baseImponible = $subtotal - $descuento;
$montoIva = $baseImponible * IVA;
$total = $baseImponible + $montoIva;
?>
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Confirmación de venta - <?php echo NOMBRE_TIENDA; ?></title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>

  <header id="encabezado">
    <img src="img/logo.svg" alt="Logo de la tienda" width="48" height="48">
    <div>
      <h1><?php echo NOMBRE_TIENDA; ?></h1>
      <p>Procesamiento de la venta</p>
    </div>
  </header>

  <main>
    <section>
<?php
// ---------- 3. MOSTRAR EL RESULTADO ----------
if (count($errores) > 0) {
    // Hubo errores: los mostramos con un mensaje claro
    echo '<h2>No se pudo procesar la venta</h2>';
    echo '<ul>';
    foreach ($errores as $error) {
        echo '<li class="mensaje error">' . seguro($error) . '</li>';
    }
    echo '</ul>';
    echo '<p><a href="index.html">Volver al sistema</a></p>';
} else {
    // Todo bien: mensaje de confirmación y resumen
    echo '<h2>Venta confirmada</h2>';
    echo '<p class="mensaje ok">Gracias, ' . seguro($cliente) . '. La venta se procesó correctamente.</p>';

    echo '<h3>Datos del cliente</h3>';
    echo '<p>DNI: ' . seguro($dni) . '</p>';
    echo '<p>Email: ' . seguro($email) . '</p>';
    echo '<p>Forma de pago: ' . $nombrePago . '</p>';
    echo '<p>Cliente frecuente: ' . $frecuente . '</p>';

    if ($observaciones !== '') {
        echo '<p>Observaciones: ' . seguro($observaciones) . '</p>';
    }

    echo '<h3>Productos</h3>';
    echo '<div class="tabla-scroll"><table>';
    echo '<tr><th>Producto</th><th>Cantidad</th><th>Precio</th><th>Subtotal</th></tr>';
    foreach ($items as $item) {
        $cantidad = isset($item['cantidad']) ? intval($item['cantidad']) : 0;
        $precio = isset($item['precio']) ? floatval($item['precio']) : 0;
        $nombre = isset($item['nombre']) ? $item['nombre'] : '';
        echo '<tr>';
        echo '<td>' . seguro($nombre) . '</td>';
        echo '<td>' . $cantidad . '</td>';
        echo '<td>' . formatearPrecio($precio) . '</td>';
        echo '<td>' . formatearPrecio($cantidad * $precio) . '</td>';
        echo '</tr>';
    }
    echo '</table></div>';

    echo '<h3>Resumen</h3>';
    echo '<dl id="resumen-totales">';
    echo '<div><dt>Subtotal</dt><dd>' . formatearPrecio($subtotal) . '</dd></div>';
    echo '<div><dt>Descuento</dt><dd>-' . formatearPrecio($descuento) . '</dd></div>';
    echo '<div><dt>IVA (' . (IVA * 100) . '%)</dt><dd>' . formatearPrecio($montoIva) . '</dd></div>';
    echo '<div class="fila-total"><dt>Total final</dt><dd>' . formatearPrecio($total) . '</dd></div>';
    echo '</dl>';

    echo '<p><a href="index.html">Hacer una nueva venta</a></p>';
}
?>
    </section>
  </main>

  <footer id="pie">
    <p>Desarrollado por <strong>Jade Oroná</strong> - 7mo 5ta</p>
    <p>EET N°1 Coronel Brandsen - Diseño e Implementación de Sitios Web - Docente: Carabelli - 2026</p>
  </footer>

</body>
</html>
