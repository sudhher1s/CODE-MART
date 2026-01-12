import mongoose from 'mongoose';

const ProductSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true, index: true },
    name: { type: String, required: true },
    category: { type: String, trim: true },
    description: { type: String, trim: true },
    price: { type: Number, required: true },
    stock: { type: Number, required: true },
    sellerId: { type: mongoose.Schema.Types.ObjectId }
  },
  { timestamps: true }
);

export const Product = mongoose.models.Product || mongoose.model('Product', ProductSchema);
