const ciudad = (id, name, province) => ({
  id,
  doc: { name, key: id, slug: id, province, active: true, keywords: [id] },
  remote: { name, province, active: true, keywords: [id], key: id },
});

export const CIUDADES = [
  ciudad('quito', 'Quito', 'Pichincha'),
  ciudad('ibarra', 'Ibarra', 'Imbabura'),
];
