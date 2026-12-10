// Wider food pack: only foods the starter rows and the first extra pack do not
// already contain. Values are per 100 g (or 100 ml for drinks) and are rounded
// estimates for everyday tracking, not label-grade measurements.
const food = (id, name, cat, tagString, kcal, p, c, f, fib, sug, na, servingGrams, servingLabel) => ({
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
})

export const MORE_FOODS = [
  // Vegetables
  food('kale', 'Kale', 'Vegetables', 'v vg gf lc', 49, 4.3, 8.8, 0.9, 3.6, 2.3, 38, 100, '1 cup (100 g)'),
  food('asparagus', 'Asparagus', 'Vegetables', 'v vg gf lc', 20, 2.2, 3.9, 0.1, 2.1, 1.9, 2, 100, '6 spears (100 g)'),
  food('celery', 'Celery', 'Vegetables', 'v vg gf lc', 16, 0.7, 3, 0.2, 1.6, 1.3, 80, 100, '2 stalks (100 g)'),
  food('turnip', 'Turnip', 'Vegetables', 'v vg gf lc', 28, 0.9, 6.4, 0.1, 1.8, 3.8, 67, 100, '1 cup (100 g)'),
  food('arbi', 'Taro (arbi), boiled', 'Vegetables', 'v vg gf', 112, 1.5, 26.5, 0.2, 4.1, 0.5, 9, 100, '1 cup (100 g)'),
  food('lotus-stem', 'Lotus stem (kamal kakdi)', 'Vegetables', 'v vg gf in', 74, 2.6, 17.2, 0.1, 4.9, 0.5, 40, 100, '1 cup (100 g)'),
  food('raw-banana', 'Raw banana (plantain)', 'Vegetables', 'v vg gf in', 122, 1.3, 31.9, 0.4, 2.3, 15, 4, 100, '1 medium (100 g)'),
  food('chayote', 'Chayote (chow chow)', 'Vegetables', 'v vg gf lc', 19, 0.8, 4.5, 0.1, 1.7, 1.7, 2, 100, '1 cup (100 g)'),
  food('parwal', 'Pointed gourd (parwal)', 'Vegetables', 'v vg gf lc in', 20, 1.5, 4, 0.1, 1.5, 1, 10, 100, '1 cup (100 g)'),
  food('tindora', 'Ivy gourd (tindora)', 'Vegetables', 'v vg gf lc in', 25, 1.6, 5.5, 0.1, 2, 2, 5, 100, '1 cup (100 g)'),
  food('guar', 'Cluster beans (guar)', 'Vegetables', 'v vg gf in', 27, 2.2, 5.5, 0.2, 2.5, 1.5, 8, 100, '1 cup (100 g)'),
  food('methi-leaves', 'Fenugreek leaves (methi)', 'Vegetables', 'v vg gf lc in', 49, 4.4, 6, 0.9, 2.5, 1.5, 67, 100, '1 cup (100 g)'),
  food('mustard-greens', 'Mustard greens (sarson)', 'Vegetables', 'v vg gf lc in', 27, 2.9, 4.7, 0.4, 3.2, 1.3, 20, 100, '1 cup (100 g)'),
  food('bok-choy', 'Bok choy', 'Vegetables', 'v vg gf lc', 13, 1.5, 2.2, 0.2, 1, 1.2, 65, 100, '1 cup (100 g)'),
  food('brussels-sprouts', 'Brussels sprouts', 'Vegetables', 'v vg gf lc', 43, 3.4, 8.9, 0.3, 3.8, 2.2, 25, 100, '1 cup (100 g)'),
  food('nori', 'Nori seaweed', 'Vegetables', 'v vg gf lc', 35, 5.8, 5.1, 0.3, 0.3, 0.5, 48, 10, '1 sheet (10 g)'),

  // Fruits
  food('cherries', 'Cherries', 'Fruits', 'v vg gf', 63, 1.1, 16, 0.2, 2.1, 12.8, 0, 100, '1 cup (100 g)'),
  food('raspberries', 'Raspberries', 'Fruits', 'v vg gf lc', 52, 1.2, 11.9, 0.7, 6.5, 4.4, 1, 100, '1 cup (100 g)'),
  food('blackberries', 'Blackberries', 'Fruits', 'v vg gf lc', 43, 1.4, 9.6, 0.5, 5.3, 4.9, 1, 100, '1 cup (100 g)'),
  food('chikoo', 'Sapota (chikoo)', 'Fruits', 'v vg gf in', 83, 0.4, 19.9, 1.1, 5.3, 14.7, 12, 100, '1 fruit (100 g)'),
  food('dragon-fruit', 'Dragon fruit', 'Fruits', 'v vg gf lc', 60, 1.2, 13, 0.4, 3, 8, 0, 100, '1/2 fruit (100 g)'),
  food('passion-fruit', 'Passion fruit', 'Fruits', 'v vg gf', 97, 2.2, 23.4, 0.7, 10.4, 11.2, 28, 100, '1 fruit (100 g)'),
  food('apricot', 'Apricot', 'Fruits', 'v vg gf lc', 48, 1.4, 11.1, 0.4, 2, 9.2, 1, 35, '1 fruit (35 g)'),
  food('fig', 'Fresh fig', 'Fruits', 'v vg gf', 74, 0.8, 19.2, 0.3, 2.9, 16.3, 1, 50, '1 fruit (50 g)'),
  food('prunes', 'Prunes', 'Fruits', 'v vg gf', 240, 2.2, 63.9, 0.4, 7.1, 38.1, 2, 30, '3 prunes (30 g)'),
  food('cantaloupe', 'Cantaloupe (muskmelon)', 'Fruits', 'v vg gf lc', 34, 0.8, 8.2, 0.2, 0.9, 7.9, 16, 150, '1 cup (150 g)'),
  food('grapefruit', 'Grapefruit', 'Fruits', 'v vg gf lc', 42, 0.8, 10.7, 0.1, 1.6, 6.9, 0, 200, '1/2 fruit (200 g)'),
  food('lemon', 'Lemon', 'Fruits', 'v vg gf lc', 29, 1.1, 9.3, 0.3, 2.8, 2.5, 2, 15, '1 tbsp juice (15 g)'),

  // Grains and bakery
  food('atta', 'Whole-wheat flour (atta)', 'Rice & grains', 'v vg in', 340, 12, 71, 2.5, 10, 1, 2, 100, '100 g'),
  food('maida', 'Refined flour (maida)', 'Rice & grains', 'v vg in', 364, 10, 76, 1, 2.5, 0.5, 2, 100, '100 g'),
  food('multigrain-bread', 'Multigrain bread', 'Bread & bakery', 'v q', 247, 11, 43, 4, 6, 5, 420, 30, '1 slice (30 g)'),
  food('sourdough', 'Sourdough bread', 'Bread & bakery', 'v q', 260, 10, 51, 1.5, 3, 3, 500, 30, '1 slice (30 g)'),
  food('bagel', 'Bagel, plain', 'Bread & bakery', 'v q', 257, 10, 50, 1.7, 2.3, 6, 430, 100, '1 bagel (100 g)'),
  food('croissant', 'Croissant', 'Bread & bakery', 'v q', 406, 8, 45, 21, 2.6, 8, 490, 60, '1 croissant (60 g)'),
  food('pita', 'Pita bread', 'Bread & bakery', 'v q', 275, 9, 55, 1.2, 2.2, 2, 480, 60, '1 pita (60 g)'),
  food('tortilla', 'Whole-wheat tortilla', 'Bread & bakery', 'v q', 290, 8, 49, 7, 4, 2, 400, 45, '1 tortilla (45 g)'),
  food('cornflour', 'Cornflour (cornstarch)', 'Rice & grains', 'v vg gf', 381, 0.3, 91, 0.1, 0.9, 0, 9, 100, '100 g'),

  // Dals and legumes
  food('white-peas', 'White peas (vatana)', 'Dals & legumes', 'v vg gf in', 118, 7.5, 21, 0.5, 6, 3, 10, 100, '1 bowl (100 g)'),
  food('moong-whole', 'Whole moong, cooked', 'Dals & legumes', 'v vg gf in', 127, 8.5, 22, 0.5, 7, 2, 5, 100, '1 bowl (100 g)'),
  food('urad-whole', 'Whole urad, cooked', 'Dals & legumes', 'v vg gf in', 120, 8, 20, 0.4, 7, 1, 8, 100, '1 bowl (100 g)'),
  food('horse-gram', 'Horse gram (kollu), cooked', 'Dals & legumes', 'v vg gf in', 123, 9, 20, 0.5, 6, 1, 5, 100, '1 bowl (100 g)'),
  food('cowpeas', 'Cowpeas (lobia), cooked', 'Dals & legumes', 'v vg gf', 116, 7.7, 20.8, 0.5, 6.5, 3.3, 4, 100, '1 bowl (100 g)'),
  food('lima-beans', 'Lima beans, cooked', 'Dals & legumes', 'v vg gf', 115, 7.8, 20.9, 0.4, 7, 2.9, 2, 100, '1 cup (100 g)'),
  food('pinto-beans', 'Pinto beans, cooked', 'Dals & legumes', 'v vg gf', 143, 9, 26.2, 0.6, 9, 0.3, 1, 100, '1 cup (100 g)'),
  food('cannellini', 'Cannellini beans, cooked', 'Dals & legumes', 'v vg gf', 114, 7.5, 20, 0.4, 6, 0.3, 2, 100, '1 cup (100 g)'),
  food('navy-beans', 'Navy beans, cooked', 'Dals & legumes', 'v vg gf', 140, 8.2, 26, 0.6, 10.5, 0.4, 2, 100, '1 cup (100 g)'),
  food('whey-isolate', 'Whey isolate', 'Protein', 'v hp gf q', 380, 85, 3, 2, 0, 1, 250, 30, '1 scoop (30 g)'),

  // Dairy and eggs
  food('feta', 'Feta cheese', 'Dairy & eggs', 'v gf', 264, 14, 4.1, 21, 0, 4.1, 917, 30, '30 g'),
  food('cottage-cheese', 'Cottage cheese', 'Dairy & eggs', 'v hp gf', 98, 11.1, 3.4, 4.3, 0, 2.7, 364, 100, '1/2 cup (100 g)'),
  food('kefir', 'Kefir', 'Dairy & eggs', 'v drink gf', 61, 3.3, 4.7, 3.5, 0, 4.6, 40, 200, '1 glass (200 ml)'),
  food('condensed-milk', 'Condensed milk, sweetened', 'Dairy & eggs', 'v gf', 321, 7.9, 54.4, 8.7, 0, 54.4, 127, 30, '1 tbsp (30 g)'),
  food('milk-powder', 'Milk powder, skim', 'Dairy & eggs', 'v hp gf', 362, 36, 52, 0.8, 0, 52, 535, 20, '2 tbsp (20 g)'),
  food('oat-milk', 'Oat milk', 'Drinks', 'v vg drink', 46, 1, 7.5, 1.5, 0.8, 4, 50, 250, '1 glass (250 ml)'),
  food('duck-egg', 'Duck egg, boiled', 'Dairy & eggs', 'v hp gf', 185, 12.8, 1.5, 13.8, 0, 0.9, 146, 70, '1 egg (70 g)'),

  // Meat and seafood
  food('chicken-wings', 'Chicken wings, roasted', 'Protein', 'hp gf', 254, 27, 0, 16, 0, 0, 90, 120, '4 wings (120 g)'),
  food('goat-curry', 'Mutton curry', 'Indian mains', 'hp in', 210, 18, 4, 14, 0.5, 1.5, 450, 200, '1 bowl (200 g)'),
  food('pork-belly', 'Pork belly', 'Protein', 'hp gf', 518, 9, 0, 53, 0, 0, 32, 100, '100 g'),
  food('sausage', 'Pork sausage', 'Protein', 'hp gf', 301, 13, 2, 27, 0, 1, 848, 60, '1 sausage (60 g)'),
  food('beef-mince', 'Beef mince, lean', 'Protein', 'hp gf', 217, 26, 0, 12, 0, 0, 75, 100, '100 g'),
  food('squid', 'Squid, cooked', 'Protein', 'hp gf', 92, 15.6, 3.1, 1.4, 0, 0, 44, 100, '100 g'),

  // Indian dishes
  food('aloo-matar', 'Aloo matar', 'Indian mains', 'v in', 110, 3, 15, 4, 3.5, 3, 300, 200, '1 bowl (200 g)'),
  food('matar-paneer', 'Matar paneer', 'Indian mains', 'v hp in', 190, 9, 9, 14, 2.5, 3, 420, 200, '1 bowl (200 g)'),
  food('chana-masala', 'Chana masala', 'Indian mains', 'v vg in', 160, 8, 22, 5, 7, 4, 380, 200, '1 bowl (200 g)'),
  food('dal-fry', 'Dal fry', 'Dals & legumes', 'v in', 140, 7, 19, 4.5, 4.5, 2, 330, 200, '1 bowl (200 g)'),
  food('kadhi', 'Kadhi (yogurt curry)', 'Dals & legumes', 'v in', 95, 3.5, 8, 5, 0.5, 4, 350, 200, '1 bowl (200 g)'),
  food('saag', 'Sarson ka saag', 'Vegetables', 'v in', 120, 4, 7, 9, 4, 2, 300, 200, '1 bowl (200 g)'),
  food('korma', 'Vegetable korma', 'Indian mains', 'v in', 180, 4, 12, 13, 2, 4, 380, 200, '1 bowl (200 g)'),
  food('rogan-josh', 'Mutton rogan josh', 'Indian mains', 'hp in', 230, 17, 5, 16, 1, 2, 480, 200, '1 bowl (200 g)'),
  food('seekh-kebab', 'Seekh kebab', 'Protein', 'hp in', 210, 20, 4, 13, 0.5, 1, 450, 100, '2 kebabs (100 g)'),
  food('momos-veg', 'Vegetable momos', 'Snacks', 'v in', 160, 5, 28, 3, 2, 2, 400, 150, '6 pieces (150 g)'),
  food('momos-chicken', 'Chicken momos', 'Snacks', 'hp in', 185, 9, 26, 4, 2, 2, 420, 150, '6 pieces (150 g)'),
  food('chowmein', 'Vegetable chowmein', 'Fast food', 'v in', 180, 5, 29, 5, 2.5, 4, 550, 250, '1 plate (250 g)'),
  food('manchurian', 'Veg manchurian', 'Fast food', 'v in', 190, 4, 24, 9, 2, 5, 600, 150, '1 serving (150 g)'),
  food('fried-rice', 'Vegetable fried rice', 'Rice & grains', 'v in', 190, 4.5, 32, 4.5, 1.5, 3, 500, 250, '1 plate (250 g)'),

  // Fast food and world dishes
  food('cheeseburger', 'Cheeseburger', 'Fast food', 'hp', 280, 14, 28, 13, 1.5, 5, 600, 200, '1 burger (200 g)'),
  food('pepperoni-pizza', 'Pepperoni pizza', 'Fast food', 'hp', 298, 13, 34, 12, 2, 4, 680, 100, '1 slice (100 g)'),
  food('hot-dog', 'Hot dog', 'Fast food', 'hp', 290, 10, 30, 14, 1, 5, 800, 150, '1 hot dog (150 g)'),
  food('mustard-oil', 'Mustard oil', 'Oils & sauces', 'v vg gf', 884, 0, 0, 100, 0, 0, 2, 10, '1 tsp (10 g)'),
  food('sunflower-oil', 'Sunflower oil', 'Oils & sauces', 'v vg gf', 884, 0, 0, 100, 0, 0, 2, 10, '1 tsp (10 g)'),
  food('sesame-oil', 'Sesame oil', 'Oils & sauces', 'v vg gf', 884, 0, 0, 100, 0, 0, 2, 10, '1 tsp (10 g)'),

  // Snacks and sweets
  food('cream-biscuit', 'Cream biscuit', 'Snacks', 'v', 500, 5, 66, 24, 2, 32, 380, 12, '2 biscuits (12 g)'),
  food('namkeen', 'Namkeen mix', 'Snacks', 'v in', 520, 14, 50, 29, 4, 3, 900, 30, '1 handful (30 g)'),
  food('brownie', 'Chocolate brownie', 'Sweets', 'v', 460, 5, 52, 26, 2, 38, 220, 60, '1 piece (60 g)'),
  food('cookie', 'Chocolate chip cookie', 'Sweets', 'v', 480, 5, 60, 24, 2, 35, 300, 30, '1 cookie (30 g)'),
  food('doughnut', 'Glazed doughnut', 'Sweets', 'v', 420, 5, 51, 22, 1.5, 25, 350, 60, '1 doughnut (60 g)'),
  food('muffin', 'Blueberry muffin', 'Sweets', 'v', 380, 6, 52, 16, 2, 28, 330, 80, '1 muffin (80 g)'),
  food('cheesecake', 'Cheesecake', 'Sweets', 'v', 321, 5.5, 25.5, 22, 0.4, 21, 300, 100, '1 slice (100 g)'),
  food('custard', 'Custard, vanilla', 'Sweets', 'v', 120, 3, 19, 3.5, 0, 16, 80, 150, '1 bowl (150 g)'),

  // Drinks
  food('latte', 'Cafe latte', 'Drinks', 'v drink', 55, 3.2, 5.5, 2.2, 0, 5, 40, 300, '1 cup (300 ml)'),
  food('cappuccino', 'Cappuccino', 'Drinks', 'v drink', 45, 2.5, 4.5, 2, 0, 4.5, 35, 200, '1 cup (200 ml)'),
  food('smoothie', 'Fruit smoothie', 'Drinks', 'v drink', 70, 1.5, 15, 0.8, 1.2, 12, 20, 300, '1 glass (300 ml)'),
  food('protein-shake', 'Protein shake', 'Drinks', 'v drink', 60, 8, 4, 1.5, 0.5, 3, 80, 300, '1 glass (300 ml)'),
  food('iced-tea', 'Iced tea', 'Drinks', 'v vg drink', 34, 0, 8.5, 0, 0, 8, 10, 250, '1 glass (250 ml)'),
  food('kombucha', 'Kombucha', 'Drinks', 'v vg drink', 13, 0, 3, 0, 0, 2.5, 8, 250, '1 bottle (250 ml)'),
]
