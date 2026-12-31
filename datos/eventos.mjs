// Productora de eventos ficticia. Todo es inventado; las fechas son relativas a hoy.
import { CLIENTES, imagen, negocioBase, sucursal } from './comun.mjs';

const BIZ = 'demo-eventos';
const UID = 'demo-eventos';
const EMAIL = 'eventos@viewgo.ec';

const entrada = (id, name, price, capacity, description) => ({ id, name, price, capacity, description, available: true });

// id = slug. `dias` es relativo a hoy.
const EVENTOS = [
  {
    id: 'festival-musica-demo', title: 'Festival de Música Demo', category: 'music', dias: 12, status: 'published', featured: true,
    venue: 'Parque Ficticio', entradas: [entrada('general', 'General', 10, 400, 'Acceso al festival'), entrada('vip', 'VIP', 25, 80, 'Zona preferencial')],
    vendidos: { general: 212, vip: 41 }, efectivo: true,
  },
  {
    id: 'feria-sabores-demo', title: 'Feria de Sabores Demo', category: 'food', dias: 25, status: 'published',
    venue: 'Plaza de Muestra', entradas: [entrada('general', 'General', 3, 600, 'Entrada con bebida')], vendidos: { general: 138 }, efectivo: true,
  },
  {
    id: 'taller-fotografia-demo', title: 'Taller de Fotografía Demo', category: 'education', dias: 40, status: 'pending_review',
    venue: 'Aula Inventada', entradas: [entrada('cupo', 'Cupo', 15, 25, 'Incluye material')],
  },
  {
    id: 'carrera-5k-demo', title: 'Carrera 5K Demo', category: 'sports', dias: 55, status: 'draft',
    venue: 'Avenida Imaginaria', entradas: [entrada('corredor', 'Corredor', 8, 300, 'Incluye camiseta')],
  },
  {
    id: 'noche-comedia-demo', title: 'Noche de Comedia Demo', category: 'art_culture', dias: 33, status: 'draft',
    venue: 'Teatro Ficticio', entradas: [entrada('butaca', 'Butaca', 12, 120, 'Una butaca')],
    rechazo: 'La descripción necesita indicar la hora de ingreso (ejemplo).',
  },
  {
    id: 'encuentro-emprendedores-demo', title: 'Encuentro de Emprendedores Demo', category: 'business', dias: -20, status: 'finished',
    venue: 'Centro de Muestras', entradas: [entrada('general', 'General', 5, 200, 'Acceso general')], vendidos: { general: 187 },
  },
];

export function eventos(contexto) {
  const { Timestamp, GeoPoint, ahora } = contexto;
  const { documentos, doc, hace, creado, base } = negocioBase(contexto, {
    biz: BIZ, uid: UID, email: EMAIL, usuario: 'Demo Eventos',
    negocio: {
      handle: 'eventos-demo', name: 'Productora Demo', category: 'Eventos', subcategory: 'Productora',
      shortDescription: 'Eventos y entradas. Negocio ficticio de demostración.',
      description: '<p>Esta productora no existe: sirve para probar el portal de ViewGo.</p>',
      profileImage: imagen('eventos'), mainBranchId: 'centro', branchCount: 1,
      modules: { events: { enabled: true, status: 'active', tier: 'pro', activatedAt: Timestamp.fromMillis(ahora.getTime() - 24 * 200 * 3_600_000), billingCycle: 'monthly' } },
      limits: { branches: 1 }, counts: { events: EVENTOS.filter((e) => e.status === 'published').length, branches: 1 },
    },
  });
  const enDias = (dias, horas = 0) => Timestamp.fromMillis(ahora.getTime() + (dias * 24 + horas) * 3_600_000);

  doc(`${base}/branches/centro`, sucursal(contexto, creado, { slug: 'quito', label: 'Oficina', direccion: 'Calle del Escenario 7', lat: -0.18, lng: -78.47, principal: true }));

  for (const e of EVENTOS) {
    const vendida = e.status === 'published' || e.status === 'finished';
    const inicio = enDias(e.dias);
    doc(`event/${e.id}`, {
      title: e.title, description: `${e.title}: evento ficticio para probar el portal de ViewGo.`, category: e.category,
      cityId: 'quito', cityName: 'Quito', businessId: BIZ, startDate: inicio, endDate: enDias(e.dias, 4),
      venue: { name: e.venue, address: 'Av. Ficticia 100, Quito', city: 'Quito', location: new GeoPoint(-0.2, -78.49) },
      mainImage: imagen(e.id), images: [], featured: e.featured ?? false, status: e.status, isOnline: false, tags: ['demo'],
      ticketTypes: e.entradas, pricesLocked: e.status !== 'draft' || Boolean(e.rechazo), salesPaused: false,
      allowCash: Boolean(e.efectivo),
      ...(e.efectivo ? { paymentPoint: { name: 'Oficina Demo', address: 'Calle del Escenario 7', hours: 'Lunes a viernes 9:00 a 17:00' } } : {}),
      ...(e.rechazo ? { rejectionReason: e.rechazo, reviewedBy: 'revisor-demo', reviewedAt: hace(30) } : {}),
      createdAt: hace(24 * 40), updatedAt: hace(24),
    });
    if (vendida && e.vendidos) {
      doc(`event/${e.id}/stats/counters`, { sold: e.vendidos, issued: Object.values(e.vendidos).reduce((s, n) => s + n, 0) });
    }
  }

  // Órdenes en efectivo por cobrar en el punto de pago. [sufijo del código, evento, entrada, cantidad, horas]
  [['fe7k2a', 'festival-musica-demo', 'general', 2, 2], ['fe9m4c', 'festival-musica-demo', 'vip', 1, 6],
    ['fr3p8d', 'feria-sabores-demo', 'general', 4, 20], ['fe5t1h', 'festival-musica-demo', 'general', 3, 28]]
    .forEach(([sufijo, eventId, typeId, qty, horas], i) => {
      const precio = EVENTOS.find((e) => e.id === eventId).entradas.find((t) => t.id === typeId).price;
      const [clientName] = CLIENTES[i % CLIENTES.length];
      doc(`event-orders/orden-demo-${sufijo}`, {
        eventId, businessId: BIZ, cityId: 'quito', clientId: `cliente-demo-${i}`, clientName, clientPhone: '0990000000',
        items: [{ typeId, qty, price: precio }], total: precio * qty, paymentMethod: 'cash', status: 'pending', createdAt: hace(horas),
      });
    });

  doc(`businessNotifications/${BIZ}/items/nueva-orden`, {
    title: 'Pago en efectivo pendiente', body: 'Tienes órdenes por cobrar en tu punto de pago.', module: 'events',
    orderId: 'orden-demo-fe7k2a', read: false, createdAt: hace(2),
  });

  return { cuenta: { uid: UID, email: EMAIL, nombre: 'Demo Eventos', businessId: BIZ }, documentos };
}
