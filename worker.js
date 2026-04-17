import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { secureHeaders } from 'hono/secure-headers'

const app = new Hono()

// ─── Security Headers ────────────────────────────────────────────────────────
app.use('*', secureHeaders())

// ─── CORS ────────────────────────────────────────────────────────────────────
app.use('/api/*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400,
}))

// ─── JWT Utilities ───────────────────────────────────────────────────────────
const b64url = {
  encode: (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''),
  encodeStr: (str) => btoa(unescape(encodeURIComponent(str)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''),
  decode: (str) => {
    const s = str.replace(/-/g, '+').replace(/_/g, '/')
    return decodeURIComponent(escape(atob(s)))
  },
  decodeBytes: (str) => {
    const s = str.replace(/-/g, '+').replace(/_/g, '/')
    return Uint8Array.from(atob(s), c => c.charCodeAt(0))
  },
}

async function signJWT(payload, secret) {
  const header = b64url.encodeStr(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body   = b64url.encodeStr(JSON.stringify(payload))
  const data   = `${header}.${body}`
  const key    = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data))
  return `${data}.${b64url.encode(sig)}`
}

async function verifyJWT(token, secret) {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const [header, body, sig] = parts
    const data = `${header}.${body}`
    const key  = await crypto.subtle.importKey(
      'raw', new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']
    )
    const valid = await crypto.subtle.verify(
      'HMAC', key, b64url.decodeBytes(sig), new TextEncoder().encode(data)
    )
    if (!valid) return null
    const payload = JSON.parse(b64url.decode(body))
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null
    return payload
  } catch {
    return null
  }
}

// ─── Admin Auth Middleware ────────────────────────────────────────────────────
async function requireAdmin(c, next) {
  const auth = c.req.header('Authorization')
  if (!auth?.startsWith('Bearer ')) return c.json({ error: 'Unauthorized' }, 401)
  const payload = await verifyJWT(auth.slice(7), c.env.JWT_SECRET)
  if (!payload || payload.role !== 'admin') return c.json({ error: 'Forbidden' }, 403)
  c.set('admin', payload)
  await next()
}

// ─── Input Sanitiser ─────────────────────────────────────────────────────────
function sanitise(str) {
  if (typeof str !== 'string') return str
  return str.trim().slice(0, 2000)
}

// ═════════════════════════════════════════════════════════════════════════════
// PUBLIC ROUTES
// ═════════════════════════════════════════════════════════════════════════════

// GET /api/menu — all available items
app.get('/api/menu', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(`
      SELECT
        m.item_id, m.name, m.name_sorani, m.name_bahdini,
        m.description, m.description_sorani, m.description_bahdini,
        m.price, m.image_url, m.allergens,
        c.category_id,
        c.name        AS category_name,
        c.name_sorani AS category_name_sorani,
        c.name_bahdini AS category_name_bahdini
      FROM menu_items m
      JOIN menu_categories c ON m.category_id = c.category_id
      WHERE m.is_available = 1
      ORDER BY c.display_order, m.name
    `).all()
    return c.json(results.map(r => ({
      ...r,
      allergens: JSON.parse(r.allergens || '[]'),
    })))
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// GET /api/categories — public category list
app.get('/api/categories', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM menu_categories ORDER BY display_order'
    ).all()
    return c.json(results)
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// POST /api/orders — place an order
app.post('/api/orders', async (c) => {
  try {
    const body = await c.req.json()
    const { table_id, items, special_requests } = body

    if (!table_id || !Array.isArray(items) || items.length === 0) {
      return c.json({ error: 'Missing table_id or items' }, 400)
    }

    const table = await c.env.DB.prepare(
      'SELECT table_id FROM tables WHERE table_id = ?'
    ).bind(Number(table_id)).first()
    if (!table) return c.json({ error: 'Invalid table' }, 400)

    const orderRow = await c.env.DB.prepare(
      "INSERT INTO orders (table_id, special_requests) VALUES (?, ?) RETURNING order_id"
    ).bind(Number(table_id), sanitise(special_requests) || null).first()

    const order_id = orderRow.order_id
    let total = 0

    for (const item of items) {
      const menuItem = await c.env.DB.prepare(
        'SELECT price FROM menu_items WHERE item_id = ? AND is_available = 1'
      ).bind(Number(item.item_id)).first()
      if (!menuItem) continue

      const qty = Math.max(1, Math.floor(Number(item.quantity)))
      const unit_price = menuItem.price
      total += unit_price * qty

      await c.env.DB.prepare(
        'INSERT INTO order_items (order_id, item_id, quantity, unit_price, notes) VALUES (?, ?, ?, ?, ?)'
      ).bind(order_id, Number(item.item_id), qty, unit_price, sanitise(item.notes) || null).run()
    }

    await c.env.DB.prepare(
      'UPDATE orders SET total_amount = ? WHERE order_id = ?'
    ).bind(total, order_id).run()

    return c.json({ order_id, total_amount: total }, 201)
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// GET /api/kitchen/orders — pending + preparing orders
app.get('/api/kitchen/orders', async (c) => {
  try {
    const { results: orders } = await c.env.DB.prepare(`
      SELECT o.order_id, o.status, o.created_at, o.total_amount, o.special_requests,
             t.table_number
      FROM orders o
      JOIN tables t ON o.table_id = t.table_id
      WHERE o.status IN ('pending', 'preparing')
      ORDER BY o.created_at
    `).all()

    for (const order of orders) {
      const { results: items } = await c.env.DB.prepare(`
        SELECT m.name AS item_name, oi.quantity, oi.unit_price, oi.notes
        FROM order_items oi
        JOIN menu_items m ON oi.item_id = m.item_id
        WHERE oi.order_id = ?
      `).bind(order.order_id).all()
      order.items = items
    }

    return c.json(orders)
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// POST /api/orders/:orderId/status — update order status
app.post('/api/orders/:orderId/status', async (c) => {
  try {
    const orderId = Number(c.req.param('orderId'))
    const { status } = await c.req.json()
    const validStatuses = ['pending', 'preparing', 'ready', 'delivered', 'cancelled']

    if (!validStatuses.includes(status)) {
      return c.json({ error: 'Invalid status' }, 400)
    }

    const result = await c.env.DB.prepare(
      "UPDATE orders SET status = ?, updated_at = datetime('now') WHERE order_id = ? RETURNING *"
    ).bind(status, orderId).first()

    if (!result) return c.json({ error: 'Order not found' }, 404)
    return c.json(result)
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// GET /api/images/:filename — serve image from R2
app.get('/api/images/:filename', async (c) => {
  const filename = c.req.param('filename').replace(/[^a-zA-Z0-9._-]/g, '')
  try {
    const obj = await c.env.IMAGES.get(filename)
    if (!obj) return c.json({ error: 'Not found' }, 404)
    const headers = new Headers()
    obj.writeHttpMetadata(headers)
    headers.set('Cache-Control', 'public, max-age=31536000, immutable')
    return new Response(obj.body, { headers })
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// ═════════════════════════════════════════════════════════════════════════════
// ADMIN AUTH
// ═════════════════════════════════════════════════════════════════════════════

// POST /api/auth/login
app.post('/api/auth/login', async (c) => {
  try {
    const { username, password } = await c.req.json()
    if (!username || !password) return c.json({ error: 'Missing credentials' }, 400)

    if (username !== c.env.ADMIN_USERNAME || password !== c.env.ADMIN_PASSWORD) {
      return c.json({ error: 'Invalid credentials' }, 401)
    }

    const token = await signJWT(
      { sub: username, role: 'admin', exp: Math.floor(Date.now() / 1000) + 86400 * 7 },
      c.env.JWT_SECRET
    )
    return c.json({ token, expiresIn: 86400 * 7 })
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// ═════════════════════════════════════════════════════════════════════════════
// ADMIN PROTECTED ROUTES
// ═════════════════════════════════════════════════════════════════════════════

// GET /api/admin/stats
app.get('/api/admin/stats', requireAdmin, async (c) => {
  try {
    const [totalOrders, pendingOrders, revenue, menuItemCount, tableCount] = await Promise.all([
      c.env.DB.prepare("SELECT COUNT(*) AS n FROM orders").first(),
      c.env.DB.prepare("SELECT COUNT(*) AS n FROM orders WHERE status IN ('pending','preparing')").first(),
      c.env.DB.prepare("SELECT COALESCE(SUM(total_amount),0) AS n FROM orders WHERE status='delivered'").first(),
      c.env.DB.prepare("SELECT COUNT(*) AS n FROM menu_items WHERE is_available=1").first(),
      c.env.DB.prepare("SELECT COUNT(*) AS n FROM tables").first(),
    ])
    return c.json({
      totalOrders:  totalOrders.n,
      pendingOrders: pendingOrders.n,
      revenue:       revenue.n,
      menuItems:     menuItemCount.n,
      tables:        tableCount.n,
    })
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// GET /api/admin/orders
app.get('/api/admin/orders', requireAdmin, async (c) => {
  try {
    const status = c.req.query('status')
    let sql = `
      SELECT o.*, t.table_number
      FROM orders o
      JOIN tables t ON o.table_id = t.table_id
    `
    if (status) sql += ` WHERE o.status = '${status.replace(/[^a-z]/g, '')}'`
    sql += ' ORDER BY o.created_at DESC LIMIT 200'
    const { results } = await c.env.DB.prepare(sql).all()
    return c.json(results)
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// GET /api/admin/menu — all items (including unavailable)
app.get('/api/admin/menu', requireAdmin, async (c) => {
  try {
    const { results } = await c.env.DB.prepare(`
      SELECT m.*, c.name AS category_name
      FROM menu_items m
      JOIN menu_categories c ON m.category_id = c.category_id
      ORDER BY c.display_order, m.name
    `).all()
    return c.json(results.map(r => ({ ...r, allergens: JSON.parse(r.allergens || '[]') })))
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// POST /api/admin/menu — create item
app.post('/api/admin/menu', requireAdmin, async (c) => {
  try {
    const b = await c.req.json()
    if (!b.name || !b.price || !b.category_id) {
      return c.json({ error: 'name, price, category_id required' }, 400)
    }
    const result = await c.env.DB.prepare(`
      INSERT INTO menu_items
        (name, name_sorani, name_bahdini, description, description_sorani, description_bahdini,
         price, category_id, image_url, allergens, is_available)
      VALUES (?,?,?,?,?,?,?,?,?,?,1) RETURNING *
    `).bind(
      sanitise(b.name), sanitise(b.name_sorani)||null, sanitise(b.name_bahdini)||null,
      sanitise(b.description)||null, sanitise(b.description_sorani)||null, sanitise(b.description_bahdini)||null,
      Number(b.price), Number(b.category_id), sanitise(b.image_url)||null,
      JSON.stringify(Array.isArray(b.allergens) ? b.allergens : [])
    ).first()
    return c.json({ ...result, allergens: JSON.parse(result.allergens || '[]') }, 201)
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// PUT /api/admin/menu/:id — update item
app.put('/api/admin/menu/:id', requireAdmin, async (c) => {
  try {
    const id = Number(c.req.param('id'))
    const b  = await c.req.json()
    const result = await c.env.DB.prepare(`
      UPDATE menu_items SET
        name                 = COALESCE(?, name),
        name_sorani          = ?,
        name_bahdini         = ?,
        description          = ?,
        description_sorani   = ?,
        description_bahdini  = ?,
        price                = COALESCE(?, price),
        category_id          = COALESCE(?, category_id),
        image_url            = ?,
        allergens            = COALESCE(?, allergens),
        is_available         = COALESCE(?, is_available)
      WHERE item_id = ? RETURNING *
    `).bind(
      sanitise(b.name)||null, sanitise(b.name_sorani)||null, sanitise(b.name_bahdini)||null,
      sanitise(b.description)||null, sanitise(b.description_sorani)||null, sanitise(b.description_bahdini)||null,
      b.price != null ? Number(b.price) : null,
      b.category_id != null ? Number(b.category_id) : null,
      sanitise(b.image_url)||null,
      b.allergens != null ? JSON.stringify(b.allergens) : null,
      b.is_available != null ? (b.is_available ? 1 : 0) : null,
      id
    ).first()
    if (!result) return c.json({ error: 'Item not found' }, 404)
    return c.json({ ...result, allergens: JSON.parse(result.allergens || '[]') })
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// DELETE /api/admin/menu/:id — soft delete (set unavailable)
app.delete('/api/admin/menu/:id', requireAdmin, async (c) => {
  try {
    const id = Number(c.req.param('id'))
    await c.env.DB.prepare(
      'UPDATE menu_items SET is_available = 0 WHERE item_id = ?'
    ).bind(id).run()
    return c.json({ success: true })
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// GET /api/admin/categories
app.get('/api/admin/categories', requireAdmin, async (c) => {
  try {
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM menu_categories ORDER BY display_order'
    ).all()
    return c.json(results)
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// POST /api/admin/categories
app.post('/api/admin/categories', requireAdmin, async (c) => {
  try {
    const { name, name_sorani, name_bahdini, display_order } = await c.req.json()
    if (!name) return c.json({ error: 'name required' }, 400)
    const result = await c.env.DB.prepare(
      'INSERT INTO menu_categories (name, name_sorani, name_bahdini, display_order) VALUES (?,?,?,?) RETURNING *'
    ).bind(sanitise(name), sanitise(name_sorani)||null, sanitise(name_bahdini)||null, Number(display_order)||0).first()
    return c.json(result, 201)
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// PUT /api/admin/categories/:id
app.put('/api/admin/categories/:id', requireAdmin, async (c) => {
  try {
    const id = Number(c.req.param('id'))
    const { name, name_sorani, name_bahdini, display_order } = await c.req.json()
    const result = await c.env.DB.prepare(`
      UPDATE menu_categories SET
        name          = COALESCE(?, name),
        name_sorani   = ?,
        name_bahdini  = ?,
        display_order = COALESCE(?, display_order)
      WHERE category_id = ? RETURNING *
    `).bind(sanitise(name)||null, sanitise(name_sorani)||null, sanitise(name_bahdini)||null,
            display_order != null ? Number(display_order) : null, id).first()
    if (!result) return c.json({ error: 'Category not found' }, 404)
    return c.json(result)
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// DELETE /api/admin/categories/:id
app.delete('/api/admin/categories/:id', requireAdmin, async (c) => {
  try {
    const id = Number(c.req.param('id'))
    const { n } = await c.env.DB.prepare(
      'SELECT COUNT(*) AS n FROM menu_items WHERE category_id = ? AND is_available = 1'
    ).bind(id).first()
    if (n > 0) return c.json({ error: 'Disable all items in this category first' }, 400)
    await c.env.DB.prepare('DELETE FROM menu_categories WHERE category_id = ?').bind(id).run()
    return c.json({ success: true })
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// GET /api/admin/tables
app.get('/api/admin/tables', requireAdmin, async (c) => {
  try {
    const { results } = await c.env.DB.prepare('SELECT * FROM tables ORDER BY table_number').all()
    return c.json(results)
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// POST /api/admin/tables
app.post('/api/admin/tables', requireAdmin, async (c) => {
  try {
    const { table_number } = await c.req.json()
    if (!table_number) return c.json({ error: 'table_number required' }, 400)
    const qr = `/?table=${Number(table_number)}`
    const result = await c.env.DB.prepare(
      'INSERT INTO tables (table_number, qr_code_url) VALUES (?,?) RETURNING *'
    ).bind(Number(table_number), qr).first()
    return c.json(result, 201)
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// DELETE /api/admin/tables/:id
app.delete('/api/admin/tables/:id', requireAdmin, async (c) => {
  try {
    const id = Number(c.req.param('id'))
    await c.env.DB.prepare('DELETE FROM tables WHERE table_id = ?').bind(id).run()
    return c.json({ success: true })
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// POST /api/admin/upload — image to R2
app.post('/api/admin/upload', requireAdmin, async (c) => {
  try {
    const formData = await c.req.formData()
    const file = formData.get('image')
    if (!file || typeof file === 'string') return c.json({ error: 'No file provided' }, 400)

    const ext = file.name.split('.').pop().toLowerCase().replace(/[^a-z]/g, '')
    if (!['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) {
      return c.json({ error: 'Only jpg, jpeg, png, webp, gif allowed' }, 400)
    }
    if (file.size > 5 * 1024 * 1024) {
      return c.json({ error: 'File must be under 5 MB' }, 400)
    }

    const filename = `menu-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
    const buf = await file.arrayBuffer()
    await c.env.IMAGES.put(filename, buf, { httpMetadata: { contentType: file.type } })
    return c.json({ url: `/api/images/${filename}` })
  } catch (err) {
    return c.json({ error: err.message }, 500)
  }
})

// ─── Table redirects: /1 → /?table=1 ────────────────────────────────────────
app.get('/:n{[0-9]+}', (c) => c.redirect(`/?table=${c.req.param('n')}`, 302))

// ─── Fallback: serve static assets ───────────────────────────────────────────
app.all('*', async (c) => {
  return c.env.ASSETS.fetch(c.req.raw)
})

export default app
