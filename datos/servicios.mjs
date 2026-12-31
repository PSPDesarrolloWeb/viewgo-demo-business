// Centro de servicios ficticio (citas, canchas y cotizaciones). Todo es inventado; las fechas son relativas a hoy.
import { CLIENTES, cierres, imagen, negocioBase, sucursal } from './comun.mjs';

const BIZ = 'demo-servicios';
const UID = 'demo-servicios';
const EMAIL = 'servicios@viewgo.ec';

const CATEGORIAS = [
  ['belleza', 'Belleza y cuidado', 'Cortes y arreglo personal'],
  ['bienestar', 'Bienestar', 'Masajes y relajación'],
  ['deporte', 'Canchas', 'Alquiler por hora'],
  ['eventos', 'Celebraciones', 'Salones y paquetes a medida'],
];

// [id, nombre, categoría, precio (null = cotizar), minutos, tipo de recurso, recursos, destacada, reservas]
const ACTIVIDADES = [
  ['corte', 'Corte de cabello', 'belleza', 8, 30, 'person', ['carla', 'diego'], true, 180],
  ['barba', 'Arreglo de barba', 'belleza', 5, 30, 'person', ['diego'], false, 95],
  ['masaje', 'Masaje relajante', 'bienestar', 25, 60, 'person', ['carla'], true, 70],
  ['cancha', 'Cancha sintética', 'deporte', 30, 60, 'space', ['cancha-a', 'cancha-b'], true, 120],
  ['salon', 'Salón para celebraciones', 'eventos', null, 120, 'space', ['salon-vip'], false, 18],
];

// [id, nombre, tipo, actividad principal]
const RECURSOS = [
  ['carla', 'Carla Demo', 'person', 'corte'],
  ['diego', 'Diego Ficticio', 'person', 'barba'],
  ['cancha-a', 'Cancha A', 'space', 'cancha'],
  ['cancha-b', 'Cancha B', 'space', 'cancha'],
  ['salon-vip', 'Salón principal', 'space', 'salon'],
];

const sumarMinutos = (hora, minutos) => {
  const [h, m] = hora.split(':').map(Number);
  const total = h * 60 + m + minutos;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

export function servicios(contexto) {
  const { Timestamp, ahora, calculos } = contexto;
  const { documentos, doc, hace, creado, base } = negocioBase(contexto, {
    biz: BIZ, uid: UID, email: EMAIL, usuario: 'Demo Servicios',
    negocio: {
      handle: 'servicios-demo', name: 'Centro Demo', category: 'Servicios', subcategory: 'Centro de servicios',
      shortDescription: 'Citas y reservas. Negocio ficticio de demostración.',
      description: '<p>Este centro no existe: sirve para probar el portal de ViewGo.</p>',
      profileImage: imagen('servicios'), mainBranchId: 'centro', branchCount: 1,
      modules: { services: { enabled: true, status: 'active', tier: 'pro', activatedAt: Timestamp.fromMillis(ahora.getTime() - 24 * 200 * 3_600_000), billingCycle: 'monthly' } },
      limits: { activities: 100, branches: 1 }, counts: { services: ACTIVIDADES.length, branches: 1 },
    },
  });
  const sello = { businessId: BIZ, status: 'active', createdAt: creado, updatedAt: creado };
  const disponibilidad = (minutos) => ({ isActive: true, days: [1, 2, 3, 4, 5, 6], openTime: '09:00', closeTime: '20:00', slotDurationMinutes: minutos });
  const anio = Number(calculos.todayEcuador(ahora).slice(0, 4));
  const porMes = (total) => ({ [anio]: Array.from({ length: 12 }, (_, i) => Math.round((total / 78) * (i + 1))) });

  doc(`${base}/branches/centro`, sucursal(contexto, creado, { slug: 'quito', label: 'Centro', direccion: 'Calle del Bienestar 12', lat: -0.19, lng: -78.48, principal: true }));
  doc(`${base}/services-config/settings`, {
    id: 'settings', businessId: BIZ, quotationWhatsappPhoneId: '', firstDayOfWeek: 1, menuLabels: [],
    quotationWhatsappMessage: 'Hola, deseo cotizar sobre {activityName}. ¿Podrían darme más información?',
    welcomeMessage: '¡Bienvenido! Reserva tu cita de prueba.', closedMessage: 'No estamos disponibles en este momento.',
    createdAt: creado, updatedAt: creado,
  });
  for (const [id, name, description] of CATEGORIAS) {
    doc(`${base}/services-categories/${id}`, { ...sello, name, description, totalActivities: ACTIVIDADES.filter((a) => a[2] === id).length });
  }
  for (const [id, name, type, activityId] of RECURSOS) {
    doc(`${base}/services-resources/${id}`, { ...sello, name, type, activityId, description: 'Recurso ficticio.', availability: disponibilidad(30), score: 4.8 });
  }
  for (const [id, name, categoryId, precio, minutos, resourceType, resourceIds, isFeatured, total] of ACTIVIDADES) {
    doc(`${base}/services-activities/${id}`, {
      ...sello, name, description: `${name}. Servicio ficticio de demostración.`, categoryId,
      categoryName: CATEGORIAS.find((c) => c[0] === categoryId)[1], resourceType, resourceIds, mainImage: imagen(id), images: [],
      pricing: precio === null ? { type: 'on_request', currency: 'USD' } : { type: 'fixed', amount: precio, currency: 'USD' },
      bookingType: precio === null ? 'quotation' : 'instant', requiresResourceSelection: true,
      availability: disponibilidad(minutos), isFeatured, labels: [], reservationsCount: total, reservationsByYear: porMes(total), score: 4.7,
    });
  }

  // ── Reservas ───────────────────────────────────────────────────────────
  const hoy = calculos.todayEcuador(ahora);
  let numero = 3000;
  const completados = [];
  const reserva = (dia, hora, actividadId, status, { metodo = 'cash', cotizar = false } = {}) => {
    const n = ++numero;
    const [clientName] = CLIENTES[n % CLIENTES.length];
    const actividad = ACTIVIDADES.find((a) => a[0] === actividadId);
    const [, activityName, , precio, minutos, , recursos] = actividad;
    const resourceId = recursos[n % recursos.length];
    const date = calculos.addDaysIso(hoy, dia);
    const slot = { date, startTime: hora, endTime: sumarMinutos(hora, minutos) };
    const creada = hace(Math.max(1, -dia * 24 + 30));
    const pagada = status === 'completed' || (metodo === 'transfer' && status === 'confirmed');
    const fin = dia < 0 ? Timestamp.fromDate(new Date(`${date}T${slot.endTime}:00-05:00`)) : creada;
    const pasos = status === 'pending' ? ['pending'] : status === 'confirmed' ? ['pending', 'confirmed']
      : status === 'completed' ? ['pending', 'confirmed', 'completed'] : ['pending', status];
    const id = `reserva-${n}`;
    doc(`activitiesBookings/${id}`, {
      orderNumber: `VG-ACT-DEMO-${n}`, businessId: BIZ, businessName: 'Centro Demo', cityId: 'quito', moduleType: 'activities',
      activityId: actividadId, activityName, activityPricingType: precio === null ? 'on_request' : 'fixed',
      resourceId, resourceName: RECURSOS.find((r) => r[0] === resourceId)[1],
      clientId: `cliente-demo-${n % CLIENTES.length}`, clientName, clientPhone: '0990000000', slot, isTentative: cotizar,
      ...(precio === null ? {} : { amount: precio }),
      paymentMethod: metodo, paymentStatus: pagada ? 'paid' : 'pending',
      ...(metodo === 'transfer' && status === 'pending' ? { holdExpiresAt: Timestamp.fromMillis(ahora.getTime() + 48 * 3_600_000) } : {}),
      status, statusHistory: pasos.map((s) => ({ status: s, timestamp: creada })),
      ...(status === 'cancelled' ? { cancellation: { cancelledBy: 'client', reason: 'No puedo asistir (ejemplo)', cancelledAt: creada } } : {}),
      createdAt: creada, updatedAt: fin,
    });
    // Las reservas vigentes toman su horario, igual que en la app de clientes.
    if (!cotizar && (status === 'pending' || status === 'confirmed')) {
      doc(`activitiesAvailability/${BIZ}_${resourceId}_${date}_${hora}`, {
        businessId: BIZ, activityId: actividadId, resourceId, date, startTime: hora, endTime: slot.endTime, bookingId: id,
        ...(metodo === 'transfer' && status === 'pending' ? { expiresAt: Timestamp.fromMillis(ahora.getTime() + 48 * 3_600_000) } : {}),
      });
    }
    if (status === 'completed') completados.push({ id, subtotal: precio, metodo, fecha: fin.toDate() });
    return { id, numero: `VG-ACT-DEMO-${n}` };
  };

  const nueva = reserva(1, '10:00', 'corte', 'pending');
  reserva(0, '11:00', 'corte', 'confirmed');
  reserva(0, '15:00', 'cancha', 'confirmed', { metodo: 'transfer' });
  reserva(0, '17:00', 'masaje', 'confirmed');
  reserva(1, '16:00', 'cancha', 'pending', { metodo: 'transfer' });
  reserva(2, '12:00', 'barba', 'confirmed');
  reserva(3, '18:00', 'salon', 'pending', { cotizar: true });
  reserva(5, '09:00', 'masaje', 'confirmed');
  reserva(8, '14:00', 'salon', 'pending', { cotizar: true });
  reserva(-2, '10:00', 'corte', 'no_show');
  reserva(-3, '12:00', 'masaje', 'cancelled');
  const cobrables = ['corte', 'barba', 'masaje', 'cancha'];
  const horas = ['09:00', '11:00', '14:00', '16:00', '18:00'];
  for (let atras = 1; atras <= 12; atras++) {
    for (let k = 0; k < 2 + (atras % 3); k++) {
      reserva(-atras, horas[k], cobrables[(atras + k) % cobrables.length], 'completed', { metodo: (atras + k) % 3 ? 'cash' : 'transfer' });
    }
  }

  cierres(contexto, { doc, base, modulo: 'services', nivel: 'pro', uid: UID, completados });
  doc(`businessNotifications/${BIZ}/items/nueva-reserva`, {
    title: 'Nueva reserva', body: `Recibiste la reserva ${nueva.numero}.`, module: 'services', orderId: nueva.id, read: false, createdAt: hace(0.2),
  });

  return { cuenta: { uid: UID, email: EMAIL, nombre: 'Demo Servicios', businessId: BIZ }, documentos };
}
