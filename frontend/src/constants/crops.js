export const SOIL_PARAMETER_FIELDS = [
  {
    name: 'nitrogen',
    label: 'Nitrogen (N)',
    unit: 'kg/ha ratio',
    placeholder: 'e.g., 90',
    min: 0,
    max: 500,
    step: '0.1',
    description: 'Essential for leaf growth, chlorophyll production, and vegetative vigor.',
  },
  {
    name: 'phosphorus',
    label: 'Phosphorus (P)',
    unit: 'kg/ha ratio',
    placeholder: 'e.g., 42',
    min: 0,
    max: 500,
    step: '0.1',
    description: 'Supports strong root development, flowering, and seed formation.',
  },
  {
    name: 'potassium',
    label: 'Potassium (K)',
    unit: 'kg/ha ratio',
    placeholder: 'e.g., 43',
    min: 0,
    max: 500,
    step: '0.1',
    description: 'Improves drought tolerance, water regulation, and disease resistance.',
  },
  {
    name: 'temperature',
    label: 'Temperature',
    unit: '°C',
    placeholder: 'e.g., 25',
    min: -10,
    max: 60,
    step: '0.1',
    description: 'Average field air temperature affecting germination and growth rate.',
  },
  {
    name: 'humidity',
    label: 'Relative Humidity',
    unit: '%',
    placeholder: 'e.g., 70',
    min: 0,
    max: 100,
    step: '0.1',
    description: 'Atmospheric moisture level influencing transpiration and fungal risk.',
  },
  {
    name: 'ph',
    label: 'Soil pH',
    unit: '0–14 scale',
    placeholder: 'e.g., 6.5',
    min: 0,
    max: 14,
    step: '0.01',
    description: 'Measures soil acidity/alkalinity; 6.0–7.5 suits most field crops.',
  },
  {
    name: 'rainfall',
    label: 'Rainfall',
    unit: 'mm',
    placeholder: 'e.g., 120',
    min: 0,
    max: 5000,
    step: '0.1',
    description: 'Seasonal precipitation affecting moisture availability and crop selection.',
  },
];

export const CROP_METADATA = {
  rice: {
    name: 'Rice',
    category: 'Cereal Grain',
    gradient: 'from-emerald-700 to-green-900',
    summary: 'Thrives in warm temperatures, high relative humidity, and abundant water/rainfall.',
  },
  maize: {
    name: 'Maize',
    category: 'Cereal Grain',
    gradient: 'from-amber-600 to-yellow-700',
    summary: 'Adaptable cereal crop performing well in warm climates with moderate rainfall and well-drained soil.',
  },
  chickpea: {
    name: 'Chickpea',
    category: 'Pulse / Legume',
    gradient: 'from-amber-700 to-stone-700',
    summary: 'Cool-season legume that fixes atmospheric nitrogen and requires moderate moisture.',
  },
  kidneybeans: {
    name: 'Kidney Beans',
    category: 'Pulse / Legume',
    gradient: 'from-rose-700 to-red-900',
    summary: 'Nitrogen-fixing pulse suited to cool-to-moderate temperatures and balanced rainfall.',
  },
  pigeonpeas: {
    name: 'Pigeon Peas',
    category: 'Pulse / Legume',
    gradient: 'from-lime-700 to-emerald-800',
    summary: 'Deep-rooted drought-resilient legume adapted to warm tropical/subtropical soils.',
  },
  mothbeans: {
    name: 'Moth Beans',
    category: 'Pulse / Legume',
    gradient: 'from-yellow-700 to-amber-900',
    summary: 'Heat- and drought-tolerant arid pulse crop suited to low rainfall conditions.',
  },
  mungbean: {
    name: 'Mung Bean',
    category: 'Pulse / Legume',
    gradient: 'from-green-600 to-emerald-800',
    summary: 'Short-duration warm-season legume improving soil nitrogen fertility.',
  },
  blackgram: {
    name: 'Black Gram',
    category: 'Pulse / Legume',
    gradient: 'from-slate-700 to-emerald-900',
    summary: 'Warm-season pulse grown across loamy to clay soils with moderate humidity.',
  },
  lentil: {
    name: 'Lentil',
    category: 'Pulse / Legume',
    gradient: 'from-orange-700 to-amber-800',
    summary: 'Cool-season pulse preferring well-drained soils and low-to-moderate rainfall.',
  },
  pomegranate: {
    name: 'Pomegranate',
    category: 'Fruit Crop',
    gradient: 'from-rose-600 to-rose-900',
    summary: 'Semi-arid fruit crop tolerant of warm temperatures and lower humidity.',
  },
  banana: {
    name: 'Banana',
    category: 'Fruit Crop',
    gradient: 'from-yellow-600 to-lime-700',
    summary: 'High-potassium tropical fruit crop requiring warm temperatures and consistent moisture.',
  },
  mango: {
    name: 'Mango',
    category: 'Fruit Crop',
    gradient: 'from-amber-500 to-orange-700',
    summary: 'Tropical orchard crop thriving in warm climates with distinct dry flowering periods.',
  },
  grapes: {
    name: 'Grapes',
    category: 'Fruit Crop',
    gradient: 'from-purple-700 to-indigo-900',
    summary: 'Perennial vine crop suited to well-drained soils and warm, drier ripening seasons.',
  },
  watermelon: {
    name: 'Watermelon',
    category: 'Melon / Cucurbit',
    gradient: 'from-emerald-600 to-rose-700',
    summary: 'Warm-season vine crop performing best in sandy/loamy soils with high temperatures.',
  },
  muskmelon: {
    name: 'Muskmelon',
    category: 'Melon / Cucurbit',
    gradient: 'from-amber-600 to-emerald-700',
    summary: 'Heat-loving cucurbit requiring sunny conditions and well-drained soils.',
  },
  apple: {
    name: 'Apple',
    category: 'Temperate Fruit',
    gradient: 'from-red-600 to-rose-800',
    summary: 'Temperate orchard crop requiring cooler temperatures and moderate rainfall.',
  },
  orange: {
    name: 'Orange',
    category: 'Citrus Fruit',
    gradient: 'from-orange-500 to-amber-700',
    summary: 'Subtropical citrus crop preferring mild winters and well-aerated soils.',
  },
  papaya: {
    name: 'Papaya',
    category: 'Fruit Crop',
    gradient: 'from-orange-600 to-emerald-700',
    summary: 'Fast-growing tropical fruit crop thriving in warm, humid conditions.',
  },
  coconut: {
    name: 'Coconut',
    category: 'Plantation Crop',
    gradient: 'from-teal-700 to-emerald-900',
    summary: 'Coastal and humid-tropical palm crop thriving under high humidity and heavy rainfall.',
  },
  cotton: {
    name: 'Cotton',
    category: 'Fiber Crop',
    gradient: 'from-sky-700 to-slate-800',
    summary: 'Warm-season fiber crop suited to black/alluvial soils and moderate rainfall.',
  },
  jute: {
    name: 'Jute',
    category: 'Fiber Crop',
    gradient: 'from-lime-700 to-teal-900',
    summary: 'Warm, humid monsoon fiber crop flourishing in alluvial soils with high rainfall.',
  },
  coffee: {
    name: 'Coffee',
    category: 'Beverage / Plantation',
    gradient: 'from-stone-700 to-amber-950',
    summary: 'Shade-tolerant highland plantation crop suited to moderate temperatures and steady rainfall.',
  },
};

export function getCropMeta(cropKey) {
  const normalized = String(cropKey || '').trim().toLowerCase();
  if (CROP_METADATA[normalized]) {
    return CROP_METADATA[normalized];
  }
  const formattedName = normalized
    ? normalized.charAt(0).toUpperCase() + normalized.slice(1)
    : 'Crop';
  return {
    name: formattedName,
    category: 'Recommended Crop',
    gradient: 'from-agri-primary to-emerald-900',
    summary: 'Selected by the trained machine learning classifier based on your soil and climate inputs.',
  };
}
