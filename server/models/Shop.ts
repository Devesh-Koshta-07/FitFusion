import mongoose, { Schema, Document } from 'mongoose';

// --- Product ---
export interface IProduct extends Document {
  slug: string;
  name: string;
  brand?: string;
  description: string;
  shortDescription: string;
  category: string;
  price: number;
  compareAtPrice?: number;
  images: string[];
  variants: Array<{ name: string; options: string[] }>;
  stock: number;
  sku: string;
  rating: number;
  reviewCount: number;
  isActive: boolean;
  tags: string[];
  subscriptionAvailable: boolean;
  unitLabel?: string;
  origin?: string;
  highlights: string[];
  nutritionHighlights: Array<{ label: string; value: string }>;
}

const ProductSchema = new Schema<IProduct>({
  slug: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  brand: String,
  description: { type: String, required: true },
  shortDescription: String,
  category: { type: String, required: true },
  price: { type: Number, required: true },
  compareAtPrice: Number,
  images: [String],
  variants: [{ name: String, options: [String] }],
  stock: { type: Number, default: 0 },
  sku: { type: String, unique: true },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  tags: [String],
  subscriptionAvailable: { type: Boolean, default: false },
  unitLabel: String,
  origin: String,
  highlights: [String],
  nutritionHighlights: [{ label: String, value: String }],
}, { timestamps: true });

ProductSchema.index({ name: 'text', description: 'text', shortDescription: 'text', tags: 'text' });
ProductSchema.index({ category: 1 });

export const Product = mongoose.model<IProduct>('Product', ProductSchema);

// --- Order ---
export interface IOrderItem {
  productId: mongoose.Types.ObjectId;
  name: string;
  price: number;
  quantity: number;
  variant?: string;
}

export interface IOrder extends Document {
  userId: mongoose.Types.ObjectId;
  items: IOrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  status: 'placed' | 'packed' | 'shipped' | 'delivered' | 'cancelled';
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
  paymentId?: string;
  razorpayOrderId?: string;
  shippingAddress: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
    lat?: number;
    lng?: number;
  };
  couponCode?: string;
  estimatedDelivery?: Date;
  deliveredAt?: Date;
  trackingNumber?: string;
}

const OrderSchema = new Schema<IOrder>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{
    productId: { type: Schema.Types.ObjectId, ref: 'Product' },
    name: String,
    price: Number,
    quantity: Number,
    variant: String,
  }],
  subtotal: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  total: { type: Number, required: true },
  status: { type: String, enum: ['placed', 'packed', 'shipped', 'delivered', 'cancelled'], default: 'placed' },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
  paymentId: String,
  razorpayOrderId: String,
  shippingAddress: {
    line1: String,
    line2: String,
    city: String,
    state: String,
    pincode: String,
    lat: Number,
    lng: Number,
  },
  couponCode: String,
  estimatedDelivery: Date,
  deliveredAt: Date,
  trackingNumber: String,
}, { timestamps: true });

OrderSchema.index({ userId: 1, createdAt: -1 });

export const Order = mongoose.model<IOrder>('Order', OrderSchema);

// --- Review ---
export interface IReview extends Document {
  userId: mongoose.Types.ObjectId;
  productId: mongoose.Types.ObjectId;
  orderId: mongoose.Types.ObjectId;
  rating: number;
  text: string;
  isVerified: boolean;
}

const ReviewSchema = new Schema<IReview>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  text: String,
  isVerified: { type: Boolean, default: true },
}, { timestamps: true });

ReviewSchema.index({ productId: 1 });

export const Review = mongoose.model<IReview>('Review', ReviewSchema);

// --- Wishlist ---
export interface IWishlist extends Document {
  userId: mongoose.Types.ObjectId;
  products: mongoose.Types.ObjectId[];
}

const WishlistSchema = new Schema<IWishlist>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  products: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
}, { timestamps: true });

export const Wishlist = mongoose.model<IWishlist>('Wishlist', WishlistSchema);
