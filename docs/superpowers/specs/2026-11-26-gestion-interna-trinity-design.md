# Diseño: Sistema de gestión interna — Trinity English School

Fecha: 2026-11-26
Estado: propuesto para aprobación

## Intención y motivo

Trinity English School (Colón, Entre Ríos) necesita un lugar único para registrar a sus alumnos, los cobros y las notas de exámenes. Hoy esa información vive dispersa y se quiere ordenar sin que el sistema sea difícil de usar: quien lo va a cargar no es experto en tecnología. La landing de instituto ya existe como proyecto separado; este sistema es interno y reutiliza la identidad del instituto (nombre, niveles, exámenes Cambridge, grupos reducidos) cuando corresponda.

## Objetivos

- Registrar alumnos con sus datos de contacto y su curso.
- Registrar los pagos de cada alumno y ver los ingresos del instituto sin cargar dos veces lo mismo.
- Registrar gastos.
- Registrar notas de exámenes parciales, de mitad de año y finales, por alumno y por año.
- Mostrar dos promedios separados por alumno: uno de parciales y otro de finales (mitad y final de año).
- Que una persona pueda encontrar la información buscando por nombre de alumno.
- Mostrar en el Inicio un dashboard con números y gráficos simples de la marcha del instituto.
- Que se pueda usar desde cualquier navegador con hosting gratuito.

## No objetivos

- No es una plataforma de enseñanza online ni un aula virtual.
- No gestiona inscripciones web públicas, campañas ni comunicación con alumnos por WhatsApp o email.
- No reemplaza la contabilidad impositiva ni emite facturas oficiales.
- No incluye usuarios, roles ni permisos en la primera versión.
- No migra datos históricos de una planilla anterior (no se mencionó que exista).

## Anti-objetivos

- Que un usuario no experto borre o rompa datos por accidente.
- Que los ingresos y el registro de pagos de un alumno no coincidan.
- Que se mezclen notas o cuotas de distintos años lectivos.
- Que los datos dependan de un navegador o de una PC determinada.
- Que la carga requiera demasiados pasos o campos obligatorios sin sentido.

## Restricciones

- Usuarios no expertos: interfaz simple, pocas pantallas, palabras del negocio (alumno, cuota, nota), sin jerga técnica.
- hosting gratuito; el volumen de datos es chico (una escuela de barrio).
- Los datos deben persistir y poder respaldarse/exportarse.
- Español de Argentina; montos en ARS; fechas en formato local.
- La tecnología concreta (framework, base de datos, proveedor) queda para definirse con el usuario en el paso del plan; este diseño solo fija los requisitos anteriores.

## Enfoques considerados

1. **Aplicación local en una sola PC**: se abre en el navegador del equipo y guarda en un archivo local. Es la más barata y no necesita cuenta, pero los datos quedan atados a ese equipo y dependen de un respaldo manual. Descartada porque la gestión interna suele consultarse desde más de un lugar.
2. **Aplicación web con base de datos en hosting gratuito** (elegida): se abre desde cualquier navegador, centraliza los datos y permite respaldos. Requiere configuración inicial y un proveedor de hosting; el costo puede ser cero al principio. Es la que mejor equilibra simplicidad de uso y seguridad de los datos para un volumen chico.
3. **Planilla compartida (Excel/Google Sheets)**: coste cero y familiar, pero no valida datos, se llena mal y es fácil de romper sin querer. Descartada por el perfil de los usuarios.

Decisión: enfoque 2, con hosting gratuito confirmado por el usuario. Un solo acceso sin login ni permisos en la primera versión (decisión propia del autor del diseño; si después se confirma una sola PC, se puede pasar al enfoque 1 sin cambiar el modelo de datos).

## Pantallas y datos acordados

### Inicio / dashboard

Puerta de entrada con números y gráficos simples, pensados para leer la marcha del instituto de un vistazo:

- Alumnos activos.
- Ingresos del mes, gastos del mes y monto de cuotas pendientes.
- Gráfico de torta comparando ingresos y gastos del mes, con el total de cada uno al lado.
- Alumnos con notas bajas: listado de alumnos cuyo promedio está cerca de 6 o por debajo, con acceso directo a su ficha.
- Cualquier otro indicador que surja de los datos ya registrados, siempre que se lea sin explicación (por ejemplo alumnos por curso o ingresos por concepto).

Los gráficos son de lectura rápida: no se espera que la persona arme filtros ni informes. El dashboard solo muestra lo que ya está cargado en Alumnado, Pagos, Gastos y Exámenes.

### Alumnado

Lista de alumnos con búsqueda por nombre y acceso a la ficha individual. Campos de la ficha:

- Nombre y apellido.
- DNI.
- Teléfono.
- Si es menor de edad: nombre, DNI y teléfono del padre o tutor, con un casillero que indique "menor de edad" para saber qué contacto mostrar.
- Curso/nivel, elegido de una lista desplegable (no texto libre).
- Año lectivo.
- Fecha de inscripción.
- Estado: activo/inactivo.
- Observaciones internas opcionales.

Dentro de la ficha se ven dos historiales: **Pagos** y **Notas**.

### Pagos e ingresos

Cada pago es una fila con fecha, mes/año de la cuota, concepto (cuota, examen, otro), monto y estado pagado/pendiente. La pantalla de Ingresos muestra el total de esas filas, filtrable por mes/año y concepto. No existe carga duplicada: Contabilidad solo refleja lo registrado en los alumnos.

### Gastos

Filas con fecha, concepto, monto, categoría simple (por ejemplo alquiler, sueldos, materiales, servicios, otro) y nota opcional. Se muestran filtrables por mes/año y categoría.

### Notas (módulo "Exámenes")

Historial de notas de cada alumno. Cada nota tiene: año lectivo, tipo (parcial, mitad de año, final), fecha, nota numérica y estado pendiente cuando todavía no se rindió. Se accede de dos maneras: buscando el alumno en el módulo Exámenes o desde la ficha del alumno; ambas muestran la misma información.

El resumen por alumno y año muestra **dos promedios separados**:

- **Promedio de parciales**: notas de los exámenes parciales del año.
- **Promedio de finales**: notas del examen de mitad de año y del examen final.

Cada nota pertenece a una de esas dos categorías según su tipo. El cobro de un examen es un concepto de pago, no parte de este registro.

### Cursos y año lectivo

Los cursos/niveles se eligen de una lista simple y configurable (la propuesta inicial surge de la identidad del instituto: chicos, adolescentes, adultos y preparación Cambridge). El año lectivo separa cuotas y notas para que no se mezclen distintos años de un mismo alumno.

## Decisiones propias del autor del diseño

- Escala de notas numérica de 1 a 10, con estado "pendiente" para exámenes aún no rendidos.
- Un solo acceso sin usuarios ni permisos en la primera versión.
- Borrado lógico: marcar como inactivo antes que eliminar; si hay eliminación, pedir confirmación.
- Campos repetidos (cursos, conceptos, categorías) como listas desplegables configurables en vez de texto libre.
- Botón de exportar respaldo de los datos.
- Los tipos de examen y la lista exacta de cursos se proponen en el plan y se confirman con el usuario antes de cargar datos reales.

### Decisiones complementarias (resueltas por el autor del diseño)

- **Alumno único**: se carga una sola vez y se le actualizan curso y año lectivo vigentes. Los pagos y las notas quedan etiquetados con el año en que ocurrieron. No existe una ficha nueva por año, para mantener la búsqueda simple.
- **Cuotas manuales**: los pagos los carga quien usa el sistema; no hay generación automática mensual en la primera versión. El número de "cuotas pendientes" del Inicio es un **monto** (no una cantidad), calculado desde las filas en estado pendiente.
- **Ingresos del mes**: suma pagos en estado pagado por **fecha de cobro**, no por mes de la cuota, y nunca incluye pendientes.
- **Pagos**: no hay restricción estricta de unicidad (se permiten pagos parciales), pero se muestra un aviso si ya existe otro pago del mismo alumno, año, mes y concepto. El mes/año de cuota aplica solo al concepto "cuota"; para examen u otro se usa la fecha del pago.
- **Listas configurables**: se editan desde una única pantalla de Configuración. Los valores usados no se eliminan, se marcan como inactivos para no romper registros antiguos.
- **Conservación de datos**: al inactivar un alumno se conservan sus pagos y notas en Ingresos y Exámenes. No hay borrado físico en la primera versión; los pagos, notas y gastos pueden marcarse como anulados con confirmación.
- **Promedios**: se calculan por alumno y año, excluyendo las notas pendientes, y se muestran separados (parciales por un lado, finales por otro). Hay como máximo una nota por alumno, año y tipo de examen (si hay recuperatorio, se registra con otro tipo o se corrige la nota existente).
- **Notas bajas**: se considera "cerca de 6 o menor" a un promedio de **6 o menos** en cualquiera de los dos promedios; ese límite se deja configurable en Configuración con valor inicial 6. Aparecen en el dashboard solo los alumnos activos del año lectivo vigente.
- **Año lectivo**: equivale al año calendario para cuotas, notas y filtros; no se maneja un período marzo–diciembre separado.
- **Respaldo**: exportar genera un archivo legible (por ejemplo CSV o JSON). No se implementa importar/restaurar en la primera versión.

## Queda para quien haga el plan

- Proponer la tecnología concreta y el proveedor de hosting gratuito, y dejarla sujeta a aprobación del usuario antes de escribir código.
- Definir la estructura de datos, las pantallas y el orden de implementación a partir de este documento.
- Definir los valores iniciales de las listas configurables (cursos, conceptos de pago, categorías de gasto, tipos de examen) como propuesta, no como decisión cerrada.
- Elegir la forma de dibujar los gráficos del dashboard (librería o implementación propia) como decisión técnica sujeta a aprobación, priorizando poco peso y lectura clara.
