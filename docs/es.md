# BWT Perla

Supervise su descalcificador BWT Perla desde Gladys, en local: nivel de sal, consumo de agua, dureza y alertas. Nada sale de su red doméstica.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **BWT Perla** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

1. En el descalcificador, active la API local en su menú (firmware 2.02xx o superior) y registre el aparato en la app BWT: así obtiene su **código de acceso**.
2. En la pestaña **Configuración**, introduzca la **dirección IP** del descalcificador (conviene fijarla en el router) y el **código de acceso**.
3. Haga clic en **Probar la conexión** y guarde. El intervalo de actualización es de 5 minutos por defecto (mínimo 1 minuto).

## Uso

Abra la pestaña **Descubrimiento** y añada el aparato **BWT Perla**. Expone el estado (0 ok, 1 aviso, 2 error), el nivel de sal y los días restantes, el caudal, el agua tratada hoy, este mes y este año, el agua mezclada desde la puesta en marcha, la dureza de entrada y salida (°fH) y el número de regeneraciones.

### Escenas y paneles

Disparadores:

- **Regeneración realizada**: el contador de regeneraciones ha aumentado (variables: número, nivel de sal).
- **Sal a punto de agotarse**: el nivel de sal bajó del 15 % (variables: nivel de sal, días restantes).
- **Estado modificado**: el descalcificador cambió entre OK, aviso y error; filtro por nuevo estado (variables: estado, códigos de error).

Acción: **Actualizar el descalcificador** lo lee ahora y devuelve el nivel de sal, el agua tratada hoy y el estado.

Widget **Descalcificador BWT Perla**: indicador de sal, agua tratada hoy, estado, días de sal restantes, dureza entrada/salida y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-bwt-perla/issues).
