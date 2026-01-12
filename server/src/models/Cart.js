import mongoose from 'mongoose';

const CartSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true, index: true },
    items: [{ productId: { type: Number, required: true }, qty: { type: Number, default: 1 } }]
  },
  { timestamps: true }
);

export const Cart = mongoose.models.Cart || mongoose.model('Cart', CartSchema);
