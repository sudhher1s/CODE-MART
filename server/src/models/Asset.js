import mongoose from 'mongoose';

const AssetSchema = new mongoose.Schema(
  {
    productId: { type: Number, required: true, index: true },
    originalName: { type: String, required: true },
    filename: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, required: true }
  },
  { timestamps: true }
);

export const Asset = mongoose.models.Asset || mongoose.model('Asset', AssetSchema);
