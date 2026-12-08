import type { Express, NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { fromNodeHeaders } from 'better-auth/node';
import { auth, pool } from '../lib/auth.ts';
import { CANONICAL_MENU, DEFAULT_PROMOTIONS } from '../data/menuCatalog.ts';
import { isValidReservationDateTime } from './validation.ts';

type Session = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>;

function safeRoute(handler: (req: Request, res: Response) => Promise<unknown>) {
  return (req: Request, res: Response, next: NextFunction) => {
    void handler(req, res).catch(next);
  };
}

async function sessionFor(req: Request): Promise<Session | null> {
  if (!req.headers.cookie) return null;
  return auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
}

async function requireSession(req: Request, res: Response) {
  const session = await sessionFor(req);
  if (!session) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return null;
  }
  return session;
}

async function isAdmin(userId: string): Promise<boolean> {
  const result = await pool.query('SELECT 1 FROM luxora_admins WHERE user_id = $1 LIMIT 1', [userId]);
  return result.rowCount === 1;
}

async function requireAdmin(req: Request, res: Response) {
  const session = await requireSession(req, res);
  if (!session) return null;
  if (!(await isAdmin(session.user.id))) {
    res.status(403).json({ error: 'Administrator access is required.' });
    return null;
  }
  return session;
}

async function calculate(items: Array<{ dishId: string; quantity: number; customization?: string; notes?: string }>, discountCode?: string) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 30) {
    throw new Error('Order must contain between 1 and 30 line items.');
  }
  const ids = [...new Set(items.map((item) => item?.dishId).filter((id): id is string => typeof id === 'string'))];
  const overrides = ids.length
    ? await pool.query('SELECT id, data, available FROM luxora_menu_items WHERE id = ANY($1::text[])', [ids])
    : { rows: [] as Array<{ id: string; data: Record<string, unknown>; available: boolean }> };
  const catalog = new Map<string, any>(CANONICAL_MENU.map((item) => [item.id, item]));
  for (const row of overrides.rows) {
    if (!row.available || row.data?.available === false) catalog.delete(row.id);
    else catalog.set(row.id, row.data);
  }
  let subtotalLkr = 0;
  const validatedItems = items.map((input) => {
    const quantity = Math.floor(Number(input?.quantity));
    if (!input || typeof input.dishId !== 'string' || !Number.isInteger(quantity) || quantity < 1 || quantity > 25) {
      throw new Error('Each order item needs a valid menu ID and quantity between 1 and 25.');
    }
    const dish = catalog.get(input.dishId);
    if (!dish || dish.available === false) throw new Error(`Selected item "${input.dishId}" is currently unavailable.`);
    const unitPriceLkr = Math.floor(Number(dish.priceLkr));
    if (!Number.isSafeInteger(unitPriceLkr) || unitPriceLkr < 0) {
      throw new Error(`Menu item "${input.dishId}" has an invalid server price.`);
    }
    const lineTotalLkr = unitPriceLkr * quantity;
    subtotalLkr += lineTotalLkr;
    return {
      dishId: dish.id, name: dish.name, quantity, unitPriceLkr, lineTotalLkr,
      ...(input.customization ? { customization: String(input.customization).slice(0, 120) } : {}),
      ...(input.notes ? { notes: String(input.notes).slice(0, 180) } : {}),
    };
  });
  let discountLkr = 0;
  let appliedCode: string | undefined;
  if (discountCode) {
    const normalized = discountCode.trim().toUpperCase();
    const stored = await pool.query(
      'SELECT code, discount_percent AS "discountPercent", min_order_lkr AS "minOrderLkr", active FROM luxora_promotions WHERE code = $1 LIMIT 1',
      [normalized],
    );
    const promo = stored.rowCount
      ? (stored.rows[0].active ? stored.rows[0] : null)
      : DEFAULT_PROMOTIONS.find((candidate) => candidate.code === normalized && candidate.active);
    if (!promo) throw new Error('Promo code is invalid or expired.');
    const minOrderLkr = Number(promo.minOrderLkr);
    const discountPercent = Number(promo.discountPercent);
    if (subtotalLkr < minOrderLkr) {
      throw new Error(`Promo code requires a minimum order of LKR ${minOrderLkr.toLocaleString()}.`);
    }
    discountLkr = Math.round(subtotalLkr * discountPercent / 100);
    appliedCode = promo.code;
  }
  const net = Math.max(0, subtotalLkr - discountLkr);
  const serviceChargeLkr = Math.round(net * 0.1);
  const taxLkr = Math.round((net + serviceChargeLkr) * 0.1);
  return { items: validatedItems, subtotalLkr, discountLkr, appliedCode, serviceChargeLkr, taxLkr, totalLkr: net + serviceChargeLkr + taxLkr };
}
export function registerLuxoraRoutes(app: Express) {
  app.get('/api/data/bootstrap', safeRoute(async (_req, res) => {
    try {
      const [menu, promotions, feedback] = await Promise.all([
        pool.query('SELECT id, data, available FROM luxora_menu_items ORDER BY id LIMIT 150'),
        pool.query('SELECT id, code, title, description, discount_percent AS "discountPercent", min_order_lkr AS "minOrderLkr", active FROM luxora_promotions WHERE active = true ORDER BY updated_at DESC LIMIT 30'),
        pool.query('SELECT id, user_id AS "userId", author_name AS "authorName", author_title AS "authorTitle", rating, comment, dish_id AS "dishId", created_at AS "createdAt" FROM luxora_feedback ORDER BY created_at DESC LIMIT 20'),
      ]);
      res.json({ menuItems: menu.rows.map((row) => ({ ...row.data, id: row.id, available: row.available })), promotions: promotions.rows, feedback: feedback.rows });
    } catch (error) {
      console.error('Bootstrap data load failed:', error);
      res.status(503).json({ error: 'Application data is temporarily unavailable.' });
    }
  }));

  app.get('/api/profile', safeRoute(async (req, res) => {
    const session = await requireSession(req, res);
    if (!session) return;
    const result = await pool.query('SELECT user_id AS "userId", display_name AS "displayName", email, preferred_language AS "preferredLanguage", preferred_currency AS "preferredCurrency", dietary_preferences AS "dietaryPreferences", favorite_dish_ids AS "favoriteDishIds", recently_viewed_ids AS "recentlyViewedIds" FROM luxora_user_profiles WHERE user_id = $1', [session.user.id]);
    if (result.rowCount) return res.json(result.rows[0]);
    const created = await pool.query(
      'INSERT INTO luxora_user_profiles (user_id, display_name, email) VALUES ($1,$2,$3) ON CONFLICT (user_id) DO UPDATE SET email = EXCLUDED.email RETURNING user_id AS "userId", display_name AS "displayName", email, preferred_language AS "preferredLanguage", preferred_currency AS "preferredCurrency", dietary_preferences AS "dietaryPreferences", favorite_dish_ids AS "favoriteDishIds", recently_viewed_ids AS "recentlyViewedIds"',
      [session.user.id, session.user.name || 'LUXORA Guest', session.user.email],
    );
    res.json(created.rows[0]);
  }));

  app.patch('/api/profile', safeRoute(async (req, res) => {
    const session = await requireSession(req, res);
    if (!session) return;
    const { preferredLanguage, preferredCurrency, dietaryPreferences, favoriteDishIds, recentlyViewedIds } = req.body ?? {};
    if (preferredLanguage !== undefined && !['en','si','ta'].includes(preferredLanguage)) return res.status(400).json({ error: 'Invalid language.' });
    if (preferredCurrency !== undefined && !['LKR','USD','EUR','GBP'].includes(preferredCurrency)) return res.status(400).json({ error: 'Invalid currency.' });
    const result = await pool.query(
      `UPDATE luxora_user_profiles SET
        preferred_language = COALESCE($2, preferred_language),
        preferred_currency = COALESCE($3, preferred_currency),
        dietary_preferences = COALESCE($4::jsonb, dietary_preferences),
        favorite_dish_ids = COALESCE($5::jsonb, favorite_dish_ids),
        recently_viewed_ids = COALESCE($6::jsonb, recently_viewed_ids),
        updated_at = now()
       WHERE user_id = $1 RETURNING user_id`,
      [session.user.id, preferredLanguage ?? null, preferredCurrency ?? null,
       dietaryPreferences === undefined ? null : JSON.stringify(dietaryPreferences.slice(0, 20)),
       favoriteDishIds === undefined ? null : JSON.stringify(favoriteDishIds.slice(0, 50)),
       recentlyViewedIds === undefined ? null : JSON.stringify(recentlyViewedIds.slice(0, 20))],
    );
    res.json({ updated: result.rowCount === 1 });
  }));

  app.get('/api/orders', safeRoute(async (req, res) => {
    const session = await requireSession(req, res);
    if (!session) return;
    const admin = await isAdmin(session.user.id);
    const result = await pool.query(
      `SELECT o.*, o.created_at AS "createdAt", o.updated_at AS "updatedAt",
        o.user_id AS "userId", o.guest_name AS "guestName", o.dining_mode AS "diningMode",
        o.table_number AS "tableNumber", o.room_number AS "roomNumber",
        o.delivery_instructions AS "deliveryInstructions", o.special_instructions AS "specialInstructions",
        o.subtotal_lkr AS "subtotalLkr", o.service_charge_lkr AS "serviceChargeLkr",
        o.tax_lkr AS "taxLkr", o.discount_lkr AS "discountLkr", o.total_lkr AS "totalLkr",
        o.discount_code AS "discountCode", o.payment_method AS "paymentMethod",
        COALESCE(json_agg(json_build_object('dishId', i.dish_id, 'name', i.name, 'quantity', i.quantity, 'unitPriceLkr', i.unit_price_lkr, 'lineTotalLkr', i.line_total_lkr, 'customization', i.customization, 'notes', i.notes)) FILTER (WHERE i.id IS NOT NULL), '[]') AS items
       FROM luxora_orders o LEFT JOIN luxora_order_items i ON i.order_id = o.id
       ${admin ? '' : 'WHERE o.user_id = $1'}
       GROUP BY o.id ORDER BY o.created_at DESC LIMIT 100`,
      admin ? [] : [session.user.id],
    );
    res.json({ orders: result.rows });
  }));

  app.post('/api/orders', safeRoute(async (req, res) => {
    const session = await requireSession(req, res);
    if (!session) return;
    const client = await pool.connect();
    try {
      const payload = req.body ?? {};
      const totals = await calculate(payload.items, payload.discountCode);
      await client.query('BEGIN');
      const id = `ord_${randomUUID()}`;
      await client.query(
        `INSERT INTO luxora_orders (id,user_id,guest_name,dining_mode,table_number,room_number,delivery_instructions,special_instructions,subtotal_lkr,service_charge_lkr,tax_lkr,discount_lkr,total_lkr,discount_code,payment_method,status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'received')`,
        [id, session.user.id, String(payload.guestName || session.user.name || 'LUXORA Guest').slice(0,100),
         payload.diningMode, payload.tableNumber || null, payload.roomNumber || null,
         payload.deliveryInstructions || null, payload.specialInstructions || null,
         totals.subtotalLkr, totals.serviceChargeLkr, totals.taxLkr, totals.discountLkr, totals.totalLkr,
         totals.appliedCode || null, payload.paymentMethod],
      );
      for (const item of totals.items) {
        await client.query(
          'INSERT INTO luxora_order_items (order_id,dish_id,name,quantity,unit_price_lkr,line_total_lkr,customization,notes) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
          [id,item.dishId,item.name,item.quantity,item.unitPriceLkr,item.lineTotalLkr,item.customization || null,item.notes || null],
        );
      }
      await client.query('COMMIT');
      res.status(201).json({ id, ...totals, userId: session.user.id, status: 'received' });
    } catch (error) {
      await client.query('ROLLBACK');
      res.status(400).json({ error: error instanceof Error ? error.message : 'Unable to create order.' });
    } finally { client.release(); }
  }));

  app.patch('/api/orders/:id/status', safeRoute(async (req, res) => {
    const session = await requireAdmin(req, res);
    if (!session) return;
    const allowed = ['received','confirmed','preparing','plating','delivering','ready','served','cancelled'];
    if (!allowed.includes(req.body?.status)) return res.status(400).json({ error: 'Invalid order status.' });
    const result = await pool.query('UPDATE luxora_orders SET status=$2, updated_at=now() WHERE id=$1 RETURNING id', [req.params.id, req.body.status]);
    if (!result.rowCount) return res.status(404).json({ error: 'Order not found.' });
    res.json({ updated: true });
  }));

  // Public floor-plan feed contains only anonymous seating counts, never guest contact details.
  app.get('/api/reservations/occupancy', safeRoute(async (req, res) => {
    const date = String(req.query.date || '');
    if (!isValidReservationDateTime(date, '00:00')) return res.status(400).json({ error: 'A valid reservation date is required.' });
    const result = await pool.query(
      `SELECT id AS "reservationId", 'private' AS "userId", reservation_date::text AS date,
        time_slot AS "timeSlot", seating_preference AS "seatingPreference",
        guests_count AS "guestsCount", status, created_at AS "createdAt", updated_at AS "updatedAt"
       FROM luxora_reservations
       WHERE reservation_date=$1 AND status IN ('pending','confirmed','seated') LIMIT 250`,
      [date],
    );
    res.json({ occupancy: result.rows });
  }));

  app.get('/api/reservations', safeRoute(async (req, res) => {
    const session = await requireSession(req, res);
    if (!session) return;
    const admin = await isAdmin(session.user.id);
    const result = await pool.query(
      `SELECT id,user_id AS "userId",guest_name AS "guestName",guest_email AS "guestEmail",guest_phone AS "guestPhone",
       reservation_date::text AS date,time_slot AS "timeSlot",guests_count AS "guestsCount",
       seating_preference AS "seatingPreference",occasion,special_requests AS "specialRequests",status,
       created_at AS "createdAt",updated_at AS "updatedAt"
       FROM luxora_reservations ${admin ? '' : 'WHERE user_id=$1'} ORDER BY created_at DESC LIMIT 100`,
      admin ? [] : [session.user.id],
    );
    res.json({ reservations: result.rows });
  }));

  app.post('/api/reservations', safeRoute(async (req, res) => {
    const session = await requireSession(req, res);
    if (!session) return;
    const payload = req.body ?? {};
    const guests = Number(payload.guestsCount);
    if (!isValidReservationDateTime(payload.date, payload.timeSlot) || !Number.isInteger(guests) || guests < 1 || guests > 20) {
      return res.status(400).json({ error: 'Please provide a valid date, time and guest count.' });
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const slotKey = `${payload.date}|${payload.timeSlot}|${payload.seatingPreference || 'main_dining'}`;
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [slotKey]);
      const occupied = await client.query(
        `SELECT COALESCE(SUM(guests_count),0)::int AS guests FROM luxora_reservations
         WHERE reservation_date=$1 AND time_slot=$2 AND seating_preference=$3
         AND status IN ('pending','confirmed','seated')`,
        [payload.date,payload.timeSlot,payload.seatingPreference || 'main_dining'],
      );
      const capacity = Math.max(1, Number(process.env.LUXORA_RESERVATION_CAPACITY || 30));
      if (occupied.rows[0].guests + guests > capacity) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'This seating is full for the selected time. Please choose another slot.' });
      }
      const id = `res_${randomUUID()}`;
      await client.query(
        `INSERT INTO luxora_reservations (id,user_id,guest_name,guest_email,guest_phone,reservation_date,time_slot,guests_count,seating_preference,occasion,special_requests,status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'pending')`,
        [id,session.user.id,String(payload.guestName || session.user.name || 'LUXORA Guest').slice(0,100),
         String(payload.guestEmail || session.user.email).slice(0,160),String(payload.guestPhone || '').slice(0,30),
         payload.date,payload.timeSlot,guests,payload.seatingPreference || 'main_dining',
         payload.occasion || null,payload.specialRequests || null],
      );
      await client.query('COMMIT');
      res.status(201).json({ id, status: 'pending' });
    } catch (error) {
      await client.query('ROLLBACK');
      res.status(400).json({ error: error instanceof Error ? error.message : 'Unable to create reservation.' });
    } finally { client.release(); }
  }));

  app.patch('/api/reservations/:id/status', safeRoute(async (req, res) => {
    const session = await requireSession(req, res);
    if (!session) return;
    const status = req.body?.status;
    const allowed = ['pending','confirmed','seated','completed','cancelled'];
    if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid reservation status.' });
    const admin = await isAdmin(session.user.id);
    const result = await pool.query(
      `UPDATE luxora_reservations SET status=$2,updated_at=now()
       WHERE id=$1 AND (${admin ? 'true' : 'user_id=$3 AND status IN (\'pending\',\'confirmed\') AND $2=\'cancelled\''})
       RETURNING id`,
      admin ? [req.params.id,status] : [req.params.id,status,session.user.id],
    );
    if (!result.rowCount) return res.status(404).json({ error: 'Reservation not found or action not permitted.' });
    res.json({ updated: true });
  }));

  app.post('/api/feedback', safeRoute(async (req, res) => {
    const session = await requireSession(req, res);
    if (!session) return;
    const rating = Number(req.body?.rating);
    const comment = String(req.body?.comment || '').trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length < 5 || comment.length > 500) {
      return res.status(400).json({ error: 'Feedback must include a 1–5 rating and a 5–500 character comment.' });
    }
    const id = `fb_${randomUUID()}`;
    await pool.query(
      'INSERT INTO luxora_feedback (id,user_id,author_name,author_title,rating,comment,dish_id) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [id,session.user.id,session.user.name || 'Distinguished Guest',req.body.authorTitle || null,rating,comment,req.body.dishId || null],
    );
    res.status(201).json({ id });
  }));

  app.put('/api/admin/menu/:id', safeRoute(async (req, res) => {
    const session = await requireAdmin(req, res);
    if (!session) return;
    const item = req.body;
    if (!item || item.id !== req.params.id || typeof item.name !== 'string' || !Number.isFinite(Number(item.priceLkr))) return res.status(400).json({ error: 'Invalid menu item.' });
    await pool.query(
      'INSERT INTO luxora_menu_items (id,data,available,updated_at) VALUES ($1,$2::jsonb,$3,now()) ON CONFLICT (id) DO UPDATE SET data=EXCLUDED.data,available=EXCLUDED.available,updated_at=now()',
      [item.id,JSON.stringify(item),Boolean(item.available)],
    );
    res.json({ saved: true });
  }));

  app.delete('/api/admin/menu/:id', safeRoute(async (req, res) => {
    const session = await requireAdmin(req, res);
    if (!session) return;
    await pool.query('UPDATE luxora_menu_items SET available=false,updated_at=now() WHERE id=$1',[req.params.id]);
    res.json({ deleted: true });
  }));

  app.put('/api/admin/promotions/:id', safeRoute(async (req, res) => {
    const session = await requireAdmin(req, res);
    if (!session) return;
    const p = req.body ?? {};
    await pool.query(
      `INSERT INTO luxora_promotions (id,code,title,description,discount_percent,min_order_lkr,active)
       VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO UPDATE SET
       code=EXCLUDED.code,title=EXCLUDED.title,description=EXCLUDED.description,
       discount_percent=EXCLUDED.discount_percent,min_order_lkr=EXCLUDED.min_order_lkr,
       active=EXCLUDED.active,updated_at=now()`,
      [req.params.id,String(p.code || '').toUpperCase(),p.title,p.description || null,Number(p.discountPercent),Number(p.minOrderLkr),Boolean(p.active)],
    );
    res.json({ saved: true });
  }));

  app.get('/api/admin/staff', safeRoute(async (req, res) => {
    const session = await requireAdmin(req, res);
    if (!session) return;
    const result = await pool.query('SELECT id,name,email,role,shift,active,updated_at AS "updatedAt" FROM luxora_staff ORDER BY name');
    res.json({ staff: result.rows });
  }));

  app.put('/api/admin/staff/:id', safeRoute(async (req, res) => {
    const session = await requireAdmin(req, res);
    if (!session) return;
    const s = req.body ?? {};
    await pool.query(
      `INSERT INTO luxora_staff (id,name,email,role,shift,active) VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,email=EXCLUDED.email,role=EXCLUDED.role,shift=EXCLUDED.shift,active=EXCLUDED.active,updated_at=now()`,
      [req.params.id,s.name,s.email,s.role,s.shift,Boolean(s.active)],
    );
    res.json({ saved: true });
  }));

  app.delete('/api/admin/staff/:id', safeRoute(async (req, res) => {
    const session = await requireAdmin(req, res);
    if (!session) return;
    await pool.query('DELETE FROM luxora_staff WHERE id=$1',[req.params.id]);
    res.json({ deleted: true });
  }));

  app.get('/api/admin/access', safeRoute(async (req, res) => {
    const session = await requireSession(req, res);
    if (!session) return;
    let admin = await isAdmin(session.user.id);
    if (!admin) {
      const allowlist = (process.env.LUXORA_ADMIN_EMAILS || '')
        .split(',')
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean);
      if (allowlist.includes(session.user.email.toLowerCase())) {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          await client.query("SELECT pg_advisory_xact_lock(hashtext('luxora-first-admin'))");
          const existingAdmins = await client.query('SELECT 1 FROM luxora_admins LIMIT 1');
          if (existingAdmins.rowCount === 0) {
            await client.query(
              'INSERT INTO luxora_admins (user_id, granted_by) VALUES ($1, $1) ON CONFLICT (user_id) DO NOTHING',
              [session.user.id],
            );
          }
          await client.query('COMMIT');
          admin = await isAdmin(session.user.id);
        } catch (error) {
          await client.query('ROLLBACK');
          throw error;
        } finally {
          client.release();
        }
      }
    }
    res.json({ isAdmin: admin });
  }));
}
