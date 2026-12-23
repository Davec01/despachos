# Diccionario de datos — Despachos Arenera Hato Viejo

Qué significa cada campo que usa el sistema de despachos y qué hace con él la app.

Fuentes de datos:

| Fuente | Dónde | Para qué |
|---|---|---|
| Tabla `visitantes` | PostgreSQL, base `arenera` | Un registro por ingreso a la planta (persona y vehículo). Las volquetas y su proceso de despacho viven aquí. |
| Tabla `estado_tolvas` | PostgreSQL, base `arenera` | Existencias (m³) de material en cada tolva. |
| Catálogo `TOLVAS` | Código, [`lib/tolvas.ts`](../lib/tolvas.ts) | Capacidad, material y empresa de cada tolva. |
| Índice `porteria_ahv` | Elasticsearch | Copia de `visitantes` para consulta y tableros. El id del documento es el mismo `id` de la base. |

> **Por confirmar** marca los campos que esta app no usa y cuyo significado se dedujo del nombre o de los datos; confírmalo con quien mantiene el formulario de portería.

---

## 1. Proceso de despacho

El estado de una volqueta **no se guarda en un campo propio**: se deduce de qué horas de etapa están llenas ([`app/api/visitantes/route.ts`](../app/api/visitantes/route.ts)). Se evalúan de la última etapa a la primera:

| Paso | Estado en la app | Etiqueta en pantalla | Condición | Botón que lleva al siguiente paso | Pestaña |
|---|---|---|---|---|---|
| 1 | `waiting` | En espera | Ninguna hora de etapa llena | **Iniciar Carga** (exige tolva) | En Espera |
| 2 | `loading` | Cargando | `hora_entrada_despacho` llena | **Finalizar Carga** | Carga |
| 3 | `dispatched` | Cargado | `hora_salida_despacho` llena | **Iniciar Encarpado** | Encarpado |
| 4 | `encarpando` | Encarpando | `hora_inicio_encarpado` llena | **Finalizar Encarpado** | Encarpado |
| 5 | `encarpado` | Despachado | `hora_encarpado` llena | — (proceso terminado) | Solo en Estado del proceso |
| — | cancelado | — | `hora_cancelacion` llena | Se marca con **Cancelar turno** en cualquier paso antes del 5 | No aparece en el despacho |

- **Despachados hoy** = volquetas en el paso 5.
- **Volquetas con 2 materiales** (`tipo_material2` lleno): hacen dos cargas y siguen en el paso 2 hasta terminar ambas. En espera, el operador **toca el material que quiere cargar primero**; luego se carga el que falta. Cada carga exige la tolva de su material y descuenta su cantidad de esa tolva. Las horas son **por material, no por orden**: `hora_entrada_despacho`/`hora_salida_despacho` siempre son del material 1 (`tipo_material`) y `hora_entrada_despacho2`/`hora_salida_despacho2` del material 2, aunque este se haya cargado primero. El orden se deduce de cuál empezó antes. El servidor rechaza **Iniciar Encarpado** si falta una carga. Lógica en [`lib/visitante.ts`](../lib/visitante.ts).
- **Destino** (`destino`, lo elige portería): `Tolvas`, `Trituradora` o `Tanques de recuperación`. Los tres siguen los mismos pasos, pero Trituradora y Tanques **no llevan tolva ni descuentan existencias**. Las volquetas sin destino siguen el proceso con tolva. Lógica en [`lib/destinos.ts`](../lib/destinos.ts).
- La app solo muestra registros **de hoy** (00:00 a 23:59, hora de Colombia) y **con `tipo_material`**, salvo las de Trituradora y Tanques, que aparecen aunque no tengan material. Los demás ingresos sin material (personas, visitantes) no son volquetas para despacho.

---

## 2. Tabla `visitantes`

Columna **App** = qué hace esta app con el campo: **Lee** (lo muestra o lo usa), **Escribe** (lo modifica), **—** (no lo usa).

### Identificación del registro

| Campo | Tipo | Significado | App |
|---|---|---|---|
| `id` | integer, autonumérico | Identificador único del ingreso. Es también el `_id` del documento en Elastic. | Lee |
| `creado_en` | timestamp sin zona | Momento en que se creó el registro. **Se guarda en UTC** (5 horas adelante de Colombia): 20:26 en Colombia aparece como 01:26 del día siguiente. Es la base del filtro "solo hoy". | Lee |
| `tipo_visitante` | texto | Tipo de persona que ingresa. Valores vistos: `Cliente`, `Visitante`, `Empleado`, `Contratista`, `Proveedor`, `VOLQUETA` (registros creados desde despacho), `Particula`. Hay valores vacíos y con mayúsculas distintas (`contratista`). | Escribe al registrar (`VOLQUETA`) |

### Persona

| Campo | Tipo | Significado | App |
|---|---|---|---|
| `nit_cedula` | texto | Documento de identidad o NIT. | — |
| `nombre` | texto | Nombres. | — |
| `apellidos` | texto | Apellidos. | — |
| `nombre_completo` | texto | Nombre y apellidos juntos. En despacho es el **conductor**. | Lee / Escribe al registrar |
| `telefono_fijo` | texto | Teléfono (en la práctica se llena con celular). | — |
| `celular` | texto | Celular. | — |
| `email` | texto | Correo electrónico. | — |
| `direccion` | texto | Dirección. | — |
| `anio_nacimiento`, `mes_nacimiento`, `dia_nacimiento` | integer | Fecha de nacimiento por partes. | — |
| `fecha_nacimiento` | date | Fecha de nacimiento. | — |
| `fecha_nacimiento_2` | date | Por confirmar. | — |
| `edad` | integer | Edad. | — |
| `arl` | texto | Administradora de Riesgos Laborales (ej. `ARL Sura`). | — |
| `eps` | texto | Entidad Promotora de Salud (ej. `Sura`, `Sanitas`). | — |
| `empresa` | texto | Empresa a la que pertenece la persona. | — |
| `municipio` | texto | Municipio. En despacho se usa como **destino** del material. | Lee / Escribe al registrar |

### Vehículo

| Campo | Tipo | Significado | App |
|---|---|---|---|
| `placa` | texto | Placa del vehículo. Se muestra con estilo de matrícula. | Lee / Escribe al registrar |
| `tipo_vehiculo` | texto | Tipo de vehículo (ej. `Volqueta`). | — |
| `alto` | numeric (m) | Alto del platón. | Lee |
| `ancho` | numeric (m) | Ancho del platón. | Lee |
| `largo` | numeric (m) | Largo del platón. | Lee |
| `muerto` | numeric (m) | Espacio muerto del platón, la altura que no se llena. Por confirmar. | Lee |
| `capacidad` | numeric (m³) | Capacidad del platón. En los datos coincide con alto × ancho × largo (1,3 × 2,1 × 2,95 = 8,054). Falta confirmar si se descuenta `muerto`. | Lee |

### Material y despacho

| Campo | Tipo | Significado | App |
|---|---|---|---|
| `destino` | texto | Lugar de la planta al que portería envía la volqueta: `Tolvas`, `Trituradora` o `Tanques de recuperación`. Vacío si no se eligió. No es el destino del material (`municipio`). Columna agregada el 23 dic 2026. | Lee |
| `tipo_material` | texto | Material que viene a llevar. Valores vistos: `Arena pega`, `Arena revoque`, `Arena gruesa`, `Arena concreto alta resistencia`, `Arena concreto media resistencia`, `Recebo`, `Arenilla`. **Si está vacío, el registro no aparece en despacho.** También filtra qué tolvas se ofrecen. | Lee / Escribe al registrar |
| `cantidad_m3` | numeric (m³) | Cantidad de material a cargar. Al **Iniciar Carga** se descuenta de la existencia de la tolva. | Lee / Escribe al registrar |
| `tolva` | integer | **Id interno** de la tolva de la que se carga (no el número del plano; ver § 4). **Obligatoria para Iniciar Carga**; el servidor rechaza los ids no asignables (11 y 15 retirados, cualquier otro; el 21 —tanque 19— sí es asignable). | Lee / Escribe (asignar tolva) |
| `tipo_material2` | texto | **Segundo material** (opcional). Si tiene valor, la volqueta hace 2 cargas. Lo llena el formulario de portería. | Lee |
| `cantidad_m3_2` | numeric (m³) | Cantidad del segundo material. Al **Iniciar Carga 2** se descuenta de la existencia de `tolva2`. | Lee |
| `tolva2` | integer | Id interno de la tolva del segundo material. **Obligatoria para Iniciar Carga 2**. Columna agregada el 23 nov 2026. | Lee / Escribe (asignar tolva) |

### Horas

| Campo | Tipo | Formato | Significado | App |
|---|---|---|---|---|
| `hora_entrada` | texto | `AAAA-MM-DD HH:MM:SS`, hora de Colombia | Llegada a portería. La escribe el formulario de portería. Se muestra como "Llegada". | Lee |
| `hora_entrada_despacho` | texto | `HH:MM`, hora de Colombia | **Inicio de carga** (botón Iniciar Carga). Paso 2. | Escribe |
| `hora_salida_despacho` | texto | `HH:MM`, hora de Colombia | **Fin de carga del material 1** (botón Finalizar Carga). Con un solo material, aquí pasa al paso 3. | Escribe |
| `hora_entrada_despacho2` | texto | `HH:MM`, hora de Colombia | **Inicio de carga del material 2** (`tipo_material2`), se cargue primero o segundo. Columna agregada el 23 nov 2026. | Escribe |
| `hora_salida_despacho2` | texto | `HH:MM`, hora de Colombia | **Fin de carga del material 2**. Con 2 materiales, la volqueta pasa al paso 3 cuando ambos materiales tienen hora de fin. Columna agregada el 23 nov 2026. | Escribe |
| `hora_inicio_encarpado` | texto | `HH:MM`, hora de Colombia | **Inicio de encarpado** (botón Iniciar Encarpado). Paso 4. | Escribe |
| `hora_encarpado` | texto | `HH:MM`, hora de Colombia | **Fin de encarpado**: la volqueta queda despachada (botón Finalizar Encarpado). Paso 5. | Escribe |
| `hora_salida` | texto | `AAAA-MM-DD HH:MM:SS` | Salida de portería. La escribe el formulario de portería. | — |
| `salida_automatica` | boolean | — | Indica que la salida se registró automáticamente. Por confirmar. | — |
| `hora_cancelacion` | texto | `HH:MM`, hora de Colombia | Hora en que se **canceló el turno** desde el despacho (menú ⋮ → Cancelar turno). Si tiene valor, la volqueta ya no aparece en el despacho, pero el registro se conserva. No se puede cancelar una volqueta ya despachada. Columna agregada el 9 nov 2026. | Escribe |

> Las cuatro horas de etapa guardan **solo `HH:MM`, sin fecha**. La fecha se toma del día del registro. Desde el commit `95671f5` se escriben siempre en hora de Colombia; antes, en Cloud Run, quedaban 5 horas adelantadas (los registros afectados se corrigieron en la base).

### Otros

| Campo | Tipo | Significado | App |
|---|---|---|---|
| `foto1` … `foto4` | text | Fotos del ingreso en base64 (`data:image/jpeg;base64,...`). Son pesadas: no las incluyas en consultas de listados. | — |
| `comentario` | text | Observaciones del ingreso. | — |

---

## 3. Tabla `estado_tolvas`

Inventario de material por tolva. La tabla es un **historial**: cada cambio agrega una fila nueva y **la existencia vigente es la fila de mayor `id`** (`ORDER BY id DESC LIMIT 1`). Lógica en [`lib/existencias.ts`](../lib/existencias.ts).

| Campo | Tipo | Significado | App |
|---|---|---|---|
| `id` | integer, autonumérico | Identificador del registro. El mayor es el vigente. | Lee |
| `tolva_1` … `tolva_21` | numeric (m³) | Existencia de material en cada tolva (por **id interno**) en ese momento. La app copia las 21 columnas en cada fila nueva; `tolva_20` y `tolva_21` (tanque 19) son `NULL` hasta que tolvas_hv las escribe. Puede quedar negativa si se carga más de lo que hay. | Lee / Escribe |
| `actualizado_en` | timestamp sin zona | Momento del registro, en **hora de Colombia** (valor por defecto). No se usa para elegir la fila vigente. | Lee |
| `observaciones` | text | Notas por tolva en JSON, ej. `{"11":"bajo nivel"}` (clave = número de tolva). | Copia |

Al **Iniciar Carga**, la app agrega una fila nueva: copia la última, resta `cantidad_m3` en la columna de la tolva asignada y conserva `observaciones`; `actualizado_en` toma su valor por defecto. Un candado evita que dos cargas simultáneas lean la misma fila.

> Antes del 9 nov 2026 la app elegía la fila por `actualizado_en` y escribía esa columna en UTC. Eso hacía que una fila vieja (la 95) pareciera la más reciente: las existencias no se actualizaban y los descuentos caían en esa fila.

---

## 4. Catálogo de tolvas (`lib/tolvas.ts`)

No está en la base; vive en el código.

| Campo | Significado |
|---|---|
| `id` | **Id interno**. Corresponde a la columna `tolva_<id>` de `estado_tolvas` y a los campos `visitantes.tolva` y `visitantes.tolva2`. No cambia. **Ids 11 y 15 retirados**: no aparecen ni se pueden asignar (un despacho guardado con ellos se muestra «Retirada»), pero sus columnas siguen en la tabla. |
| `plano` | Número del plano 02/12/26: lo que ve el operario («T5»). Mapeo plano→id: 1→1, 2→2, 3→3, 4→4, 5→10, 6→9, 7→8, 8→7, 9→6, 10→5, 11→16, 12→17, 13→14, 14→13, 15→12, 16→20, 17→18, 18→19, 19→21. |
| `volumen` | Capacidad total de la tolva en m³ (el tanque 19 tiene 240). Se usa para la barra de llenado en "Existencias en tolvas". |
| `material` | Material que guarda la tolva (`Revoque`, `Pega`, `Recebo`, `Gruesa` o vacío). El selector de tolva solo ofrece las que coinciden con el `tipo_material` de la volqueta; si ninguna coincide, ofrece las 18 tolvas (nunca el tanque 19, solo para Gruesa). |
| `empresa` | Empresa dueña de la tolva: `HV` (Hato Viejo) o `EC` (CAFETAL). |
| `tipo` | `tolva` o `tanque`. El **tanque** (plano 19, id 21, 240 m³, Gruesa) se despacha como una tolva (pero el formulario de registro no lo ofrece, solo el selector de la tarjeta): es asignable solo para cargas de Gruesa y descuenta en `tolva_21`; se muestra como «Tanque 19». |

---

## 5. Índice Elastic `porteria_ahv`

Contiene **los mismos campos que `visitantes`**, con estas diferencias:

| Diferencia | Detalle |
|---|---|
| `_id` | Igual al `id` de la base. |
| Fotos | No se copian `foto1`…`foto4`; en su lugar viene `cantidad_fotos` (integer). |
| Horas | `hora_entrada`, `hora_entrada_despacho`, `hora_salida_despacho`, `hora_inicio_encarpado`, `hora_encarpado` y `creado_en` son de **tipo fecha**. Las horas de etapa van como fecha completa con zona: `2026-11-05T21:53:00-05:00`. Un `HH:MM` suelto sería rechazado. |
| Tipos | `placa`, `tipo_material` son `keyword`; `tolva`, `id` son `integer`; `cantidad_m3` es `float`. |

Cómo llega la información:

1. **Sincronización base → Elastic ya existente** (fuera de este proyecto): copia los cambios de `visitantes` a Elastic, incluidas las horas de etapa y la tolva.
2. **Despacho → Elastic directo** ([`lib/elastic.ts`](../lib/elastic.ts)): en cada acción la app actualiza el mismo documento al instante:

| Acción en la app | Campos que actualiza en Elastic |
|---|---|
| Asignar tolva | `tolva` |
| Iniciar Carga | `hora_entrada_despacho` |
| Finalizar Carga | `hora_salida_despacho` |
| Iniciar Encarpado | `hora_inicio_encarpado` |
| Finalizar Encarpado | `hora_encarpado` |
| Registrar volqueta | Crea el documento completo |

Si Elastic falla, el error queda en el log y el despacho sigue funcionando: la base es la fuente de verdad.

---

## 6. Datos que entrega la API de la app

`GET /api/visitantes` devuelve una lista de volquetas con estos campos (traducidos desde `visitantes`):

| Campo API | Viene de | Nota |
|---|---|---|
| `id` | `id` | Como texto. |
| `plateNumber` | `placa` | |
| `driverName` | `nombre_completo` | |
| `arrivalTime` | `hora_entrada` | Solo `HH:MM`. Si falta, se calcula desde `creado_en` en hora de Colombia. |
| `destination` | `municipio` | A dónde se lleva el material. |
| `destino` | `destino` | Lugar de la planta; `null` si no se eligió. |
| `material` | `tipo_material` | |
| `cantidad_m3`, `tolva`, `alto`, `ancho`, `largo`, `muerto`, `capacidad` | igual nombre | Números o `null`. |
| `status` | horas de etapa | Ver la sección 1. |

Otros endpoints:

| Endpoint | Devuelve |
|---|---|
| `GET /api/visitantes/stats` | `avgWaitTime`: promedio de minutos entre inicio y fin de carga de las últimas 5 volquetas de hoy. |
| `GET /api/tolvas` | `existencias`: m³ por número de tolva, de la última fila (mayor `id`) de `estado_tolvas`. |
| `PATCH /api/visitantes/:id` | Avanza el proceso y devuelve la volqueta actualizada (`truck`). `action`: `set_tolva` / `set_tolva2` (con `tolva`), `start_loading` (con `material`: 1 o 2; en espera se usa el elegido y después el que falte), `dispatch` (finaliza la carga del material en curso), `start_encarpado`, `encarpado`, `cancel` (cancelar turno). Cada acción valida la etapa: no se puede saltar pasos ni repetirlos. |
| `POST /api/visitantes` | Registra una volqueta desde despacho. |

---

## 7. Variables de entorno

| Variable | Uso |
|---|---|
| `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD` | Conexión a PostgreSQL. |
| `PG_CONNECT_TIMEOUT_MS` | Tiempo máximo para abrir una conexión (por defecto 15000; por el túnel IAP se usa 45000). |
| `ELASTIC_URL` | URL del despliegue de Elastic. |
| `ELASTIC_API_KEY` | API key de Elastic. |
| `ELASTIC_INDEX` | Índice; por defecto `porteria_ahv`. |

Las claves van en `.env.local` (local, no se sube a git) y en las variables del servicio en Cloud Run. Nunca en el código.
