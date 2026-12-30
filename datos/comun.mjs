// Lo que comparten todos los negocios ficticios: documento del negocio, dueño, cuenta bancaria y cierres.

export const imagen = (nombre) => ({ url: `/demo/${nombre}.svg`, path: `demo/${nombre}.svg` });

export const CLIENTES = [
  ['María Prueba', 'Av. Ficticia 100'], ['Carlos Ejemplo', 'Calle Inventada 25'],
  ['Lucía Demo', 'Pasaje de Muestra 8'], ['Andrés Ficticio', 'Av. Imaginaria 310'],
];

export const redondear = (n) => Math.round(n * 100) / 100;

/** Negocio + businessAdmin + cuenta bancaria. Devuelve la lista de documentos para seguir llenándola. */
export function negocioBase({ Timestamp, ahora }, { biz, uid, email, usuario, negocio }) {
  const hace = (horas) => Timestamp.fromMillis(ahora.getTime() - horas * 3_600_000);
  const creado = hace(24 * 200);
  const documentos = [];
  const doc = (ruta, datos) => documentos.push([ruta, datos]);

  doc(`business/${biz}`, {
    active: true, searchable: true, email, score: 4.7, socialMedia: {}, website: '',
    nameNormalized: negocio.name.toLowerCase(),
    representative: { ruc: '0000000000001', manager: 'Persona Ficticia', phoneNumber: '0990000000' },
    physical: true, online: true, coverage: 'local', keywords: ['demo'], hasOwnerAccount: true,
    cityIds: ['quito'], cities: [{ id: 'quito', name: 'Quito', slug: 'quito' }],
    createdAt: creado, updatedAt: creado,
    ...negocio,
  });
  doc(`businessAdmin/${uid}`, {
    businessId: biz, email, role: 'admin', username: usuario, profileImageURL: '', createdAt: creado,
  });
  doc(`business/${biz}/accountsPayment/demo`, {
    bankName: 'Banco de Muestra', accountNumber: '0000000000', accountType: 'Ahorros', accountHolderName: 'Persona Ficticia',
    identification: '0000000000001', identificationType: 'RUC', currency: 'USD', isActive: true,
  });

  return { documentos, doc, hace, creado, base: `business/${biz}` };
}

/** Sucursal con el formato oficial (`cityId` y un horario por día). */
export function sucursal({ GeoPoint }, creado, { slug, label, direccion, lat, lng, principal = false, ...extra }) {
  const horario = { open: '07:00', close: '22:00' };
  return {
    slug, label, cityId: 'quito', isMain: principal, active: true,
    address: { line: direccion, reference: 'Referencia ficticia', location: new GeoPoint(lat, lng) },
    schedule: { monday: horario, tuesday: horario, wednesday: horario, thursday: horario, friday: horario, saturday: horario, sunday: horario },
    phoneNumbers: [{ id: 'principal', number: '0990000000', label: 'Principal', isWhatsApp: true, isMain: true }],
    createdAt: creado, updatedAt: creado, ...extra,
  };
}

/** Cierres de los 12 días anteriores, con el cálculo real del portal. */
export function cierres({ Timestamp, ahora, calculos }, { doc, base, modulo, nivel, uid, completados }) {
  const { buildClosure, addDaysIso, todayEcuador, DEFAULT_SUBSCRIPTION_CONFIG } = calculos;
  const plan = { level: nivel, tiers: DEFAULT_SUBSCRIPTION_CONFIG.find((p) => p.id === modulo).tiers };
  const hoy = todayEcuador(ahora);
  for (let atras = 1; atras <= 12; atras++) {
    const day = addDaysIso(hoy, -atras);
    const orders = completados
      .filter((o) => todayEcuador(o.fecha) === day)
      .map((o) => ({ id: o.id, module: modulo, subtotal: o.subtotal, paymentMethod: o.metodo }));
    if (!orders.length) continue;
    doc(`${base}/closures/${day}`, {
      ...buildClosure({ day, orders, plans: { [modulo]: plan } }),
      closedAt: Timestamp.fromDate(new Date(`${day}T23:00:00-05:00`)), closedBy: uid, cityIds: ['quito'],
    });
  }
}

/** Claves `yyyy-MM` de los últimos `n` meses, en hora de Ecuador. */
export function ultimosMeses({ ahora, calculos }, n) {
  const [anio, mes] = calculos.todayEcuador(ahora).split('-').map(Number);
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(anio, mes - n + i, 1)).toISOString().slice(0, 7));
}
