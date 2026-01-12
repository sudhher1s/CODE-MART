import 'dotenv/config';
import { connectDb } from './db.js';
import { Product } from './models/Product.js';

const seedProducts = [
  { id: 1, name: 'React Dashboard Template', category: 'UI Templates', price: 499, stock: 5 },
  { id: 2, name: 'Python DSA Notes', category: 'Books/Notes', price: 299, stock: 0 },
  { id: 3, name: 'Tailwind UI Kit Pro', category: 'UI Templates', price: 799, stock: 2 },
  { id: 4, name: 'Angular 21 Course', category: 'Course Material', price: 999, stock: 8 },
  { id: 5, name: 'Figma Design System', category: 'UI Templates', price: 199, stock: 1 }
];

async function main() {
  const conn = await connectDb();

  for (const product of seedProducts) {
    await Product.updateOne({ id: product.id }, { $set: product }, { upsert: true });
  }

  const count = await Product.countDocuments();
  console.log(`Seed complete. Products in DB: ${count}`);
  await conn.close();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
