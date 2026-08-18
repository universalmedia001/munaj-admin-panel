export type UUID = string;

export type UserRole = 'admin' | 'superadmin' | 'manager' | 'customer' | 'staff';

export interface Profile {
  id: UUID;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  role: UserRole | string;
  status: 'active' | 'suspended' | 'pending' | string;
  created_at: string;
  updated_at?: string;
}

export interface Category {
  id: UUID;
  name: string;
  description: string | null;
  image_url: string | null;
  icon?: string | null;
  display_order?: number;
  is_active: boolean; // Exact DB column
  // compatibility alias
  active?: boolean;
  created_at: string;
  updated_at?: string;
  food_count?: number;
}

export interface FoodItem {
  id: UUID;
  restaurant_id?: UUID | null;
  category_id: UUID | null;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  preparation_time?: string | null;
  prep_time_minutes?: number | null;
  is_available: boolean; // Exact DB column (previously was 'available')
  is_popular?: boolean;
  is_featured: boolean; // Exact DB column (previously was 'featured')
  is_trending?: boolean;
  display_order?: number;
  extras?: any[];
  options?: any[];
  // compatibility aliases
  available?: boolean;
  featured?: boolean;
  created_at: string;
  updated_at?: string;
  category?: Category;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Preparing'
  | 'Ready'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type PaymentMethod = 'Cash on Delivery' | 'Pay on Delivery' | 'Card' | 'Transfer' | 'Online';

export interface OrderItem {
  id: UUID;
  order_id: UUID;
  food_item_id: UUID | null;
  food_name?: string;
  quantity: number;
  unit_price: number;
  subtotal?: number;
  options?: any[];
  extras?: any[];
  created_at: string;
  food_item?: FoodItem;
}

export interface Order {
  id: UUID;
  restaurant_id?: UUID | null;
  order_number: string | number;
  customer_id: UUID | null;
  customer_name: string;
  customer_phone: string | null;
  delivery_address: string;
  subtotal: number;
  delivery_fee: number;
  discount?: number;
  total: number;
  payment_method: PaymentMethod | string;
  payment_status: PaymentStatus | string;
  status?: string; // Exact DB column
  order_status?: OrderStatus; // compatibility alias
  created_at: string;
  updated_at?: string;
  items?: OrderItem[];
  customer?: Profile;
}

export interface NotificationItem {
  id: UUID;
  user_id: UUID | null;
  order_id?: UUID | null;
  title: string;
  message: string;
  type: 'order' | 'support' | 'system' | 'promotion' | 'announcement' | string;
  is_read: boolean; // Exact DB column
  read?: boolean; // compatibility alias
  created_at: string;
}

export type TicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed' | 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent' | 'low' | 'medium' | 'high' | 'urgent';

export interface SupportTicket {
  id: UUID;
  customer_id: UUID | null;
  order_id?: UUID | null;
  subject: string;
  category: string;
  status: TicketStatus;
  priority: TicketPriority;
  created_at: string;
  updated_at?: string;
  customer?: Profile;
  last_message?: string;
  unread_count?: number;
}

export interface SupportMessage {
  id: UUID;
  ticket_id: UUID;
  sender_id: UUID | null;
  message: string;
  created_at: string;
  sender?: Profile;
}

export interface Restaurant {
  id: UUID;
  name: string;
  description: string | null;
  logo_url: string | null;
  cover_image_url: string | null;
  image_url: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  cuisine?: string | null;
  rating?: number;
  delivery_fee: number;
  minimum_order?: number;
  estimated_delivery_min?: number;
  estimated_delivery_max?: number;
  is_open: boolean;
  is_active: boolean;
  is_featured?: boolean;
  opening_time?: string | null;
  closing_time?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface Review {
  id: UUID;
  customer_id: UUID | null;
  restaurant_id: UUID | null;
  order_id?: UUID | null;
  food_item_id?: UUID | null;
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at?: string;
  customer?: Profile;
  customer_name?: string;
}

export interface Promotion {
  id: UUID;
  restaurant_id?: UUID | null;
  food_item_id?: UUID | null;
  name: string; // Exact DB column
  title?: string; // compatibility alias
  description: string | null;
  image_url?: string | null;
  discount?: number;
  is_active: boolean; // Exact DB column
  active?: boolean;
  start_date?: string;
  end_date?: string;
  created_at: string;
  updated_at?: string;
}

export interface Announcement {
  id: UUID;
  title: string;
  message: string;
  image_url: string | null;
  published: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Testimonial {
  id: UUID;
  customer_name: string;
  message: string;
  rating: number;
  image_url: string | null;
  published: boolean;
  created_at: string;
}

export interface WebsiteSettings {
  id: UUID;
  site_name: string;
  description: string | null;
  logo_url: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  delivery_fee: number;
  currency: string;
  updated_at?: string;
}

export interface PaymentSettings {
  id?: UUID;
  paystack_enabled: boolean;
  flutterwave_enabled: boolean;
  bank_transfer_enabled: boolean;
  cash_on_delivery_enabled: boolean;
  cash_enabled?: boolean; // compatibility alias for cash_on_delivery_enabled
  bank_name: string;
  account_name: string;
  account_number: string;
  transfer_instructions: string;
  payment_reference_instructions: string;
  currency: string;
  bank_logo?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface MediaItem {
  name: string;
  id?: string;
  updated_at?: string;
  created_at?: string;
  last_accessed_at?: string;
  metadata?: {
    size?: number;
    mimetype?: string;
  };
  publicUrl: string;
  bucket?: string;
}
