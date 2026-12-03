import crypto from 'node:crypto';
import express from 'express';
import { db, listMenuItems, listReviews, mapMenuRow, mapOrderRow } from './db.ts';
import type { MenuCategory, OrderLineItem, OrderStatus, SizeOption } from '../src/types.ts';

const EXTRA_CHEESE_PRICE = 150;
const MEAL_UPGRADE_PRICE = 260;
const FREE_DELIVERY_THRESHOLD = 1500;
const STANDARD_DELIVERY_FEE = 150;

const VALID_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Preparing',
  'In the Oven',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const VALID_CATEGORIES: MenuCategory[] = [
  'pizza',
  'burgers',
  'wraps',
  'pasta',
  'sides',
  'deals',
  'drinks',
  'shakes',
  'icecream',
  'cakes',
];

const CATEGORY_FALLBACK_IMAGES: Record<MenuCategory, string> = {
  pizza: '/src/assets/images/pizza_smoked_tikka_1796291263224.jpg',
  burgers: '/src/assets/images/burger_crispy_crunch_1796291263770.jpg',
  wraps: '/src/assets/images/wrap_charcoal_shawarma_1796291263498.jpg',
  pasta: '/src/assets/images/pasta_creamy_alfredo_1796292203046.jpg',
  sides: '/src/assets/images/fries_loaded_cheddar_1796292200873.jpg',
  deals: '/src/assets/images/box_combo_feast_1796291264258.jpg',
  drinks: '/src/assets/images/drink_mint_cooler_1796292203060.jpg',
  shakes: '/src/assets/images/shake_belgian_oreo_1796293085674.jpg',
  icecream: '/src/assets/images/icecream_caramel_sundae_1796293085919.jpg',
  cakes: '/src/assets/images/cake_molten_lava_1796293087623.jpg',
};

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function issueAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'kitchen_admin',
      exp: Date.now() + 24 * 60 * 60 * 1000,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!safeEqual(sig, expectedSig)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'kitchen_admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  next();
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function getStoredAdminConfig(): { passcode_hash: string; salt: string } | undefined {
  return db.prepare('SELECT passcode_hash, salt FROM admin_config WHERE id = 1').get() as
    | { passcode_hash: string; salt: string }
    | undefined;
}

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'EmberCrust Kitchen API' });
  });

  app.get('/api/menu', (req, res) => {
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const search = typeof req.query.q === 'string' ? req.query.q : undefined;
    const items = listMenuItems(category, search, false);
    res.json({ items });
  });

  app.post('/api/promo/validate', (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    const subtotal = Number(req.body?.subtotal || 0);
    if (!code) {
      res.status(400).json({ error: 'Enter a promo code.' });
      return;
    }
    const promo = db
      .prepare('SELECT code, discount_percent, min_order, active FROM promo_codes WHERE code = ?')
      .get(code) as
      | { code: string; discount_percent: number; min_order: number; active: number }
      | undefined;

    if (!promo || promo.active !== 1) {
      res.status(404).json({ error: 'Promo code is invalid or expired.' });
      return;
    }
    if (subtotal < promo.min_order) {
      res.status(400).json({
        error: `Minimum order of Rs. ${promo.min_order.toLocaleString()} required for ${promo.code}.`,
      });
      return;
    }
    const discountAmount = Math.round((subtotal * promo.discount_percent) / 100);
    res.json({
      code: promo.code,
      discountPercent: promo.discount_percent,
      discountAmount,
    });
  });

  app.post('/api/orders', (req, res) => {
    const body = req.body as {
      customerName?: unknown;
      customerPhone?: unknown;
      deliveryAddress?: unknown;
      deliveryZone?: unknown;
      fulfillmentType?: unknown;
      paymentMethod?: unknown;
      notes?: unknown;
      promoCode?: unknown;
      items?: unknown;
    };

    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';
    const fulfillmentType =
      body.fulfillmentType === 'Self-Pickup' ? 'Self-Pickup' : 'Delivery';
    const rawAddress =
      typeof body.deliveryAddress === 'string' ? body.deliveryAddress.trim() : '';
    const deliveryAddress =
      fulfillmentType === 'Self-Pickup' && rawAddress.length < 6
        ? 'Self-Pickup at EmberCrust Phase 7 Counter'
        : rawAddress;
    const deliveryZone = typeof body.deliveryZone === 'string' ? body.deliveryZone.trim() : '';
    const paymentMethod =
      body.paymentMethod === 'COD' ||
      body.paymentMethod === 'Online Transfer' ||
      body.paymentMethod === 'WhatsApp Confirm'
        ? body.paymentMethod
        : 'COD';
    const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 300) : '';
    const promoCodeInput =
      typeof body.promoCode === 'string' && body.promoCode.trim().length > 0
        ? body.promoCode.trim().toUpperCase()
        : null;

    if (customerName.length < 2 || customerName.length > 80) {
      res.status(400).json({ error: 'Please provide your full name (2–80 characters).' });
      return;
    }
    if (!/^[0-9+\-\s]{7,20}$/.test(customerPhone)) {
      res.status(400).json({ error: 'Please enter a valid contact phone number.' });
      return;
    }
    if (
      fulfillmentType === 'Delivery' &&
      (deliveryAddress.length < 6 || deliveryAddress.length > 250)
    ) {
      res.status(400).json({ error: 'Please enter your complete street/house delivery address.' });
      return;
    }
    if (!deliveryZone) {
      res.status(400).json({ error: 'Please select a delivery zone.' });
      return;
    }
    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 30) {
      res.status(400).json({ error: 'Your order bag cannot be empty.' });
      return;
    }

    const verifiedItems: OrderLineItem[] = [];
    let subtotal = 0;

    const getItemStmt = db.prepare('SELECT * FROM menu_items WHERE id = ? AND is_available = 1');

    for (const rawEntry of body.items) {
      const entry = rawEntry as {
        menuItemId?: unknown;
        selectedSize?: unknown;
        spiceChoice?: unknown;
        extraCheese?: unknown;
        mealUpgrade?: unknown;
        quantity?: unknown;
      };
      const itemId = Number(entry.menuItemId);
      const quantity = Number(entry.quantity);
      if (!Number.isInteger(itemId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        res.status(400).json({ error: 'Invalid item quantity in order.' });
        return;
      }

      const row = getItemStmt.get(itemId) as unknown as Parameters<typeof mapMenuRow>[0] | undefined;
      if (!row) {
        res.status(400).json({ error: 'One or more selected menu items are currently unavailable.' });
        return;
      }
      const item = mapMenuRow(row);
      const sizeLabel = typeof entry.selectedSize === 'string' ? entry.selectedSize : '';
      const matchedSize =
        item.sizes.find((s) => s.label === sizeLabel) ||
        item.sizes[0] || { label: 'Standard', price: item.basePrice };

      const extraCheese = Boolean(entry.extraCheese);
      const mealUpgrade = Boolean(entry.mealUpgrade);
      const spiceChoice =
        entry.spiceChoice === 'Mild' ||
        entry.spiceChoice === 'Medium' ||
        entry.spiceChoice === 'Hot'
          ? entry.spiceChoice
          : item.spiceLevel;

      const unitPrice =
        matchedSize.price +
        (extraCheese ? EXTRA_CHEESE_PRICE : 0) +
        (mealUpgrade ? MEAL_UPGRADE_PRICE : 0);
      subtotal += unitPrice * quantity;

      verifiedItems.push({
        menuItemId: item.id,
        name: item.name,
        selectedSize: matchedSize.label,
        spiceChoice,
        extraCheese,
        mealUpgrade,
        unitPrice,
        quantity,
      });
    }

    let discountAmount = 0;
    let appliedPromo: string | null = null;
    if (promoCodeInput) {
      const promo = db
        .prepare('SELECT code, discount_percent, min_order, active FROM promo_codes WHERE code = ?')
        .get(promoCodeInput) as
        | { code: string; discount_percent: number; min_order: number; active: number }
        | undefined;
      if (promo && promo.active === 1 && subtotal >= promo.min_order) {
        discountAmount = Math.round((subtotal * promo.discount_percent) / 100);
        appliedPromo = promo.code;
      }
    }

    const deliveryFee =
      fulfillmentType === 'Self-Pickup' || subtotal >= FREE_DELIVERY_THRESHOLD
        ? 0
        : STANDARD_DELIVERY_FEE;
    const total = Math.max(0, subtotal - discountAmount + deliveryFee);

    const maxRow = db.prepare('SELECT MAX(id) as maxId FROM orders').get() as { maxId: number | null };
    const nextNum = 1041 + (maxRow.maxId || 0);
    const orderCode = `EC-${nextNum}`;
    const now = new Date().toISOString();

    const insertResult = db
      .prepare(
        `INSERT INTO orders (
          order_code, customer_name, customer_phone, delivery_address, delivery_zone,
          fulfillment_type, payment_method, notes, items_json, subtotal, delivery_fee, discount_amount,
          promo_code, total, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed', ?, ?)`
      )
      .run(
        orderCode,
        customerName,
        customerPhone,
        deliveryAddress,
        deliveryZone,
        fulfillmentType,
        paymentMethod,
        notes,
        JSON.stringify(verifiedItems),
        subtotal,
        deliveryFee,
        discountAmount,
        appliedPromo,
        total,
        now,
        now
      );

    const createdRow = db
      .prepare('SELECT * FROM orders WHERE id = ?')
      .get(insertResult.lastInsertRowid) as unknown as Parameters<typeof mapOrderRow>[0];

    res.status(201).json({ order: mapOrderRow(createdRow, true) });
  });

  app.get('/api/orders/track/:code', (req, res) => {
    const code = (req.params.code || '').trim().toUpperCase();
    if (!/^EC-[0-9]{3,8}$/.test(code)) {
      res.status(400).json({ error: 'Enter a valid order code like EC-1042.' });
      return;
    }
    const row = db
      .prepare('SELECT * FROM orders WHERE UPPER(order_code) = ?')
      .get(code) as unknown as Parameters<typeof mapOrderRow>[0] | undefined;
    if (!row) {
      res.status(404).json({ error: `No order found with code ${code}.` });
      return;
    }
    res.json({ order: mapOrderRow(row, false) });
  });

  app.get('/api/reviews', (_req, res) => {
    res.json({ reviews: listReviews() });
  });

  app.post('/api/reviews', (req, res) => {
    const authorName =
      typeof req.body?.authorName === 'string' ? req.body.authorName.trim() : '';
    const neighborhood =
      typeof req.body?.neighborhood === 'string' ? req.body.neighborhood.trim() : '';
    const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
    const rating = Number(req.body?.rating);
    const orderCode =
      typeof req.body?.orderCode === 'string' && req.body.orderCode.trim().length > 0
        ? req.body.orderCode.trim().toUpperCase()
        : null;

    if (authorName.length < 2 || authorName.length > 60) {
      res.status(400).json({ error: 'Please enter your name (2–60 characters).' });
      return;
    }
    if (neighborhood.length < 2 || neighborhood.length > 60) {
      res.status(400).json({ error: 'Please enter your neighborhood or city.' });
      return;
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
      return;
    }
    if (comment.length < 8 || comment.length > 350) {
      res.status(400).json({ error: 'Review comment must be 8–350 characters.' });
      return;
    }

    let verifiedCode: string | null = null;
    if (orderCode) {
      const existingOrder = db
        .prepare('SELECT order_code FROM orders WHERE UPPER(order_code) = ?')
        .get(orderCode) as { order_code: string } | undefined;
      if (existingOrder) {
        verifiedCode = existingOrder.order_code;
      }
    }

    const now = new Date().toISOString();
    const result = db
      .prepare(
        `INSERT INTO reviews (author_name, neighborhood, rating, comment, verified_order_code, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(authorName, neighborhood, rating, comment, verifiedCode, now);

    res.status(201).json({
      review: {
        id: Number(result.lastInsertRowid),
        authorName,
        neighborhood,
        rating,
        comment,
        verifiedOrderCode: verifiedCode,
        createdAt: now,
      },
    });
  });

  // Admin auth status & first-run setup
  app.get('/api/admin/auth-status', (_req, res) => {
    const envPass = getEnvPasscode();
    if (envPass.length > 0) {
      res.json({ configured: true, mode: 'env' });
      return;
    }
    const stored = getStoredAdminConfig();
    if (stored) {
      res.json({ configured: true, mode: 'claimed' });
      return;
    }
    res.json({ configured: false, mode: 'unclaimed' });
  });

  app.post('/api/admin/setup', (req, res) => {
    if (getEnvPasscode().length > 0) {
      res.status(409).json({ error: 'Admin passcode is managed via server configuration.' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 6 || passcode.length > 64) {
      res.status(400).json({ error: 'Choose an admin passcode between 6 and 64 characters.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(passcode, salt);
    const now = new Date().toISOString();

    const insertResult = db
      .prepare(
        'INSERT OR IGNORE INTO admin_config (id, passcode_hash, salt, claimed_at) VALUES (1, ?, ?, ?)'
      )
      .run(hash, salt, now);

    if (insertResult.changes === 0) {
      res.status(409).json({ error: 'Kitchen Admin passcode has already been claimed. Please sign in.' });
      return;
    }

    res.status(201).json({ token: issueAdminToken() });
  });

  app.post('/api/admin/login', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }
    const envPass = getEnvPasscode();
    if (envPass.length > 0) {
      if (!safeEqual(passcode, envPass)) {
        res.status(401).json({ error: 'Invalid admin passcode.' });
        return;
      }
      res.json({ token: issueAdminToken() });
      return;
    }

    const stored = getStoredAdminConfig();
    if (!stored) {
      res.status(400).json({ error: 'No admin passcode set yet. Complete first-run setup first.' });
      return;
    }
    const candidateHash = hashPassword(passcode, stored.salt);
    if (!safeEqual(candidateHash, stored.passcode_hash)) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }
    res.json({ token: issueAdminToken() });
  });

  // Protected Kitchen Admin APIs
  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    const allOrdersRaw = db
      .prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 100')
      .all() as unknown as Parameters<typeof mapOrderRow>[0][];
    const orders = allOrdersRaw.map((row) => mapOrderRow(row, true));
    const menuItems = listMenuItems(undefined, undefined, true);

    const totalRevenue = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((acc, o) => acc + o.total, 0);
    const activeOrders = orders.filter(
      (o) => o.status !== 'Delivered' && o.status !== 'Cancelled'
    ).length;
    const deliveredOrders = orders.filter((o) => o.status === 'Delivered').length;

    res.json({
      stats: {
        totalOrders: orders.length,
        activeOrders,
        deliveredOrders,
        totalRevenue,
        availableMenuCount: menuItems.filter((m) => m.isAvailable).length,
      },
      orders,
      menuItems,
    });
  });

  app.patch('/api/admin/orders/:code/status', requireAdmin, (req, res) => {
    const code = (req.params.code || '').trim().toUpperCase();
    const status = req.body?.status as OrderStatus;
    if (!VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid order status value.' });
      return;
    }
    const now = new Date().toISOString();
    const result = db
      .prepare('UPDATE orders SET status = ?, updated_at = ? WHERE UPPER(order_code) = ?')
      .run(status, now, code);

    if (result.changes === 0) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const updated = db
      .prepare('SELECT * FROM orders WHERE UPPER(order_code) = ?')
      .get(code) as unknown as Parameters<typeof mapOrderRow>[0];
    res.json({ order: mapOrderRow(updated, true) });
  });

  app.post('/api/admin/menu', requireAdmin, (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const category = req.body?.category as MenuCategory;
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const basePrice = Number(req.body?.basePrice);
    const prepMinutes = Number(req.body?.prepMinutes || 15);
    const spiceLevel =
      req.body?.spiceLevel === 'Mild' ||
      req.body?.spiceLevel === 'Medium' ||
      req.body?.spiceLevel === 'Hot'
        ? req.body.spiceLevel
        : 'Medium';
    const tagline = typeof req.body?.tagline === 'string' ? req.body.tagline.trim().slice(0, 30) : '';

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Dish name must be 2–80 characters.' });
      return;
    }
    if (!VALID_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Select a valid menu category.' });
      return;
    }
    if (description.length < 8 || description.length > 300) {
      res.status(400).json({ error: 'Description must be 8–300 characters.' });
      return;
    }
    if (!Number.isFinite(basePrice) || basePrice < 50 || basePrice > 50000) {
      res.status(400).json({ error: 'Base price must be between Rs. 50 and Rs. 50,000.' });
      return;
    }

    const slug = `${name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')}-${Date.now().toString().slice(-4)}`;

    const sizes: SizeOption[] =
      category === 'pizza'
        ? [
            { label: 'Small 9"', price: Math.round(basePrice) },
            { label: 'Medium 12"', price: Math.round(basePrice * 1.6) },
            { label: 'Large 14"', price: Math.round(basePrice * 2.1) },
          ]
        : [{ label: 'Standard', price: Math.round(basePrice) }];

    const result = db
      .prepare(
        `INSERT INTO menu_items (
          slug, name, category, description, base_price, sizes_json, image_url,
          is_featured, is_available, prep_minutes, calories, spice_level, tagline
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1, ?, 580, ?, ?)`
      )
      .run(
        slug,
        name,
        category,
        description,
        Math.round(basePrice),
        JSON.stringify(sizes),
        CATEGORY_FALLBACK_IMAGES[category],
        Math.max(3, Math.min(60, Math.round(prepMinutes))),
        spiceLevel,
        tagline || 'Chef Special'
      );

    const created = db
      .prepare('SELECT * FROM menu_items WHERE id = ?')
      .get(result.lastInsertRowid) as unknown as Parameters<typeof mapMenuRow>[0];

    res.status(201).json({ item: mapMenuRow(created) });
  });

  app.patch('/api/admin/menu/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid menu item ID.' });
      return;
    }
    const existing = db
      .prepare('SELECT * FROM menu_items WHERE id = ?')
      .get(id) as unknown as Parameters<typeof mapMenuRow>[0] | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Menu item not found.' });
      return;
    }

    const nextAvailable =
      typeof req.body?.isAvailable === 'boolean'
        ? req.body.isAvailable
          ? 1
          : 0
        : existing.is_available;

    let nextBasePrice = existing.base_price;
    let nextSizesJson = existing.sizes_json;

    if (req.body?.basePrice !== undefined) {
      const candidate = Number(req.body.basePrice);
      if (!Number.isFinite(candidate) || candidate < 50 || candidate > 50000) {
        res.status(400).json({ error: 'Price must be between Rs. 50 and Rs. 50,000.' });
        return;
      }
      const ratio = existing.base_price > 0 ? candidate / existing.base_price : 1;
      nextBasePrice = Math.round(candidate);
      try {
        const parsedSizes = JSON.parse(existing.sizes_json) as SizeOption[];
        const updatedSizes = parsedSizes.map((s, idx) => ({
          label: s.label,
          price: idx === 0 ? nextBasePrice : Math.round(s.price * ratio),
        }));
        nextSizesJson = JSON.stringify(updatedSizes);
      } catch {
        nextSizesJson = JSON.stringify([{ label: 'Standard', price: nextBasePrice }]);
      }
    }

    db.prepare(
      'UPDATE menu_items SET is_available = ?, base_price = ?, sizes_json = ? WHERE id = ?'
    ).run(nextAvailable, nextBasePrice, nextSizesJson, id);

    const updated = db
      .prepare('SELECT * FROM menu_items WHERE id = ?')
      .get(id) as unknown as Parameters<typeof mapMenuRow>[0];
    res.json({ item: mapMenuRow(updated) });
  });

  app.delete('/api/admin/menu/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid menu item ID.' });
      return;
    }
    const result = db.prepare('DELETE FROM menu_items WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Menu item not found.' });
      return;
    }
    res.json({ ok: true });
  });

  return app;
}
