export const restaurant = {
  id: 'cafe70-seawoods',
  name: 'Café 70°',
  location: 'Seawoods, Navi Mumbai',
  defaultTable: '07',
  photos: {
    feature: '/assets/penne-c85dcb.webp',
    pair: '/assets/pastas-177f88.webp',
    room: '/assets/room-e6c9a5.webp',
    waiting: '/assets/tables-d13eab.webp',
    sandwich: '/assets/toast-b4062b.webp',
  },
  // Gallery images with no confirmed variant stay on the section header.
  categoryImages: {
    Sandwiches: { src: '/assets/grilled-sandwich.webp', alt: 'Grilled sandwich at Café 70°' },
    'Cold Coffee': { src: '/assets/cafe-drink.webp', alt: 'A chilled café drink in a tall glass' },
    Pizza: { src: '/assets/cafe-pizza.webp', alt: 'Café pizza served on a wooden board' },
  },
  specials: { name: '₹70 at 70°', ids: ['coffee', 'fries', 'garlic'] },
  categories: [
    'Pasta',
    'Appetizers',
    'Fries',
    'Sandwiches',
    'Garlic Bread',
    'Cold Coffee',
    'Burgers',
    'Pizza',
  ],
  combos: [
    ['white', 'red'],
    ['white', 'corn'],
    ['red', 'garlic'],
    ['chicken', 'fries'],
    ['peri', 'coffee'],
    ['grilled', 'coffee'],
    ['fries', 'coffee'],
  ],
  moods: {
    Cheesy: ['white', 'corn', 'cheesy', 'cheesyPeri', 'cheeseGarlic', 'grilled', 'pizza', 'chilli'],
    Spicy: ['tandoori', 'paneer', 'peri', 'chilli', 'poppers'],
    Sweet: ['ice', 'chocolate', 'crush'],
  },
  recommendations: true,
  analytics: false,
}
export const picks = {
  table: ['corn', 'fries', 'garlic', 'pizza'],
  lunch: ['white', 'paneer', 'club', 'chicken'],
  coffee: ['coffee', 'ice', 'mayo', 'wedges'],
}
