# Tienda El Ahorro - Sistema de ventas

**Estudiante:** Jade Oroná
**Curso:** 7mo 5ta - EET N°1 Coronel Brandsen
**Materia:** Diseño e Implementación de Sitios Web
**Docente:** Carabelli
**Año:** 2026

## Descripción del proyecto

"Tienda El Ahorro" es un comercio de Coronel Brandsen que llevaba sus ventas en papel. Este sistema web básico reemplaza el papel: permite registrar productos, armar un carrito, calcular descuentos e IVA y generar un ticket de venta. Funciona en el navegador y no necesita internet constante, porque guarda los productos en el propio navegador (`localStorage`).

## Archivos del proyecto

| Archivo | Para qué sirve |
|---|---|
| `index.html` | Página principal con las 4 secciones del sistema |
| `styles.css` | Estilos, diseño responsive y estilos de impresión del ticket |
| `app.js` | Lógica en JavaScript (productos, carrito, descuentos, ticket) |
| `procesar_venta.php` | Procesa la venta en el servidor, valida y calcula el IVA |
| `img/logo.svg` | Logo de la tienda |
| `README.md` | Esta documentación |

## Funcionalidades implementadas

- **Registro de productos:** código, nombre, precio, stock y categoría, con validación (código no repetido, precio mayor a 0, stock 0 o más).
- **Carrito de compras:** agregar productos, modificar cantidades, quitar productos y ver el total parcial en tiempo real. No deja llevar más unidades que el stock.
- **Cálculo de la venta:** subtotal, descuentos, IVA (21%) y total final.
- **Descuentos automáticos (acumulables, máximo 20%):**
  - 10% por pago al contado.
  - 15% por compras mayores a $50.000.
  - 5% por ser cliente frecuente.
- **Ticket de venta:** se muestra en pantalla, con fecha y hora, detalle de productos y totales. Se puede imprimir (al imprimir sale solamente el ticket).
- **Control de stock:** al finalizar la venta se descuenta el stock vendido.
- **Validación de formularios:** en JavaScript (cliente) y en PHP (servidor).
- **Procesamiento en PHP:** recibe los datos por POST, valida, muestra confirmación y calcula el IVA.

## Instrucciones de uso

### Solo con JavaScript (sin servidor)
1. Abrir `index.html` en el navegador.
2. Usar los productos de ejemplo o registrar uno nuevo.
3. Elegir la cantidad y apretar **Agregar** para sumarlo al carrito.
4. Completar los datos del cliente y la forma de pago (se pueden tildar los descuentos que correspondan).
5. Apretar **Finalizar venta y generar ticket**.
6. Opcional: **Imprimir ticket**.

### Con PHP (XAMPP)
1. Copiar la carpeta `ejercicio_orona` dentro de `htdocs` de XAMPP.
2. Iniciar **Apache** desde el panel de XAMPP.
3. Abrir `http://localhost/ejercicio_orona/ejercicio_jadeorona/index.html`.
4. Hacer una venta y finalizarla; después apretar **Enviar al servidor (PHP)** para ver la confirmación de `procesar_venta.php`.

> Nota: los precios se consideran **sin IVA**; el IVA (21%) se calcula sobre el importe ya descontado.

## Capturas de pantalla

>Carpeta `capturas`
> 1. Registro.
> 2. Productos disponiles.
> 3. Carrito
> 4. Totales y descuentos
> 5. Ticket de venta
> 6. Confirmación de venta PHP
> 7. Versión móvil (sin revisar)
> 8. Consola del navegador sin errores(sin revisar)

## Dificultades encontradas
Una de las partes que más me costó fue lograr que todas las funciones trabajaran correctamente entre sí,especialmente el carrito,los descuentos y el cálculo de total.También tuve que revisar los errores que aparecian al trabajar con php y conectar el formulario con el servidor.

## Aprendizajes

Pude poner en práctica lo que vimos en clase, también como se puede traajar con PHP para procesar una venta.
