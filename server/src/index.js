import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import { connectDb } from './db.js';
import { Product } from './models/Product.js';
import { User } from './models/User.js';
import { Cart } from './models/Cart.js';
import { Asset } from './models/Asset.js';
import { requireAuth, requireRole, signToken } from './auth.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (_req, res) => {
  res.json({
    name: 'CodeMart API',
    ok: true,
    endpoints: ['/health', '/api/products', '/api/auth/signup', '/api/auth/login', '/api/cart']
  });
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

const upload = multer({
  dest: path.join(__dirname, '..', 'uploads')
});

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

// --- Auth ---
app.post('/api/auth/signup', async (req, res) => {
  const { email, password, role, sellType } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: 'email and password required' });
  if (role && !['buyer', 'seller'].includes(role)) return res.status(400).json({ message: 'invalid role' });

  const normalizedEmail = String(email).toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) return res.status(409).json({ message: 'email already in use' });

  if ((role || 'buyer') === 'seller') {
    const sell = String(sellType || '').trim();
    if (!sell) return res.status(400).json({ message: 'sellType required for seller accounts' });
  }

  const passwordHash = await bcrypt.hash(String(password), 10);
  const user = await User.create({
    email: normalizedEmail,
    passwordHash,
    role: role || 'buyer',
    sellType: (role || 'buyer') === 'seller' ? String(sellType || '').trim() : undefined
  });

  const token = signToken(user);
  return res.status(201).json({
    token,
    user: { email: user.email, role: user.role, sellType: user.sellType }
  });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: 'email and password required' });

  const normalizedEmail = String(email).toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) return res.status(401).json({ message: 'invalid credentials' });

  const ok = await bcrypt.compare(String(password), user.passwordHash);
  if (!ok) return res.status(401).json({ message: 'invalid credentials' });

  const token = signToken(user);
  return res.json({ token, user: { email: user.email, role: user.role, sellType: user.sellType } });
});

app.get('/api/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.sub).lean();
  if (!user) return res.status(404).json({ message: 'user not found' });
  return res.json({ email: user.email, role: user.role, sellType: user.sellType });
});

app.get('/api/products', async (_req, res) => {
  const products = await Product.find({}, { _id: 0, __v: 0, sellerId: 0 }).sort({ id: 1 }).lean();
  res.json(products);
});

// Seller: list own products
app.get('/api/seller/products', requireAuth, requireRole('seller'), async (req, res) => {
  const products = await Product.find({ sellerId: req.user.sub }, { _id: 0, __v: 0 }).sort({ updatedAt: -1 }).lean();
  res.json(products);
});

// Seller: create/update product
app.post('/api/products', requireAuth, requireRole('seller'), async (req, res) => {
  const { id, name, category, description, price, stock } = req.body || {};
  if (id == null || !name || price == null || stock == null) {
    return res.status(400).json({ message: 'id, name, price, stock required' });
  }

  const existing = await Product.findOne({ id: Number(id) }).lean();
  if (existing?.sellerId && String(existing.sellerId) !== String(req.user.sub)) {
    return res.status(403).json({ message: 'You can only update your own products' });
  }

  await Product.updateOne(
    { id: Number(id) },
    {
      $set: {
        id: Number(id),
        name: String(name),
        category: category ? String(category) : undefined,
        description: description ? String(description) : undefined,
        price: Number(price),
        stock: Number(stock),
        sellerId: req.user.sub
      }
    },
    { upsert: true }
  );

  return res.status(201).json({ ok: true });
});

// Seller: upload a digital asset file for a product
app.post(
  '/api/products/:id/assets',
  requireAuth,
  requireRole('seller'),
  upload.single('file'),
  async (req, res) => {
    const productId = Number(req.params.id);
    const product = await Product.findOne({ id: productId });
    if (!product) return res.status(404).json({ message: 'product not found' });
    if (!req.file) return res.status(400).json({ message: 'file required' });

    const asset = await Asset.create({
      productId,
      originalName: req.file.originalname,
      filename: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
      uploadedBy: req.user.sub
    });

    return res.status(201).json({
      id: asset._id,
      productId: asset.productId,
      originalName: asset.originalName,
      url: `/uploads/${asset.filename}`
    });
  }
);

app.get('/api/products/:id/assets', async (req, res) => {
  const productId = Number(req.params.id);
  const assets = await Asset.find({ productId }).sort({ createdAt: -1 }).lean();
  return res.json(
    assets.map((a) => ({
      id: a._id,
      productId: a.productId,
      originalName: a.originalName,
      mimeType: a.mimeType,
      size: a.size,
      url: `/uploads/${a.filename}`
    }))
  );
});

// --- Cart ---
app.get('/api/cart', requireAuth, async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user.sub }).lean();
  return res.json(cart?.items || []);
});

app.post('/api/cart/add', requireAuth, async (req, res) => {
  const { productId } = req.body || {};
  if (productId == null) return res.status(400).json({ message: 'productId required' });

  const pid = Number(productId);
  const product = await Product.findOne({ id: pid }).lean();
  if (!product) return res.status(404).json({ message: 'product not found' });
  if (product.stock <= 0) return res.status(400).json({ message: 'sold out' });

  const cart = await Cart.findOneAndUpdate(
    { userId: req.user.sub },
    { $setOnInsert: { userId: req.user.sub, items: [] } },
    { upsert: true, new: true }
  );

  const exists = cart.items.some((i) => i.productId === pid);
  if (!exists) {
    cart.items.push({ productId: pid, qty: 1 });
    await cart.save();
  }

  return res.json(cart.items);
});

app.post('/api/cart/remove', requireAuth, async (req, res) => {
  const { productId } = req.body || {};
  if (productId == null) return res.status(400).json({ message: 'productId required' });

  const pid = Number(productId);
  const cart = await Cart.findOne({ userId: req.user.sub });
  if (!cart) return res.json([]);

  cart.items = cart.items.filter((i) => i.productId !== pid);
  await cart.save();
  return res.json(cart.items);
});

const port = Number(process.env.PORT || 3000);

connectDb()
  .then(() => {
    app.listen(port, () => {
      console.log(`API running on http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  });
