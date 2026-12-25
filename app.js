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

document.addEventListener('DOMContentLoaded', cargarPaginaVentas);

// ==========================================
// MÓDULO: CLIENTES Y PROVEEDORES (clientes.html)
// ==========================================

async function cargarPaginaClientes() {
  const clientForm = document.getElementById('client-form');
  const supplierForm = document.getElementById('supplier-form');
  if (!clientForm && !supplierForm) return; // No estamos en clientes.html

  await cargarClientes();
  await cargarProveedores();

  if (clientForm) clientForm.addEventListener('submit', manejarGuardarCliente);
  if (supplierForm) supplierForm.addEventListener('submit', manejarGuardarProveedor);
}

async function cargarClientes() {
  const tbody = document.getElementById('clients-table-body');
  if (!tbody) return;

  const { data: clientes, error } = await db
    .from('cliente')
    .select('*')
    .order('id_cliente', { ascending: false });

  if (error) {
    console.error('Error al cargar clientes:', error.message);
    return;
  }

  if (!clientes || clientes.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="px-5 py-6 text-center text-light-on-surface-variant">Todavía no hay clientes registrados.</td></tr>`;
    return;
  }

  tbody.innerHTML = clientes.map(c => {
    const nombre = c.nombre_razon_social ?? c.razon_social ?? c.nombre ?? '-';
    const cuit = c.cuit_dni ?? c.cuit ?? c.dni ?? '-';
    const telefono = c.telefono ?? '-';
    const email = c.email ?? c.correo ?? '-';

    return `
      <tr class="hover:bg-light-surface-container-low transition-colors duration-state-change">
        <td class="px-5 py-4 text-light-on-surface"><span class="font-title text-title-md">${nombre}</span></td>
        <td class="px-5 py-4 text-light-on-surface-variant tabular-nums whitespace-nowrap"><span class="font-mono text-mono-md">${cuit}</span></td>
        <td class="px-5 py-4 text-light-on-surface-variant tabular-nums whitespace-nowrap"><span class="font-body text-body-md">${telefono}</span></td>
        <td class="px-5 py-4 text-light-on-surface-variant"><span class="font-body text-body-md">${email}</span></td>
      </tr>
    `;
  }).join('');
}

async function manejarGuardarCliente(e) {
  e.preventDefault();

  const nombre = document.getElementById('client-name').value.trim();
  const cuit = document.getElementById('client-cuit').value.trim();
  const telefono = document.getElementById('client-phone').value.trim();
  const email = document.getElementById('client-email').value.trim();
  if (!nombre) return;

  const { error } = await db.from('cliente').insert([{
    nombre_razon_social: nombre,
    cuit_dni: cuit,
    telefono,
    email
  }]);

  if (error) {
    console.error('Error al guardar cliente:', error.message);
    alert(`Error al guardar cliente: ${error.message}`);
    return;
  }

  document.getElementById('client-form').reset();
  await cargarClientes();
}

async function cargarProveedores() {
  const tbody = document.getElementById('suppliers-table-body');
  if (!tbody) return;

  const { data: proveedores, error } = await db
    .from('proveedor')
    .select('*')
    .order('id_proveedor', { ascending: false });

  if (error) {
    console.error('Error al cargar proveedores:', error.message);
    return;
  }

  if (!proveedores || proveedores.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="px-5 py-6 text-center text-light-on-surface-variant">Todavía no hay proveedores registrados.</td></tr>`;
    return;
  }

  tbody.innerHTML = proveedores.map(p => {
    const bodega = p.nombre_bodega ?? p.bodega ?? p.razon_social ?? p.nombre ?? '-';
    const contacto = p.contacto_comercial ?? p.contacto ?? '-';
    const telefono = p.telefono ?? '-';
    const cuit = p.cuit ?? p.cuit_dni ?? '-';

    return `
      <tr class="hover:bg-light-surface-container-low transition-colors duration-state-change">
        <td class="px-5 py-4 text-light-on-surface"><span class="font-title text-title-md">${bodega}</span></td>
        <td class="px-5 py-4 text-light-on-surface-variant"><span class="font-body text-body-md">${contacto}</span></td>
        <td class="px-5 py-4 text-light-on-surface-variant tabular-nums whitespace-nowrap"><span class="font-body text-body-md">${telefono}</span></td>
        <td class="px-5 py-4 text-light-on-surface-variant tabular-nums whitespace-nowrap"><span class="font-mono text-mono-md">${cuit}</span></td>
      </tr>
    `;
  }).join('');
}

async function manejarGuardarProveedor(e) {
  e.preventDefault();

  const bodega = document.getElementById('supplier-winery').value.trim();
  const contacto = document.getElementById('supplier-contact').value.trim();
  const telefono = document.getElementById('supplier-phone').value.trim();
  const cuit = document.getElementById('supplier-cuit').value.trim();
  if (!bodega) return;

  const { error } = await db.from('proveedor').insert([{
  nombre_bodega: bodega,
  contacto_comercial: contacto,
  telefono,
  cuit
}]);

  if (error) {
    console.error('Error al guardar proveedor:', error.message);
    alert(`Error al guardar proveedor: ${error.message}`);
    return;
  }

  document.getElementById('supplier-form').reset();
  await cargarProveedores();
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

  // Restricciones para rol VENDEDOR
  if (rol === 'VENDEDOR') {
    const paginasSoloAdmin = ['mermas.html', 'reportes.html'];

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

