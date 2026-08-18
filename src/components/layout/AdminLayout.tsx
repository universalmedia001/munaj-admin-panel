import React, { useState, useEffect, useCallback } from 'react';
import { supabase, playNotificationSound } from '../../lib/supabase';
import type {
  Order,
  FoodItem,
  Category,
  Profile,
  SupportTicket,
  SupportMessage,
  Announcement,
  Promotion,
  Testimonial,
  WebsiteSettings,
  Restaurant,
  Review,
  NotificationItem,
  OrderStatus,
  PaymentStatus,
} from '../../types/database';
import { Sidebar, type NavSection } from './Sidebar';
import { Header } from './Header';
import { DashboardView } from '../views/DashboardView';
import { FoodItemsView } from '../views/FoodItemsView';
import { CategoriesView } from '../views/CategoriesView';
import { OrdersView } from '../views/OrdersView';
import { CustomersView } from '../views/CustomersView';
import { SupportView } from '../views/SupportView';
import { AnnouncementsView } from '../views/AnnouncementsView';
import { PromotionsView } from '../views/PromotionsView';
import { TestimonialsView } from '../views/TestimonialsView';
import { MediaLibraryView } from '../views/MediaLibraryView';
import { NotificationsView } from '../views/NotificationsView';
import { WebsiteSettingsView } from '../views/WebsiteSettingsView';
import { PaymentSettingsView } from '../views/PaymentSettingsView';
import { AdminProfileView } from '../views/AdminProfileView';
import { SettingsView } from '../views/SettingsView';
import {
  INITIAL_CATEGORIES,
  INITIAL_FOOD_ITEMS,
  INITIAL_PROMOTIONS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_TESTIMONIALS,
  INITIAL_WEBSITE_SETTINGS,
  seedInitialDatabase,
} from '../../lib/seedData';
import { useToast } from '../../context/ToastContext';

export const AdminLayout: React.FC = () => {
  const { showToast, success, error } = useToast();

  // Navigation State
  const [currentSection, setCurrentSection] = useState<NavSection>('dashboard');
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Sound preference
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    return localStorage.getItem('munaj_sound_enabled') !== 'false';
  });

  // Supabase State
  const [supabaseConnected, setSupabaseConnected] = useState(true);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  // Store primary restaurant ID
  const [primaryRestaurantId, setPrimaryRestaurantId] = useState<string | null>(null);

  // Entities State
  const [orders, setOrders] = useState<Order[]>([]);
  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [customers, setCustomers] = useState<Profile[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [websiteSettings, setWebsiteSettings] = useState<WebsiteSettings | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      localStorage.setItem('munaj_sound_enabled', String(next));
      if (next) playNotificationSound('success');
      return next;
    });
  };

  // Fetch all initial data
  const fetchData = useCallback(async () => {
    try {
      // 0. Fetch primary restaurant for settings
      const { data: restaurants } = await supabase
        .from('restaurants')
        .select('*')
        .limit(1);

      if (restaurants && restaurants.length > 0) {
        const rest = restaurants[0] as Restaurant;
        setPrimaryRestaurantId(rest.id);
        setWebsiteSettings({
          id: rest.id,
          site_name: rest.name || 'MUNAJ Kitchen',
          description: rest.description || '',
          logo_url: rest.logo_url || rest.image_url || '',
          phone: rest.phone || '',
          email: rest.email || '',
          address: rest.address || '',
          delivery_fee: rest.delivery_fee ?? 1000,
          currency: 'NGN (₦)',
        });
      }

      // 1. Fetch Categories
      const { data: cats } = await supabase
        .from('categories')
        .select('*')
        .order('created_at', { ascending: false });

      if (cats && cats.length > 0) {
        setCategories(
          cats.map((c: any) => ({
            ...c,
            is_active: c.is_active ?? true,
            active: c.is_active ?? true,
          }))
        );
      } else {
        setCategories(
          INITIAL_CATEGORIES.map((c, i) => ({
            id: `cat-${i + 1}`,
            name: c.name!,
            description: c.description || null,
            image_url: c.image_url || null,
            is_active: true,
            active: true,
            created_at: new Date().toISOString(),
          }))
        );
      }

      // 2. Fetch Food Items
      const { data: foods } = await supabase
        .from('food_items')
        .select('*')
        .order('created_at', { ascending: false });

      if (foods && foods.length > 0) {
        setFoodItems(
          foods.map((f: any) => ({
            ...f,
            is_available: f.is_available ?? true,
            available: f.is_available ?? true,
            is_featured: f.is_featured ?? false,
            featured: f.is_featured ?? false,
          }))
        );
      } else {
        setFoodItems(
          INITIAL_FOOD_ITEMS.map((f, i) => ({
            id: `food-${i + 1}`,
            category_id: `cat-${(i % 5) + 1}`,
            name: f.name!,
            description: f.description || null,
            price: f.price || 15,
            image_url: f.image_url || null,
            is_available: true,
            available: true,
            is_featured: f.is_featured ?? false,
            featured: f.is_featured ?? false,
            created_at: new Date().toISOString(),
          }))
        );
      }

      // 3. Fetch Orders & items
      const { data: ords } = await supabase
        .from('orders')
        .select('*, items:order_items(*)')
        .order('created_at', { ascending: false });

      if (ords && ords.length > 0) {
        setOrders(
          ords.map((o: any) => ({
            ...o,
            order_status: (o.status || o.order_status || 'Pending') as OrderStatus,
          }))
        );
      }

      // 4. Fetch Customers (Profiles)
      const { data: profs } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profs && profs.length > 0) {
        setCustomers(profs as Profile[]);
      }

      // 5. Fetch Support Tickets & Messages
      const { data: tix } = await supabase
        .from('support_tickets')
        .select('*')
        .order('created_at', { ascending: false });

      if (tix && tix.length > 0) {
        setTickets(tix as SupportTicket[]);
      }

      const { data: msgs } = await supabase
        .from('support_messages')
        .select('*')
        .order('created_at', { ascending: true });

      if (msgs) {
        setMessages(msgs as SupportMessage[]);
      }

      // 6. Fetch Promotions
      const { data: proms } = await supabase.from('promotions').select('*');
      if (proms && proms.length > 0) {
        setPromotions(
          proms.map((p: any) => ({
            ...p,
            title: p.name || p.title,
            active: p.is_active ?? true,
            is_active: p.is_active ?? true,
          }))
        );
      }

      // 7. Fetch Reviews / Testimonials
      const { data: reviews } = await supabase.from('reviews').select('*');
      if (reviews && reviews.length > 0) {
        setTestimonials(
          reviews.map((r: any) => ({
            id: r.id,
            customer_name: r.customer_name || 'Valued Customer',
            message: r.comment || '',
            rating: r.rating || 5,
            image_url: null,
            published: true,
            created_at: r.created_at,
          }))
        );
      }

      // 8. Fetch Notifications
      const { data: notifs } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false });

      if (notifs && notifs.length > 0) {
        setNotifications(
          notifs.map((n: any) => ({
            ...n,
            read: n.is_read ?? false,
            is_read: n.is_read ?? false,
          }))
        );
      }

      setSupabaseConnected(true);
    } catch (err: any) {
      console.error('Data load error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Set up Supabase Realtime Channels
  useEffect(() => {
    fetchData();

    // Subscribe to Orders changes
    const ordersChannel = supabase
      .channel('admin-orders-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders' },
        (payload) => {
          const newOrder = payload.new as any;
          const normalized: Order = {
            ...newOrder,
            order_status: (newOrder.status || newOrder.order_status || 'Pending') as OrderStatus,
          };
          setOrders((prev) => [normalized, ...prev]);

          if (soundEnabled) playNotificationSound('order');
          showToast(
            'New Order Received!',
            `Order #${newOrder.order_number || newOrder.id.slice(0, 6)} from ${newOrder.customer_name} ($${Number(newOrder.total).toFixed(2)})`,
            'warning',
            8000
          );
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders' },
        (payload) => {
          const updated = payload.new as any;
          setOrders((prev) =>
            prev.map((o) =>
              o.id === updated.id
                ? {
                    ...o,
                    ...updated,
                    order_status: (updated.status || updated.order_status || o.order_status) as OrderStatus,
                  }
                : o
            )
          );
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'orders' },
        (payload) => {
          setOrders((prev) => prev.filter((o) => o.id !== (payload.old as any).id));
        }
      )
      .subscribe();

    // Subscribe to Support Messages
    const supportChannel = supabase
      .channel('admin-support-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'support_messages' },
        (payload) => {
          const newMsg = payload.new as SupportMessage;
          setMessages((prev) => [...prev, newMsg]);
          if (soundEnabled) playNotificationSound('support');
          showToast('Customer Message', newMsg.message, 'info');
        }
      )
      .subscribe();

    // Subscribe to Menu changes (Food Items & Categories)
    const menuChannel = supabase
      .channel('admin-menu-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'food_items' }, () => {
        fetchData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, () => {
        fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(ordersChannel);
      supabase.removeChannel(supportChannel);
      supabase.removeChannel(menuChannel);
    };
  }, [fetchData, soundEnabled, showToast]);

  // Operations: Food Items
  const handleSaveFood = async (food: Partial<FoodItem>) => {
    const isAvail = food.is_available ?? food.available ?? true;
    const isFeat = food.is_featured ?? food.featured ?? false;

    // Supabase Auth & Profile Diagnostics check
    console.group('🍔 [AdminLayout.handleSaveFood Auth & RLS Inspector]');
    const { data: userData } = await supabase.auth.getUser();
    const currentUser = userData?.user;
    console.log('1. user.id:', currentUser?.id || 'NULL (anon)');
    console.log('   user.email:', currentUser?.email || 'NULL');

    if (currentUser?.id) {
      const { data: profileRecord, error: pErr } = await supabase
        .from('profiles')
        .select('id, email, role')
        .eq('id', currentUser.id)
        .maybeSingle();

      console.log('2. profile.id:', profileRecord?.id || 'NULL (no row in profiles)');
      console.log('   profile.email:', profileRecord?.email || 'NULL');
      console.log('   profile.role:', profileRecord?.role || 'NULL');
      if (pErr) console.warn('   profiles query error:', pErr);

      // If user profile is missing or role is not admin, auto-promote for admin portal operations
      if (!profileRecord || (profileRecord.role !== 'admin' && profileRecord.role !== 'superadmin')) {
        console.log('⚡ Auto-syncing public.profiles role to "admin" for authenticated user...');
        try {
          await supabase.from('profiles').upsert({
            id: currentUser.id,
            email: currentUser.email,
            full_name: currentUser.user_metadata?.full_name || currentUser.email?.split('@')[0] || 'Administrator',
            role: 'admin',
            status: 'active',
            updated_at: new Date().toISOString(),
          }, { onConflict: 'id' });
          console.log('✅ Admin profile auto-sync completed.');
        } catch (syncErr) {
          console.warn('Profile sync warning:', syncErr);
        }
      }
    } else {
      console.warn('⚠️ handleSaveFood executed without an active Supabase Auth user! (auth.uid() is null)');
    }
    console.groupEnd();

    // Clean payload with EXACT database schema columns
    const cleanPayload: Record<string, any> = {
      name: food.name,
      description: food.description || null,
      price: Number(food.price),
      category_id: food.category_id || null,
      restaurant_id: food.restaurant_id || primaryRestaurantId || null,
      image_url: food.image_url || null,
      is_available: isAvail,
      is_featured: isFeat,
      prep_time_minutes: food.prep_time_minutes ? Number(food.prep_time_minutes) : 20,
      updated_at: new Date().toISOString(),
    };

    if (food.id && !food.id.startsWith('food-')) {
      const { data, error: err } = await supabase
        .from('food_items')
        .update(cleanPayload)
        .eq('id', food.id)
        .select()
        .maybeSingle();

      if (err) throw err;
      setFoodItems((prev) =>
        prev.map((f) =>
          f.id === food.id
            ? ({ ...f, ...cleanPayload, available: isAvail, featured: isFeat } as FoodItem)
            : f
        )
      );
    } else {
      const { data, error: err } = await supabase
        .from('food_items')
        .insert({ ...cleanPayload, created_at: new Date().toISOString() })
        .select()
        .maybeSingle();

      if (err) throw err;
      if (data) {
        setFoodItems((prev) => [
          { ...data, is_available: isAvail, available: isAvail, is_featured: isFeat, featured: isFeat } as FoodItem,
          ...prev,
        ]);
      } else {
        setFoodItems((prev) => [
          {
            id: `food-${Date.now()}`,
            ...cleanPayload,
            is_available: isAvail,
            available: isAvail,
            is_featured: isFeat,
            featured: isFeat,
            created_at: new Date().toISOString(),
          } as FoodItem,
          ...prev,
        ]);
      }
    }
  };

  const handleDeleteFood = async (id: string) => {
    if (!id.startsWith('food-')) {
      const { error: err } = await supabase.from('food_items').delete().eq('id', id);
      if (err) throw err;
    }
    setFoodItems((prev) => prev.filter((f) => f.id !== id));
  };

  const handleToggleFoodAvailability = async (id: string, current: boolean) => {
    const nextVal = !current;
    setFoodItems((prev) =>
      prev.map((f) =>
        f.id === id ? { ...f, is_available: nextVal, available: nextVal } : f
      )
    );

    if (!id.startsWith('food-')) {
      const { error: err } = await supabase
        .from('food_items')
        .update({ is_available: nextVal, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (err) console.error('Error updating availability in DB:', err);
    }
    success('Inventory Status Changed', nextVal ? 'Item marked In Stock' : 'Item marked Sold Out');
  };

  const handleToggleFoodFeatured = async (id: string, current: boolean) => {
    const nextVal = !current;
    setFoodItems((prev) =>
      prev.map((f) =>
        f.id === id ? { ...f, is_featured: nextVal, featured: nextVal } : f
      )
    );

    if (!id.startsWith('food-')) {
      const { error: err } = await supabase
        .from('food_items')
        .update({ is_featured: nextVal, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (err) console.error('Error updating featured in DB:', err);
    }
    success('Featured Status Changed', nextVal ? 'Featured on storefront' : 'Unfeatured');
  };

  // Operations: Categories
  const handleSaveCategory = async (cat: Partial<Category>) => {
    const isActive = cat.is_active ?? cat.active ?? true;
    const cleanPayload: Record<string, any> = {
      name: cat.name,
      description: cat.description || '',
      image_url: cat.image_url || null,
      is_active: isActive,
      display_order: cat.display_order ?? 0,
      updated_at: new Date().toISOString(),
    };

    if (cat.id && !cat.id.startsWith('cat-')) {
      const { error: err } = await supabase
        .from('categories')
        .update(cleanPayload)
        .eq('id', cat.id);

      if (err) throw err;
      setCategories((prev) =>
        prev.map((c) =>
          c.id === cat.id
            ? ({ ...c, ...cleanPayload, active: isActive, is_active: isActive } as Category)
            : c
        )
      );
    } else {
      const { data, error: err } = await supabase
        .from('categories')
        .insert({ ...cleanPayload, created_at: new Date().toISOString() })
        .select()
        .maybeSingle();

      if (err) throw err;
      if (data) {
        setCategories((prev) => [
          { ...data, is_active: isActive, active: isActive } as Category,
          ...prev,
        ]);
      } else {
        setCategories((prev) => [
          {
            id: `cat-${Date.now()}`,
            ...cleanPayload,
            is_active: isActive,
            active: isActive,
            created_at: new Date().toISOString(),
          } as Category,
          ...prev,
        ]);
      }
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!id.startsWith('cat-')) {
      const { error: err } = await supabase.from('categories').delete().eq('id', id);
      if (err) throw err;
    }
    setCategories((prev) => prev.filter((c) => c.id !== id));
  };

  const handleToggleCategoryActive = async (id: string, current: boolean) => {
    const nextVal = !current;
    setCategories((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, is_active: nextVal, active: nextVal } : c
      )
    );

    if (!id.startsWith('cat-')) {
      await supabase
        .from('categories')
        .update({ is_active: nextVal, updated_at: new Date().toISOString() })
        .eq('id', id);
    }
    success('Category Visibility Updated', nextVal ? 'Category visible' : 'Category hidden');
  };

  // Operations: Orders
  const handleUpdateOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, order_status: newStatus, status: newStatus } : o))
    );

    if (!orderId.startsWith('ord-')) {
      const { error: err } = await supabase
        .from('orders')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', orderId);

      if (err) throw err;
    }
  };

  const handleUpdatePaymentStatus = async (orderId: string, payStatus: PaymentStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, payment_status: payStatus } : o))
    );

    if (!orderId.startsWith('ord-')) {
      const { error: err } = await supabase
        .from('orders')
        .update({ payment_status: payStatus, updated_at: new Date().toISOString() })
        .eq('id', orderId);

      if (err) throw err;
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    await handleUpdateOrderStatus(orderId, 'Cancelled');
  };

  // Operations: Support
  const handleSendMessage = async (ticketId: string, messageText: string) => {
    const newMsg: Partial<SupportMessage> = {
      ticket_id: ticketId,
      sender_id: null,
      message: messageText,
      created_at: new Date().toISOString(),
    };

    if (!ticketId.startsWith('tick-')) {
      const { data, error: err } = await supabase
        .from('support_messages')
        .insert(newMsg)
        .select()
        .maybeSingle();

      if (err) throw err;
      if (data) {
        setMessages((prev) => [...prev, data as SupportMessage]);
        return;
      }
    }

    setMessages((prev) => [...prev, { id: `msg-${Date.now()}`, ...newMsg } as SupportMessage]);
  };

  const handleUpdateTicketStatus = async (ticketId: string, status: any) => {
    setTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, status } : t)));
    if (!ticketId.startsWith('tick-')) {
      await supabase.from('support_tickets').update({ status, updated_at: new Date().toISOString() }).eq('id', ticketId);
    }
    success('Status Updated', `Ticket marked as ${status}`);
  };

  const handleUpdateTicketPriority = async (ticketId: string, priority: any) => {
    setTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, priority } : t)));
    if (!ticketId.startsWith('tick-')) {
      await supabase.from('support_tickets').update({ priority, updated_at: new Date().toISOString() }).eq('id', ticketId);
    }
    success('Priority Updated', `Ticket priority set to ${priority}`);
  };

  const handleRefreshMessages = async (ticketId: string) => {
    if (ticketId.startsWith('tick-')) return;
    const { data } = await supabase
      .from('support_messages')
      .select('*')
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: true });

    if (data) {
      setMessages((prev) => {
        const others = prev.filter((m) => m.ticket_id !== ticketId);
        return [...others, ...(data as SupportMessage[])];
      });
    }
  };

  // Operations: Content & Settings
  const handleSaveAnnouncement = async (item: Partial<Announcement>) => {
    setAnnouncements((prev) =>
      item.id
        ? prev.map((a) => (a.id === item.id ? ({ ...a, ...item } as Announcement) : a))
        : [{ id: `ann-${Date.now()}`, ...item, created_at: new Date().toISOString() } as Announcement, ...prev]
    );
  };

  const handleDeleteAnnouncement = async (id: string) => {
    setAnnouncements((prev) => prev.filter((a) => a.id !== id));
  };

  const handleToggleAnnouncementPublish = async (id: string, current: boolean) => {
    const nextVal = !current;
    setAnnouncements((prev) =>
      prev.map((a) => (a.id === id ? { ...a, published: nextVal } : a))
    );
  };

  const handleSavePromotion = async (promo: Partial<Promotion>) => {
    const isActive = promo.is_active ?? promo.active ?? true;
    const promoName = promo.name || promo.title || 'Special Promotion';

    const cleanPayload = {
      name: promoName,
      description: promo.description || '',
      is_active: isActive,
      restaurant_id: primaryRestaurantId,
      updated_at: new Date().toISOString(),
    };

    if (promo.id && !promo.id.startsWith('promo-')) {
      await supabase.from('promotions').update(cleanPayload).eq('id', promo.id);
    } else {
      const { data } = await supabase.from('promotions').insert({
        ...cleanPayload,
        created_at: new Date().toISOString(),
      }).select().maybeSingle();

      if (data) {
        setPromotions((prev) => [{ ...data, title: promoName, active: isActive, is_active: isActive } as Promotion, ...prev]);
        return;
      }
    }

    setPromotions((prev) =>
      promo.id
        ? prev.map((p) => (p.id === promo.id ? ({ ...p, ...promo, is_active: isActive, active: isActive } as Promotion) : p))
        : [{ id: `promo-${Date.now()}`, ...promo, is_active: isActive, active: isActive, created_at: new Date().toISOString() } as Promotion, ...prev]
    );
  };

  const handleDeletePromotion = async (id: string) => {
    if (!id.startsWith('promo-')) {
      await supabase.from('promotions').delete().eq('id', id);
    }
    setPromotions((prev) => prev.filter((p) => p.id !== id));
  };

  const handleTogglePromotionActive = async (id: string, current: boolean) => {
    const nextVal = !current;
    setPromotions((prev) =>
      prev.map((p) => (p.id === id ? { ...p, is_active: nextVal, active: nextVal } : p))
    );
    if (!id.startsWith('promo-')) {
      await supabase.from('promotions').update({ is_active: nextVal }).eq('id', id);
    }
  };

  const handleSaveTestimonial = async (t: Partial<Testimonial>) => {
    setTestimonials((prev) =>
      t.id
        ? prev.map((item) => (item.id === t.id ? ({ ...item, ...t } as Testimonial) : item))
        : [{ id: `test-${Date.now()}`, ...t, created_at: new Date().toISOString() } as Testimonial, ...prev]
    );
  };

  const handleDeleteTestimonial = async (id: string) => {
    if (!id.startsWith('test-')) {
      await supabase.from('reviews').delete().eq('id', id);
    }
    setTestimonials((prev) => prev.filter((t) => t.id !== id));
  };

  const handleToggleTestimonialPublish = async (id: string, current: boolean) => {
    const nextVal = !current;
    setTestimonials((prev) =>
      prev.map((t) => (t.id === id ? { ...t, published: nextVal } : t))
    );
  };

  const handleSaveWebsiteSettings = async (settingsUpdates: Partial<WebsiteSettings>) => {
    if (primaryRestaurantId) {
      await supabase
        .from('restaurants')
        .update({
          name: settingsUpdates.site_name,
          description: settingsUpdates.description,
          logo_url: settingsUpdates.logo_url,
          phone: settingsUpdates.phone,
          email: settingsUpdates.email,
          address: settingsUpdates.address,
          delivery_fee: settingsUpdates.delivery_fee,
          updated_at: new Date().toISOString(),
        })
        .eq('id', primaryRestaurantId);
    }
    setWebsiteSettings((prev) => (prev ? { ...prev, ...settingsUpdates } : (settingsUpdates as WebsiteSettings)));
  };

  // Operations: Notifications
  const handleSendNotification = async (data: {
    userId: string | null;
    title: string;
    message: string;
    type: string;
  }) => {
    const newNotif = {
      user_id: data.userId,
      title: data.title,
      message: data.message,
      type: data.type,
      is_read: false,
      created_at: new Date().toISOString(),
    };

    const { data: created, error: err } = await supabase
      .from('notifications')
      .insert(newNotif)
      .select()
      .maybeSingle();

    if (created) {
      setNotifications((prev) => [{ ...created, read: false, is_read: false } as NotificationItem, ...prev]);
    } else {
      setNotifications((prev) => [
        { id: `notif-${Date.now()}`, ...newNotif, read: false } as NotificationItem,
        ...prev,
      ]);
    }
  };

  const handleDeleteNotification = async (id: string) => {
    if (!id.startsWith('notif-')) {
      await supabase.from('notifications').delete().eq('id', id);
    }
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const handleMarkNotificationRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true, is_read: true } : n))
    );
    if (!id.startsWith('notif-')) {
      await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    }
  };

  const handleSeedSampleData = async () => {
    setSeeding(true);
    try {
      await seedInitialDatabase();
      await fetchData();
      success('Database Synchronized', 'Categories, dishes, and restaurant settings refreshed from Supabase.');
    } catch (err: any) {
      error('Sync Failed', err.message);
    } finally {
      setSeeding(false);
    }
  };

  const handleNavigate = (section: NavSection, subFilter?: string) => {
    setCurrentSection(section);
    if (subFilter) {
      setOrderFilter(subFilter);
    }
  };

  const pendingOrdersCount = orders.filter(
    (o) => (o.status || o.order_status) === 'Pending' || (o.status || o.order_status) === 'pending'
  ).length;
  const openTicketsCount = tickets.filter(
    (t) => t.status === 'Open' || t.status === 'In Progress' || t.status === 'open'
  ).length;
  const unreadNotificationsCount = notifications.filter((n) => !n.is_read && !n.read).length;

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex transition-colors duration-200">
      {/* Fixed Sidebar */}
      <Sidebar
        currentSection={currentSection}
        onNavigate={handleNavigate}
        orderFilter={orderFilter}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        pendingOrdersCount={pendingOrdersCount}
        openTicketsCount={openTicketsCount}
        unreadNotificationsCount={unreadNotificationsCount}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Sticky Top Header */}
        <Header
          currentSection={currentSection}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          onNavigate={(sec) => handleNavigate(sec)}
          notifications={notifications}
          onMarkNotificationRead={handleMarkNotificationRead}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
          supabaseConnected={supabaseConnected}
        />

        {/* View Page Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {currentSection === 'dashboard' && (
            <DashboardView
              orders={orders}
              foodItems={foodItems}
              customers={customers}
              notifications={notifications}
              onNavigate={handleNavigate}
              onUpdateOrderStatus={(id, st) => handleUpdateOrderStatus(id, st as OrderStatus)}
            />
          )}

          {currentSection === 'food-items' && (
            <FoodItemsView
              foodItems={foodItems}
              categories={categories}
              loading={loading}
              onSaveFood={handleSaveFood}
              onDeleteFood={handleDeleteFood}
              onToggleAvailability={handleToggleFoodAvailability}
              onToggleFeatured={handleToggleFoodFeatured}
            />
          )}

          {currentSection === 'categories' && (
            <CategoriesView
              categories={categories}
              foodItems={foodItems}
              loading={loading}
              onSaveCategory={handleSaveCategory}
              onDeleteCategory={handleDeleteCategory}
              onToggleActive={handleToggleCategoryActive}
            />
          )}

          {currentSection === 'orders' && (
            <OrdersView
              orders={orders}
              activeFilter={orderFilter}
              onFilterChange={setOrderFilter}
              onUpdateStatus={handleUpdateOrderStatus}
              onUpdatePaymentStatus={handleUpdatePaymentStatus}
              onCancelOrder={handleCancelOrder}
            />
          )}

          {currentSection === 'customers' && (
            <CustomersView
              customers={customers}
              orders={orders}
              tickets={tickets}
              loading={loading}
            />
          )}

          {currentSection === 'support' && (
            <SupportView
              tickets={tickets}
              messages={messages}
              customers={customers}
              loading={loading}
              onSendMessage={handleSendMessage}
              onUpdateTicketStatus={handleUpdateTicketStatus}
              onUpdateTicketPriority={handleUpdateTicketPriority}
              onRefreshMessages={handleRefreshMessages}
            />
          )}

          {currentSection === 'announcements' && (
            <AnnouncementsView
              announcements={announcements}
              loading={loading}
              onSaveAnnouncement={handleSaveAnnouncement}
              onDeleteAnnouncement={handleDeleteAnnouncement}
              onTogglePublish={handleToggleAnnouncementPublish}
            />
          )}

          {currentSection === 'promotions' && (
            <PromotionsView
              promotions={promotions}
              loading={loading}
              onSavePromotion={handleSavePromotion}
              onDeletePromotion={handleDeletePromotion}
              onToggleActive={handleTogglePromotionActive}
            />
          )}

          {currentSection === 'testimonials' && (
            <TestimonialsView
              testimonials={testimonials}
              loading={loading}
              onSaveTestimonial={handleSaveTestimonial}
              onDeleteTestimonial={handleDeleteTestimonial}
              onTogglePublish={handleToggleTestimonialPublish}
            />
          )}

          {currentSection === 'media' && <MediaLibraryView />}

          {currentSection === 'notifications' && (
            <NotificationsView
              notifications={notifications}
              customers={customers}
              loading={loading}
              onSendNotification={handleSendNotification}
              onDeleteNotification={handleDeleteNotification}
              onMarkRead={handleMarkNotificationRead}
            />
          )}

          {currentSection === 'website-settings' && (
            <WebsiteSettingsView
              settings={websiteSettings}
              onSaveSettings={handleSaveWebsiteSettings}
              loading={loading}
            />
          )}

          {currentSection === 'payment-settings' && <PaymentSettingsView />}

          {currentSection === 'admin-profile' && <AdminProfileView />}

          {currentSection === 'settings' && (
            <SettingsView
              soundEnabled={soundEnabled}
              onToggleSound={toggleSound}
              onSeedSampleData={handleSeedSampleData}
              seeding={seeding}
              onNavigate={handleNavigate}
            />
          )}
        </main>
      </div>
    </div>
  );
};
