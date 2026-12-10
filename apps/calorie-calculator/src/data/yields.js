// Approximate raw-to-cooked weight factors for staples.
//
// A food row is either raw or cooked, and people weigh whichever they have.
// These factors convert between the two so a portion can be logged against a
// cooked row: cooked grams = raw grams × factor. They are estimates, because
// water uptake depends on soak time, heat and the pot.

export const COOKED_YIELDS = {
  'rice-white': { factor: 3, raw: 'raw rice', name: 'White rice' },
  'rice-brown': { factor: 3, raw: 'raw brown rice', name: 'Brown rice' },
  basmati: { factor: 3, raw: 'raw basmati rice', name: 'Basmati rice' },
  quinoa: { factor: 3, raw: 'raw quinoa', name: 'Quinoa' },
  pasta: { factor: 2.2, raw: 'dry pasta', name: 'Pasta' },
  'barley-cooked': { factor: 3.2, raw: 'dry barley', name: 'Barley' },
  'millet-cooked': { factor: 3, raw: 'dry millet', name: 'Millet' },
  'couscous-cooked': { factor: 2.2, raw: 'dry couscous', name: 'Couscous' },
  poha: { factor: 2, raw: 'dry poha', name: 'Poha' },
  'moong-dal-cooked': { factor: 2.5, raw: 'dry moong dal', name: 'Moong dal' },
  'masoor-dal-cooked': { factor: 2.5, raw: 'dry masoor dal', name: 'Masoor dal' },
  'chana-dal-cooked': { factor: 2.5, raw: 'dry chana dal', name: 'Chana dal' },
  'urad-dal-cooked': { factor: 2.5, raw: 'dry urad dal', name: 'Urad dal' },
  'rajma-cooked': { factor: 2.4, raw: 'dry rajma', name: 'Rajma' },
  'chickpeas-cooked': { factor: 2.4, raw: 'dry chickpeas', name: 'Chickpeas' },
  'kidney-beans': { factor: 2.4, raw: 'dry kidney beans', name: 'Kidney beans' },
  'black-beans': { factor: 2.4, raw: 'dry black beans', name: 'Black beans' },
  'lobia-cooked': { factor: 2.4, raw: 'dry lobia', name: 'Lobia' },
  cowpeas: { factor: 2.4, raw: 'dry cowpeas', name: 'Cowpeas' },
  'lima-beans': { factor: 2.4, raw: 'dry lima beans', name: 'Lima beans' },
  'pinto-beans': { factor: 2.4, raw: 'dry pinto beans', name: 'Pinto beans' },
  cannellini: { factor: 2.4, raw: 'dry cannellini beans', name: 'Cannellini beans' },
  'navy-beans': { factor: 2.4, raw: 'dry navy beans', name: 'Navy beans' },
  'chicken-breast': { factor: 0.75, raw: 'raw chicken breast', name: 'Chicken breast' },
  'chicken-thigh': { factor: 0.75, raw: 'raw chicken thigh', name: 'Chicken thigh' },
}
