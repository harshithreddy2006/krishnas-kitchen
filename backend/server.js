import express from 'express';
import cors from 'cors';
import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import twilio from 'twilio';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Twilio Setup (Graceful Configuration)
const twilioSid = process.env.TWILIO_ACCOUNT_SID;
const twilioToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhone = process.env.TWILIO_PHONE_NUMBER;
const adminPhone = process.env.ADMIN_PHONE_NUMBER;

let twilioClient = null;
if (twilioSid && twilioToken) {
  try {
    twilioClient = twilio(twilioSid, twilioToken);
    console.log('[SMS Module] Twilio Client Active.');
  } catch(e) {
    console.error('[SMS Module] Initialization Failed:', e.message);
  }
} else {
  console.log('[SMS Module] Running in MOCK Mode (No API keys provided in .env)');
}

// SQLite setup
const db = new sqlite3.Database(path.join(__dirname, 'kitchen.sqlite'));

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    orderId TEXT,
    customerName TEXT,
    phone TEXT,
    address TEXT,
    orderType TEXT,
    paymentStatus TEXT,
    totalAmount INTEGER,
    status TEXT,
    items TEXT,
    createdAt TEXT,
    prepTime TEXT,
    deliveryBoyName TEXT,
    deliveryBoyPhone TEXT,
    vehicleId TEXT
  )`);
  
  // Migration for older DBs
  db.run(`ALTER TABLE orders ADD COLUMN deliveryBoyName TEXT`, (err) => {});
  db.run(`ALTER TABLE orders ADD COLUMN deliveryBoyPhone TEXT`, (err) => {});
  db.run(`ALTER TABLE orders ADD COLUMN vehicleId TEXT`, (err) => {});

  db.run(`CREATE TABLE IF NOT EXISTS menu_items (
    id INTEGER PRIMARY KEY,
    name TEXT,
    description TEXT,
    price INTEGER,
    image TEXT,
    tag TEXT,
    is_available INTEGER DEFAULT 1
  )`);

  db.get("SELECT count(*) as count FROM menu_items", (err, row) => {
    if (row && row.count === 0) {
      const defaultMenu = [
        { id: 1, name: "Authentic Dum Biryani", description: "Slow-cooked fragrant basmati rice with tender, marinated meat and rich secret spices.", price: 350, image: "/hero_biryani.png", tag: "Hero Item" },
        { id: 2, name: "RR Chicken", description: "Our special mouth-watering fiery red chicken, marinated in bold coastal spices and perfectly roasted.", price: 280, image: "/rr_chicken.png", tag: null },
        { id: 3, name: "Butter Pepper Chicken", description: "A creamy, rich delight bursting with earthy black pepper and smooth butter reduction.", price: 320, image: "/butter_chicken.png", tag: null }
      ];
      const stmt = db.prepare("INSERT INTO menu_items (id, name, description, price, image, tag, is_available) VALUES (?, ?, ?, ?, ?, ?, 1)");
      defaultMenu.forEach(item => {
        stmt.run(item.id, item.name, item.description, item.price, item.image, item.tag);
      });
      stmt.finalize();
    }
  });
});

// Serve Frontend in Production mode
app.use(express.static(path.join(__dirname, '../dist')));

// Public API
app.get('/api/menu', (req, res) => {
  db.all('SELECT * FROM menu_items', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    // Transform is_available from 1/0 to boolean
    const transformed = rows.map(r => ({ ...r, is_available: r.is_available === 1 }));
    res.json(transformed);
  });
});

app.get('/api/orders/:orderId', (req, res) => {
  db.get('SELECT * FROM orders WHERE orderId = ?', [req.params.orderId], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: "Order not found" });
    res.json(row);
  });
});

app.post('/api/orders', (req, res) => {
  const { items, customerName, phone, address, orderType, paymentStatus, totalAmount } = req.body;
  
  if (!items || items.length === 0) return res.status(400).json({ error: "Order must contain items." });
  if (!customerName || !phone) return res.status(400).json({ error: "Customer name and phone are required." });
  
  const orderId = Math.random().toString(36).substr(2, 6).toUpperCase();
  const createdAt = new Date().toISOString();
  
  db.run(`INSERT INTO orders (orderId, customerName, phone, address, orderType, paymentStatus, totalAmount, status, items, createdAt, prepTime) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, 
    [orderId, customerName, phone, address || null, orderType, paymentStatus || 'Pending', totalAmount, 'Confirmed', JSON.stringify(items), createdAt, "20-25 mins"],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.status(201).json({ message: "Order placed successfully!", order: { orderId } });
      
      // Fire async SMS
      const addressText = address ? ` Address: ${address}.` : '';
      const msgBody = `Krishna's Kitchen: New Order #${orderId} for ₹${totalAmount}! Customer: ${customerName} (${phone}). Type: ${orderType.toUpperCase()}.${addressText}`;
      if (twilioClient && twilioPhone && adminPhone) {
        twilioClient.messages.create({
          body: msgBody,
          from: twilioPhone,
          to: adminPhone
        }).then(msg => console.log(`[SMS Sent] ID: ${msg.sid}`))
          .catch(err => console.error('[SMS Error]', err.message));
      } else {
        console.log(`\n[MOCK SMS OUTBOUND to ${adminPhone || 'Admin'}]:\n"${msgBody}"\n`);
      }
  });
});

// Admin Middleware
function requireAuth(req, res, next) {
  const auth = req.headers.authorization;
  if (auth === 'krishna2026') return next();
  return res.status(401).json({ error: "Unauthorized Kitchen Error" });
}

// Admin Endpoints
app.get('/api/admin/orders', requireAuth, (req, res) => {
  db.all('SELECT * FROM orders ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.patch('/api/admin/orders/:id', requireAuth, (req, res) => {
  const { status, deliveryBoyName, deliveryBoyPhone, vehicleId } = req.body;
  const id = req.params.id;

  if (deliveryBoyName && deliveryBoyPhone && vehicleId) {
    db.run('UPDATE orders SET status = ?, deliveryBoyName = ?, deliveryBoyPhone = ?, vehicleId = ? WHERE id = ?', 
      [status, deliveryBoyName, deliveryBoyPhone, vehicleId, id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Status and delivery driver updated" });
    });
  } else {
    db.run('UPDATE orders SET status = ? WHERE id = ?', [status, id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Status updated" });
    });
  }
});

app.patch('/api/admin/menu/:id', requireAuth, (req, res) => {
  const { is_available } = req.body;
  const id = req.params.id;
  db.run('UPDATE menu_items SET is_available = ? WHERE id = ?', [is_available ? 1 : 0, id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Menu item availability updated" });
  });
});

// Fallback to serve index.html for frontend routing or static 404
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../dist/index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Production Backend Server running on port ${PORT}`);
});
