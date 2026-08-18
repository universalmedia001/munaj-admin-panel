import { supabase } from './supabase';
import type {
  Category,
  FoodItem,
  Promotion,
  Restaurant,
} from '../types/database';

export const INITIAL_CATEGORIES = [
  {
    name: 'Signature Grills & Steaks',
    description: 'Prime marinated cuts, flame-grilled beef skewers, and tender lamb steaks.',
    image_url: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop&q=80',
    is_active: true,
    display_order: 1,
  },
  {
    name: 'Rice & Regional Specialties',
    description: 'Smoky party jollof rice, fried rice platters, and aromatic spiced pilaf.',
    image_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80',
    is_active: true,
    display_order: 2,
  },
  {
    name: 'Gourmet Burgers & Wraps',
    description: 'Artisan brioche buns, double smashed patties, and crispy chicken wraps.',
    image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&auto=format&fit=crop&q=80',
    is_active: true,
    display_order: 3,
  },
  {
    name: 'Sides & Crispy Wings',
    description: 'Honey-glazed bbq wings, seasoned potato wedges, and crisp plantain fries.',
    image_url: 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=600&auto=format&fit=crop&q=80',
    is_active: true,
    display_order: 4,
  },
  {
    name: 'Fresh Beverages & Juices',
    description: 'Hand-crafted iced teas, tropical citrus coolers, and fresh fruit smoothies.',
    image_url: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&auto=format&fit=crop&q=80',
    is_active: true,
    display_order: 5,
  },
];

export const INITIAL_FOOD_ITEMS = [
  {
    name: 'Flame-Grilled Suya Ribeye Platter',
    description: 'Tender prime beef strips spiced with traditional aromatic peppers, onions, and fresh lime.',
    price: 4500,
    image_url: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop&q=80',
    is_available: true,
    is_featured: true,
    is_popular: true,
    prep_time_minutes: 25,
  },
  {
    name: 'Royal MUNAJ Jollof Rice & Roasted Chicken',
    description: 'Long-grain smoked tomato jollof rice served with golden roasted quarter chicken and sweet plantains.',
    price: 3500,
    image_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80',
    is_available: true,
    is_featured: true,
    is_popular: true,
    prep_time_minutes: 20,
  },
  {
    name: 'Smoked BBQ Chicken Wings (10 pcs)',
    description: 'Crispy jumbo wings tossed in our signature smoky sweet glaze, served with creamy garlic dip.',
    price: 2800,
    image_url: 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=600&auto=format&fit=crop&q=80',
    is_available: true,
    is_featured: true,
    is_popular: false,
    prep_time_minutes: 15,
  },
  {
    name: 'Artisan Double Beef Smash Burger',
    description: 'Two seared beef patties, aged cheddar, caramelised onions, pickled relish and house secret sauce on toasted brioche.',
    price: 3200,
    image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&auto=format&fit=crop&q=80',
    is_available: true,
    is_featured: false,
    is_popular: true,
    prep_time_minutes: 15,
  },
  {
    name: 'Crispy Fried Tilapia & Pepper Sauce',
    description: 'Whole ocean tilapia seasoned and fried to crispy perfection, paired with spicy bell pepper relish.',
    price: 5000,
    image_url: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=600&auto=format&fit=crop&q=80',
    is_available: true,
    is_featured: true,
    is_popular: false,
    prep_time_minutes: 30,
  },
];

export const INITIAL_PROMOTIONS = [
  {
    name: 'Weekend Family Feast Discount',
    description: 'Get 20% off all orders containing 2 or more signature platters.',
    is_active: true,
  },
  {
    name: 'Lunchtime Express Delivery Flash Deal',
    description: '15% off lunch orders placed between 11:30 AM and 2:30 PM.',
    is_active: true,
  },
];

export const INITIAL_ANNOUNCEMENTS = [
  {
    title: 'MUNAJ Extended Late-Night Kitchen Hours',
    message: 'We are delighted to announce our central kitchen now accepts delivery orders until 1:00 AM on Friday and Saturday nights.',
    image_url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&auto=format&fit=crop&q=80',
    published: true,
  },
];

export const INITIAL_TESTIMONIALS = [
  {
    customer_name: 'Marcus Sterling',
    message: 'The Jollof rice and grilled suya ribeye is out of this world. Delivery was under 30 minutes and scorching hot!',
    rating: 5,
    image_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    published: true,
  },
];

export const INITIAL_WEBSITE_SETTINGS = {
  site_name: 'MUNAJ Food Ordering & Dining',
  description: 'Gourmet handcrafted meals, flame-grilled delicacies, and express doorstep delivery.',
  logo_url: '',
  phone: '+234 801 234 5678',
  email: 'orders@munaj.com',
  address: 'Victoria Island Culinary District, Lagos',
  delivery_fee: 1000,
  currency: 'NGN (₦)',
};

export async function seedInitialDatabase() {
  try {
    // 0. Ensure Restaurant exists
    let restaurantId: string | null = null;
    const { data: existingRest } = await supabase.from('restaurants').select('id').limit(1);
    if (existingRest && existingRest.length > 0) {
      restaurantId = existingRest[0].id;
    }

    // 1. Seed Categories if empty
    const { data: existingCats } = await supabase.from('categories').select('id, name');
    let categoryMap: Record<string, string> = {};

    if (!existingCats || existingCats.length === 0) {
      for (const cat of INITIAL_CATEGORIES) {
        const { data } = await supabase
          .from('categories')
          .insert({
            name: cat.name,
            description: cat.description,
            image_url: cat.image_url,
            is_active: cat.is_active,
            display_order: cat.display_order,
          })
          .select()
          .maybeSingle();

        if (data) categoryMap[cat.name] = data.id;
      }
    } else {
      existingCats.forEach((c) => (categoryMap[c.name] = c.id));
    }

    // 2. Seed Food items if empty
    const { data: existingFood } = await supabase.from('food_items').select('id').limit(1);
    if (!existingFood || existingFood.length === 0) {
      const catIds = Object.values(categoryMap);
      const defaultCatId = catIds[0] || null;

      for (let i = 0; i < INITIAL_FOOD_ITEMS.length; i++) {
        const item = INITIAL_FOOD_ITEMS[i];
        await supabase.from('food_items').insert({
          name: item.name,
          description: item.description,
          price: item.price,
          image_url: item.image_url,
          is_available: item.is_available,
          is_featured: item.is_featured,
          is_popular: item.is_popular,
          prep_time_minutes: item.prep_time_minutes,
          category_id: catIds[i % catIds.length] || defaultCatId,
          restaurant_id: restaurantId,
        });
      }
    }
  } catch (err) {
    console.error('Seed error:', err);
  }
}
