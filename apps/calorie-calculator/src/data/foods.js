// Offline food database. Values are per 100 g (or 100 ml for drinks) and are
// rounded estimates for everyday tracking, not label-grade data.
// Tags: v vegetarian · vg vegan · hp high protein · lc low calorie · gf gluten free
//       in Indian · q quick · drink
import { EXTRA_FOODS } from './foods-extra.js'
import { MORE_FOODS } from './foods-more.js'

const food = (id, name, cat, tagString, kcal, p, c, f, fib, sug, na, servingGrams, servingLabel, micros, code, cost) => ({
  id,
  name,
  cat,
  tags: tagString ? tagString.split(' ') : [],
  per: 100,
  kcal,
  p,
  c,
  f,
  fib,
  sug,
  na,
  serving: { g: servingGrams, label: servingLabel },
  ...(micros ? { micros: { ca: micros[0], fe: micros[1], vc: micros[2], va: micros[3], k: micros[4], mg: micros[5] } } : {}),
  ...(code ? { code } : {}),
  ...(cost != null ? { cost } : {}),
})

export const FOODS = [
  // Breakfast
  food('oats', 'Rolled oats', 'Breakfast', 'v vg gf q', 389, 16.9, 66.3, 6.9, 10.6, 0.9, 6, 40, '40 g dry', [54, 4.7, 0, 0, 177, 177], '8901058001011', 0.9),
  food('masala-oats', 'Masala oats, cooked', 'Breakfast', 'v in q', 110, 4.2, 16, 3.2, 2.8, 1.2, 210, 200, '1 bowl (200 g)', [48, 1.4, 3, 18, 145, 32]),
  food('muesli', 'Muesli, fruit & nut', 'Breakfast', 'v q', 350, 9, 60, 9, 8, 18, 120, 45, '45 g', [60, 2.6, 0, 0, 220, 80], '8901058002049', 2.5),
  food('cornflakes', 'Corn flakes', 'Breakfast', 'v q', 357, 7.5, 84, 0.4, 3, 8, 729, 30, '30 g', [6, 2.7, 0, 0, 40, 8], '8901058003052', 0.8),
  food('bread-white', 'White bread', 'Bread & bakery', 'v q', 265, 9, 49, 3.2, 2.7, 5, 491, 28, '1 slice (28 g)', null, '8901058004028', 0.6),
  food('bread-brown', 'Brown bread', 'Bread & bakery', 'v q', 250, 10, 45, 3.5, 5, 4, 450, 30, '1 slice (30 g)', [40, 2.4, 0, 0, 120, 30], '8901058005032', 0.8),
  food('egg-boiled', 'Egg, boiled', 'Dairy & eggs', 'v hp gf q', 155, 13, 1.1, 11, 0, 1.1, 124, 50, '1 large egg', [50, 1.8, 0, 149, 126, 10]),
  food('egg-white', 'Egg white', 'Dairy & eggs', 'v hp gf q', 52, 11, 0.7, 0.2, 0, 0.7, 166, 33, '1 white (33 g)', [7, 0.1, 0, 0, 163, 11]),
  food('omelette', 'Masala omelette', 'Dairy & eggs', 'v hp in q', 154, 10.6, 1.6, 11.8, 0, 1, 250, 120, '1 omelette (2 eggs)', [48, 1.6, 0, 130, 150, 12]),
  food('poha', 'Poha, cooked', 'Breakfast', 'v vg in q', 130, 2.6, 25, 1.9, 1.2, 0.8, 180, 180, '1 bowl (180 g)', [18, 1.2, 12, 0, 90, 24]),
  food('upma', 'Rava upma', 'Breakfast', 'v in', 137, 3.5, 23, 3.8, 1.6, 1.1, 220, 180, '1 bowl (180 g)', [24, 1, 3, 2, 70, 22]),
  food('idli', 'Idli', 'Breakfast', 'v vg in q', 58, 2, 12, 0.3, 0.6, 0.4, 190, 60, '1 idli (60 g)', [12, 0.4, 0, 0, 40, 10]),
  food('dosa-plain', 'Plain dosa', 'Breakfast', 'v vg in', 168, 3.9, 28, 4.4, 1.1, 0.5, 210, 120, '1 dosa (120 g)', [30, 1.1, 0, 0, 100, 20]),
  food('masala-dosa', 'Masala dosa', 'Breakfast', 'v in', 200, 4.4, 30, 7, 1.5, 1, 320, 150, '1 dosa (150 g)', [42, 1.5, 6, 0, 150, 26]),
  food('uttapam', 'Uttapam', 'Breakfast', 'v in', 162, 4.1, 28, 3.7, 1.4, 1, 300, 150, '1 uttapam', [35, 1.2, 8, 0, 120, 22]),
  food('medu-vada', 'Medu vada', 'Breakfast', 'v in', 208, 5.5, 26, 9.5, 1.6, 0.5, 320, 60, '1 vada (60 g)', [25, 1.4, 1, 0, 120, 24]),
  food('besan-chilla', 'Besan chilla', 'Breakfast', 'v vg in hp', 174, 8.5, 18, 7, 3.5, 1.5, 250, 100, '1 chilla (100 g)', [45, 2.4, 2, 10, 180, 40]),
  food('dhokla', 'Dhokla', 'Breakfast', 'v in q', 160, 6, 24, 4, 2.5, 2, 380, 100, '2 pieces (100 g)', [30, 1.5, 0, 0, 150, 30]),
  food('aloo-paratha', 'Aloo paratha', 'Breakfast', 'v in', 300, 6, 40, 13, 3, 1.5, 380, 125, '1 paratha (125 g)', [35, 1.8, 8, 0, 250, 32]),
  food('paratha-plain', 'Plain paratha', 'Bread & bakery', 'v in', 330, 7, 45, 13, 4, 1, 400, 100, '1 paratha (100 g)', [28, 2, 0, 0, 180, 24]),
  food('roti-chapati', 'Whole-wheat roti', 'Bread & bakery', 'v vg in q', 297, 9.5, 50, 7.5, 8, 1.5, 300, 45, '1 roti (45 g)', [30, 2.6, 0, 0, 160, 60]),
  food('naan', 'Naan', 'Bread & bakery', 'v in', 310, 9, 50, 8, 2.5, 3, 480, 90, '1 naan (90 g)', [40, 2, 0, 0, 100, 24]),
  food('butter-naan', 'Butter naan', 'Bread & bakery', 'v in', 370, 9, 50, 14, 2.5, 3, 600, 100, '1 naan (100 g)', [45, 2, 0, 60, 110, 24]),
  food('puri', 'Puri', 'Bread & bakery', 'v in', 375, 7, 45, 18, 3, 1, 420, 30, '1 puri (30 g)', [15, 1, 0, 0, 60, 16]),
  food('appam', 'Appam', 'Breakfast', 'v in', 120, 2.5, 22, 2.5, 1, 1, 150, 100, '1 appam (100 g)', [18, 0.6, 0, 0, 60, 14]),
  food('puttu', 'Puttu', 'Breakfast', 'v vg in', 150, 3.2, 30, 1.8, 2, 0.5, 120, 150, '1 serving (150 g)', [20, 1.2, 0, 0, 80, 20]),
  food('peanut-butter', 'Peanut butter', 'Nuts & seeds', 'v vg hp q', 588, 25, 20, 50, 6, 9, 476, 32, '2 tbsp (32 g)', [43, 1.9, 0, 0, 649, 168], '8901058006077', 1.2),
  food('honey', 'Honey', 'Sweets', 'v gf', 304, 0.3, 82, 0, 0.2, 82, 4, 21, '1 tbsp (21 g)', [6, 0.4, 0.5, 0, 52, 2]),
  food('jam', 'Mixed fruit jam', 'Sweets', 'v', 250, 0.4, 65, 0.1, 1, 60, 30, 20, '1 tbsp (20 g)', null, '8901058007083', 0.4),
  food('greek-yogurt', 'Greek yogurt, plain', 'Dairy & eggs', 'v hp gf q', 59, 10, 3.6, 0.4, 0, 3.2, 36, 150, '1 cup (150 g)', [110, 0.1, 0, 0, 141, 11]),
  food('curd', 'Curd (dahi)', 'Dairy & eggs', 'v gf in', 61, 3.5, 4.7, 3.3, 0, 4.7, 46, 150, '1 bowl (150 g)', [121, 0.1, 1, 27, 155, 12]),

  // Indian mains
  food('dal-tadka', 'Dal tadka', 'Dals & legumes', 'v in q', 150, 7.5, 20, 4.5, 5, 2, 350, 200, '1 bowl (200 g)', [40, 2.4, 2, 0, 300, 40]),
  food('dal-makhani', 'Dal makhani', 'Dals & legumes', 'v in', 180, 8, 18, 8, 5, 3, 420, 200, '1 bowl (200 g)', [55, 2.6, 1, 60, 280, 42]),
  food('rajma', 'Rajma curry', 'Dals & legumes', 'v vg in', 165, 8.7, 22.8, 4.5, 6.4, 3, 300, 200, '1 bowl (200 g)', [60, 3.1, 4, 0, 400, 45]),
  food('chole', 'Chole (chickpea curry)', 'Dals & legumes', 'v vg in', 170, 8.5, 22, 5, 7, 4, 350, 200, '1 bowl (200 g)', [70, 3.4, 5, 0, 350, 48]),
  food('paneer-butter-masala', 'Paneer butter masala', 'Indian mains', 'v in', 280, 11, 10, 23, 1.5, 5, 620, 200, '1 bowl (200 g)', [180, 1.8, 3, 150, 200, 30]),
  food('palak-paneer', 'Palak paneer', 'Indian mains', 'v in hp', 190, 10, 7, 14, 3, 3, 480, 200, '1 bowl (200 g)', [220, 2.8, 12, 300, 300, 55]),
  food('butter-chicken', 'Butter chicken', 'Indian mains', 'in hp', 230, 15, 7, 16, 1, 4, 550, 200, '1 bowl (200 g)', [90, 1.6, 4, 180, 220, 28]),
  food('chicken-curry', 'Home-style chicken curry', 'Indian mains', 'in hp', 180, 18, 5, 9, 1.5, 2, 420, 200, '1 bowl (200 g)', [40, 1.4, 3, 40, 240, 30]),
  food('biryani-veg', 'Vegetable biryani', 'Rice & grains', 'v in', 190, 5, 30, 6, 2, 3, 450, 250, '1 plate (250 g)', [40, 1.5, 5, 40, 180, 30]),
  food('biryani-chicken', 'Chicken biryani', 'Rice & grains', 'in hp', 210, 12, 25, 7, 1.5, 2, 500, 250, '1 plate (250 g)', [45, 1.8, 4, 60, 220, 32]),
  food('khichdi', 'Dal khichdi', 'Rice & grains', 'v vg in q', 130, 5.5, 21, 2.5, 3, 1, 280, 250, '1 bowl (250 g)', [30, 2, 1, 0, 200, 35]),
  food('sambar', 'Sambar', 'Dals & legumes', 'v vg in', 95, 4.5, 12, 2.5, 3, 3, 400, 200, '1 bowl (200 g)', [50, 1.8, 8, 30, 250, 30]),
  food('rasam', 'Rasam', 'Dals & legumes', 'v vg in', 50, 2, 6, 1.2, 1.5, 1, 380, 200, '1 bowl (200 g)', [25, 0.9, 5, 20, 150, 18]),
  food('pav-bhaji', 'Pav bhaji', 'Indian mains', 'v in', 180, 5, 22, 8, 4, 6, 480, 250, '1 plate (250 g)', [50, 1.8, 12, 60, 300, 35]),
  food('chole-bhature', 'Chole bhature', 'Indian mains', 'v in', 350, 10, 42, 16, 6, 5, 600, 300, '1 plate (300 g)', [70, 3.2, 4, 40, 350, 60]),
  food('vada-pav', 'Vada pav', 'Snacks', 'v in', 290, 8, 36, 13, 3, 4, 550, 150, '1 piece (150 g)', [35, 2, 5, 20, 180, 28]),
  food('samosa', 'Samosa', 'Snacks', 'v in', 308, 6, 32, 17, 3, 2, 480, 100, '2 pieces (100 g)', [24, 1.7, 3, 0, 140, 22]),
  food('pakora', 'Onion pakora', 'Snacks', 'v in', 315, 9, 26, 20, 3, 2, 450, 100, '6 pieces (100 g)', [45, 2.2, 3, 0, 150, 30]),
  food('masala-eggs', 'Masala egg bhurji', 'Dairy & eggs', 'v hp in', 180, 12, 5, 13, 1, 2, 350, 150, '1 serving (150 g)', [70, 2.2, 2, 160, 180, 18]),
  food('egg-curry', 'Egg curry', 'Indian mains', 'v hp in', 175, 11, 6, 12, 1, 2, 400, 200, '2 eggs with gravy', [80, 2.4, 3, 170, 220, 22]),
  food('tandoori-chicken', 'Tandoori chicken', 'Protein', 'hp gf in', 165, 25, 2, 6.5, 0.5, 1, 500, 150, '2 pieces (150 g)', [20, 1, 2, 30, 250, 28]),
  food('fish-curry', 'Fish curry', 'Indian mains', 'hp in', 140, 17, 4, 6, 0.5, 1.5, 380, 200, '1 bowl (200 g)', [60, 1.2, 2, 30, 300, 30]),
  food('chicken-65', 'Chicken 65', 'Protein', 'hp in', 250, 20, 10, 15, 1, 2, 500, 150, '1 serving (150 g)', [30, 1.4, 2, 40, 200, 26]),
  food('aloo-gobi', 'Aloo gobi', 'Vegetables', 'v vg in', 120, 3, 12, 7, 3, 2, 350, 200, '1 bowl (200 g)', [45, 1.2, 25, 20, 300, 28]),
  food('bhindi-masala', 'Bhindi masala', 'Vegetables', 'v vg in', 105, 2.2, 8, 7.5, 3.5, 2, 300, 200, '1 bowl (200 g)', [60, 1.6, 15, 40, 250, 32]),
  food('baingan-bharta', 'Baingan bharta', 'Vegetables', 'v vg in', 110, 2.5, 9, 7.5, 3.5, 3, 320, 200, '1 bowl (200 g)', [35, 1.4, 10, 30, 280, 28]),
  food('mixed-veg', 'Mixed vegetable sabzi', 'Vegetables', 'v vg in', 95, 3, 10, 5, 3, 3, 280, 200, '1 bowl (200 g)', [45, 1.5, 20, 80, 250, 25]),
  food('paneer-bhurji', 'Paneer bhurji', 'Indian mains', 'v hp in', 230, 13, 5, 18, 0.5, 2, 400, 150, '1 serving (150 g)', [200, 1.6, 3, 160, 180, 28]),
  food('chicken-tikka', 'Chicken tikka', 'Protein', 'hp gf in', 190, 26, 4, 8, 0.5, 1, 450, 150, '6 pieces (150 g)', [24, 1.2, 2, 35, 260, 30]),
  food('chicken-shawarma', 'Chicken shawarma', 'Fast food', 'hp', 220, 18, 18, 9, 1, 2, 550, 200, '1 wrap (200 g)', [40, 1.4, 4, 30, 220, 24]),
  food('curd-rice', 'Curd rice', 'Rice & grains', 'v in', 120, 3.5, 20, 3, 1, 2, 250, 200, '1 bowl (200 g)', [60, 0.8, 1, 20, 150, 20]),
  food('lemon-rice', 'Lemon rice', 'Rice & grains', 'v vg in', 160, 3, 28, 4.5, 1.5, 1, 300, 200, '1 bowl (200 g)', [18, 0.8, 8, 0, 90, 18]),
  food('veg-pulao', 'Vegetable pulao', 'Rice & grains', 'v in', 150, 4, 25, 4, 2, 1, 350, 200, '1 bowl (200 g)', [30, 1, 4, 30, 140, 24]),

  // Protein
  food('chicken-breast', 'Chicken breast, grilled', 'Protein', 'hp gf q', 165, 31, 0, 3.6, 0, 0, 74, 150, '1 fillet (150 g)', [15, 1, 0, 9, 256, 29]),
  food('chicken-thigh', 'Chicken thigh, cooked', 'Protein', 'hp gf', 209, 26, 0, 11, 0, 0, 88, 150, '1 piece (150 g)', [15, 1.1, 0, 24, 260, 24]),
  food('salmon', 'Salmon, baked', 'Protein', 'hp gf', 208, 20, 0, 13, 0, 0, 59, 150, '1 fillet (150 g)', [12, 0.8, 0, 58, 363, 27]),
  food('tuna-canned', 'Tuna, canned in water', 'Protein', 'hp gf q', 116, 26, 0, 1, 0, 0, 247, 100, '1 tin (100 g)', [10, 1.6, 0, 7, 237, 27]),
  food('prawns', 'Prawns, cooked', 'Protein', 'hp gf', 99, 24, 0.2, 0.3, 0, 0, 111, 150, '1 serving (150 g)', [70, 0.5, 0, 54, 259, 39]),
  food('tofu', 'Tofu, firm', 'Protein', 'v vg hp gf', 76, 8, 1.9, 4.8, 0.3, 0.6, 7, 150, '1 serving (150 g)', [350, 5.4, 0, 0, 121, 58]),
  food('soya-chunks', 'Soya chunks, dry', 'Protein', 'v vg hp', 345, 52, 33, 0.5, 13, 4, 20, 30, '30 g dry', [240, 7, 0, 0, 1500, 90]),
  food('paneer', 'Paneer', 'Dairy & eggs', 'v hp gf in', 265, 18, 3.4, 21, 0, 0, 15, 100, '100 g', [480, 0.8, 0, 60, 138, 20]),
  food('turkey-breast', 'Turkey breast', 'Protein', 'hp gf', 135, 30, 0, 1, 0, 0, 63, 150, '1 serving (150 g)', [12, 1.2, 0, 0, 290, 26]),
  food('beef-lean', 'Beef, lean', 'Protein', 'hp gf', 250, 26, 0, 15, 0, 0, 72, 150, '1 steak (150 g)', [18, 2.6, 0, 0, 318, 20]),
  food('pork-chop', 'Pork chop', 'Protein', 'hp gf', 231, 25, 0, 14, 0, 0, 62, 150, '1 chop (150 g)', [15, 0.9, 0, 0, 330, 25]),
  food('whey-protein', 'Whey protein powder', 'Protein', 'v hp gf q', 400, 80, 8, 5, 1, 3, 300, 30, '1 scoop (30 g)', [120, 0.6, 0, 0, 160, 30], '8901058008090', 30),
  food('soy-milk', 'Soy milk, unsweetened', 'Drinks', 'v vg drink', 54, 3.3, 6, 1.8, 0.6, 3, 51, 250, '1 glass (250 ml)', [25, 0.7, 0, 0, 118, 25]),
  food('tempeh', 'Tempeh', 'Protein', 'v vg hp gf', 192, 20, 8, 11, 6, 0, 9, 100, '100 g', [111, 2.7, 0, 0, 412, 81]),

  // Dals & legumes
  food('lentils-raw', 'Red lentils, dry', 'Dals & legumes', 'v vg gf', 352, 24.6, 63, 1.1, 10.7, 2, 6, 50, '50 g dry', [35, 3.3, 1, 0, 700, 36]),
  food('chickpeas-cooked', 'Chickpeas, cooked', 'Dals & legumes', 'v vg gf', 164, 8.9, 27.4, 2.6, 7.6, 4.8, 7, 150, '1 cup (150 g)', [49, 2.9, 1, 0, 291, 48]),
  food('kidney-beans', 'Kidney beans, cooked', 'Dals & legumes', 'v vg gf', 127, 8.7, 22.8, 0.5, 6.4, 0.3, 1, 150, '1 cup (150 g)', [35, 2.9, 1, 0, 405, 45]),
  food('black-beans', 'Black beans, cooked', 'Dals & legumes', 'v vg gf', 132, 8.9, 23.7, 0.5, 8.7, 0.3, 2, 150, '1 cup (150 g)', [27, 2.1, 0, 0, 355, 60]),
  food('peas', 'Green peas', 'Vegetables', 'v vg gf', 81, 5.4, 14.5, 0.4, 5.7, 5.7, 5, 100, '100 g', [25, 1.5, 40, 38, 244, 33]),
  food('sprouts', 'Mixed sprouts', 'Dals & legumes', 'v vg hp', 105, 7, 18, 0.7, 5, 3, 20, 100, '1 bowl (100 g)', [30, 2, 15, 0, 250, 30]),

  // Grains
  food('rice-white', 'White rice, cooked', 'Rice & grains', 'v vg gf in', 130, 2.7, 28, 0.3, 0.4, 0.1, 1, 150, '1 katori (150 g)', [10, 0.2, 0, 0, 35, 12]),
  food('rice-brown', 'Brown rice, cooked', 'Rice & grains', 'v vg gf', 123, 2.7, 25.6, 1, 1.6, 0.4, 4, 150, '1 katori (150 g)', [10, 0.4, 0, 0, 79, 43]),
  food('basmati', 'Basmati rice, cooked', 'Rice & grains', 'v vg gf in', 121, 3.5, 25, 0.4, 0.6, 0.1, 1, 150, '1 katori (150 g)', [10, 0.2, 0, 0, 30, 12]),
  food('quinoa', 'Quinoa, cooked', 'Rice & grains', 'v vg gf hp', 120, 4.4, 21.3, 1.9, 2.8, 0.9, 7, 150, '1 cup (150 g)', [17, 1.5, 0, 0, 172, 64]),
  food('pasta', 'Pasta, cooked', 'Rice & grains', 'v gf', 158, 5.8, 30.9, 0.9, 1.8, 0.6, 5, 150, '1 bowl (150 g)', [7, 0.5, 0, 0, 44, 18]),
  food('noodles', 'Instant noodles, cooked', 'Fast food', 'v', 138, 4.5, 25, 2.1, 1.2, 0.5, 380, 150, '1 pack (150 g)', null, '8901058009097', 1.4),
  food('potato', 'Potato, boiled', 'Vegetables', 'v vg gf', 87, 1.9, 20, 0.1, 1.8, 0.9, 4, 150, '1 medium (150 g)', [8, 0.5, 13, 0, 379, 22]),
  food('sweet-potato', 'Sweet potato, baked', 'Vegetables', 'v vg gf', 86, 1.6, 20, 0.1, 3, 4.2, 55, 150, '1 medium (150 g)', [30, 0.6, 2, 700, 337, 25]),
  food('corn', 'Sweet corn', 'Vegetables', 'v vg gf', 96, 3.4, 21, 1.5, 2.4, 4.5, 1, 100, '1 cob (100 g)', [2, 0.5, 7, 9, 270, 37]),

  // Vegetables
  food('broccoli', 'Broccoli', 'Vegetables', 'v vg gf lc', 34, 2.8, 6.6, 0.4, 2.6, 1.7, 33, 100, '1 cup (100 g)', [47, 0.7, 89, 31, 316, 21]),
  food('spinach', 'Spinach', 'Vegetables', 'v vg gf lc', 23, 2.9, 3.6, 0.4, 2.2, 0.4, 79, 100, '1 cup (100 g)', [99, 2.7, 28, 469, 558, 79]),
  food('cauliflower', 'Cauliflower', 'Vegetables', 'v vg gf lc', 25, 1.9, 5, 0.3, 2, 1.9, 30, 100, '1 cup (100 g)', [22, 0.4, 48, 0, 299, 15]),
  food('carrot', 'Carrot', 'Vegetables', 'v vg gf lc', 41, 0.9, 9.6, 0.2, 2.8, 4.7, 69, 100, '1 medium (100 g)', [33, 0.3, 6, 835, 320, 12]),
  food('tomato', 'Tomato', 'Vegetables', 'v vg gf lc', 18, 0.9, 3.9, 0.2, 1.2, 2.6, 5, 100, '1 medium (100 g)', [10, 0.3, 14, 42, 237, 11]),
  food('cucumber', 'Cucumber', 'Vegetables', 'v vg gf lc', 15, 0.7, 3.6, 0.1, 0.5, 1.7, 2, 100, '1 cup (100 g)', [16, 0.3, 3, 5, 147, 13]),
  food('onion', 'Onion', 'Vegetables', 'v vg gf', 40, 1.1, 9.3, 0.1, 1.7, 4.2, 4, 100, '1 medium (100 g)', [23, 0.2, 7, 0, 146, 10]),
  food('bell-pepper', 'Bell pepper', 'Vegetables', 'v vg gf lc', 31, 1, 6, 0.3, 2.1, 4.2, 4, 100, '1 pepper (100 g)', [10, 0.4, 128, 31, 211, 10]),
  food('cabbage', 'Cabbage', 'Vegetables', 'v vg gf lc', 25, 1.3, 5.8, 0.1, 2.5, 3.2, 18, 100, '1 cup (100 g)', [40, 0.5, 37, 5, 170, 12]),
  food('mushrooms', 'Mushrooms', 'Vegetables', 'v vg gf lc', 22, 3.1, 3.3, 0.3, 1, 2, 5, 100, '1 cup (100 g)', [3, 0.5, 2, 0, 318, 9]),
  food('avocado', 'Avocado', 'Fruits', 'v vg gf', 160, 2, 8.5, 15, 6.7, 0.7, 7, 100, '1/2 fruit (100 g)', [12, 0.6, 10, 7, 485, 29]),
  food('salad-green', 'Green salad', 'Vegetables', 'v vg gf lc', 20, 1.5, 2.5, 0.3, 1.5, 1, 20, 150, '1 bowl (150 g)', [30, 0.9, 15, 60, 220, 18]),

  // Fruits
  food('banana', 'Banana', 'Fruits', 'v vg gf q', 89, 1.1, 22.8, 0.3, 2.6, 12.2, 1, 118, '1 medium (118 g)', [6, 0.3, 9, 3, 358, 27]),
  food('apple', 'Apple', 'Fruits', 'v vg gf q', 52, 0.3, 13.8, 0.2, 2.4, 10.4, 1, 182, '1 medium (182 g)', [6, 0.1, 5, 3, 107, 5]),
  food('orange', 'Orange', 'Fruits', 'v vg gf', 47, 0.9, 11.8, 0.1, 2.4, 9.4, 0, 140, '1 medium (140 g)', [40, 0.1, 53, 11, 181, 10]),
  food('mango', 'Mango', 'Fruits', 'v vg gf in', 60, 0.8, 15, 0.4, 1.6, 13.7, 1, 200, '1 cup (200 g)', [11, 0.2, 36, 54, 168, 10]),
  food('grapes', 'Grapes', 'Fruits', 'v vg gf', 69, 0.7, 18, 0.2, 0.9, 15.5, 2, 150, '1 cup (150 g)', [10, 0.4, 4, 3, 191, 7]),
  food('watermelon', 'Watermelon', 'Fruits', 'v vg gf lc', 30, 0.6, 7.6, 0.2, 0.4, 6.2, 1, 250, '1 bowl (250 g)', [7, 0.2, 8, 28, 112, 10]),
  food('papaya', 'Papaya', 'Fruits', 'v vg gf in', 43, 0.5, 10.8, 0.3, 1.7, 7.8, 8, 200, '1 bowl (200 g)', [20, 0.3, 61, 47, 182, 21]),
  food('guava', 'Guava', 'Fruits', 'v vg gf in', 68, 2.6, 14.3, 1, 5.4, 8.9, 2, 100, '1 fruit (100 g)', [18, 0.3, 228, 31, 417, 22]),
  food('pomegranate', 'Pomegranate', 'Fruits', 'v vg gf', 83, 1.7, 18.7, 1.2, 4, 13.7, 3, 100, '1/2 cup (100 g)', [10, 0.3, 10, 0, 236, 12]),
  food('strawberries', 'Strawberries', 'Fruits', 'v vg gf lc', 32, 0.7, 7.7, 0.3, 2, 4.9, 1, 150, '1 cup (150 g)', [16, 0.4, 59, 1, 153, 13]),
  food('blueberries', 'Blueberries', 'Fruits', 'v vg gf lc', 57, 0.7, 14.5, 0.3, 2.4, 10, 1, 100, '1 cup (100 g)', [6, 0.3, 10, 3, 77, 6]),

  // Dairy
  food('milk-whole', 'Whole milk', 'Dairy & eggs', 'v drink', 61, 3.2, 4.8, 3.3, 0, 5.1, 43, 250, '1 glass (250 ml)', [113, 0, 0, 46, 132, 10]),
  food('milk-toned', 'Toned milk', 'Dairy & eggs', 'v drink', 47, 3.3, 4.8, 1.8, 0, 5, 44, 250, '1 glass (250 ml)', [120, 0, 0, 24, 150, 11]),
  food('cheese-cheddar', 'Cheddar cheese', 'Dairy & eggs', 'v hp gf', 403, 24.9, 1.3, 33, 0, 0.5, 621, 30, '1 slice (30 g)', [721, 0.7, 0, 265, 98, 28]),
  food('mozzarella', 'Mozzarella', 'Dairy & eggs', 'v hp gf', 280, 28, 3.1, 17, 0, 1.2, 16, 30, '30 g', [505, 0.2, 0, 179, 76, 20]),
  food('butter', 'Butter', 'Oils & sauces', 'v gf', 717, 0.9, 0.1, 81, 0, 0.1, 643, 10, '1 tsp (10 g)', [24, 0, 0, 684, 26, 3]),
  food('ghee', 'Ghee', 'Oils & sauces', 'v gf in', 900, 0, 0, 100, 0, 0, 2, 10, '1 tsp (10 g)', [0, 0, 0, 0, 0, 0]),

  // Nuts & seeds
  food('almonds', 'Almonds', 'Nuts & seeds', 'v vg hp gf', 579, 21, 21.6, 49.9, 12.5, 4.4, 1, 20, '15 almonds (20 g)', [269, 3.7, 0, 0, 733, 270]),
  food('walnuts', 'Walnuts', 'Nuts & seeds', 'v vg hp gf', 654, 15, 13.7, 65, 6.7, 2.6, 2, 20, '7 halves (20 g)', [98, 2.9, 1, 1, 441, 158]),
  food('cashews', 'Cashews', 'Nuts & seeds', 'v vg gf', 553, 18, 30, 44, 3.3, 5.9, 12, 20, '15 cashews (20 g)', [37, 6.7, 0, 0, 660, 292]),
  food('peanuts', 'Roasted peanuts', 'Nuts & seeds', 'v vg hp gf', 567, 25.8, 16.1, 49, 8.5, 4.7, 18, 30, '1 handful (30 g)', [92, 4.6, 0, 0, 705, 168]),
  food('pistachios', 'Pistachios', 'Nuts & seeds', 'v vg gf', 560, 20, 27, 45, 10.6, 7.7, 1, 20, '1 handful (20 g)', [105, 3.9, 3, 26, 1023, 121]),
  food('chia', 'Chia seeds', 'Nuts & seeds', 'v vg hp gf', 486, 16.5, 42, 30.7, 34.4, 0, 16, 15, '1 tbsp (15 g)', [631, 7.7, 1.6, 0, 407, 335]),
  food('flaxseeds', 'Flaxseeds', 'Nuts & seeds', 'v vg hp gf', 534, 18.3, 28.9, 42.2, 27.3, 1.5, 30, 15, '1 tbsp (15 g)', [255, 5.7, 0.6, 0, 813, 392]),
  food('pumpkin-seeds', 'Pumpkin seeds', 'Nuts & seeds', 'v vg hp gf', 559, 30, 10.7, 49, 6, 1.4, 7, 20, '1 handful (20 g)', [46, 8.8, 2, 1, 809, 550]),

  // Snacks & sweets
  food('dark-chocolate', 'Dark chocolate 70%', 'Sweets', 'v gf', 546, 4.9, 61, 31, 7, 48, 24, 20, '2 squares (20 g)', [73, 11.9, 0, 2, 715, 228]),
  food('milk-chocolate', 'Milk chocolate', 'Sweets', 'v gf', 535, 7.7, 59, 30, 3.4, 52, 79, 20, '2 squares (20 g)', [189, 2.4, 0, 64, 372, 63]),
  food('ice-cream', 'Vanilla ice cream', 'Sweets', 'v gf', 207, 3.5, 24, 11, 0.7, 21, 80, 100, '1 scoop (100 g)', [128, 0.1, 0.6, 118, 199, 14]),
  food('granola-bar', 'Granola bar', 'Snacks', 'v q', 450, 10, 60, 20, 6, 25, 200, 40, '1 bar (40 g)', [60, 2, 0, 0, 180, 60], '8901058010109', 2),
  food('chips', 'Potato chips', 'Snacks', 'v gf', 536, 7, 53, 34, 4.4, 0.5, 525, 30, '1 small pack (30 g)', [24, 1.6, 10, 0, 1197, 67], '8901058011113', 1),
  food('popcorn', 'Popcorn, air-popped', 'Snacks', 'v vg gf', 387, 12.9, 77.8, 4.5, 14.5, 0.9, 8, 20, '1 bowl (20 g)', [7, 2.7, 0, 0, 329, 144]),
  food('biscuit', 'Glucose biscuit', 'Snacks', 'v', 480, 6, 65, 21, 2.5, 25, 400, 20, '4 biscuits (20 g)', null, '8901058012127', 0.3),
  food('gulab-jamun', 'Gulab jamun', 'Sweets', 'v in', 350, 6, 50, 14, 1, 40, 100, 40, '1 piece (40 g)', [60, 0.4, 0, 30, 70, 10]),
  food('rasgulla', 'Rasgulla', 'Sweets', 'v in', 186, 4, 36, 2.5, 0, 30, 20, 50, '1 piece (50 g)', [40, 0.2, 0, 10, 60, 8]),
  food('jalebi', 'Jalebi', 'Sweets', 'v in', 380, 4, 60, 15, 1, 45, 80, 50, '2 pieces (50 g)', [20, 0.6, 0, 0, 50, 8]),
  food('kheer', 'Rice kheer', 'Sweets', 'v in', 160, 4, 24, 5, 0.5, 18, 60, 150, '1 bowl (150 g)', [110, 0.3, 1, 30, 160, 16]),
  food('halwa', 'Gajar halwa', 'Sweets', 'v in', 400, 5, 50, 20, 2, 35, 80, 80, '1 serving (80 g)', [80, 0.6, 3, 300, 180, 16]),

  // Drinks
  food('chai', 'Masala chai with milk', 'Drinks', 'v drink in q', 60, 2, 8, 2.2, 0, 7, 30, 200, '1 cup (200 ml)', [50, 0.2, 0.5, 20, 80, 8]),
  food('filter-coffee', 'Filter coffee with milk', 'Drinks', 'v drink in', 55, 2.5, 6, 2.2, 0, 6, 25, 200, '1 cup (200 ml)', [55, 0.1, 0.2, 22, 90, 8]),
  food('lassi-sweet', 'Sweet lassi', 'Drinks', 'v drink in', 90, 2.5, 14, 2.5, 0, 13, 40, 250, '1 glass (250 ml)', [90, 0.1, 1, 25, 120, 10]),
  food('coconut-water', 'Coconut water', 'Drinks', 'v vg drink gf', 19, 0.7, 3.7, 0.2, 1.1, 2.6, 105, 250, '1 glass (250 ml)', [24, 0.1, 2.4, 0, 250, 14]),
  food('orange-juice', 'Orange juice', 'Drinks', 'v vg drink', 45, 0.7, 10.4, 0.2, 0.2, 8.4, 1, 250, '1 glass (250 ml)', [11, 0.2, 50, 2, 200, 11]),
  food('soda', 'Cola soft drink', 'Drinks', 'v vg drink', 41, 0, 10.6, 0, 0, 10.6, 4, 330, '1 can (330 ml)', null, '8901058013130', 0.4),
  food('beer', 'Beer', 'Drinks', 'v vg drink', 43, 0.5, 3.6, 0, 0, 0, 4, 330, '1 bottle (330 ml)', null, null, 1.5),
  food('wine', 'Red wine', 'Drinks', 'v vg drink', 83, 0.1, 2.6, 0, 0, 0.6, 4, 150, '1 glass (150 ml)', null, null, 4),

  // Fast food & sauces
  food('pizza-margherita', 'Margherita pizza', 'Fast food', 'v', 266, 11, 33, 10, 2.3, 3.6, 598, 100, '1 slice (100 g)', [189, 1.5, 2, 80, 172, 22]),
  food('burger-veg', 'Veg burger', 'Fast food', 'v', 250, 7, 33, 10, 2, 5, 500, 150, '1 burger (150 g)', [50, 1.5, 5, 30, 200, 25]),
  food('burger-chicken', 'Chicken burger', 'Fast food', 'hp', 290, 15, 30, 12, 2, 4, 560, 180, '1 burger (180 g)', [60, 1.4, 4, 40, 250, 28]),
  food('fries', 'French fries', 'Fast food', 'v vg gf', 312, 3.4, 41, 15, 3.8, 0.3, 210, 100, '1 medium (100 g)', [15, 0.8, 5, 0, 579, 30]),
  food('sandwich-veg', 'Vegetable sandwich', 'Fast food', 'v', 210, 7, 28, 7, 3, 4, 450, 150, '1 sandwich (150 g)', [90, 1.2, 8, 40, 180, 22]),
  food('mayonnaise', 'Mayonnaise', 'Oils & sauces', 'v gf', 680, 1, 0.6, 75, 0, 0.6, 635, 15, '1 tbsp (15 g)', null, null, 0.5),
  food('ketchup', 'Tomato ketchup', 'Oils & sauces', 'v vg gf', 112, 1.2, 26, 0.1, 0.3, 22, 907, 15, '1 tbsp (15 g)', null, '8901058014146', 0.2),
  food('olive-oil', 'Olive oil', 'Oils & sauces', 'v vg gf', 884, 0, 0, 100, 0, 0, 2, 10, '1 tsp (10 g)', [1, 0.6, 0, 0, 1, 0]),
  food('coconut-oil', 'Coconut oil', 'Oils & sauces', 'v vg gf', 862, 0, 0, 100, 0, 0, 0, 10, '1 tsp (10 g)', [1, 0, 0, 0, 1, 0]),
]

export const ALL_FOODS = [...FOODS, ...EXTRA_FOODS, ...MORE_FOODS]

export const FOOD_CATEGORIES = [...new Set(ALL_FOODS.map(item => item.cat))].sort()

export const FOOD_MAP = new Map(ALL_FOODS.map(item => [item.id, item]))

export const FILTERS = [
  { id: 'all', label: 'All foods' },
  { id: 'favorites', label: 'Favourites' },
  { id: 'recent', label: 'Recent' },
  { id: 'in', label: 'Indian' },
  { id: 'hp', label: 'High protein' },
  { id: 'lc', label: 'Low calorie' },
  { id: 'v', label: 'Vegetarian' },
  { id: 'vg', label: 'Vegan' },
  { id: 'gf', label: 'Gluten free' },
  { id: 'drink', label: 'Drinks' },
]

export const ALLERGEN_TAGS = [
  { id: 'milk', label: 'Milk', foods: ['milk-whole', 'milk-toned', 'curd', 'greek-yogurt', 'paneer', 'cheese-cheddar', 'mozzarella', 'butter', 'ghee', 'ice-cream', 'kheer', 'lassi-sweet', 'chai', 'filter-coffee', 'whey-protein', 'skim-milk', 'buttermilk', 'processed-cheese', 'cream', 'paneer-tikka', 'pesto'] },
  { id: 'nuts', label: 'Nuts', foods: ['almonds', 'walnuts', 'cashews', 'peanuts', 'pistachios', 'peanut-butter', 'muesli', 'granola-bar', 'dark-chocolate', 'milk-chocolate', 'pine-nuts', 'pesto'] },
  { id: 'gluten', label: 'Gluten', foods: ['bread-white', 'bread-brown', 'naan', 'butter-naan', 'puri', 'paratha-plain', 'aloo-paratha', 'pasta', 'noodles', 'biscuit', 'samosa', 'pakora', 'pizza-margherita', 'burger-veg', 'burger-chicken', 'sandwich-veg', 'vada-pav', 'chole-bhature', 'semolina', 'vermicelli', 'couscous-cooked', 'barley-cooked', 'seitan', 'khakhra', 'mathri', 'digestive-biscuit', 'pretzels', 'soy-sauce', 'fish-fingers', 'chicken-nuggets', 'veg-cutlet', 'taco', 'burrito', 'protein-bar'] },
  { id: 'egg', label: 'Egg', foods: ['egg-boiled', 'egg-white', 'omelette', 'masala-eggs', 'egg-curry', 'mayonnaise', 'veg-cutlet', 'chicken-nuggets'] },
  { id: 'soy', label: 'Soy', foods: ['tofu', 'soya-chunks', 'soy-milk', 'tempeh', 'edamame', 'soy-yogurt', 'soy-sauce'] },
  { id: 'fish', label: 'Fish & shellfish', foods: ['salmon', 'tuna-canned', 'prawns', 'fish-curry', 'mackerel', 'sardines', 'tilapia', 'rohu', 'crab', 'fish-roe', 'fish-fingers', 'sushi'] },
]
