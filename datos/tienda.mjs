// Negocio ficticio de ecommerce. Todo es inventado. Las fechas son relativas a hoy para que el panel
// siempre muestre actividad reciente después de restaurar.

import { cierres } from './comun.mjs';

const BIZ = 'demo-tienda';
const EMAIL = 'ecommerce@viewgo.ec';
const imagen = (nombre) => ({ url: `/demo/${nombre}.svg`, path: `demo/${nombre}.svg` });

const CATEGORIAS = [
  { id: 'tecnologia', name: 'Tecnología', icon: 'headphones', subs: [['audio', 'Audio'], ['accesorios', 'Accesorios']] },
  { id: 'hogar', name: 'Hogar', icon: 'kitchen', subs: [['cocina', 'Cocina'], ['decoracion', 'Decoración']] },
  { id: 'moda', name: 'Moda', icon: 'checkroom', subs: [['ropa', 'Ropa'], ['bolsos', 'Bolsos']] },
];

// [id, nombre, categoría, subcategoría, precio, descuento, stock, peso kg, destacado]
const PRODUCTOS = [
  ['audifonos', 'Audífonos inalámbricos', 'tecnologia', 'audio', 39.9, 5, 24, 0.3, true],
  ['parlante', 'Parlante portátil', 'tecnologia', 'audio', 28.5, 0, 15, 0.8, false],
  ['cargador', 'Cargador rápido 30 W', 'tecnologia', 'accesorios', 14.9, 0, 60, 0.15, false],
  ['soporte', 'Soporte para celular', 'tecnologia', 'accesorios', 8.5, 1.5, 3, 0.25, false],
  ['cafetera', 'Cafetera de goteo', 'hogar', 'cocina', 45, 0, 8, 2.4, true],
  ['sartenes', 'Juego de sartenes', 'hogar', 'cocina', 52, 7, 11, 4.2, false],
  ['lampara', 'Lámpara de mesa', 'hogar', 'decoracion', 23.75, 0, 0, 1.6, false],
  ['camiseta', 'Camiseta de algodón', 'moda', 'ropa', 12, 0, 80, 0.2, false],
  ['chompa', 'Chompa impermeable', 'moda', 'ropa', 34.9, 4.9, 19, 0.7, false],
  ['mochila', 'Mochila urbana', 'moda', 'bolsos', 29.9, 0, 27, 0.9, true],
];

const CLIENTES = [
  ['María Prueba', 'Av. Ficticia 100'], ['Carlos Ejemplo', 'Calle Inventada 25'],
  ['Lucía Demo', 'Pasaje de Muestra 8'], ['Andrés Ficticio', 'Av. Imaginaria 310'],
];

export function tienda({ Timestamp, GeoPoint, ahora, calculos }) {
  const { todayEcuador } = calculos;
  const hace = (horas) => Timestamp.fromMillis(ahora.getTime() - horas * 3_600_000);
  const creado = hace(24 * 200);
  const documentos = [];
  const doc = (ruta, datos) => documentos.push([ruta, datos]);
  const base = `business/${BIZ}`;

  // ── Negocio, dueño y sucursal ──────────────────────────────────────────
  doc(base, {
    active: true, searchable: true, handle: 'tienda-demo', name: 'Tienda Demo', nameNormalized: 'tienda demo',
    category: 'Tiendas', subcategory: 'Variedades',
    shortDescription: 'Tecnología, hogar y moda. Negocio ficticio de demostración.',
    description: '<p>Este negocio no existe: sirve para probar el portal de ViewGo.</p>',
    email: EMAIL, profileImage: imagen('tienda'), score: 4.7, socialMedia: {}, website: '',
    representative: { ruc: '0000000000001', manager: 'Persona Ficticia', phoneNumber: '0990000000' },
    physical: true, online: true, coverage: 'local', keywords: ['demo'],
    mainBranchId: 'centro', branchCount: 1, cityIds: ['quito'], cities: [{ id: 'quito', name: 'Quito', slug: 'quito' }],
    hasOwnerAccount: true,
    modules: {
      ecommerce: {
        enabled: true, status: 'active', tier: 'pro', activatedAt: creado, billingCycle: 'monthly',
        delivery: {
          immediate: { enabled: true },
          scheduled: { enabled: true, localMinLeadHours: 24, nationalMinLeadDays: 2, nationalMaxLeadDays: 5 },
        },
      },
    },
    limits: { products: 200, branches: 1 }, counts: { products: PRODUCTOS.length, branches: 1 },
    createdAt: creado, updatedAt: creado,
  });
  doc('businessAdmin/demo-ecommerce', {
    businessId: BIZ, email: EMAIL, role: 'admin', username: 'Demo Tienda', profileImageURL: '', createdAt: creado,
  });
  const horario = { open: '09:00', close: '19:00' };
  doc(`${base}/branches/centro`, {
    slug: 'quito', label: 'Centro', cityId: 'quito', isMain: true, active: true,
    address: { line: 'Av. Ficticia 123', reference: 'Frente al parque de muestra', location: new GeoPoint(-0.1807, -78.4678) },
    schedule: { monday: horario, tuesday: horario, wednesday: horario, thursday: horario, friday: horario, saturday: horario, sunday: false },
    phoneNumbers: [{ id: 'principal', number: '0990000000', label: 'Principal', isWhatsApp: true, isMain: true }],
    createdAt: creado, updatedAt: creado,
  });
  doc(`${base}/accountsPayment/demo`, {
    bankName: 'Banco de Muestra', accountNumber: '0000000000', accountType: 'Ahorros', accountHolderName: 'Persona Ficticia',
    identification: '0000000000001', identificationType: 'RUC', currency: 'USD', isActive: true,
  });
  doc(`${base}/ecommerce-config/settings`, {
    id: 'settings', businessId: BIZ, preparationTime: 30, acceptsScheduled: true, allowPickup: true,
    estimatedDeliveryTime: 60, noCoverageMessage: 'Por ahora no llegamos a tu zona.', productLabels: [],
    createdAt: creado, updatedAt: creado,
  });

  // ── Catálogo ───────────────────────────────────────────────────────────
  for (const c of CATEGORIAS) {
    doc(`${base}/categories/${c.id}`, {
      name: c.name, description: `Productos de ${c.name.toLowerCase()}`, icon: c.icon, isActive: true,
      totalProducts: PRODUCTOS.filter((p) => p[2] === c.id).length, totalSubcategories: c.subs.length,
      createdAt: creado, updatedAt: creado,
    });
    for (const [id, name] of c.subs) doc(`${base}/subcategories/${id}`, { name, categoryId: c.id, createdAt: creado });
  }
  PRODUCTOS.forEach(([id, name, category, subcategory, price, discountPrice, stock, weightKg, isFeatured], i) => {
    const clase = weightKg < 0.5 ? 'envelope' : weightKg <= 3 ? 'small' : 'medium';
    doc(`${base}/products/${id}`, {
      name, description: `<p>${name}. Producto ficticio de demostración.</p>`, descriptionShort: name,
      category, categoryName: CATEGORIAS.find((c) => c.id === category).name, subcategory, brand: 'Demo',
      mainImage: imagen(id), images: [], price, discountPrice, stock, variants: [], label: null,
      score: 4.5, salesCount: 40 - i * 3, status: stock ? 'active' : 'out_of_stock', isFeatured,
      deliveryClass: clase, weightKg, effectiveDeliveryClass: clase,
      allowsBike: clase !== 'medium', allowsMoto: true, allowsCar: true,
      createdAt: hace(24 * (90 - i)), updatedAt: hace(24 * 2),
    });
  });

  // ── Pedidos ────────────────────────────────────────────────────────────
  let numero = 1000;
  const completados = [];
  const pedido = (status, horas, { metodo = 'cash', tipo = 'delivery', flujo } = {}) => {
    const n = ++numero;
    const [cliente, calle] = CLIENTES[n % CLIENTES.length];
    const elegidos = [PRODUCTOS[n % PRODUCTOS.length], ...(n % 3 === 0 ? [PRODUCTOS[(n + 4) % PRODUCTOS.length]] : [])];
    const items = elegidos.map(([productId, name, , , price, discount, , weightKg], i) => {
      const quantity = 1 + ((n + i) % 2);
      return {
        productId, name, mainImageURL: imagen(productId).url, quantity, unitPrice: price, discountPricePerUnit: discount,
        subtotal: Math.round((price - discount) * quantity * 100) / 100, unitVariants: [], weightKg,
      };
    });
    const subtotal = Math.round(items.reduce((s, x) => s + x.subtotal, 0) * 100) / 100;
    const deliveryCost = tipo === 'pickup' ? 0 : 2.5;
    const pasos = flujo ?? [status];
    const fin = hace(horas);
    const datos = {
      orderNumber: `VG-DEMO-${n}`, businessId: BIZ, businessName: 'Tienda Demo',
      clientId: `cliente-demo-${n % CLIENTES.length}`, clientName: cliente, clientPhone: '0990000000',
      cityId: 'quito', cityName: 'Quito', branchId: 'centro', branch: { id: 'centro', name: 'Centro' },
      items, subtotal, deliveryCost, total: Math.round((subtotal + deliveryCost) * 100) / 100,
      deliveryType: tipo, paymentMethod: metodo, status,
      totalWeightKg: items.reduce((s, x) => s + x.weightKg * x.quantity, 0), requiredVehicle: 'motorcycle', distanceKm: 3.2,
      statusHistory: pasos.map((s, i) => ({ status: s, timestamp: hace(horas + (pasos.length - 1 - i) * 0.25) })),
      createdAt: hace(horas + pasos.length * 0.25), updatedAt: fin,
      ...(tipo === 'pickup' ? {} : { address: { label: 'Casa', street: calle, lat: -0.19, lng: -78.48 } }),
      ...(status === 'completed' && metodo === 'cash' ? { cashCollected: { amount: subtotal + deliveryCost } } : {}),
      ...(['assigned', 'on_the_way', 'delivered'].includes(status)
        ? { courier: { courierId: 'repartidor-demo', name: 'Repartidor Demo', phone: '0990000000', vehicle: 'motorcycle', assignedAt: fin } }
        : {}),
    };
    doc(`ecommerce-orders/pedido-${n}`, datos);
    doc(`ecommerce-orders/pedido-${n}/private/billing`, {
      billingInfo: { name: cliente, identification: '0000000000', email: 'cliente@viewgo.ec', phone: '0990000000', address: calle },
    });
    if (status === 'completed') completados.push({ id: `pedido-${n}`, subtotal, metodo, fecha: fin.toDate() });
    return { id: `pedido-${n}`, numero: datos.orderNumber };
  };

  const camino = ['pending', 'confirmed', 'processing', 'ready_for_courier', 'assigned', 'on_the_way'];
  const nuevo = pedido('pending', 0.2);
  pedido('payment_received', 0.6, { metodo: 'transfer' });
  pedido('confirmed', 1, { flujo: camino.slice(0, 2) });
  pedido('processing', 1.5, { flujo: camino.slice(0, 3) });
  pedido('ready_for_courier', 2, { flujo: camino.slice(0, 4) });
  pedido('on_the_way', 2.5, { flujo: camino });
  pedido('ready_for_pickup', 3, { tipo: 'pickup', flujo: ['pending', 'confirmed', 'processing', 'ready_for_pickup'] });
  pedido('cancelled', 30, { flujo: ['pending', 'cancelled'] });
  // Completados: varios por día en las dos últimas semanas y algunos de meses anteriores.
  for (let dia = 0; dia < 14; dia++) {
    for (let k = 0; k < 1 + (dia % 3); k++) {
      pedido('completed', dia === 0 ? 0.1 + k * 0.1 : dia * 24 + k, {
        metodo: (dia + k) % 2 ? 'transfer' : 'cash', flujo: [...camino, 'delivered', 'completed'],
      });
    }
  }
  for (let semana = 3; semana <= 20; semana++) pedido('completed', semana * 7 * 24, { flujo: ['pending', 'completed'] });

  // ── Estadísticas mensuales (en la real las escribe el servidor) ────────
  const [anio, mes] = todayEcuador(ahora).split('-').map(Number);
  [310, 420, 385, 510, 640, 575].forEach((subtotal, i) => {
    const clave = new Date(Date.UTC(anio, mes - 6 + i, 1)).toISOString().slice(0, 7);
    doc(`${base}/ecommerce-stats/${clave}`, { orders: Math.round(subtotal / 32), units: Math.round(subtotal / 21), subtotal });
  });

  cierres({ Timestamp, ahora, calculos }, { doc, base, modulo: 'ecommerce', nivel: 'pro', uid: 'demo-ecommerce', completados });

  // ── Notificaciones ─────────────────────────────────────────────────────
  doc(`businessNotifications/${BIZ}/items/nuevo-pedido`, {
    title: 'Nuevo pedido', body: `Recibiste el pedido ${nuevo.numero}.`, module: 'ecommerce', orderId: nuevo.id,
    read: false, createdAt: hace(0.2),
  });

  return {
    cuenta: { uid: 'demo-ecommerce', email: EMAIL, password: 'adminEcommerce01', nombre: 'Demo Tienda', businessId: BIZ },
    documentos,
  };
}
