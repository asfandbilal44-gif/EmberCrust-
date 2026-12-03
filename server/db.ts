import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  CustomerReview,
  MenuCategory,
  MenuItem,
  OrderLineItem,
  OrderRecord,
  OrderStatus,
  SizeOption,
} from '../src/types.ts';

const DEFAULT_DATA_DIR = path.resolve(process.cwd(), 'data');
let DATA_DIR = process.env.VERCEL ? '/tmp/embercrust-data' : DEFAULT_DATA_DIR;
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch {
  DATA_DIR = '/tmp/embercrust-data';
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

const DB_PATH = path.join(DATA_DIR, 'embercrust.db');
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS menu_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    base_price INTEGER NOT NULL,
    sizes_json TEXT NOT NULL,
    image_url TEXT,
    is_featured INTEGER NOT NULL DEFAULT 0,
    is_available INTEGER NOT NULL DEFAULT 1,
    prep_minutes INTEGER NOT NULL DEFAULT 18,
    calories INTEGER NOT NULL DEFAULT 620,
    spice_level TEXT NOT NULL DEFAULT 'Medium',
    tagline TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_code TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    delivery_address TEXT NOT NULL,
    delivery_zone TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    items_json TEXT NOT NULL,
    subtotal INTEGER NOT NULL,
    delivery_fee INTEGER NOT NULL,
    discount_amount INTEGER NOT NULL DEFAULT 0,
    promo_code TEXT,
    total INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'Confirmed',
    fulfillment_type TEXT NOT NULL DEFAULT 'Delivery',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS promo_codes (
    code TEXT PRIMARY KEY,
    discount_percent INTEGER NOT NULL,
    min_order INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    author_name TEXT NOT NULL,
    neighborhood TEXT NOT NULL,
    rating INTEGER NOT NULL,
    comment TEXT NOT NULL,
    verified_order_code TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_config (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    passcode_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    claimed_at TEXT NOT NULL
  );
`);

try {
  const cols = db.prepare('PRAGMA table_info(orders)').all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === 'fulfillment_type')) {
    db.exec("ALTER TABLE orders ADD COLUMN fulfillment_type TEXT NOT NULL DEFAULT 'Delivery'");
  }
} catch {
  // column already present
}

function seedDatabase(): void {
  const countRow = db.prepare('SELECT COUNT(*) as count FROM menu_items').get() as { count: number };
  if (countRow.count === 0) {
    const insertMenu = db.prepare(`
      INSERT INTO menu_items (
        slug, name, category, description, base_price, sizes_json, image_url,
        is_featured, is_available, prep_minutes, calories, spice_level, tagline
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedItems: Array<{
      slug: string;
      name: string;
      category: MenuCategory;
      description: string;
      basePrice: number;
      sizes: SizeOption[];
      imageUrl: string | null;
      isFeatured: number;
      prepMinutes: number;
      calories: number;
      spiceLevel: string;
      tagline: string;
    }> = [
      {
        slug: 'charred-tikka-artisan',
        name: 'Charred Chicken Tikka',
        category: 'pizza',
        description:
          '48-hour cold-fermented crust topped with smoky coal-seared chicken tikka, roasted red onions, capsicum, and fior di latte mozzarella.',
        basePrice: 690,
        sizes: [
          { label: 'Small 9"', price: 690 },
          { label: 'Medium 12"', price: 1290 },
          { label: 'Large 14"', price: 1690 },
          { label: 'Party 16"', price: 2150 },
        ],
        imageUrl: '/src/assets/images/pizza_smoked_tikka_1796291263224.jpg',
        isFeatured: 1,
        prepMinutes: 18,
        calories: 780,
        spiceLevel: 'Medium',
        tagline: 'House Favorite',
      },
      {
        slug: 'crown-stuffed-supreme',
        name: 'Crown Crust Supreme',
        category: 'pizza',
        description:
          'Cheese-filled golden crown rim loaded with grilled fajita chicken, cremini mushrooms, Kalamata olives, pickled jalapenos, and oregano.',
        basePrice: 850,
        sizes: [
          { label: 'Small 9"', price: 850 },
          { label: 'Medium 12"', price: 1490 },
          { label: 'Large 14"', price: 1950 },
          { label: 'Party 16"', price: 2490 },
        ],
        imageUrl: '/src/assets/images/pizza_crown_melt_1796291263303.jpg',
        isFeatured: 1,
        prepMinutes: 20,
        calories: 910,
        spiceLevel: 'Medium',
        tagline: 'Stuffed Rim',
      },
      {
        slug: 'double-crunch-brioche-burger',
        name: 'Ember Crunch Zinger',
        category: 'burgers',
        description:
          'Buttermilk-brined crispy chicken thigh fried to a shatteringly flaky crunch, sharp aged cheddar, shredded iceberg, and roasted garlic sauce in toasted brioche.',
        basePrice: 520,
        sizes: [
          { label: 'Single Fillet', price: 520 },
          { label: 'Double Crunch', price: 780 },
          { label: 'Combo + Fries & Drink', price: 820 },
        ],
        imageUrl: '/src/assets/images/burger_crispy_crunch_1796291263770.jpg',
        isFeatured: 1,
        prepMinutes: 12,
        calories: 690,
        spiceLevel: 'Hot',
        tagline: 'Crispy Classic',
      },
      {
        slug: 'charcoal-toum-shawarma',
        name: 'Charcoal Toum Wrap',
        category: 'wraps',
        description:
          'Flame-grilled spiced chicken carved off the spit, whipped Lebanese garlic toum, crunchy pickled turnips, and fresh herbs pressed in grilled saj bread.',
        basePrice: 390,
        sizes: [
          { label: 'Regular Wrap', price: 390 },
          { label: 'Jumbo Double', price: 590 },
          { label: 'Platter for Two', price: 1090 },
        ],
        imageUrl: '/src/assets/images/wrap_charcoal_shawarma_1796291263498.jpg',
        isFeatured: 1,
        prepMinutes: 10,
        calories: 540,
        spiceLevel: 'Mild',
        tagline: 'Saj Pressed',
      },
      {
        slug: 'crispy-bucket-feast-box',
        name: 'Ember Family Crunch Box',
        category: 'deals',
        description:
          '6 pieces of golden spiced fried chicken, loaded cheddar-dusted skin-on fries, smoky BBQ & chipotle mayo dips, plus a 1.5L chilled sparkling cola.',
        basePrice: 1890,
        sizes: [
          { label: 'Duo Box (4 Pc)', price: 1390 },
          { label: 'Family Box (6 Pc)', price: 1890 },
          { label: 'Squad Feast (10 Pc)', price: 2890 },
        ],
        imageUrl: '/src/assets/images/box_combo_feast_1796291264258.jpg',
        isFeatured: 1,
        prepMinutes: 16,
        calories: 1420,
        spiceLevel: 'Medium',
        tagline: 'Best Value',
      },
      {
        slug: 'fire-duo-pizza-burger-combo',
        name: 'Wood-Fired & Crunch Duo',
        category: 'deals',
        description:
          '1 Medium 12" Charred Chicken Tikka Pizza paired with 1 Ember Crunch Zinger Burger, seasoned fries, and two house dipping pots.',
        basePrice: 1750,
        sizes: [
          { label: 'Standard Duo', price: 1750 },
          { label: 'Large Upgrade (14" Pizza)', price: 2150 },
        ],
        imageUrl: '/src/assets/images/hero_ember_feast_1796291263709.jpg',
        isFeatured: 1,
        prepMinutes: 20,
        calories: 1580,
        spiceLevel: 'Medium',
        tagline: 'Chef Pairing',
      },
      {
        slug: 'smoky-peri-paratha-roll',
        name: 'Smoky Peri Paratha Roll',
        category: 'wraps',
        description:
          'Flaky golden griddled paratha stuffed with charcoal peri chicken, charred onions, mint chutney, and creamy garlic drizzle.',
        basePrice: 360,
        sizes: [
          { label: 'Single Roll', price: 360 },
          { label: 'Twin Pack (2 Rolls)', price: 680 },
        ],
        imageUrl: '/src/assets/images/roll_peri_paratha_1796292200520.jpg',
        isFeatured: 0,
        prepMinutes: 10,
        calories: 510,
        spiceLevel: 'Hot',
        tagline: 'Street Craft',
      },
      {
        slug: 'char-grilled-alfredo-pasta',
        name: 'Char-Grilled Alfredo Pasta',
        category: 'pasta',
        description:
          'Silky fettuccine tossed in slow-simmered roasted garlic parmesan cream sauce, crowned with char-grilled herb chicken and cracked pepper.',
        basePrice: 790,
        sizes: [
          { label: 'Regular Bowl', price: 790 },
          { label: 'Oven-Baked Cheese', price: 960 },
        ],
        imageUrl: '/src/assets/images/pasta_creamy_alfredo_1796292203046.jpg',
        isFeatured: 1,
        prepMinutes: 16,
        calories: 760,
        spiceLevel: 'Mild',
        tagline: 'Creamy Classic',
      },
      {
        slug: 'loaded-cheddar-jalapeno-fries',
        name: 'Loaded Cheddar Fries',
        category: 'sides',
        description:
          'Twice-cooked crispy potato fries drenched in warm aged cheddar cheese sauce, smoky paprika dust, pickled jalapenos, and crispy chicken bits.',
        basePrice: 440,
        sizes: [
          { label: 'Regular Bowl', price: 440 },
          { label: 'Sharing Tray', price: 690 },
        ],
        imageUrl: '/src/assets/images/fries_loaded_cheddar_1796292200873.jpg',
        isFeatured: 0,
        prepMinutes: 8,
        calories: 590,
        spiceLevel: 'Medium',
        tagline: 'Golden Crisp',
      },
      {
        slug: 'honey-sriracha-wings',
        name: 'Fire-Glazed Wings (8 Pc)',
        category: 'sides',
        description:
          'Double-dredged crispy chicken wings tossed in wildflower honey, fermented chili glaze, and toasted sesame seeds with cool ranch dip.',
        basePrice: 650,
        sizes: [
          { label: '8 Pieces', price: 650 },
          { label: '16 Pieces', price: 1190 },
        ],
        imageUrl: '/src/assets/images/wings_honey_sriracha_1796292202103.jpg',
        isFeatured: 0,
        prepMinutes: 14,
        calories: 640,
        spiceLevel: 'Hot',
        tagline: 'Sticky & Crisp',
      },
      {
        slug: 'mint-citrus-cooler',
        name: 'Sparkling Mint Lime Cooler',
        category: 'drinks',
        description:
          'Freshly muddled garden mint, pressed Pakistani lime juice, crushed ice, and chilled soda water — zero artificial syrups.',
        basePrice: 220,
        sizes: [
          { label: '350ml Tall Glass', price: 220 },
          { label: '1L Carafe', price: 540 },
        ],
        imageUrl: '/src/assets/images/drink_mint_cooler_1796292203060.jpg',
        isFeatured: 0,
        prepMinutes: 4,
        calories: 95,
        spiceLevel: 'Mild',
        tagline: 'Fresh Pressed',
      },
      {
        slug: 'chilled-craft-cola',
        name: 'Chilled Sparkling Cola',
        category: 'drinks',
        description:
          'Ice-cold fountain cola served with fresh orange wheel and crushed ice to cut through rich wood-fired cheese and crispy spice.',
        basePrice: 160,
        sizes: [
          { label: '350ml Can', price: 160 },
          { label: '1.5L Family Bottle', price: 320 },
        ],
        imageUrl: '/src/assets/images/drink_sparkling_cola_1796292203486.jpg',
        isFeatured: 0,
        prepMinutes: 2,
        calories: 140,
        spiceLevel: 'Mild',
        tagline: 'Ice Cold',
      },
    ];

    for (const item of seedItems) {
      insertMenu.run(
        item.slug,
        item.name,
        item.category,
        item.description,
        item.basePrice,
        JSON.stringify(item.sizes),
        item.imageUrl,
        item.isFeatured,
        1,
        item.prepMinutes,
        item.calories,
        item.spiceLevel,
        item.tagline
      );
    }
  }

  // Ensure existing databases receive updated photography for every seeded dish & pasta item
  const imageBackfills: Array<[string, string]> = [
    ['smoky-peri-paratha-roll', '/src/assets/images/roll_peri_paratha_1796292200520.jpg'],
    ['loaded-cheddar-jalapeno-fries', '/src/assets/images/fries_loaded_cheddar_1796292200873.jpg'],
    ['honey-sriracha-wings', '/src/assets/images/wings_honey_sriracha_1796292202103.jpg'],
    ['mint-citrus-cooler', '/src/assets/images/drink_mint_cooler_1796292203060.jpg'],
    ['chilled-craft-cola', '/src/assets/images/drink_sparkling_cola_1796292203486.jpg'],
    ['char-grilled-alfredo-pasta', '/src/assets/images/pasta_creamy_alfredo_1796292203046.jpg'],
  ];
  const updateImgStmt = db.prepare(
    "UPDATE menu_items SET image_url = ? WHERE slug = ? AND (image_url IS NULL OR image_url = '')"
  );
  for (const [slug, url] of imageBackfills) {
    updateImgStmt.run(url, slug);
  }

  const expandedCatalog: Array<{
    slug: string;
    name: string;
    category: MenuCategory;
    description: string;
    basePrice: number;
    sizes: SizeOption[];
    imageUrl: string;
    isFeatured: number;
    prepMinutes: number;
    calories: number;
    spiceLevel: string;
    tagline: string;
  }> = [
    {
      slug: 'char-grilled-alfredo-pasta',
      name: 'Char-Grilled Alfredo Pasta',
      category: 'pasta',
      description:
        'Silky fettuccine tossed in slow-simmered roasted garlic parmesan cream sauce, crowned with char-grilled herb chicken and cracked pepper.',
      basePrice: 790,
      sizes: [
        { label: 'Regular Bowl', price: 790 },
        { label: 'Oven-Baked Cheese', price: 960 },
      ],
      imageUrl: '/src/assets/images/pasta_creamy_alfredo_1796292203046.jpg',
      isFeatured: 1,
      prepMinutes: 16,
      calories: 760,
      spiceLevel: 'Mild',
      tagline: 'Creamy Classic',
    },
    {
      slug: 'smoky-double-beef-smash',
      name: 'Double Beef Smash Burger',
      category: 'burgers',
      description:
        'Two lacy-edged flame-seared beef patties stacked with melted cheddar and Swiss, caramelized onions, dill pickles, and smoky burger sauce.',
      basePrice: 740,
      sizes: [
        { label: 'Double Smash', price: 740 },
        { label: 'Triple Smash', price: 980 },
        { label: 'Combo + Fries & Drink', price: 990 },
      ],
      imageUrl: '/src/assets/images/burger_smoky_beef_1796293084446.jpg',
      isFeatured: 1,
      prepMinutes: 14,
      calories: 820,
      spiceLevel: 'Medium',
      tagline: 'Flame Seared',
    },
    {
      slug: 'spicy-chicken-penne-arrabbiata',
      name: 'Spicy Penne Arrabbiata',
      category: 'pasta',
      description:
        'Al dente penne coated in roasted tomato chili-garlic sauce with char-grilled chicken strips, melted mozzarella pulls, and fresh basil.',
      basePrice: 760,
      sizes: [
        { label: 'Regular Bowl', price: 760 },
        { label: 'Extra Mozzarella Bake', price: 940 },
      ],
      imageUrl: '/src/assets/images/pasta_spicy_penne_1796293084682.jpg',
      isFeatured: 1,
      prepMinutes: 15,
      calories: 710,
      spiceLevel: 'Hot',
      tagline: 'Roasted Tomato',
    },
    {
      slug: 'peri-garlic-crispy-fries',
      name: 'Peri-Garlic Loaded Fries',
      category: 'sides',
      description:
        'Skin-on golden fries tossed in smoky peri spice, warm cheddar drizzle, crispy chicken popcorn bites, and fresh jalapeno slices.',
      basePrice: 380,
      sizes: [
        { label: 'Regular Bowl', price: 380 },
        { label: 'Large Sharing Box', price: 620 },
      ],
      imageUrl: '/src/assets/images/fries_loaded_cheddar_1796292200873.jpg',
      isFeatured: 0,
      prepMinutes: 8,
      calories: 540,
      spiceLevel: 'Hot',
      tagline: 'Peri Dust',
    },
    {
      slug: 'belgian-chocolate-oreo-shake',
      name: 'Belgian Chocolate Oreo Shake',
      category: 'shakes',
      description:
        'Velvety dark chocolate gelato spun thick with crushed chocolate sandwich cookies, topped with whipped cream and ganache drizzle.',
      basePrice: 480,
      sizes: [
        { label: 'Regular 350ml', price: 480 },
        { label: 'Jumbo 500ml', price: 640 },
      ],
      imageUrl: '/src/assets/images/shake_belgian_oreo_1796293085674.jpg',
      isFeatured: 1,
      prepMinutes: 5,
      calories: 490,
      spiceLevel: 'Mild',
      tagline: 'Thick Spun',
    },
    {
      slug: 'strawberry-cheesecake-shake',
      name: 'Strawberry Crumble Shake',
      category: 'shakes',
      description:
        'Fresh ripe strawberries blended with rich vanilla bean cream, crowned with whipped cream, biscuit crumble, and berry slices.',
      basePrice: 490,
      sizes: [
        { label: 'Regular 350ml', price: 490 },
        { label: 'Jumbo 500ml', price: 650 },
      ],
      imageUrl: '/src/assets/images/shake_strawberry_cream_1796293087645.jpg',
      isFeatured: 0,
      prepMinutes: 5,
      calories: 460,
      spiceLevel: 'Mild',
      tagline: 'Fresh Berry',
    },
    {
      slug: 'salted-caramel-gelato-sundae',
      name: 'Belgian & Caramel Sundae',
      category: 'icecream',
      description:
        'Double scoop of Belgian dark chocolate and Madagascar vanilla bean gelato finished with warm salted caramel, roasted almonds, and wafer roll.',
      basePrice: 420,
      sizes: [
        { label: 'Double Scoop Bowl', price: 420 },
        { label: 'Triple Feast Tub', price: 650 },
      ],
      imageUrl: '/src/assets/images/icecream_caramel_sundae_1796293085919.jpg',
      isFeatured: 1,
      prepMinutes: 4,
      calories: 390,
      spiceLevel: 'Mild',
      tagline: 'Chilled Gelato',
    },
    {
      slug: 'warm-molten-chocolate-lava-cake',
      name: 'Warm Molten Lava Cake',
      category: 'cakes',
      description:
        'Oven-baked dark cocoa sponge with a warm flowing chocolate ganache center, served alongside a cold scoop of Madagascar vanilla gelato.',
      basePrice: 520,
      sizes: [
        { label: 'With Vanilla Scoop', price: 520 },
        { label: 'Duo Share Pack (2)', price: 960 },
      ],
      imageUrl: '/src/assets/images/cake_molten_lava_1796293087623.jpg',
      isFeatured: 1,
      prepMinutes: 10,
      calories: 560,
      spiceLevel: 'Mild',
      tagline: 'Baked Fresh',
    },
    {
      slug: 'signature-crunch-bucket',
      name: 'Ember 9-Pc Crunch Bucket',
      category: 'deals',
      description:
        'Nine pieces of buttermilk-brined crispy fried chicken served with creamy coleslaw, three warm glazed dinner rolls, and garlic & smoky BBQ dips.',
      basePrice: 2190,
      sizes: [
        { label: '9-Pc Bucket + Sides', price: 2190 },
        { label: '12-Pc Mega Bucket', price: 2790 },
      ],
      imageUrl: '/src/assets/images/bucket_kfc_crunch_1796293661899.jpg',
      isFeatured: 1,
      prepMinutes: 18,
      calories: 1840,
      spiceLevel: 'Medium',
      tagline: 'Bucket Feast',
    },
    {
      slug: 'nashville-hot-honey-burger',
      name: 'Nashville Hot Honey Burger',
      category: 'burgers',
      description:
        'Extra-crunchy fried chicken thigh glazed in spiced wildflower hot honey, topped with crisp dill pickles, pepper jack cheese, and cool cabbage slaw.',
      basePrice: 620,
      sizes: [
        { label: 'Single Fillet', price: 620 },
        { label: 'Double Hot Crunch', price: 890 },
        { label: 'Meal + Fries & Drink', price: 880 },
      ],
      imageUrl: '/src/assets/images/burger_nashville_hot_1796293661959.jpg',
      isFeatured: 1,
      prepMinutes: 13,
      calories: 740,
      spiceLevel: 'Hot',
      tagline: 'Hot Honey',
    },
    {
      slug: 'sicilian-fajita-jalapeno-pizza',
      name: 'Wood-Fired Fajita Jalapeno',
      category: 'pizza',
      description:
        'Blistered stone-baked crust layered with char-grilled fajita chicken strips, sweet bell peppers, caramelized onions, fiery jalapenos, and mozzarella.',
      basePrice: 720,
      sizes: [
        { label: 'Small 9"', price: 720 },
        { label: 'Medium 12"', price: 1320 },
        { label: 'Large 14"', price: 1740 },
        { label: 'Party 16"', price: 2220 },
      ],
      imageUrl: '/src/assets/images/pizza_fajita_jalapeno_1796293662756.jpg',
      isFeatured: 0,
      prepMinutes: 18,
      calories: 810,
      spiceLevel: 'Hot',
      tagline: 'Wood Fired',
    },
    {
      slug: 'biscoff-caramel-cheesecake',
      name: 'Lotus Caramel Cheesecake',
      category: 'cakes',
      description:
        'Velvety baked spiced-cookie cheesecake on a toasted biscuit crust, finished with warm melted caramel cookie butter drip and whipped cream.',
      basePrice: 590,
      sizes: [
        { label: 'Single Tall Slice', price: 590 },
        { label: 'Duo Dessert Box (2)', price: 1120 },
      ],
      imageUrl: '/src/assets/images/cake_biscoff_cheesecake_1796293662748.jpg',
      isFeatured: 1,
      prepMinutes: 4,
      calories: 520,
      spiceLevel: 'Mild',
      tagline: 'Bakery Craft',
    },
    {
      slug: 'pistachio-mango-waffle-gelato',
      name: 'Trio Gelato Waffle Bowl',
      category: 'icecream',
      description:
        'Three artisan scoops of roasted pistachio, Alphonso mango sorbet, and Belgian dark chocolate served inside a crisp hand-rolled waffle bowl.',
      basePrice: 480,
      sizes: [
        { label: '3-Scoop Waffle Bowl', price: 480 },
        { label: 'Family 500ml Tub', price: 890 },
      ],
      imageUrl: '/src/assets/images/icecream_pistachio_mango_1796293664406.jpg',
      isFeatured: 0,
      prepMinutes: 4,
      calories: 410,
      spiceLevel: 'Mild',
      tagline: 'Waffle Bowl',
    },
  ];

  const insertExpandedStmt = db.prepare(`
    INSERT OR IGNORE INTO menu_items (
      slug, name, category, description, base_price, sizes_json, image_url,
      is_featured, is_available, prep_minutes, calories, spice_level, tagline
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
  `);

  for (const item of expandedCatalog) {
    insertExpandedStmt.run(
      item.slug,
      item.name,
      item.category,
      item.description,
      item.basePrice,
      JSON.stringify(item.sizes),
      item.imageUrl,
      item.isFeatured,
      item.prepMinutes,
      item.calories,
      item.spiceLevel,
      item.tagline
    );
  }

  db.prepare(
    `UPDATE menu_items
     SET name = 'Garlic Parmesan Herb Fries',
         image_url = '/src/assets/images/fries_truffle_parmesan_1796293662431.jpg',
         tagline = 'Garlic Aioli'
     WHERE slug = 'peri-garlic-crispy-fries'`
  ).run();

  const promoCount = db.prepare('SELECT COUNT(*) as count FROM promo_codes').get() as { count: number };
  if (promoCount.count === 0) {
    const insertPromo = db.prepare(
      'INSERT INTO promo_codes (code, discount_percent, min_order, active) VALUES (?, ?, ?, ?)'
    );
    insertPromo.run('EMBER15', 15, 1000, 1);
    insertPromo.run('CRUNCH10', 10, 500, 1);
  }

  const reviewCount = db.prepare('SELECT COUNT(*) as count FROM reviews').get() as { count: number };
  if (reviewCount.count === 0) {
    const insertReview = db.prepare(`
      INSERT INTO reviews (author_name, neighborhood, rating, comment, verified_order_code, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertReview.run(
      'Hamza Qureshi',
      'Bahria Town Phase 7',
      5,
      'Switched from big chains to EmberCrust last month — the 48-hour dough crust actually stays crisp until delivery and the live oven tracker is spot on.',
      'EC-1041',
      new Date(Date.now() - 86400000 * 5).toISOString()
    );
    insertReview.run(
      'Ayesha Siddiqui',
      'Chaklala Scheme III',
      5,
      'The Ember Crunch Zinger has genuine flaky crunch without feeling greasy, and the garlic toum wrap arrived steaming hot in 24 minutes.',
      'EC-1042',
      new Date(Date.now() - 86400000 * 2).toISOString()
    );
    insertReview.run(
      'Zainab Tariq',
      'F-7 Markaz, Islamabad',
      5,
      'Ordered the Family Crunch Box for eight friends — promo code EMBER15 worked seamlessly and the honey sriracha wings stole the show.',
      null,
      new Date(Date.now() - 86400000).toISOString()
    );
  }

  const orderCount = db.prepare('SELECT COUNT(*) as count FROM orders').get() as { count: number };
  if (orderCount.count === 0) {
    const insertOrder = db.prepare(`
      INSERT INTO orders (
        order_code, customer_name, customer_phone, delivery_address, delivery_zone,
        payment_method, notes, items_json, subtotal, delivery_fee, discount_amount,
        promo_code, total, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const now = Date.now();
    const sample1Items: OrderLineItem[] = [
      {
        menuItemId: 1,
        name: 'Charred Chicken Tikka',
        selectedSize: 'Large 14"',
        spiceChoice: 'Medium',
        extraCheese: true,
        unitPrice: 1840,
        quantity: 1,
      },
      {
        menuItemId: 10,
        name: 'Sparkling Mint Lime Cooler',
        selectedSize: '350ml Tall Glass',
        spiceChoice: 'Mild',
        extraCheese: false,
        unitPrice: 220,
        quantity: 2,
      },
    ];
    insertOrder.run(
      'EC-1041',
      'Hamza Qureshi',
      '0301-5550148',
      'House 14, Street 6, Bahria Town Phase 7',
      'Bahria Town / DHA',
      'COD',
      'Extra oregano packets please',
      JSON.stringify(sample1Items),
      2280,
      0,
      342,
      'EMBER15',
      1938,
      'Delivered',
      new Date(now - 3600000 * 4).toISOString(),
      new Date(now - 3600000 * 3).toISOString()
    );

    const sample2Items: OrderLineItem[] = [
      {
        menuItemId: 3,
        name: 'Ember Crunch Zinger',
        selectedSize: 'Double Crunch',
        spiceChoice: 'Hot',
        extraCheese: true,
        unitPrice: 930,
        quantity: 2,
      },
      {
        menuItemId: 8,
        name: 'Loaded Cheddar Fries',
        selectedSize: 'Regular Bowl',
        spiceChoice: 'Medium',
        extraCheese: false,
        unitPrice: 440,
        quantity: 1,
      },
    ];
    insertOrder.run(
      'EC-1042',
      'Ayesha Siddiqui',
      '0333-5550182',
      'Apartment 3B, Boulevard Heights, Chaklala Scheme III',
      'Chaklala / Saddar',
      'Online Transfer',
      'Ring doorbell once',
      JSON.stringify(sample2Items),
      2300,
      0,
      0,
      null,
      2300,
      'In the Oven',
      new Date(now - 60000 * 14).toISOString(),
      new Date(now - 60000 * 4).toISOString()
    );

    const sample3Items: OrderLineItem[] = [
      {
        menuItemId: 5,
        name: 'Ember Family Crunch Box',
        selectedSize: 'Family Box (6 Pc)',
        spiceChoice: 'Medium',
        extraCheese: false,
        unitPrice: 1890,
        quantity: 1,
      },
    ];
    insertOrder.run(
      'EC-1043',
      'Saad Mansoor',
      '0321-5550119',
      'Plot 22, Street 11, Gulberg Greens',
      'Islamabad Sectors',
      'COD',
      '',
      JSON.stringify(sample3Items),
      1890,
      0,
      0,
      null,
      1890,
      'Out for Delivery',
      new Date(now - 60000 * 24).toISOString(),
      new Date(now - 60000 * 2).toISOString()
    );
  }
}

seedDatabase();

interface RawMenuRow {
  id: number;
  slug: string;
  name: string;
  category: string;
  description: string;
  base_price: number;
  sizes_json: string;
  image_url: string | null;
  is_featured: number;
  is_available: number;
  prep_minutes: number;
  calories: number;
  spice_level: string;
  tagline: string;
}

export function mapMenuRow(row: RawMenuRow): MenuItem {
  let parsedSizes: SizeOption[] = [];
  try {
    parsedSizes = JSON.parse(row.sizes_json) as SizeOption[];
  } catch {
    parsedSizes = [{ label: 'Standard', price: row.base_price }];
  }
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category as MenuCategory,
    description: row.description,
    basePrice: row.base_price,
    sizes: parsedSizes,
    imageUrl: row.image_url,
    isFeatured: row.is_featured === 1,
    isAvailable: row.is_available === 1,
    prepMinutes: row.prep_minutes,
    calories: row.calories,
    spiceLevel: (row.spice_level as MenuItem['spiceLevel']) || 'Medium',
    tagline: row.tagline || undefined,
  };
}

interface RawOrderRow {
  id: number;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  delivery_zone: string;
  fulfillment_type?: string;
  payment_method: string;
  notes: string;
  items_json: string;
  subtotal: number;
  delivery_fee: number;
  discount_amount: number;
  promo_code: string | null;
  total: number;
  status: string;
  created_at: string;
  updated_at: string;
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\s+/g, '');
  if (digits.length <= 4) return '****';
  return `${digits.slice(0, 3)}****${digits.slice(-4)}`;
}

export function mapOrderRow(row: RawOrderRow, includeFullPhone = false): OrderRecord {
  let items: OrderLineItem[] = [];
  try {
    items = JSON.parse(row.items_json) as OrderLineItem[];
  } catch {
    items = [];
  }
  return {
    id: row.id,
    orderCode: row.order_code,
    customerName: row.customer_name,
    customerPhone: includeFullPhone ? row.customer_phone : undefined,
    customerPhoneMasked: maskPhone(row.customer_phone),
    deliveryAddress: includeFullPhone ? row.delivery_address : row.delivery_zone,
    deliveryZone: row.delivery_zone,
    fulfillmentType: row.fulfillment_type === 'Self-Pickup' ? 'Self-Pickup' : 'Delivery',
    paymentMethod: row.payment_method as OrderRecord['paymentMethod'],
    notes: row.notes,
    items,
    subtotal: row.subtotal,
    deliveryFee: row.delivery_fee,
    discountAmount: row.discount_amount,
    promoCode: row.promo_code,
    total: row.total,
    status: row.status as OrderStatus,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listMenuItems(category?: string, search?: string, includeUnavailable = false): MenuItem[] {
  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (!includeUnavailable) {
    conditions.push('is_available = 1');
  }
  if (category && category !== 'all') {
    conditions.push('category = ?');
    params.push(category);
  }
  if (search && search.trim().length > 0) {
    conditions.push('(LOWER(name) LIKE ? OR LOWER(description) LIKE ? OR LOWER(category) LIKE ?)');
    const q = `%${search.trim().toLowerCase()}%`;
    params.push(q, q, q);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const stmt = db.prepare(`SELECT * FROM menu_items ${whereClause} ORDER BY is_featured DESC, id ASC`);
  const rows = stmt.all(...params) as unknown as RawMenuRow[];
  return rows.map(mapMenuRow);
}

export function listReviews(): CustomerReview[] {
  const rows = db
    .prepare('SELECT * FROM reviews ORDER BY id DESC LIMIT 12')
    .all() as unknown as Array<{
      id: number;
      author_name: string;
      neighborhood: string;
      rating: number;
      comment: string;
      verified_order_code: string | null;
      created_at: string;
    }>;

  return rows.map((r) => ({
    id: r.id,
    authorName: r.author_name,
    neighborhood: r.neighborhood,
    rating: r.rating,
    comment: r.comment,
    verifiedOrderCode: r.verified_order_code,
    createdAt: r.created_at,
  }));
}
