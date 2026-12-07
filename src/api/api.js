const URL_BASE = "https://backend.smashiv.com/api";

function obtenerHeaders(){
  const token = localStorage.getItem("token");
  return{
    "Content-Type": "application/json",
    ...(token ? {"Authorization":`Bearer ${token}`}:{})
  };
}

//Iniciar sesión
export async function iniciar_sesion(email, contrasena) {
    const respuesta = await fetch(`${URL_BASE}/usuarios/login`,{
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({email:email, contrasena:contrasena}),
    });

    if (!respuesta.ok){
        const error = await respuesta.json().catch(() => ({}));
        throw new Error(error.detail || "Credenciales incorrectas")
    }
    return await respuesta.json();
}

//Listar camiones registrados
export async function listar_dispositivos() {
    const respuesta = await fetch(`${URL_BASE}/dispositivos/`, {
        method: "GET",
        headers: obtenerHeaders(),
    });
        
    if (!respuesta.ok){
        throw new Error("No se puede obtener la lista de camiones");
    }
    return await respuesta.json();
}

//Registrar camion
export async function crear_dispositivo(datos) {
  const respuesta = await fetch(`${URL_BASE}/dispositivos/`,{
      method: "POST",
      headers: obtenerHeaders(),
      body: JSON.stringify(datos),
  });
  if (!respuesta.ok){
    throw new Error("Error al registrar dispositivo");
  }
  return await respuesta.json();
}

//Actualizar camion
export async function actualizar_dispositivo(id_dispositivo, datos) {
  const respuesta = await fetch(`${URL_BASE}/dispositivos/${id_dispositivo}`, {
    method: "PUT",
    headers: obtenerHeaders(),
    body: JSON.stringify(datos),
  });

  if (!respuesta.ok) {
    const error = await respuesta.json().catch(() => ({}));

    if (Array.isArray(error.detail)) {
      const mensajes = error.detail.map((item) => item.msg);
      throw new Error(mensajes.join(". "));
    }

    throw new Error(error.detail || "Error al actualizar dispositivo");
  }

  return await respuesta.json();
}

//Eliminar camion
export async function eliminar_dispositivo(id_dispositivo) {
  const respuesta = await fetch(`${URL_BASE}/dispositivos/${id_dispositivo}`, {
    method: "DELETE",
    headers: obtenerHeaders(),
  });

  if (!respuesta.ok) {
    const error = await respuesta.json().catch(() => ({}));
    throw new Error(error.detail || "Error al eliminar dispositivo");
  }

  return true;
}

//Obtener ultimo registro por camion
export async function obtener_ultimo_registro_byunidad(id_dispositivo) {
    const respuesta = await fetch(`${URL_BASE}/telemetria/dispositivo/${id_dispositivo}/ultima`,{
        method: "GET",
        headers: obtenerHeaders(),
    })
    if (!respuesta.ok){
        throw new Error("Sin lecturas de telemetria disponible");
    }
    return await respuesta.json();
}

//Obtener ultimos registros por camion
export async function obtener_lecturas_byunidad(id_dispositivo, limite=20) {
    const respuesta = await fetch(`${URL_BASE}/telemetria/dispositivo/${id_dispositivo}?limite=${limite}`,{
        method: "GET",
        headers: obtenerHeaders(),
    });
    if (!respuesta.ok){
        throw new Error("Error al consultar historial");
    }
    return await respuesta.json();
}

// Obtener alertas desde la API
export async function obtener_alertas_activas() {
  // Se añade ?limite=50 igual que en el panel de admin por si el backend lo exige
  const respuesta = await fetch(`${URL_BASE}/alertas/?limite=50`, {
    method: "GET",
    headers: obtenerHeaders(),
  });

  if (!respuesta.ok) {
    throw new Error("Error al obtener alertas");
  }

  const datos = await respuesta.json();
  console.log("-> [DEBUG API] Datos crudos recibidos del backend:", datos);

  // Extrae el array tanto si viene plano como si viene envuelto
  const lista = Array.isArray(datos)
    ? datos
    : (datos.alertas || datos.data || datos.items || []);

  console.log("-> [DEBUG API] Lista de alertas extraída:", lista);

  // Filtra las alertas pendientes (aquellas donde fecha_vista es null o no existe)
  const activas = lista.filter((alerta) => !alerta.fecha_vista);
  console.log("-> [DEBUG API] Alertas activas tras filtrar:", activas);

  return activas;
}

//Obtener todas las alertas para auditoria
export async function listar_historial_alertas(pagina = 1, limite = 15) {
  const respuesta = await fetch(
    `${URL_BASE}/alertas/?pagina=${pagina}&limite=${limite}`,
    {
      method: "GET",
      headers: obtenerHeaders(),
    }
  );

  if (!respuesta.ok) {
    throw new Error("Error al obtener historial de alertas");
  }

  return await respuesta.json();
}

// Marcar alerta como atendida
export async function atender_alerta(id_alerta, id_usuario) {
  const respuesta = await fetch(`${URL_BASE}/alertas/${id_alerta}/atender`, {
    method: "PUT",
    headers: obtenerHeaders(),
    body: JSON.stringify({id_usuario:Number(id_usuario)}),
  });

  if (!respuesta.ok) {
    throw new Error("Error al atender la alerta");
  }
  return await respuesta.json();
}

//Obtener usuarios registrados
export async function listar_usuarios() {
  const respuesta = await fetch(`${URL_BASE}/usuarios/`,{
      method: "GET",
      headers: obtenerHeaders(),
  });
  if (!respuesta.ok){
    throw new Error("Error al obtener usuarios");
  }
  return await respuesta.json();
}

//Registrar nuevo usuario 
export async function crear_usuario(datos) {
  const respuesta = await fetch(`${URL_BASE}/usuarios/register`,{
    method: "POST",
    headers: obtenerHeaders(),
    body: JSON.stringify(datos),
  });
  if (!respuesta.ok){
    const error = await respuesta.json().catch(() => ({}));
    if (Array.isArray(error.detail)){
      const mensajes = error.detail.map((item) => {
        if (item.type === "string_too_short"){
          return "La contraseña debe tener más de 8 caracteres";
        }
        return item.msg;
      });
      throw new Error(mensajes.join(""));
    }
    throw new Error(error.detail || "Error al registrar usuario");
  }      
  return await respuesta.json();
}

//Actualizar usuario
export async function actualizar_usuario(id_usuario, datos) {
  const respuesta = await fetch(`${URL_BASE}/usuarios/${id_usuario}`,{
    method: "PUT",
    headers: obtenerHeaders(),
    body: JSON.stringify(datos),
  });
  if (!respuesta.ok){
    const error = await respuesta.json().catch(() => ({}));
    if (Array.isArray(error.detail)){
      const mensajes = error.detail.map((item) => {
        if (item.type === "string_too_short"){
          return "La contraseña debe tener más de 8 caracteres";
        }
        return item.msg;
      });
      throw new Error(mensajes.join(""));
    }
    throw new Error(error.detail || "Error al actualizar usuario");
  }      
  return await respuesta.json();
}

//eliminar usuarios
export async function eliminar_usuario(id_usuario) {
  const respuesta = await fetch(`${URL_BASE}/usuarios/${id_usuario}`,{
    method : "DELETE",
    headers: obtenerHeaders(),
  });
  if (!respuesta.ok){
    throw new Error("Error al eliminar usuario");
  }
  return true;
  
}

//Reportar error del sistema
export async function reportar_error(datos) {
  const respuesta = await fetch(`${URL_BASE}/reportes/`, {
    method: "POST",
    headers: obtenerHeaders(),
    body: JSON.stringify(datos),
  });

  if (!respuesta.ok) {
    const error = await respuesta.json().catch(() => ({}));
    throw new Error(error.detail || "Error al enviar el reporte");
  }

  return await respuesta.json();
}

//Tipos de solicitud disponibles
export async function listar_tipos_solicitud() {
  const respuesta = await fetch(`${URL_BASE}/solicitudes/tipos`, {
    method: "GET",
    headers: obtenerHeaders(),
  });

  if (!respuesta.ok) {
    throw new Error("Error al obtener los tipos de solicitud");
  }

  return await respuesta.json();
}

//Crear una solicitud de intervención (crea issue en Jira). Envía multipart con evidencias opcionales.
export async function crear_solicitud(datos, archivos = []) {
  const formulario = new FormData();
  formulario.append("tipo", datos.tipo);
  formulario.append("detalle", datos.detalle || "");
  archivos.forEach((archivo) => {
    formulario.append("archivos", archivo);
  });

  const token = localStorage.getItem("token");
  const headers = token ? { Authorization: `Bearer ${token}` } : {};

  const respuesta = await fetch(`${URL_BASE}/solicitudes/`, {
    method: "POST",
    headers,
    body: formulario,
  });

  if (!respuesta.ok) {
    const error = await respuesta.json().catch(() => ({}));
    throw new Error(error.detail || "Error al enviar la solicitud");
  }

  return await respuesta.json();
}

//Listar solicitudes registradas (solo admin)
export async function listar_solicitudes() {
  const respuesta = await fetch(`${URL_BASE}/solicitudes/`, {
    method: "GET",
    headers: obtenerHeaders(),
  });

  if (!respuesta.ok) {
    throw new Error("Error al obtener las solicitudes");
  }

  return await respuesta.json();
}

//Cambiar la contraseña del usuario autenticado
export async function cambiar_contrasena(datos) {
  const respuesta = await fetch(`${URL_BASE}/usuarios/cambiar-contrasena`, {
    method: "POST",
    headers: obtenerHeaders(),
    body: JSON.stringify(datos),
  });

  if (!respuesta.ok) {
    const error = await respuesta.json().catch(() => ({}));
    throw new Error(error.detail || "No se pudo cambiar la contraseña");
  }

  return await respuesta.json();
}

//Exportar la telemetría de un dispositivo como CSV (devuelve el blob)
export async function exportar_csv(id_dispositivo, desde, hasta) {
  const params = new URLSearchParams();
  if (desde) params.append("desde", desde);
  if (hasta) params.append("hasta", hasta);
  const query = params.toString() ? `?${params.toString()}` : "";

  const respuesta = await fetch(
    `${URL_BASE}/telemetria/dispositivo/${id_dispositivo}/exportar${query}`,
    {
      method: "GET",
      headers: obtenerHeaders(),
    }
  );

  if (!respuesta.ok) {
    throw new Error("Error al exportar el reporte");
  }

  return await respuesta.blob();
}

//Consultar las lecturas de un dispositivo sin señal GPS
export async function obtener_perdidas_gps(id_dispositivo) {
  const respuesta = await fetch(
    `${URL_BASE}/telemetria/dispositivo/${id_dispositivo}/perdidas-gps`,
    {
      method: "GET",
      headers: obtenerHeaders(),
    }
  );

  if (!respuesta.ok) {
    throw new Error("Error al consultar las pérdidas de señal GPS");
  }

  return await respuesta.json();
}