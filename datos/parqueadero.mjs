// Parqueadero ficticio con dos ubicaciones. Los resúmenes diarios (`parking_stats`) se calculan a partir de
// las mismas sesiones, para que el panel y los reportes cuadren.
import { imagen, negocioBase, redondear, sucursal } from './comun.mjs';

const BIZ = 'demo-parqueadero';
const UID = 'demo-parking';
const EMAIL = 'parking@viewgo.ec';

const UBICACIONES = [
  { id: 'centro', slug: 'quito', label: 'Centro', direccion: 'Av. de los Autos 200', lat: -0.215, lng: -78.51, pricePerHour: 1, totalSpots: 40 },
  { id: 'norte', slug: 'quito-norte', label: 'Norte', direccion: 'Calle del Parqueo 12', lat: -0.15, lng: -78.48, pricePerHour: 0.75, totalSpots: 25 },
];
const OPERADORES = [['op-ana', 'Ana Ficticia', 'centro', 'active'], ['op-luis', 'Luis Demo', 'norte', 'active'], ['op-eva', 'Eva Prueba', 'centro', 'suspended']];
const VEHICULOS = [
  ['car', 'Kia', 'Picanto', 'rojo'], ['suv', 'Chevrolet', 'Tracker', 'blanco'], ['motorcycle', 'Yamaha', 'FZ', 'negro'],
  ['car', 'Hyundai', 'Accent', 'plateado'], ['car', 'Chevrolet', 'Sail', 'azul'], ['suv', 'Toyota', 'Fortuner', 'plomo'],
  ['motorcycle', 'Honda', 'CB190', 'rojo'], ['car', 'Suzuki', 'Swift', 'verde'],
];
const placa = (i) => `PDE${String(1000 + (i % 60))}`;
const ALFABETO = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const codigo = (i) => ALFABETO[Math.floor(i / 32)] + ALFABETO[i % 32] + Array.from({ length: 8 }, (_, k) => ALFABETO[(i * 7 + k * 3) % 32]).join('');
const HORA = 3_600_000;

export function parqueadero(contexto) {
  const { Timestamp, ahora, calculos } = contexto;
  const { documentos, doc, hace, creado, base } = negocioBase(contexto, {
    biz: BIZ, uid: UID, email: EMAIL, usuario: 'Demo Parqueadero',
    negocio: {
      handle: 'parqueadero-demo', name: 'Parqueadero Demo', category: 'Servicios', subcategory: 'Parqueadero',
      shortDescription: 'Parqueadero con control por QR. Negocio ficticio de demostración.',
      description: '<p>Este parqueadero no existe: sirve para probar el portal de ViewGo.</p>',
      profileImage: imagen('parqueadero'), mainBranchId: 'centro', branchCount: 2,
      modules: { parking: { enabled: true, status: 'active', tier: 'enterprise', activatedAt: Timestamp.fromMillis(ahora.getTime() - 200 * 24 * HORA), approxCapacity: 65 } },
      limits: { parkingSpots: 100, branches: 2 }, counts: { parkingSpots: 65, branches: 2 },
    },
  });

  UBICACIONES.forEach(({ id, pricePerHour, totalSpots, ...u }, i) => {
    doc(`${base}/branches/${id}`, sucursal(contexto, creado, {
      ...u, principal: i === 0, rateType: 'hourly', pricePerHour, totalSpots, reservationSlots: i === 0 ? 4 : 0,
      amenities: ['covered', 'cameras', 'security'], acceptedVehicles: ['car', 'suv', 'motorcycle'],
    }));
  });
  for (const [uid, displayName, branchId, status] of OPERADORES) {
    doc(`${base}/parking_operators/${uid}`, { displayName, branchId, status, updatedAt: creado });
  }

  // ── Sesiones de los últimos 14 días y resumen por día y ubicación ──────
  const medianoche = (day) => new Date(`${day}T00:00:00-05:00`).getTime();
  const hoy = calculos.todayEcuador(ahora);
  const resumenes = new Map();
  const resumen = (day, branchId) => {
    const id = `${day.replace(/-/g, '')}_${branchId}`;
    if (!resumenes.has(id)) {
      resumenes.set(id, { id, datos: { branchId, day, entries: 0, exits: 0, night: 0, typeCar: 0, typeMoto: 0, typeSuv: 0, chargedCents: 0, durMin: 0 } });
    }
    return resumenes.get(id).datos;
  };
  const sumar = (datos, campo, n = 1) => { datos[campo] = (datos[campo] ?? 0) + n; };
  const franja = (ms) => String(new Date(ms - 5 * HORA).getUTCHours()).padStart(2, '0');

  let n = 0;
  const sesion = (day, entrada, salida) => {
    const i = n++;
    const branchId = i % 3 === 2 ? 'norte' : 'centro';
    const [vehicleType, vehicleBrand, vehicleModel, vehicleColor] = VEHICULOS[i % VEHICULOS.length];
    const precio = UBICACIONES.find((u) => u.id === branchId).pricePerHour;
    const minutos = salida ? Math.max(1, Math.round((salida - entrada) / 60_000)) : 0;
    const cobrado = salida ? redondear(Math.ceil(minutos / 60) * precio) : null;
    doc(`parking_sessions/sesion-${i}`, {
      businessId: BIZ, branchId, plateId: placa(i), vehicleType, vehicleBrand, vehicleModel, vehicleColor,
      status: salida ? 'closed' : 'open', openedAt: Timestamp.fromMillis(entrada),
      estimatedAmount: cobrado ?? precio,
      ...(salida ? { closedAt: Timestamp.fromMillis(salida), chargedAmount: cobrado } : {}),
    });
    const entradaDia = resumen(day, branchId);
    sumar(entradaDia, 'entries');
    sumar(entradaDia, `inH${franja(entrada)}`);
    sumar(entradaDia, { car: 'typeCar', suv: 'typeSuv', motorcycle: 'typeMoto' }[vehicleType]);
    if (salida) {
      const salidaDia = resumen(calculos.todayEcuador(new Date(salida)), branchId);
      sumar(salidaDia, 'exits');
      sumar(salidaDia, 'chargedCents', Math.round(cobrado * 100));
      sumar(salidaDia, `chgH${franja(salida)}`, Math.round(cobrado * 100));
      sumar(salidaDia, 'durMin', minutos);
    }
  };

  for (let atras = 13; atras >= 1; atras--) {
    const day = calculos.addDaysIso(hoy, -atras);
    for (let k = 0; k < 8 + (atras % 5) * 2; k++) {
      const entrada = medianoche(day) + (7 + (k % 11)) * HORA + (k % 4) * 11 * 60_000;
      sesion(day, entrada, entrada + (1 + (k % 4)) * 45 * 60_000);
    }
  }
  // Hoy: desde la medianoche hasta ahora; las últimas 6 siguen dentro.
  const transcurrido = ahora.getTime() - medianoche(hoy);
  for (let k = 0; k < 16; k++) {
    const entrada = medianoche(hoy) + Math.round((transcurrido * (k + 0.5)) / 17);
    sesion(hoy, entrada, k < 10 ? Math.min(entrada + HORA, ahora.getTime() - 60_000) : null);
  }
  for (const { id, datos } of resumenes.values()) doc(`${base}/parking_stats/${id}`, datos);

  // ── QRs: dos planchas recibidas, una por recibir y activaciones ────────
  const plancha = (id, number, status) => doc(`qr_sheets/${id}`, {
    batchId: 'lote-demo', number, qrCount: 100, status, businessId: BIZ,
    assignedAt: hace(24 * 60), receivedAt: status === 'received' ? hace(24 * 58) : null, receivedBy: status === 'received' ? UID : null,
  });
  plancha('plancha-demo-1', 1, 'received');
  plancha('plancha-demo-2', 2, 'received');
  plancha('plancha-demo-3', 3, 'assigned');
  for (let i = 0; i < 30; i++) {
    doc(`${base}/qr_activations/${codigo(i)}`, {
      plateId: placa(i), operatorUid: OPERADORES[i % 2][0], branchId: OPERADORES[i % 2][2], activatedAt: hace(i * 5 + 0.2),
    });
  }
  // Códigos libres para que un visitante pueda registrar un vehículo (ver README).
  for (let i = 100; i < 105; i++) {
    doc(`qr_codes/${codigo(i)}`, { sheetId: 'plancha-demo-1', status: 'available', createdAt: creado });
  }

  // ── Reservas hechas desde ViewGo ───────────────────────────────────────
  [['paid', -2], ['used', 3], ['used', 26], ['expired', 50]].forEach(([status, horas], i) => {
    doc(`parking_reservations/reserva-demo-${i}`, {
      businessId: BIZ, branchId: 'centro', plateId: placa(i + 3), userName: ['María Prueba', 'Carlos Ejemplo', 'Lucía Demo', 'Andrés Ficticio'][i],
      status, holdUntil: hace(horas),
    });
  });

  return {
    cuenta: { uid: UID, email: EMAIL, password: 'adminParking01', nombre: 'Demo Parqueadero', businessId: BIZ },
    documentos,
  };
}
