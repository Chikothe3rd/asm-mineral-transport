// Towns with approximate positions, [latitude, longitude], used to choose where a load starts.
export const TOWNS = {
  Chipata: [-13.64, 32.65], Choma: [-16.81, 26.95], Kabwe: [-14.45, 28.45], Kalomo: [-17.03, 26.48], Kasempa: [-13.46, 25.83], Kitwe: [-12.80, 28.21],
  Livingstone: [-17.84, 25.85], Lufwanyama: [-12.95, 27.65], Lusaka: [-15.42, 28.28], Mansa: [-11.20, 28.89], Mkushi: [-13.62, 29.39], Mongu: [-15.25, 23.13],
  Mpika: [-11.83, 31.45], Mumbwa: [-14.98, 27.06], Ndola: [-12.96, 28.64], Petauke: [-14.24, 31.33], Rufunsa: [-15.08, 29.63], Serenje: [-13.23, 30.24], Solwezi: [-12.17, 26.39],
};

export const MINERALS = ['Gold ore', 'Copper ore', 'Manganese ore', 'Amethyst', 'Emerald and beryl', 'Limestone'];

/**
 * Two of these are real places that were in the news in 2026. No source I found confirms that either is open,
 * so the app says "phone first". The others are examples, and every price is made up.
 */
export const MARKETS = [
  { id: 'mumbwa', name: 'Mumbwa Mineral Market Centre', at: TOWNS.Mumbwa, real: true, note: 'Building finished in April 2026. Phone the Minerals Regulation Commission to check it is open.', prices: { 'Gold ore': 2600 } },
  { id: 'rufunsa', name: 'Rufunsa gold buying centre', at: TOWNS.Rufunsa, real: true, note: 'Run by Zambia Gold Company. Phone first to check opening days.', prices: { 'Gold ore': 2500 } },
  { id: 'kitwe', name: 'Example buyer, Kitwe', at: TOWNS.Kitwe, real: false, prices: { 'Copper ore': 1900, 'Emerald and beryl': 9000, 'Gold ore': 2300, 'Manganese ore': 1200 } },
  { id: 'kabwe', name: 'Example buyer, Kabwe', at: TOWNS.Kabwe, real: false, prices: { 'Manganese ore': 1500, 'Copper ore': 1700, Limestone: 420 } },
  { id: 'mansa', name: 'Example buyer, Mansa', at: TOWNS.Mansa, real: false, prices: { 'Manganese ore': 1150 } },
  { id: 'lusaka', name: 'Example buyer, Lusaka', at: TOWNS.Lusaka, real: false, prices: { Amethyst: 5200, 'Emerald and beryl': 9800, 'Copper ore': 1800, Limestone: 500 } },
  { id: 'choma', name: 'Example buyer, Choma', at: TOWNS.Choma, real: false, prices: { Amethyst: 4700 } },
  { id: 'solwezi', name: 'Example buyer, Solwezi', at: TOWNS.Solwezi, real: false, prices: { 'Copper ore': 1750, 'Gold ore': 2200 } },
];

// Made-up trucks. start is the call-out charge, perKm is for the loaded trip. Both in kwacha.
export const TRUCKS = [
  { id: 'canter', name: '4 tonne truck', carries: 4, start: 350, perKm: 14 },
  { id: 'tipper', name: '10 tonne tipper', carries: 10, start: 700, perKm: 24 },
  { id: 'trailer', name: '30 tonne trailer', carries: 30, start: 1800, perKm: 42 },
];
