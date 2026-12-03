export type MenuCategory =
  | 'pizza'
  | 'burgers'
  | 'wraps'
  | 'pasta'
  | 'sides'
  | 'deals'
  | 'drinks'
  | 'shakes'
  | 'icecream'
  | 'cakes';

export interface SizeOption {
  label: string;
  price: number;
}

export interface MenuItem {
  id: number;
  slug: string;
  name: string;
  category: MenuCategory;
  description: string;
  basePrice: number;
  sizes: SizeOption[];
  imageUrl: string | null;
  isFeatured: boolean;
  isAvailable: boolean;
  prepMinutes: number;
  calories: number;
  spiceLevel: 'Mild' | 'Medium' | 'Hot';
  tagline?: string;
}

export interface CartItem {
  cartKey: string;
  menuItemId: number;
  name: string;
  category: MenuCategory;
  selectedSize: string;
  spiceChoice: string;
  extraCheese: boolean;
  mealUpgrade?: boolean;
  unitPrice: number;
  quantity: number;
  imageUrl: string | null;
}

export type OrderStatus =
  | 'Confirmed'
  | 'Preparing'
  | 'In the Oven'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface OrderLineItem {
  menuItemId: number;
  name: string;
  selectedSize: string;
  spiceChoice: string;
  extraCheese: boolean;
  mealUpgrade?: boolean;
  unitPrice: number;
  quantity: number;
}

export interface OrderRecord {
  id: number;
  orderCode: string;
  customerName: string;
  customerPhoneMasked?: string;
  customerPhone?: string;
  deliveryAddress: string;
  deliveryZone: string;
  fulfillmentType: 'Delivery' | 'Self-Pickup';
  paymentMethod: 'COD' | 'Online Transfer' | 'WhatsApp Confirm';
  notes: string;
  items: OrderLineItem[];
  subtotal: number;
  deliveryFee: number;
  discountAmount: number;
  promoCode: string | null;
  total: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerReview {
  id: number;
  authorName: string;
  neighborhood: string;
  rating: number;
  comment: string;
  verifiedOrderCode: string | null;
  createdAt: string;
}

export interface AdminStats {
  totalOrders: number;
  activeOrders: number;
  deliveredOrders: number;
  totalRevenue: number;
  availableMenuCount: number;
}
