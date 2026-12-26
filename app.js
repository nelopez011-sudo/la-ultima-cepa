const SUPABASE_URL = 'https://teuvzrytllxijoipwjip.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_mcloFAbXgIAlWE0vWoaIYg_x5HDaiZK';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function probarConexion() {
  const { data, error } = await db
    .from('producto')
    .select('*')
    .order('id_producto', { ascending: true });

  if (error) {
    console.error('Error al conectar con Supabase:', error.message);
  } else {
    console.log('Conexión exitosa. Vinos encontrados:', data);
  }
}

probarConexion();

function cerrarSesion() {
  localStorage.removeItem('usuario_activo');
}
async function cargarStock() {
  const tbody = document.getElementById('catalog-table-body');
  if (!tbody) return;

  const { data: productos, error } = await db
    .from('producto')
    .select('*')
    .order('id_producto', { ascending: true });

  if (error) {
    console.error('Error al cargar productos:', error.message);
    tbody.innerHTML = `<tr><td colspan="8" class="px-4 py-6 text-center text-light-error">Error al cargar el catálogo: ${error.message}</td></tr>`;
    return;
  }

  // Actualizar las 3 tarjetas KPI si les agregaste los id
  const kpiEtiquetas = document.getElementById('metric-labels');
  const kpiBotellas = document.getElementById('metric-bottles');
  const kpiAlertas = document.getElementById('metric-alerts');

  if (kpiEtiquetas) kpiEtiquetas.textContent = productos.length;
  if (kpiBotellas) {
    kpiBotellas.textContent = productos.reduce((sum, p) => sum + (p.stock_actual || 0), 0);
  }
  if (kpiAlertas) {
    kpiAlertas.textContent = productos.filter(p => (p.stock_actual || 0) <= (p.stock_minimo || 6)).length;
  }

  if (productos.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" class="px-4 py-6 text-center text-light-on-surface-variant">No hay vinos cargados en el catálogo.</td></tr>`;
    return;
  }

  tbody.innerHTML = productos.map(p => {
    const sku = p.codigo_sku_cb ?? `ID-${p.id_producto}`;
    const nombre = p.descripcion_vino ?? 'Sin nombre';
    const variedad = p.variedad ?? p.categoria ?? '-';
    const cosecha = p.cosecha ?? p.anio ?? '-';
    const precio = Number(p.precio_venta ?? p.precio ?? 0).toLocaleString('es-AR');
    const stock = p.stock_actual ?? 0;
    const minimo = p.stock_minimo ?? 6;
    const esBajo = stock <= minimo;

    const stockColorClass = esBajo ? 'text-light-error' : 'text-light-on-surface';
    const badgeHTML = esBajo
      ? `<span data-component-id="badge-error" data-component-type="badge" data-component-variant="error" role="status" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-error-container text-light-on-error-container">
           <span class="material-symbols-outlined text-[14px]" aria-hidden="true">warning</span>
           <span class="font-label text-label-sm" data-design-text-token="label-sm">Stock Bajo</span>
         </span>`
      : `<span data-component-id="badge-success" data-component-type="badge" data-component-variant="success" role="status" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container">
           <span class="w-2 h-2 rounded-full bg-success" aria-hidden="true"></span>
           <span class="font-label text-label-sm" data-design-text-token="label-sm">OK</span>
         </span>`;

    return `
      <tr data-sku="${sku}" data-name="${nombre}" data-variety="${variedad}" class="hover:bg-light-surface-container-low transition-colors duration-state-change">
        <td class="px-2.5 xl:px-3.5 py-4 text-light-on-surface-variant whitespace-nowrap">
          <span class="font-mono text-mono-md" data-design-text-token="mono-md">${sku}</span>
        </td>
        <td class="px-2.5 xl:px-3.5 py-4 text-light-on-surface">
          <span class="font-title text-title-md text-light-on-surface" data-design-text-token="title-md">${nombre}</span>
        </td>
        <td class="px-2.5 xl:px-3.5 py-4 text-light-on-surface-variant whitespace-nowrap">
          <span class="font-body text-body-md" data-design-text-token="body-md">${variedad}</span>
        </td>
        <td class="px-2.5 xl:px-3.5 py-4 text-light-on-surface-variant tabular-nums whitespace-nowrap">
          <span class="font-body text-body-md" data-design-text-token="body-md">${cosecha}</span>
        </td>
        <td class="px-2.5 xl:px-3.5 py-4 text-light-on-surface text-right tabular-nums whitespace-nowrap">
          <span class="font-title text-title-md" data-design-text-token="title-md">$${precio}</span>
        </td>
        <td class="px-2.5 xl:px-3.5 py-4 ${stockColorClass} text-right tabular-nums whitespace-nowrap">
          <span class="font-title text-title-md" data-design-text-token="title-md">${stock}</span>
        </td>
        <td class="px-2.5 xl:px-3.5 py-4 text-light-on-surface-variant text-right tabular-nums whitespace-nowrap">
          <span class="font-body text-body-md" data-design-text-token="body-md">${minimo}</span>
        </td>
        <td class="px-2.5 xl:px-3.5 py-4 text-center whitespace-nowrap">
          ${badgeHTML}
        </td>
      </tr>
    `;
  }).join('');
}

document.addEventListener('DOMContentLoaded', cargarStock);


// ==========================================
// MÓDULO: REGISTRO DE MERMAS (mermas.html)
// ==========================================

async function cargarPaginaMermas() {
  const selectProducto = document.getElementById('product-select');
  const formMerma = document.getElementById('merma-form');
  if (!selectProducto || !formMerma) return; // No estamos en mermas.html

  await cargarProductosEnSelectMerma();
  await cargarHistorialMermas();

  formMerma.addEventListener('submit', manejarEnvioMerma);
}

async function cargarProductosEnSelectMerma() {
  const selectProducto = document.getElementById('product-select');
  const { data: productos, error } = await db
    .from('producto')
    .select('id_producto, codigo_sku_cb, descripcion_vino, stock_actual')
    .order('id_producto', { ascending: true });

  if (error) {
    console.error('Error al cargar productos para mermas:', error.message);
    return;
  }

  selectProducto.innerHTML = productos.map(p =>
    `<option value="${p.id_producto}">${p.descripcion_vino} (Stock actual: ${p.stock_actual})</option>`
  ).join('');
}

async function cargarHistorialMermas() {
  const tbody = document.getElementById('mermas-table-body');
  if (!tbody) return;

  const { data: mermas, error } = await db
    .from('registro_merma')
    .select('*')
    .order('id_merma', { ascending: false })
    .limit(20);

  if (error) {
    console.error('Error al cargar historial de mermas:', error.message);
    return;
  }

  if (!mermas || mermas.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="px-4 py-6 text-center text-light-on-surface-variant">Todavía no hay mermas registradas.</td></tr>`;
    return;
  }

  // Traer nombres de productos para mostrar en lugar de solo el ID
  const { data: productos } = await db.from('producto').select('id_producto, descripcion_vino');
  const mapaProductos = {};
  (productos || []).forEach(p => { mapaProductos[p.id_producto] = p.descripcion_vino; });

  tbody.innerHTML = mermas.map(m => {
    const rawFecha = m.fecha_merma || m.fecha || m.fecha_hora || m.fecha_registro || m.created_at;
    const fecha = rawFecha
      ? new Date(rawFecha).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })
      : '-';
    const vino = mapaProductos[m.id_producto] ?? `Producto #${m.id_producto}`;
    const motivo = m.motivo ?? 'OTRO';
    const esDegustacion = motivo === 'DEGUSTACION';
    const badgeClass = esDegustacion
      ? 'bg-cream-accent text-on-cream-accent'
      : 'bg-light-error-container text-light-on-error-container';
    const responsable = m.responsable ?? m.usuario ?? `Emp. #${m.id_empleado ?? 1}`;

    return `
      <tr class="hover:bg-light-surface-container-low transition-colors duration-state-change">
        <td class="px-4 py-4 text-light-on-surface-variant tabular-nums whitespace-nowrap">
          <span class="font-body text-body-md">${fecha}</span>
        </td>
        <td class="px-4 py-4 text-light-on-surface">
          <span class="font-title text-title-md">${vino}</span>
        </td>
        <td class="px-4 py-4 text-center text-light-error tabular-nums whitespace-nowrap">
          <span class="font-title text-title-md">${m.cantidad_perdida ?? m.cantidad ?? 0}</span>
        </td>
        <td class="px-4 py-4 whitespace-nowrap">
          <span class="inline-flex items-center px-2.5 py-1 rounded-full ${badgeClass} font-mono text-mono-md">${motivo}</span>
        </td>
        <td class="px-4 py-4 text-light-on-surface-variant whitespace-nowrap">
          <span class="font-body text-body-md">${responsable}</span>
        </td>
      </tr>
    `;
  }).join('');
}

async function manejarEnvioMerma(e) {
  e.preventDefault();

  const idProducto = Number(document.getElementById('product-select').value);
  const cantidad = Number(document.getElementById('loss-qty-input').value);
  const motivo = document.getElementById('reason-select').value;
  const btn = document.getElementById('submit-merma-btn');

  // Referencias a los 3 elementos reales de alerta de tu mermas.html
  const alertBox = document.getElementById('validation-alert-box');
  const alertTitle = document.getElementById('validation-alert-title');
  const alertDetail = document.getElementById('validation-alert-detail');

  // Obtener empleado activo del Login (si no hay sesión, usa 1 por defecto para pruebas)
  const usuarioActivo = JSON.parse(localStorage.getItem('usuario_activo') || '{}');
  const idEmpleado = Number(usuarioActivo.id_empleado || 1);

  btn.disabled = true;
  btn.classList.add('opacity-60');

  const { error } = await db.rpc('registrar_merma', {
    p_id_producto: idProducto,
    p_id_empleado: idEmpleado,
    p_cantidad: cantidad,
    p_motivo: motivo
  });

  btn.disabled = false;
  btn.classList.remove('opacity-60');

 const alertIcon = alertBox ? alertBox.querySelector('.material-symbols-outlined') : null;

  if (error) {
    console.error('Error al registrar merma:', error.message);
    if (alertBox && alertTitle && alertDetail) {
      alertBox.className = 'bg-light-error-container border border-light-error/30 text-light-on-error-container rounded-md p-gutter-md flex items-start gap-gutter-sm';
      if (alertIcon) {
        alertIcon.textContent = 'error';
        alertIcon.className = 'material-symbols-outlined text-[22px] text-light-error shrink-0 mt-0.5';
      }
      alertTitle.textContent = 'Operación cancelada';
      alertDetail.textContent = error.message.replace(/^Operación cancelada:\s*/i, '');
    }
    return;
  }

  if (alertBox && alertTitle && alertDetail) {
    alertBox.className = 'bg-success-container border border-success/30 text-on-success-container rounded-md p-gutter-md flex items-start gap-gutter-sm';
    if (alertIcon) {
      alertIcon.textContent = 'check_circle';
      alertIcon.className = 'material-symbols-outlined text-[22px] text-success shrink-0 mt-0.5';
    }
    alertTitle.textContent = 'Merma registrada correctamente';
    alertDetail.textContent = `Se descontaron ${cantidad} u. del inventario.`;
  }

  // Recargar selector con el nuevo stock y la tabla de historial
  await cargarProductosEnSelectMerma();
  await cargarHistorialMermas();
}

document.addEventListener('DOMContentLoaded', cargarPaginaMermas);

// ==========================================
// MÓDULO: NUEVA VENTA / QUICK SELL (ventas.html)
// ==========================================

let catalogoVentas = [];
let carritoVentas = [];

async function cargarPaginaVentas() {
  const formAgregar = document.getElementById('add-item-form');
  const selectVino = document.getElementById('wine-select');
  if (!formAgregar || !selectVino) return;

  actualizarFechaTicket();

  await cargarVinosParaVenta();
  renderizarCarrito();

  formAgregar.addEventListener('submit', manejarAgregarAlPedido);

  const clientSelect = document.getElementById('client-select');
  const receiptClientName = document.getElementById('receipt-client-name');
  if (clientSelect && receiptClientName) {
    clientSelect.addEventListener('change', () => {
      const opt = clientSelect.options[clientSelect.selectedIndex];
      receiptClientName.textContent = opt ? opt.textContent : clientSelect.value;
    });
  }

  const btnConfirmar = document.getElementById('confirm-sale-btn');
  if (btnConfirmar) {
    btnConfirmar.addEventListener('click', confirmarVentaSupabase);
  }

  const btnReset = document.getElementById('new-sale-reset-btn');
  if (btnReset) {
    btnReset.addEventListener('click', () => {
      const banner = document.getElementById('sale-confirmed-banner');
      const printFeedback = document.getElementById('print-feedback');
      if (banner) banner.hidden = true;
      if (printFeedback) printFeedback.hidden = true;
      carritoVentas = [];
      renderizarCarrito();
    });
  }

  const btnPrint = document.getElementById('print-pdf-btn');
  if (btnPrint) {
    btnPrint.addEventListener('click', () => {
      const printFeedback = document.getElementById('print-feedback');
      if (printFeedback) printFeedback.hidden = false;
      window.print();
    });
  }
}

async function cargarVinosParaVenta() {
  const selectVino = document.getElementById('wine-select');
  const { data: productos, error } = await db
    .from('producto')
    .select('id_producto, codigo_sku_cb, descripcion_vino, precio_venta, stock_actual')
    .order('id_producto', { ascending: true });

  if (error) {
    console.error('Error al cargar vinos para venta:', error.message);
    return;
  }

  catalogoVentas = productos || [];

  selectVino.innerHTML = catalogoVentas.map(p => {
    const precio = Number(p.precio_venta ?? 0).toLocaleString('es-AR');
    return `<option value="${p.id_producto}">${p.descripcion_vino} (${p.codigo_sku_cb}) — $${precio} [Stock: ${p.stock_actual}]</option>`;
  }).join('');
}

function manejarAgregarAlPedido(e) {
  e.preventDefault();

  const idProducto = Number(document.getElementById('wine-select').value);
  const cantidad = Math.max(1, Number(document.getElementById('qty-input').value) || 1);
  const producto = catalogoVentas.find(p => p.id_producto === idProducto);
  if (!producto) return;

  const existente = carritoVentas.find(item => item.id_producto === idProducto);
  if (existente) {
    existente.cantidad += cantidad;
  } else {
    carritoVentas.push({
      id_producto: producto.id_producto,
      sku: producto.codigo_sku_cb,
      nombre: producto.descripcion_vino,
      precio: Number(producto.precio_venta ?? 0),
      cantidad
    });
  }

  document.getElementById('qty-input').value = '1';
  renderizarCarrito();
}

function quitarDelCarrito(idProducto) {
  carritoVentas = carritoVentas.filter(item => item.id_producto !== idProducto);
  renderizarCarrito();
}

function formatearMoneda(val) {
  return '$' + Number(val || 0).toLocaleString('es-AR');
}

function renderizarCarrito() {
  const tbody = document.getElementById('order-table-body');
  const emptyState = document.getElementById('empty-order-state');
  const totalDisplay = document.getElementById('order-total-display');
  const receiptTotalDisplay = document.getElementById('receipt-total-display');
  const receiptList = document.getElementById('receipt-items-list');

  if (!tbody) return;

  if (emptyState) {
    emptyState.hidden = carritoVentas.length > 0;
  }

  let total = 0;

  tbody.innerHTML = carritoVentas.map(item => {
    const subtotal = item.precio * item.cantidad;
    total += subtotal;

    return `
      <tr class="hover:bg-light-surface-container-low transition-colors duration-state-change">
        <td class="px-4 py-3.5 text-light-on-surface">
          <span class="block font-title text-title-md text-light-on-surface">${item.nombre}</span>
          <span class="block font-mono text-mono-md text-light-on-surface-variant">${item.sku}</span>
        </td>
        <td class="px-4 py-3.5 text-center tabular-nums whitespace-nowrap">
          <span class="font-title text-title-md text-light-on-surface">${item.cantidad}</span>
        </td>
        <td class="px-4 py-3.5 text-right tabular-nums whitespace-nowrap">
          <span class="font-body text-body-md text-light-on-surface-variant">${formatearMoneda(item.precio)}</span>
        </td>
        <td class="px-4 py-3.5 text-right tabular-nums whitespace-nowrap">
          <span class="font-title text-title-md text-light-on-surface">${formatearMoneda(subtotal)}</span>
        </td>
        <td class="px-4 py-3.5 text-center whitespace-nowrap">
          <button type="button" onclick="quitarDelCarrito(${item.id_producto})" aria-label="Quitar ${item.nombre}" class="inline-flex items-center justify-center w-10 h-10 rounded border border-light-outline-variant bg-light-surface text-light-error hover:bg-light-error-container transition-colors duration-state-change">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">delete</span>
          </button>
        </td>
      </tr>
    `;
  }).join('');

  if (receiptList) {
    receiptList.innerHTML = carritoVentas.map(item => {
      const subtotal = item.precio * item.cantidad;
      return `
        <li class="flex items-start justify-between gap-gutter-sm">
          <div>
            <span class="block font-body text-body-md text-light-on-surface">${item.cantidad}x ${item.nombre}</span>
            <span class="block font-label text-label-sm text-light-on-surface-variant">${formatearMoneda(item.precio)} c/u</span>
          </div>
          <span class="font-title text-title-md text-light-on-surface tabular-nums whitespace-nowrap">${formatearMoneda(subtotal)}</span>
        </li>
      `;
    }).join('');
  }

  if (totalDisplay) totalDisplay.textContent = formatearMoneda(total);
  if (receiptTotalDisplay) receiptTotalDisplay.textContent = formatearMoneda(total);
}

async function confirmarVentaSupabase() {
  if (carritoVentas.length === 0) {
    alert('Agregá al menos un vino al pedido antes de confirmar.');
    return;
  }

  const usuarioActivo = JSON.parse(localStorage.getItem('usuario_activo') || '{}');
  const idEmpleado = Number(usuarioActivo.id_empleado || 1);
  const clienteEl = document.getElementById('client-select');
  const idCliente = clienteEl ? Number(clienteEl.value) || 1 : 1;
  const total = carritoVentas.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

  const { error } = await db.rpc('registrar_venta', {
  p_id_cliente: idCliente,
  p_id_empleado: idEmpleado,
  p_items: carritoVentas.map(i => ({
    id_producto: i.id_producto,
    cantidad: i.cantidad,
    precio_unitario: i.precio
  }))
});

  if (error) {
    console.error('Error al registrar venta:', error.message);
    alert(`Error al confirmar la venta: ${error.message}`);
    return;
  }

  const banner = document.getElementById('sale-confirmed-banner');
  if (banner) banner.hidden = false;

  carritoVentas = [];
  await cargarVinosParaVenta();
  renderizarCarrito();
}

function actualizarFechaTicket() {
  const dateEl = document.getElementById('receipt-date-display');
  if (!dateEl) return;
  const ahora = new Date();
  const fecha = ahora.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const hora = ahora.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
  dateEl.textContent = `${fecha} · ${hora}`;
}

const ticketEmpEl = document.getElementById('ticket-empleado');
const empleadoActual = obtenerSesionEmpleado();
if (ticketEmpEl && empleadoActual) {
  ticketEmpEl.textContent = empleadoActual.nombre_completo;
}

document.addEventListener('DOMContentLoaded', cargarPaginaVentas);

// ==========================================
// MÓDULO UNIFICADO: CLIENTES Y PROVEEDORES (clientes.html)
// ==========================================

const CONFIG_ENTIDADES = {
  clientes: {
    tabla: 'cliente',
    pk: 'id_cliente',
    formId: 'client-form',
    tbodyId: 'clients-table-body',
    idEditInput: 'client-id-edit',
    submitTextId: 'client-submit-text',
    cancelBtnId: 'client-cancel-edit',
    searchId: 'client-search',
    vacioTexto: 'Todavía no hay clientes registrados.',
    errorEliminar: 'No se puede eliminar este cliente (es posible que tenga ventas asociadas).',
    campos: [
      { col: 'nombre_razon_social', input: 'client-name', clase: 'px-5 py-4 text-light-on-surface', span: 'font-title text-title-md' },
      { col: 'cuit_dni', input: 'client-cuit', clase: 'px-5 py-4 text-light-on-surface-variant tabular-nums whitespace-nowrap', span: 'font-mono text-mono-md' },
      { col: 'telefono', input: 'client-phone', clase: 'px-5 py-4 text-light-on-surface-variant tabular-nums whitespace-nowrap', span: 'font-body text-body-md' },
      { col: 'email', input: 'client-email', clase: 'px-5 py-4 text-light-on-surface-variant', span: 'font-body text-body-md' }
    ],
    datos: []
  },
  proveedores: {
    tabla: 'proveedor',
    pk: 'id_proveedor',
    formId: 'supplier-form',
    tbodyId: 'suppliers-table-body',
    idEditInput: 'supplier-id-edit',
    submitTextId: 'supplier-submit-text',
    cancelBtnId: 'supplier-cancel-edit',
    searchId: 'supplier-search',
    vacioTexto: 'Todavía no hay proveedores registrados.',
    errorEliminar: 'No se puede eliminar este proveedor (es posible que tenga vinos asociados).',
    campos: [
      { col: 'nombre_bodega', input: 'supplier-winery', clase: 'px-5 py-4 text-light-on-surface', span: 'font-title text-title-md' },
      { col: 'contacto_comercial', input: 'supplier-contact', clase: 'px-5 py-4 text-light-on-surface-variant', span: 'font-body text-body-md' },
      { col: 'telefono', input: 'supplier-phone', clase: 'px-5 py-4 text-light-on-surface-variant tabular-nums whitespace-nowrap', span: 'font-body text-body-md' },
      { col: 'cuit', input: 'supplier-cuit', clase: 'px-5 py-4 text-light-on-surface-variant tabular-nums whitespace-nowrap', span: 'font-mono text-mono-md' }
    ],
    datos: []
  }
};

async function cargarPaginaClientes() {
  const clientForm = document.getElementById('client-form');
  const supplierForm = document.getElementById('supplier-form');
  if (!clientForm && !supplierForm) return; // No estamos en clientes.html

  for (const tipo of Object.keys(CONFIG_ENTIDADES)) {
    inicializarEntidad(tipo);
    await cargarEntidad(tipo);
  }
}

function inicializarEntidad(tipo) {
  const cfg = CONFIG_ENTIDADES[tipo];
  const form = document.getElementById(cfg.formId);
  if (!form) return;

  // Buscador en tiempo real
  const searchInput = document.getElementById(cfg.searchId);
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      const filtrados = cfg.datos.filter(item =>
        cfg.campos.some(c => String(item[c.col] ?? '').toLowerCase().includes(q))
      );
      renderizarEntidad(tipo, filtrados);
    });
  }

  // Botón cancelar edición
  const cancelBtn = document.getElementById(cfg.cancelBtnId);
  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => limpiarFormularioEntidad(tipo));
  }

  // Guardar nuevo o actualizar existente
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const idEdit = document.getElementById(cfg.idEditInput)?.value;
    const payload = {};

    cfg.campos.forEach(c => {
      const el = document.getElementById(c.input);
      payload[c.col] = el ? el.value.trim() : '';
    });

    const primerCampo = cfg.campos[0].col;
    if (!payload[primerCampo]) return;

    const query = idEdit
      ? db.from(cfg.tabla).update(payload).eq(cfg.pk, Number(idEdit))
      : db.from(cfg.tabla).insert([payload]);

    const { error } = await query;
    if (error) {
      console.error(`Error al guardar en ${cfg.tabla}:`, error.message);
      alert(`Error al guardar: ${error.message}`);
      return;
    }

    limpiarFormularioEntidad(tipo);
    await cargarEntidad(tipo);
  });
}

async function cargarEntidad(tipo) {
  const cfg = CONFIG_ENTIDADES[tipo];
  const tbody = document.getElementById(cfg.tbodyId);
  if (!tbody) return;

  const { data, error } = await db
    .from(cfg.tabla)
    .select('*')
    .order(cfg.pk, { ascending: false });

  if (error) {
    console.error(`Error al cargar ${cfg.tabla}:`, error.message);
    return;
  }

  cfg.datos = data || [];
  renderizarEntidad(tipo, cfg.datos);
}

function renderizarEntidad(tipo, lista) {
  const cfg = CONFIG_ENTIDADES[tipo];
  const tbody = document.getElementById(cfg.tbodyId);
  if (!tbody) return;

  if (!lista || lista.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="px-5 py-6 text-center text-light-on-surface-variant">${cfg.vacioTexto}</td></tr>`;
    return;
  }

  tbody.innerHTML = lista.map(item => {
    const id = item[cfg.pk];
    const celdas = cfg.campos.map(c => `
      <td class="${c.clase}">
        <span class="${c.span}">${item[c.col] ?? '-'}</span>
      </td>
    `).join('');

    return `
      <tr class="hover:bg-light-surface-container-low transition-colors duration-state-change">
        ${celdas}
        <td class="px-5 py-4 text-center whitespace-nowrap">
          <div class="inline-flex items-center gap-2">
            <button type="button" onclick="prepararEdicionEntidad('${tipo}', ${id})" class="px-2.5 py-1 rounded border border-light-outline-variant text-label-sm text-light-on-surface hover:bg-light-surface-container">
              Editar
            </button>
            <button type="button" onclick="eliminarEntidad('${tipo}', ${id})" class="px-2.5 py-1 rounded bg-light-error-container text-light-on-error-container text-label-sm hover:opacity-80">
              Eliminar
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function prepararEdicionEntidad(tipo, id) {
  const cfg = CONFIG_ENTIDADES[tipo];
  const item = cfg.datos.find(x => x[cfg.pk] === id);
  if (!item) return;

  const editInput = document.getElementById(cfg.idEditInput);
  if (editInput) editInput.value = id;

  cfg.campos.forEach(c => {
    const el = document.getElementById(c.input);
    if (el) el.value = item[c.col] ?? '';
  });

  const btnText = document.getElementById(cfg.submitTextId);
  if (btnText) btnText.textContent = 'Actualizar';
  const cancelBtn = document.getElementById(cfg.cancelBtnId);
  if (cancelBtn) cancelBtn.hidden = false;

  document.getElementById(cfg.campos[0].input)?.focus();
}

function limpiarFormularioEntidad(tipo) {
  const cfg = CONFIG_ENTIDADES[tipo];
  const form = document.getElementById(cfg.formId);
  if (form) form.reset();

  const editInput = document.getElementById(cfg.idEditInput);
  if (editInput) editInput.value = '';
  const btnText = document.getElementById(cfg.submitTextId);
  if (btnText) btnText.textContent = 'Guardar';
  const cancelBtn = document.getElementById(cfg.cancelBtnId);
  if (cancelBtn) cancelBtn.hidden = true;
}

async function eliminarEntidad(tipo, id) {
  const cfg = CONFIG_ENTIDADES[tipo];
  if (!confirm(`¿Seguro que querés eliminar este registro de ${cfg.tabla}?`)) return;

  const { error } = await db
    .from(cfg.tabla)
    .delete()
    .eq(cfg.pk, id);

  if (error) {
    console.error(`Error al eliminar de ${cfg.tabla}:`, error.message);
    alert(cfg.errorEliminar);
    return;
  }

  await cargarEntidad(tipo);
}

document.addEventListener('DOMContentLoaded', cargarPaginaClientes);

// ==========================================
// MÓDULO: REPORTES (reportes.html)
// ==========================================

async function cargarPaginaReportes() {
  const lowStockBody = document.getElementById('low-stock-table-body');
  const salesBody = document.getElementById('sales-report-table-body');
  if (!lowStockBody && !salesBody) return; // No estamos en reportes.html

  await Promise.all([
    cargarReporteStockBajo(lowStockBody),
    cargarReporteMermas(),
    cargarReporteVentas(salesBody)
  ]);

  const exportBtn = document.getElementById('export-report-btn');
  if (exportBtn) {
    exportBtn.addEventListener('click', () => window.print());
  }
}

async function cargarReporteStockBajo(tbody) {
  const { data: productos, error } = await db
    .from('producto')
    .select('id_producto, codigo_sku_cb, descripcion_vino, stock_actual, stock_minimo_reorden')
    .order('stock_actual', { ascending: true });

  if (error) {
    console.error('Error al cargar productos en reportes:', error.message);
    return;
  }

  const bajos = (productos || []).filter(p => Number(p.stock_actual) <= Number(p.stock_minimo_reorden));

  const kpiReponer = document.getElementById('kpi-reponer-total');
  if (kpiReponer) kpiReponer.textContent = bajos.length;

  const badgeCriticas = document.getElementById('badge-criticas');
  if (badgeCriticas) {
    badgeCriticas.textContent = `${bajos.length} crítica${bajos.length === 1 ? '' : 's'}`;
  }

  const fechaHoyEl = document.getElementById('reporte-fecha-hoy');
  if (fechaHoyEl) {
    fechaHoyEl.textContent = new Date().toLocaleDateString('es-AR');
  }

  if (!tbody) return;

  if (bajos.length === 0) {
    tbody.innerHTML = `<tr><td colspan="3" class="px-4 py-6 text-center text-light-on-surface-variant">No hay productos con stock bajo.</td></tr>`;
    return;
  }

  tbody.innerHTML = bajos.map(p => `
    <tr class="hover:bg-light-surface-container-low transition-colors duration-state-change">
      <td class="px-4 py-4">
        <span class="block font-title text-title-md text-light-on-surface">${p.descripcion_vino}</span>
        <span class="block font-mono text-mono-md text-light-on-surface-variant">${p.codigo_sku_cb}</span>
      </td>
      <td class="px-3 py-4 text-right tabular-nums whitespace-nowrap">
        <span class="font-title text-title-md text-light-error">${p.stock_actual}</span>
        <span class="font-body text-body-md text-light-on-surface-variant"> / ${p.stock_minimo_reorden}</span>
      </td>
      <td class="px-4 py-4 text-center whitespace-nowrap">
        <span role="status" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-error-container text-light-on-error-container">
          <span class="material-symbols-outlined text-[14px]" aria-hidden="true">warning</span>
          <span class="font-label text-label-sm">Stock Bajo</span>
        </span>
      </td>
    </tr>
  `).join('');
}

async function cargarReporteMermas() {
  const kpiMermas = document.getElementById('kpi-mermas-total');
  if (!kpiMermas) return;

  const { data: mermas, error } = await db
    .from('registro_merma')
    .select('cantidad_perdida');

  if (error) {
    console.error('Error al cargar mermas en reportes:', error.message);
    return;
  }

  const totalBotellas = (mermas || []).reduce((acc, m) => acc + Number(m.cantidad_perdida || 0), 0);
  kpiMermas.textContent = totalBotellas;
}

async function cargarReporteVentas(tbody) {
  const { data: pedidos, error } = await db
    .from('pedido_venta')
    .select('*, cliente(nombre_razon_social)')
    .order('id_pedido', { ascending: false })
    .limit(10);

  if (error) {
    console.error('Error al cargar ventas en reportes:', error.message);
    return;
  }

  const lista = pedidos || [];
  const totalVendido = lista.reduce((acc, v) => acc + Number(v.total_venta ?? 0), 0);

  const kpiTotal = document.getElementById('kpi-ventas-total');
  const kpiCant = document.getElementById('kpi-ventas-cantidad');
  if (kpiTotal) kpiTotal.textContent = '$' + totalVendido.toLocaleString('es-AR');
  if (kpiCant) kpiCant.textContent = `${lista.length} venta${lista.length === 1 ? '' : 's'} registrada${lista.length === 1 ? '' : 's'}`;

  if (!tbody) return;

  if (lista.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="px-4 py-6 text-center text-light-on-surface-variant">Todavía no hay ventas registradas.</td></tr>`;
    return;
  }

  tbody.innerHTML = lista.map(v => {
    const idTicket = String(v.id_pedido ?? 0).padStart(4, '0');
    const fechaRaw = v.fecha_hora;
    const hora = fechaRaw
      ? new Date(fechaRaw).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
      : '-';
    const clienteNombre = v.cliente?.nombre_razon_social ?? 'Consumidor Final';
    const estado = v.estado_pedido ?? '-';
    const total = Number(v.total_venta ?? 0).toLocaleString('es-AR');

    return `
      <tr class="hover:bg-light-surface-container-low transition-colors duration-state-change">
        <td class="px-4 py-4 text-light-on-surface-variant tabular-nums whitespace-nowrap">
          <span class="font-mono text-mono-md">#0001-${idTicket}</span>
        </td>
        <td class="px-4 py-4 text-light-on-surface-variant tabular-nums whitespace-nowrap">
          <span class="font-body text-body-md">${hora}</span>
        </td>
        <td class="px-4 py-4 text-light-on-surface">
          <span class="font-title text-title-md">${clienteNombre}</span>
        </td>
        <td class="px-4 py-4 text-center text-light-on-surface-variant whitespace-nowrap">
          <span class="font-body text-body-md">${estado}</span>
        </td>
        <td class="px-4 py-4 text-right text-light-on-surface tabular-nums whitespace-nowrap">
          <span class="font-title text-title-md">$${total}</span>
        </td>
      </tr>
    `;
  }).join('');
}

document.addEventListener('DOMContentLoaded', cargarPaginaReportes);


// ==========================================
// MÓDULO: LOGIN Y SESIÓN (index.html)
// ==========================================

function obtenerSesionEmpleado() {
  try {
    return JSON.parse(localStorage.getItem('luc_empleado') || 'null');
  } catch {
    return null;
  }
}

function configurarLogin() {
  const form = document.getElementById('login-form');
  if (!form) return; // No estamos en index.html

  const usuarioInput = document.getElementById('login-usuario');
  const passwordInput = document.getElementById('login-password');
  const errorBox = document.getElementById('login-error-box');
  const errorText = document.getElementById('login-error-text');
  const submitBtn = document.getElementById('login-submit-btn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const usuario = usuarioInput ? usuarioInput.value.trim() : '';
    const password = passwordInput ? passwordInput.value.trim() : '';

    if (!usuario || !password) {
      errorText.textContent = 'Completa usuario y contraseña para continuar';
      errorBox.hidden = false;
      return;
    }

    submitBtn.disabled = true;
    errorBox.hidden = true;

    const { data: empleado, error } = await db
      .from('empleado')
      .select('id_empleado, nombre_completo, usuario_acceso, rol_permiso')
      .eq('usuario_acceso', usuario)
      .maybeSingle();

    submitBtn.disabled = false;

    if (error) {
      console.error('Error al validar usuario:', error.message);
      errorText.textContent = 'No se pudo conectar con la base de datos';
      errorBox.hidden = false;
      return;
    }

    if (!empleado) {
      errorText.textContent = 'Usuario no encontrado en el sistema';
      errorBox.hidden = false;
      return;
    }

    // Guardar sesión real para usar en ventas, mermas y permisos
    localStorage.setItem('luc_empleado', JSON.stringify(empleado));

    // Redirigir al panel principal
    window.location.href = 'dashboard.html';
  });
}

function configurarCerrarSesion() {
  const enlaces = document.querySelectorAll('a');
  enlaces.forEach(a => {
    if (a.textContent.includes('Cambiar usuario') || a.textContent.includes('Salir')) {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.removeItem('luc_empleado');
        window.location.href = 'index.html';
      });
    }
  });
}

// ==========================================
// CONTROL DE ACCESO Y PERMISOS POR ROL
// ==========================================

function aplicarPermisosRol() {
  const rutaActual = window.location.pathname.toLowerCase();
  const esLogin = rutaActual.endsWith('index.html') || rutaActual.endsWith('/');
  if (esLogin) return;

  const empleado = obtenerSesionEmpleado();

  // Si no hay sesión iniciada, volver al Login
  if (!empleado) {
    window.location.href = 'index.html';
    return;
  }

  const rol = (empleado.rol_permiso || '').toUpperCase();

  // Restricciones para rol VENDEDOR (solo Reportes queda bloqueado)
  if (rol === 'VENDEDOR') {
    const paginasSoloAdmin = ['reportes.html'];

    // 1. Ocultar enlaces en el menú lateral
    document.querySelectorAll('a[href]').forEach(link => {
      const href = (link.getAttribute('href') || '').toLowerCase();
      if (paginasSoloAdmin.some(p => href.includes(p))) {
        link.style.display = 'none';
      }
    });

    // 2. Bloquear acceso directo por URL
    if (paginasSoloAdmin.some(p => rutaActual.includes(p))) {
      window.location.href = 'ventas.html';
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  configurarLogin();
  configurarCerrarSesion();
  aplicarPermisosRol();
});

// ==========================================
// MÓDULO: CATÁLOGO Y STOCK COMPLETO (dashboard.html - RF02)
// ==========================================

let productosCatalogoCache = [];

function esAdmin() {
  const emp = typeof obtenerSesionEmpleado === 'function' ? obtenerSesionEmpleado() : null;
  return !emp || String(emp.rol_permiso || '').toUpperCase() !== 'VENDEDOR';
}

async function cargarCatalogoDashboard() {
  const tbody = document.getElementById('catalog-table-body');
  if (!tbody) return;

  const admin = esAdmin();
  const btnNuevo = document.getElementById('open-new-product-btn');
  const thAcciones = document.getElementById('th-acciones-catalogo');
  if (btnNuevo) btnNuevo.hidden = !admin;
  if (thAcciones) thAcciones.hidden = !admin;

  const { data: productos, error } = await db
    .from('producto')
    .select('*')
    .order('id_producto', { ascending: true });

  if (error) {
    console.error('Error al cargar catálogo:', error.message);
    return;
  }

  productosCatalogoCache = productos || [];

  // Actualizar KPIs
  const totalEtiquetas = productosCatalogoCache.length;
  const totalBotellas = productosCatalogoCache.reduce((acc, p) => acc + Number(p.stock_actual || 0), 0);
  const stockBajo = productosCatalogoCache.filter(p => Number(p.stock_actual) <= Number(p.stock_minimo_reorden || 6)).length;

  const elLabels = document.getElementById('metric-labels');
  const elBottles = document.getElementById('metric-bottles');
  const elAlerts = document.getElementById('metric-alerts');
  if (elLabels) elLabels.textContent = totalEtiquetas;
  if (elBottles) elBottles.textContent = totalBotellas;
  if (elAlerts) elAlerts.textContent = stockBajo;

  renderizarTablaCatalogo(productosCatalogoCache, admin);
}

function renderizarTablaCatalogo(lista, admin) {
  const tbody = document.getElementById('catalog-table-body');
  if (!tbody) return;

  tbody.innerHTML = lista.map(p => {
    const stock = Number(p.stock_actual || 0);
    const min = Number(p.stock_minimo_reorden || 6);
    const bajo = stock <= min;
    const precioFmt = '$' + Number(p.precio_venta || 0).toLocaleString('es-AR');

    const badgeEstado = bajo
      ? `<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-error-container text-light-on-error-container"><span class="material-symbols-outlined text-[14px]">warning</span><span class="font-label text-label-sm">Stock Bajo</span></span>`
      : `<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container"><span class="w-2 h-2 rounded-full bg-success"></span><span class="font-label text-label-sm">OK</span></span>`;

    const celdaAcciones = admin ? `
      <td class="px-2.5 xl:px-3.5 py-4 text-center whitespace-nowrap">
        <div class="inline-flex items-center gap-1.5">
          <button type="button" onclick="abrirEdicionProducto(${p.id_producto})" class="px-2.5 py-1 rounded border border-light-outline-variant text-label-sm text-light-on-surface hover:bg-light-surface-container">Editar</button>
          <button type="button" onclick="ingresoStockRapido(${p.id_producto})" class="px-2.5 py-1 rounded bg-cream-accent text-on-cream-accent text-label-sm hover:opacity-85">+ Stock</button>
        </div>
      </td>` : '';

    return `
      <tr data-sku="${p.codigo_sku_cb || ''}" data-name="${p.descripcion_vino || ''}" data-variety="${p.variedad || ''}" class="hover:bg-light-surface-container-low transition-colors duration-state-change">
        <td class="px-2.5 xl:px-3.5 py-4 text-light-on-surface-variant whitespace-nowrap"><span class="font-mono text-mono-md">${p.codigo_sku_cb || '-'}</span></td>
        <td class="px-2.5 xl:px-3.5 py-4 text-light-on-surface"><span class="font-title text-title-md">${p.descripcion_vino || '-'}</span></td>
        <td class="px-2.5 xl:px-3.5 py-4 text-light-on-surface-variant whitespace-nowrap"><span class="font-body text-body-md">${p.variedad || '-'}</span></td>
        <td class="px-2.5 xl:px-3.5 py-4 text-light-on-surface-variant tabular-nums whitespace-nowrap"><span class="font-body text-body-md">${p.cosecha || '-'}</span></td>
        <td class="px-2.5 xl:px-3.5 py-4 text-light-on-surface text-right tabular-nums whitespace-nowrap"><span class="font-title text-title-md">${precioFmt}</span></td>
        <td class="px-2.5 xl:px-3.5 py-4 ${bajo ? 'text-light-error' : 'text-light-on-surface'} text-right tabular-nums whitespace-nowrap"><span class="font-title text-title-md">${stock}</span></td>
        <td class="px-2.5 xl:px-3.5 py-4 text-light-on-surface-variant text-right tabular-nums whitespace-nowrap"><span class="font-body text-body-md">${min}</span></td>
        <td class="px-2.5 xl:px-3.5 py-4 text-center whitespace-nowrap">${badgeEstado}</td>
        ${celdaAcciones}
      </tr>
    `;
  }).join('');
}

function abrirEdicionProducto(idProducto) {
  const p = productosCatalogoCache.find(x => x.id_producto === idProducto);
  if (!p) return;

  document.getElementById('prod-id-edit').value = p.id_producto;
  document.getElementById('prod-sku').value = p.codigo_sku_cb || '';
  document.getElementById('prod-vintage').value = p.cosecha || 2022;
  document.getElementById('prod-name').value = p.descripcion_vino || '';
  document.getElementById('prod-variety').value = p.variedad || '';
  document.getElementById('prod-price').value = p.precio_venta ?? 0;
  document.getElementById('prod-stock').value = p.stock_actual ?? 0;
  document.getElementById('prod-min-stock').value = p.stock_minimo_reorden ?? 6;

  document.getElementById('modal-title').textContent = 'Editar Etiqueta';
  document.getElementById('prod-submit-text').textContent = 'Actualizar Etiqueta';
  document.getElementById('new-product-modal').hidden = false;
}

async function ingresoStockRapido(idProducto) {
  const p = productosCatalogoCache.find(x => x.id_producto === idProducto);
  if (!p) return;

  const entrada = prompt(`Ingreso de mercadería para "${p.descripcion_vino}".\nStock actual: ${p.stock_actual}\n¿Cuántas botellas ingresan?`, '6');
  if (entrada === null) return;
  const cant = parseInt(entrada, 10);
  if (isNaN(cant) || cant <= 0) {
    alert('Ingresá una cantidad válida mayor a 0.');
    return;
  }

  const { error } = await db
    .from('producto')
    .update({ stock_actual: Number(p.stock_actual) + cant })
    .eq('id_producto', idProducto);

  if (error) {
    alert('Error al sumar stock: ' + error.message);
    return;
  }
  await cargarCatalogoDashboard();
}

function inicializarEventosCatalogo() {
  const form = document.getElementById('new-product-form');
  const openBtn = document.getElementById('open-new-product-btn');
  const modal = document.getElementById('new-product-modal');
  if (!form || !modal) return;

  if (openBtn) {
    openBtn.addEventListener('click', () => {
      form.reset();
      document.getElementById('prod-id-edit').value = '';
      document.getElementById('prod-vintage').value = 2022;
      document.getElementById('prod-stock').value = 12;
      document.getElementById('prod-min-stock').value = 6;
      document.getElementById('modal-title').textContent = 'Nuevo Producto';
      document.getElementById('prod-submit-text').textContent = 'Guardar Etiqueta';
      modal.hidden = false;
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const idEdit = document.getElementById('prod-id-edit').value;
    const payload = {
      codigo_sku_cb: document.getElementById('prod-sku').value.trim().toUpperCase(),
      cosecha: parseInt(document.getElementById('prod-vintage').value, 10),
      descripcion_vino: document.getElementById('prod-name').value.trim(),
      variedad: document.getElementById('prod-variety').value.trim(),
      precio_venta: parseFloat(document.getElementById('prod-price').value),
      stock_actual: parseInt(document.getElementById('prod-stock').value, 10),
      stock_minimo_reorden: parseInt(document.getElementById('prod-min-stock').value, 10)
    };

    const query = idEdit
      ? db.from('producto').update(payload).eq('id_producto', Number(idEdit))
      : db.from('producto').insert([payload]);

    const { error } = await query;
    if (error) {
      alert('Error al guardar producto: ' + error.message);
      return;
    }

    modal.hidden = true;
    await cargarCatalogoDashboard();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  cargarCatalogoDashboard();
  inicializarEventosCatalogo();
});

// ==========================================
// MÓDULO: CIERRE DE CAJA OBLIGATORIO CON MERMAS (Solo ventas.html)
// ==========================================

function esPaginaVentas() {
  return window.location.pathname.endsWith('ventas.html') ||
         document.querySelector('[onclick="abrirModalCierreCaja()"]') !== null;
}

function inyectarModalCierreCaja() {
  if (!esPaginaVentas()) return;
  if (document.getElementById('modal-cierre-caja')) return;

  const modalHTML = `
    <div id="modal-cierre-caja" hidden role="dialog" aria-modal="true" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
      <div class="w-full max-w-md rounded-md bg-light-surface border border-light-outline-variant p-6 shadow-xl flex flex-col gap-4">
        <header class="flex items-center justify-between border-b border-light-outline-variant pb-3">
          <h2 class="font-headline text-headline-md text-light-on-surface">Cierre de Caja</h2>
          <button type="button" onclick="cerrarModalCierreCaja()" class="text-light-on-surface-variant hover:text-light-on-surface text-2xl leading-none">&times;</button>
        </header>

        <div id="cierre-resumen" class="rounded bg-light-surface-container-low border border-light-outline-variant p-3 text-body-md text-light-on-surface flex flex-col gap-1">
          <span>Calculando movimientos del día...</span>
        </div>

        <div class="rounded border border-gold-accent/60 bg-cream-accent/40 p-4 flex flex-col gap-2">
          <p class="font-title text-title-md text-burgundy">Control obligatorio antes de cerrar</p>
          <p class="font-body text-body-md text-light-on-surface">
            ¿Se produjeron <strong>roturas, descorches, mermas o pérdidas</strong> de botellas durante este turno?
          </p>
        </div>

        <div class="flex flex-col sm:flex-row gap-2 pt-2">
          <button type="button" onclick="irAMermasDesdeCierre()" class="flex-1 min-h-[44px] px-4 py-2 rounded border border-burgundy text-burgundy hover:bg-burgundy/10 font-label text-label-md">
            Sí, registrar mermas
          </button>
          <button type="button" onclick="confirmarCierreCajaSinMermas()" class="flex-1 min-h-[44px] px-4 py-2 rounded bg-burgundy text-on-burgundy hover:bg-burgundy-hover font-label text-label-md">
            No, cerrar caja ahora
          </button>
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', modalHTML);
}

async function abrirModalCierreCaja() {
  if (!esPaginaVentas()) return;

  inyectarModalCierreCaja();
  const modal = document.getElementById('modal-cierre-caja');
  const resumenEl = document.getElementById('cierre-resumen');
  modal.hidden = false;

  const emp = typeof obtenerSesionEmpleado === 'function' ? obtenerSesionEmpleado() : null;
  const hoy = new Date().toISOString().split('T')[0];

  const { data: ventasHoy, error } = await db
    .from('pedido_venta')
    .select('total_venta, fecha_hora')
    .gte('fecha_hora', `${hoy}T00:00:00`);

  let totalDia = 0;
  let cantVentas = 0;
  if (!error && Array.isArray(ventasHoy)) {
    cantVentas = ventasHoy.length;
    totalDia = ventasHoy.reduce((acc, v) => acc + Number(v.total_venta || 0), 0);
  }

  resumenEl.innerHTML = `
    <div class="flex justify-between"><span>Empleado:</span><strong>${emp ? emp.nombre_completo : '-'}</strong></div>
    <div class="flex justify-between"><span>Fecha:</span><strong>${new Date().toLocaleDateString('es-AR')}</strong></div>
    <div class="flex justify-between"><span>Ventas del día:</span><strong>${cantVentas}</strong></div>
    <div class="flex justify-between pt-1 border-t border-light-outline-variant"><span>Total recaudado:</span><strong class="text-burgundy">$${totalDia.toLocaleString('es-AR')}</strong></div>
  `;
}

function cerrarModalCierreCaja() {
  const modal = document.getElementById('modal-cierre-caja');
  if (modal) modal.hidden = true;
}

function irAMermasDesdeCierre() {
  cerrarModalCierreCaja();
  window.location.href = 'mermas.html';
}

function confirmarCierreCajaSinMermas() {
  alert('Cierre de caja completado sin mermas pendientes. ¡Buen descanso!');
  if (typeof cerrarSesion === 'function') {
    cerrarSesion();
  } else {
    localStorage.removeItem('luc_empleado');
  }
  window.location.href = 'index.html';
}

// ==========================================
// MÓDULO PWA, ESTADO DE RED Y COLA OFFLINE
// ==========================================
const KEY_COLA_VENTAS = 'luc_cola_ventas_offline';

// 1. Registrar Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(err => {
      console.warn('No se pudo registrar el Service Worker:', err);
    });
  });
}

// 2. Leer y guardar cola en localStorage
function obtenerColaVentas() {
  try {
    return JSON.parse(localStorage.getItem(KEY_COLA_VENTAS) || '[]');
  } catch {
    return [];
  }
}

function guardarVentaEnColaOffline(ventaObj) {
  const cola = obtenerColaVentas();
  cola.push({
    ...ventaObj,
    _offline_id: `off_${Date.now()}`,
    _creada_en: new Date().toISOString()
  });
  localStorage.setItem(KEY_COLA_VENTAS, JSON.stringify(cola));
  actualizarBadgeConexion();
  return cola.length;
}

// 3. Actualizar indicador visual "En línea" / "Sin conexión"
function actualizarBadgeConexion() {
  const badges = document.querySelectorAll('span, div');
  const cola = obtenerColaVentas().length;
  const online = navigator.onLine;

  badges.forEach(el => {
    const txt = (el.textContent || '').trim();
    if (txt === 'En línea' || txt.startsWith('Sin conexión') || txt.startsWith('En línea (')) {
      if (el.children.length === 0) {
        const contenedor = el.parentElement;
        // Busca el puntito (el otro span hermano dentro del badge)
        const punto = contenedor
          ? Array.from(contenedor.children).find(child => child !== el && child.tagName === 'SPAN')
          : null;

        if (!online) {
          el.textContent = cola > 0 ? `Sin conexión (${cola} pend.)` : 'Sin conexión';
          if (contenedor) {
            contenedor.classList.remove('bg-green-100', 'text-green-800', 'bg-emerald-100', 'text-emerald-800');
            contenedor.classList.add('bg-amber-100', 'text-amber-900');
          }
          if (punto) {
            punto.classList.remove('bg-green-500', 'bg-green-600', 'bg-emerald-500');
            punto.classList.add('bg-amber-500'); // Cambiá a 'bg-red-500' si lo preferís rojo
          }
        } else {
          el.textContent = cola > 0 ? `En línea (${cola} sinc...)` : 'En línea';
          if (contenedor) {
            contenedor.classList.remove('bg-amber-100', 'text-amber-900');
            contenedor.classList.add('bg-green-100', 'text-green-800');
          }
          if (punto) {
            punto.classList.remove('bg-amber-500', 'bg-red-500');
            punto.classList.add('bg-green-500');
          }
        }
      }
    }
  });
}

// 4. Sincronizar ventas pendientes con Supabase al volver internet
async function sincronizarVentasPendientes() {
  if (!navigator.onLine || typeof db === 'undefined') return;

  const cola = obtenerColaVentas();
  if (cola.length === 0) return;

  const restantes = [];
  let sincronizadas = 0;

  for (const item of cola) {
    try {
      // A. Insertar cabecera de venta
      const { data: ventaCreada, error: errVenta } = await db
        .from('pedido_venta')
        .insert([item.cabecera])
        .select()
        .single();

      if (errVenta || !ventaCreada) throw errVenta;

      // B. Insertar detalles si los tiene
      if (Array.isArray(item.detalles) && item.detalles.length > 0) {
        const detallesConId = item.detalles.map(d => ({
          ...d,
          id_pedido: ventaCreada.id_pedido
        }));
        await db.from('detalle_venta').insert(detallesConId);
      }

      // C. Descontar stock de cada producto vendido
      if (Array.isArray(item.ajustesStock)) {
        for (const a of item.ajustesStock) {
          await db
            .from('producto')
            .update({ stock_actual: Math.max(0, a.nuevo_stock) })
            .eq('id_producto', a.id_producto);
        }
      }

      sincronizadas++;
    } catch (e) {
      console.error('Error sincronizando venta offline:', e);
      restantes.push(item);
    }
  }

  localStorage.setItem(KEY_COLA_VENTAS, JSON.stringify(restantes));
  actualizarBadgeConexion();

  if (sincronizadas > 0) {
    alert(`Se sincronizaron ${sincronizadas} venta(s) pendientes con Supabase.`);
  }
}

// Escuchar cambios de conexión
window.addEventListener('online', () => {
  actualizarBadgeConexion();
  sincronizarVentasPendientes();
});
window.addEventListener('offline', actualizarBadgeConexion);
document.addEventListener('DOMContentLoaded', () => {
  actualizarBadgeConexion();
  if (navigator.onLine) sincronizarVentasPendientes();
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(err => {
      console.warn('No se pudo registrar el Service Worker:', err);
    });
  });
}
