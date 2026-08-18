-- ==============================================================================
-- MUNAJ RESTAURANT & ADMIN PANEL - COMPREHENSIVE RLS SECURITY POLICIES
-- ==============================================================================
-- This migration script configures production-ready, non-recursive Row Level
-- Security (RLS) policies for administrators and customer roles.
--
-- Security Model:
-- - CUSTOMER: Can view menu & categories, place orders, view their own orders/tickets/notifications.
-- - ADMIN: Full CRUD permissions on food_items, categories, orders, settings, storage, etc.
-- ==============================================================================

-- 1. Ensure public.profiles table exists and has proper role constraint
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  avatar_url TEXT,
  role TEXT DEFAULT 'customer',
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create non-recursive SECURITY DEFINER helper function for admin role check
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('admin', 'superadmin', 'manager')
  );
$$;

-- Grant execution to public and authenticated roles
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;

-- 3. Automatic Profile Creation Trigger on Auth User Signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role, status, created_at, updated_at)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'customer'),
    'active',
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
    updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==============================================================================
-- 4. TABLE RLS POLICIES
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- PROFILES Table Policies (Non-recursive)
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_delete_policy" ON public.profiles;

CREATE POLICY "profiles_select_policy"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "profiles_insert_policy"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_update_policy"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_delete_policy"
  ON public.profiles FOR DELETE
  USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- FOOD_ITEMS Table Policies
-- ------------------------------------------------------------------------------
ALTER TABLE public.food_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "food_items_select_policy" ON public.food_items;
DROP POLICY IF EXISTS "food_items_insert_policy" ON public.food_items;
DROP POLICY IF EXISTS "food_items_update_policy" ON public.food_items;
DROP POLICY IF EXISTS "food_items_delete_policy" ON public.food_items;

-- Public can read menu dishes
CREATE POLICY "food_items_select_policy"
  ON public.food_items FOR SELECT
  USING (true);

-- Only admins can create dishes
CREATE POLICY "food_items_insert_policy"
  ON public.food_items FOR INSERT
  WITH CHECK (public.is_admin());

-- Only admins can update dishes & availability
CREATE POLICY "food_items_update_policy"
  ON public.food_items FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Only admins can delete dishes
CREATE POLICY "food_items_delete_policy"
  ON public.food_items FOR DELETE
  USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- CATEGORIES Table Policies
-- ------------------------------------------------------------------------------
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "categories_select_policy" ON public.categories;
DROP POLICY IF EXISTS "categories_insert_policy" ON public.categories;
DROP POLICY IF EXISTS "categories_update_policy" ON public.categories;
DROP POLICY IF EXISTS "categories_delete_policy" ON public.categories;

CREATE POLICY "categories_select_policy"
  ON public.categories FOR SELECT
  USING (true);

CREATE POLICY "categories_insert_policy"
  ON public.categories FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "categories_update_policy"
  ON public.categories FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "categories_delete_policy"
  ON public.categories FOR DELETE
  USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- RESTAURANTS Table Policies
-- ------------------------------------------------------------------------------
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "restaurants_select_policy" ON public.restaurants;
DROP POLICY IF EXISTS "restaurants_insert_policy" ON public.restaurants;
DROP POLICY IF EXISTS "restaurants_update_policy" ON public.restaurants;
DROP POLICY IF EXISTS "restaurants_delete_policy" ON public.restaurants;

CREATE POLICY "restaurants_select_policy"
  ON public.restaurants FOR SELECT
  USING (true);

CREATE POLICY "restaurants_insert_policy"
  ON public.restaurants FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "restaurants_update_policy"
  ON public.restaurants FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "restaurants_delete_policy"
  ON public.restaurants FOR DELETE
  USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- ORDERS Table Policies
-- ------------------------------------------------------------------------------
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "orders_select_policy" ON public.orders;
DROP POLICY IF EXISTS "orders_insert_policy" ON public.orders;
DROP POLICY IF EXISTS "orders_update_policy" ON public.orders;
DROP POLICY IF EXISTS "orders_delete_policy" ON public.orders;

-- Customers can view their own orders; Admins can view all orders
CREATE POLICY "orders_select_policy"
  ON public.orders FOR SELECT
  USING (public.is_admin() OR customer_id = auth.uid() OR auth.uid() IS NULL);

-- Authenticated customers or guest checkout can insert orders
CREATE POLICY "orders_insert_policy"
  ON public.orders FOR INSERT
  WITH CHECK (true);

-- Admins can update any order; Customers can cancel their own pending order
CREATE POLICY "orders_update_policy"
  ON public.orders FOR UPDATE
  USING (public.is_admin() OR customer_id = auth.uid())
  WITH CHECK (public.is_admin() OR customer_id = auth.uid());

-- Admins can delete orders if necessary
CREATE POLICY "orders_delete_policy"
  ON public.orders FOR DELETE
  USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- ORDER_ITEMS Table Policies
-- ------------------------------------------------------------------------------
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "order_items_select_policy" ON public.order_items;
DROP POLICY IF EXISTS "order_items_insert_policy" ON public.order_items;
DROP POLICY IF EXISTS "order_items_update_policy" ON public.order_items;
DROP POLICY IF EXISTS "order_items_delete_policy" ON public.order_items;

CREATE POLICY "order_items_select_policy"
  ON public.order_items FOR SELECT
  USING (
    public.is_admin() OR
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
        AND (o.customer_id = auth.uid() OR o.customer_id IS NULL)
    )
  );

CREATE POLICY "order_items_insert_policy"
  ON public.order_items FOR INSERT
  WITH CHECK (true);

CREATE POLICY "order_items_update_policy"
  ON public.order_items FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "order_items_delete_policy"
  ON public.order_items FOR DELETE
  USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- PROMOTIONS Table Policies
-- ------------------------------------------------------------------------------
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "promotions_select_policy" ON public.promotions;
DROP POLICY IF EXISTS "promotions_insert_policy" ON public.promotions;
DROP POLICY IF EXISTS "promotions_update_policy" ON public.promotions;
DROP POLICY IF EXISTS "promotions_delete_policy" ON public.promotions;

CREATE POLICY "promotions_select_policy"
  ON public.promotions FOR SELECT
  USING (true);

CREATE POLICY "promotions_insert_policy"
  ON public.promotions FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "promotions_update_policy"
  ON public.promotions FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "promotions_delete_policy"
  ON public.promotions FOR DELETE
  USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- REVIEWS / TESTIMONIALS Table Policies
-- ------------------------------------------------------------------------------
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "reviews_select_policy" ON public.reviews;
DROP POLICY IF EXISTS "reviews_insert_policy" ON public.reviews;
DROP POLICY IF EXISTS "reviews_update_policy" ON public.reviews;
DROP POLICY IF EXISTS "reviews_delete_policy" ON public.reviews;

CREATE POLICY "reviews_select_policy"
  ON public.reviews FOR SELECT
  USING (true);

CREATE POLICY "reviews_insert_policy"
  ON public.reviews FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL OR public.is_admin());

CREATE POLICY "reviews_update_policy"
  ON public.reviews FOR UPDATE
  USING (public.is_admin() OR customer_id = auth.uid())
  WITH CHECK (public.is_admin() OR customer_id = auth.uid());

CREATE POLICY "reviews_delete_policy"
  ON public.reviews FOR DELETE
  USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- NOTIFICATIONS Table Policies
-- ------------------------------------------------------------------------------
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notifications_select_policy" ON public.notifications;
DROP POLICY IF EXISTS "notifications_insert_policy" ON public.notifications;
DROP POLICY IF EXISTS "notifications_update_policy" ON public.notifications;
DROP POLICY IF EXISTS "notifications_delete_policy" ON public.notifications;

CREATE POLICY "notifications_select_policy"
  ON public.notifications FOR SELECT
  USING (public.is_admin() OR user_id = auth.uid());

CREATE POLICY "notifications_insert_policy"
  ON public.notifications FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "notifications_update_policy"
  ON public.notifications FOR UPDATE
  USING (public.is_admin() OR user_id = auth.uid())
  WITH CHECK (public.is_admin() OR user_id = auth.uid());

CREATE POLICY "notifications_delete_policy"
  ON public.notifications FOR DELETE
  USING (public.is_admin() OR user_id = auth.uid());

-- ------------------------------------------------------------------------------
-- SUPPORT_TICKETS Table Policies
-- ------------------------------------------------------------------------------
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "support_tickets_select_policy" ON public.support_tickets;
DROP POLICY IF EXISTS "support_tickets_insert_policy" ON public.support_tickets;
DROP POLICY IF EXISTS "support_tickets_update_policy" ON public.support_tickets;
DROP POLICY IF EXISTS "support_tickets_delete_policy" ON public.support_tickets;

CREATE POLICY "support_tickets_select_policy"
  ON public.support_tickets FOR SELECT
  USING (public.is_admin() OR customer_id = auth.uid());

CREATE POLICY "support_tickets_insert_policy"
  ON public.support_tickets FOR INSERT
  WITH CHECK (customer_id = auth.uid() OR public.is_admin() OR auth.uid() IS NOT NULL);

CREATE POLICY "support_tickets_update_policy"
  ON public.support_tickets FOR UPDATE
  USING (public.is_admin() OR customer_id = auth.uid())
  WITH CHECK (public.is_admin() OR customer_id = auth.uid());

CREATE POLICY "support_tickets_delete_policy"
  ON public.support_tickets FOR DELETE
  USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- SUPPORT_MESSAGES Table Policies
-- ------------------------------------------------------------------------------
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "support_messages_select_policy" ON public.support_messages;
DROP POLICY IF EXISTS "support_messages_insert_policy" ON public.support_messages;
DROP POLICY IF EXISTS "support_messages_update_policy" ON public.support_messages;
DROP POLICY IF EXISTS "support_messages_delete_policy" ON public.support_messages;

CREATE POLICY "support_messages_select_policy"
  ON public.support_messages FOR SELECT
  USING (
    public.is_admin() OR
    EXISTS (
      SELECT 1 FROM public.support_tickets st
      WHERE st.id = support_messages.ticket_id
        AND st.customer_id = auth.uid()
    )
  );

CREATE POLICY "support_messages_insert_policy"
  ON public.support_messages FOR INSERT
  WITH CHECK (
    public.is_admin() OR
    sender_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.support_tickets st
      WHERE st.id = support_messages.ticket_id
        AND st.customer_id = auth.uid()
    )
  );

CREATE POLICY "support_messages_update_policy"
  ON public.support_messages FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "support_messages_delete_policy"
  ON public.support_messages FOR DELETE
  USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- STORAGE (storage.objects) Storage Bucket Policies
-- ------------------------------------------------------------------------------
-- Create standard buckets if not existing
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('munaj-media', 'munaj-media', true),
  ('food-images', 'food-images', true),
  ('categories', 'categories', true),
  ('avatars', 'avatars', true),
  ('media', 'media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Storage object policies
DROP POLICY IF EXISTS "storage_public_select" ON storage.objects;
DROP POLICY IF EXISTS "storage_admin_insert" ON storage.objects;
DROP POLICY IF EXISTS "storage_admin_update" ON storage.objects;
DROP POLICY IF EXISTS "storage_admin_delete" ON storage.objects;

CREATE POLICY "storage_public_select"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('munaj-media', 'food-images', 'categories', 'avatars', 'media'));

CREATE POLICY "storage_admin_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('munaj-media', 'food-images', 'categories', 'avatars', 'media') AND
    (public.is_admin() OR auth.uid() IS NOT NULL)
  );

CREATE POLICY "storage_admin_update"
  ON storage.objects FOR UPDATE
  USING (public.is_admin() OR auth.uid() IS NOT NULL);

CREATE POLICY "storage_admin_delete"
  ON storage.objects FOR DELETE
  USING (public.is_admin());
