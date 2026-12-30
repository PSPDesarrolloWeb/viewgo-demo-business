// Restaurante ficticio. Todo es inventado; las fechas son relativas a hoy.
import { CLIENTES, cierres, imagen, negocioBase, redondear, sucursal, ultimosMeses } from './comun.mjs';

const BIZ = 'demo-restaurante';
const UID = 'demo-gastronomia';
const EMAIL = 'gastronomia@viewgo.ec';

const CATEGORIAS = [
  ['entradas', 'Entradas', 'Para abrir el apetito'],
  ['fuertes', 'Platos fuertes', 'Lo más pedido de la casa'],
  ['bebidas', 'Bebidas', 'Frías y calientes'],
  ['postres', 'Postres', 'El final dulce'],
];

// [id, nombre, categoría, precio, descuento, minutos, peso kg, vendidos, destacado]
const PLATOS = [
  ['empanadas', 'Empanadas de viento', 'entradas', 3.5, 0, 10, 0.3, 210, false],
  ['ceviche', 'Ceviche de camarón', 'entradas', 7.9, 0, 15, 0.5, 130, true],
  ['hamburguesa', 'Hamburguesa de la casa', 'fuertes', 6.5, 0.5, 18, 0.45, 340, true],
  ['pollo', 'Pollo a la brasa', 'fuertes', 8.75, 0, 25, 0.8, 180, false],
  ['encebollado', 'Encebollado', 'fuertes', 4.5, 0, 12, 0.7, 260, true],
  ['limonada', 'Limonada', 'bebidas', 1.75, 0, 5, 0.4, 290, false],
  ['cafe', 'Café pasado', 'bebidas', 1.25, 0, 5, 0.3, 150, false],
  ['flan', 'Flan de coco', 'postres', 2.8, 0, 5, 0.2, 90, false],
];

export function gastronomia(contexto) {
  const { documentos, doc, hace, creado, base } = negocioBase(contexto, {
    biz: BIZ, uid: UID, email: EMAIL, usuario: 'Demo Restaurante',
    negocio: {
      handle: 'restaurante-demo', name: 'Restaurante Demo', category: 'Comida', subcategory: 'Restaurante',
      shortDescription: 'Comida casera. Negocio ficticio de demostración.',
      description: '<p>Este restaurante no existe: sirve para probar el portal de ViewGo.</p>',
      profileImage: imagen('restaurante'), mainBranchId: 'centro', branchCount: 1,
      modules: {
        food: {
          enabled: true, status: 'active', tier: 'pro', activatedAt: contexto.Timestamp.fromMillis(contexto.ahora.getTime() - 24 * 200 * 3_600_000),
          billingCycle: 'monthly',
          delivery: { immediate: { enabled: true }, scheduled: { enabled: true, localMinLeadHours: 3, nationalMinLeadDays: 2, nationalMaxLeadDays: 5 } },
        },
      },
      limits: { menuItems: 200, branches: 1 }, counts: { menuItems: PLATOS.length, branches: 1 },
    },
  });
  const sello = { businessId: BIZ, status: 'active', createdAt: creado, updatedAt: creado };

  doc(`${base}/branches/centro`, sucursal(contexto, creado, { slug: 'quito', label: 'Centro', direccion: 'Calle del Sabor 45', lat: -0.2, lng: -78.49, principal: true }));
  doc(`${base}/food-config/settings`, {
    id: 'settings', businessId: BIZ, minPreparationTime: 15, acceptsScheduled: true,
    welcomeMessage: '¡Bienvenido! Este es un restaurante de prueba.', closedMessage: 'Estamos cerrados por ahora.',
    allergens: ['Mariscos', 'Lácteos'], menuLabels: [], createdAt: creado, updatedAt: creado,
  });
  for (const [id, name, description] of CATEGORIAS) {
    doc(`${base}/food-categories/${id}`, { ...sello, name, description, totalItems: PLATOS.filter((p) => p[2] === id).length });
  }
  doc(`${base}/food-variantTypes/tamano`, { ...sello, name: 'Tamaño', totalVariants: 2 });
  doc(`${base}/food-variants/regular`, { ...sello, typeId: 'tamano', name: 'Regular', priceModifier: 0 });
  doc(`${base}/food-variants/grande`, { ...sello, typeId: 'tamano', name: 'Grande', priceModifier: 1.5 });
  for (const [id, name, price] of [['queso', 'Queso extra', 0.75], ['aguacate', 'Aguacate', 1], ['salsa', 'Salsa de la casa', 0.5]]) {
    doc(`${base}/food-extras/${id}`, { ...sello, name, description: name, image: imagen(id), price });
  }

  const meses = ultimosMeses(contexto, 6);
  PLATOS.forEach(([id, name, categoryId, price, discountPrice, preparationTime, weightKg, salesCount, isFeatured], i) => {
    const clase = weightKg < 0.5 ? 'envelope' : 'small';
    doc(`${base}/food-items/${id}`, {
      name, description: `${name}. Plato ficticio de demostración.`, price, discountPrice,
      categoryId, categoryName: CATEGORIAS.find((c) => c[0] === categoryId)[1], type: 'simple', image: imagen(id),
      preparationTime, availability: { isActive: true, allowPickup: true, allowDelivery: true, allowDineIn: true },
      weightKg, deliveryClass: clase, effectiveDeliveryClass: clase, allowsBike: true, allowsMoto: true, allowsCar: true,
      salesCount, salesByMonth: Object.fromEntries(meses.map((m, k) => [m, Math.round((salesCount / 21) * (k + 1))])),
      isFeatured, status: 'active', createdAt: hace(24 * (90 - i)), updatedAt: hace(24 * 2 + i),
    });
  });

  // ── Pedidos ────────────────────────────────────────────────────────────
  let numero = 2000;
  const completados = [];
  const pedido = (status, horas, { metodo = 'cash', tipo = 'delivery', flujo } = {}) => {
    const n = ++numero;
    const [cliente, calle] = CLIENTES[n % CLIENTES.length];
    const items = [PLATOS[n % PLATOS.length], PLATOS[(n + 3) % PLATOS.length]].map(([itemId, name, categoryId, price, discount], i) => {
      const quantity = 1 + ((n + i) % 3);
      const finalUnitPrice = redondear(price - discount);
      return {
        itemId, name, imageURL: imagen(itemId).url, quantity, unitPrice: price, finalUnitPrice,
        subtotal: redondear(finalUnitPrice * quantity), categoryId, categoryName: CATEGORIAS.find((c) => c[0] === categoryId)[1],
      };
    });
    const subtotal = redondear(items.reduce((s, x) => s + x.subtotal, 0));
    const deliveryCost = tipo === 'delivery' ? 1.75 : 0;
    const pasos = flujo ?? [status];
    const fin = hace(horas);
    doc(`food-orders/comida-${n}`, {
      orderNumber: `VG-FOOD-DEMO-${n}`, businessId: BIZ, businessName: 'Restaurante Demo',
      clientId: `cliente-demo-${n % CLIENTES.length}`, clientName: cliente, clientPhone: '0990000000',
      cityId: 'quito', cityName: 'Quito', branchId: 'centro', branch: { id: 'centro', name: 'Centro' },
      items, subtotal, deliveryCost, total: redondear(subtotal + deliveryCost), deliveryType: tipo, paymentMethod: metodo,
      preparationTime: 20, totalWeightKg: 1.5, requiredVehicle: 'motorcycle', status,
      statusHistory: pasos.map((s, i) => ({ status: s, timestamp: hace(horas + (pasos.length - 1 - i) * 0.15) })),
      createdAt: hace(horas + pasos.length * 0.15), updatedAt: fin,
      ...(tipo === 'delivery' ? { address: { label: 'Casa', street: calle, lat: -0.21, lng: -78.5 }, distanceKm: 2.1 } : {}),
      ...(status === 'completed' && metodo === 'cash' ? { cashCollected: { amount: redondear(subtotal + deliveryCost) } } : {}),
      ...(['assigned', 'on_the_way', 'delivered'].includes(status)
        ? { courier: { courierId: 'repartidor-demo', name: 'Repartidor Demo', phone: '0990000000', vehicle: 'motorcycle', assignedAt: fin } }
        : {}),
    });
    doc(`food-orders/comida-${n}/private/billing`, {
      billingInfo: { name: cliente, identification: '0000000000', email: 'cliente@viewgo.ec', phone: '0990000000', address: calle },
    });
    if (status === 'completed') completados.push({ id: `comida-${n}`, subtotal, metodo, fecha: fin.toDate() });
    return { id: `comida-${n}`, numero: `VG-FOOD-DEMO-${n}` };
  };

  const camino = ['pending', 'confirmed', 'processing', 'ready_for_courier', 'assigned', 'on_the_way'];
  const nuevo = pedido('pending', 0.1);
  pedido('confirmed', 0.3, { flujo: camino.slice(0, 2) });
  pedido('processing', 0.4, { tipo: 'dine_in', flujo: camino.slice(0, 3) });
  pedido('ready_for_courier', 0.6, { flujo: camino.slice(0, 4) });
  pedido('on_the_way', 0.8, { flujo: camino });
  pedido('ready_for_pickup', 0.9, { tipo: 'pickup', flujo: ['pending', 'confirmed', 'processing', 'ready_for_pickup'] });
  pedido('cancelled', 28, { flujo: ['pending', 'cancelled'] });
  for (let dia = 0; dia < 14; dia++) {
    for (let k = 0; k < 2 + (dia % 4); k++) {
      pedido('completed', dia === 0 ? 0.1 + k * 0.1 : dia * 24 + k * 0.7, {
        metodo: (dia + k) % 3 ? 'cash' : 'transfer', tipo: k % 3 === 2 ? 'dine_in' : 'delivery',
        flujo: ['pending', 'confirmed', 'processing', 'completed'],
      });
    }
  }

  [690, 820, 910, 1040, 1180, 1095].forEach((subtotal, i) => {
    doc(`${base}/food-stats/${meses[i]}`, { orders: Math.round(subtotal / 12), units: Math.round(subtotal / 5), subtotal });
  });
  cierres(contexto, { doc, base, modulo: 'food', nivel: 'pro', uid: UID, completados });
  doc(`businessNotifications/${BIZ}/items/nuevo-pedido`, {
    title: 'Nuevo pedido', body: `Recibiste el pedido ${nuevo.numero}.`, module: 'food', orderId: nuevo.id, read: false, createdAt: hace(0.1),
  });

  return {
    cuenta: { uid: UID, email: EMAIL, password: 'adminGastronomia01', nombre: 'Demo Restaurante', businessId: BIZ },
    documentos,
  };
}
