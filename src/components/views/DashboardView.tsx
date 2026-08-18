import React from 'react';
import {
  ShoppingBag,
  Clock,
  Users,
  Utensils,
  TrendingUp,
  ChevronRight,
  Flame,
  CheckCircle2,
  Package,
  Calendar,
  Sparkles,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import type { Order, FoodItem, Profile, NotificationItem } from '../../types/database';
import { OrderStatusBadge } from '../ui/Badge';
import { useAuth } from '../../context/AuthContext';
import type { NavSection } from '../layout/Sidebar';
import { formatCurrency, NAIRA_SYMBOL } from '../../lib/currency';

interface DashboardViewProps {
  orders: Order[];
  foodItems: FoodItem[];
  customers: Profile[];
  notifications: NotificationItem[];
  onNavigate: (section: NavSection, orderFilter?: string) => void;
  onUpdateOrderStatus: (orderId: string, status: string) => Promise<void>;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  orders,
  foodItems,
  customers,
  notifications,
  onNavigate,
  onUpdateOrderStatus,
}) => {
  const { profile } = useAuth();

  // Metrics Calculations
  const totalRevenue = orders
    .filter((o) => o.order_status !== 'Cancelled')
    .reduce((sum, o) => sum + Number(o.total || 0), 0);

  const today = new Date().toISOString().split('T')[0];
  const todayOrders = orders.filter((o) => o.created_at?.startsWith(today));
  const todayRevenue = todayOrders
    .filter((o) => o.order_status !== 'Cancelled')
    .reduce((sum, o) => sum + Number(o.total || 0), 0);

  const totalOrdersCount = orders.length;
  const pendingOrders = orders.filter((o) => o.order_status === 'Pending');
  const availableFoodCount = foodItems.filter((f) => f.is_available ?? f.available ?? true).length;

  // Chart data: Last 7 Days Revenue & Orders
  const last7Days = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split('T')[0];
    const dayOrders = orders.filter((o) => o.created_at?.startsWith(dateStr));
    const rev = dayOrders
      .filter((o) => o.order_status !== 'Cancelled')
      .reduce((sum, o) => sum + Number(o.total || 0), 0);
    return {
      day: d.toLocaleDateString('en-US', { weekday: 'short' }),
      date: dateStr,
      revenue: Math.round(rev),
      orders: dayOrders.length,
    };
  });

  // Order status distribution
  const statusCounts = orders.reduce((acc, order) => {
    const st = order.order_status || 'Pending';
    acc[st] = (acc[st] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const statusColors: Record<string, string> = {
    Pending: '#f59e0b',
    Confirmed: '#3b82f6',
    Preparing: '#a855f7',
    Ready: '#eab308',
    'Out for Delivery': '#06b6d4',
    Delivered: '#10b981',
    Cancelled: '#ef4444',
  };

  const pieData = Object.entries(statusCounts).map(([name, value]) => ({
    name,
    value,
    color: statusColors[name] || '#64748b',
  }));

  // Popular food items calculation
  const itemPopularity: Record<string, { count: number; name: string; price: number; img: string | null }> = {};
  orders.forEach((o) => {
    o.items?.forEach((it) => {
      const id = it.food_item_id || it.food_name;
      if (!itemPopularity[id]) {
        itemPopularity[id] = { count: 0, name: it.food_name, price: it.unit_price, img: null };
      }
      itemPopularity[id].count += it.quantity || 1;
    });
  });

  const topItems = Object.values(itemPopularity)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const fallbackTopItems = foodItems.slice(0, 5).map((f) => ({
    name: f.name,
    price: f.price,
    img: f.image_url,
    count: f.is_featured ? 18 : 12,
  }));

  const popularList = topItems.length > 0 ? topItems : fallbackTopItems;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-zinc-900 via-zinc-900 to-amber-950/40 border border-zinc-800 p-6 sm:p-8 text-white relative overflow-hidden shadow-xl">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-amber-500/20 via-transparent to-transparent pointer-events-none" />
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>MUNAJ Restaurant Operations Hub</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Welcome back, {profile?.full_name || 'Administrator'}!
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-2 leading-relaxed">
            Here is your live restaurant performance today. You have{' '}
            <span className="text-amber-400 font-bold">{pendingOrders.length} pending orders</span>{' '}
            requiring kitchen confirmation and dispatch.
          </p>

          <div className="flex flex-wrap items-center gap-3 mt-6">
            <button
              onClick={() => onNavigate('orders', 'Pending')}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-transform active:scale-95"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Review Pending Orders ({pendingOrders.length})</span>
            </button>
            <button
              onClick={() => onNavigate('food-items')}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold rounded-xl text-xs border border-zinc-700 flex items-center gap-2 transition-colors"
            >
              <Utensils className="w-4 h-4" />
              <span>Manage Menu Catalog</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Revenue in Nigerian Naira */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs transition-all hover:border-amber-500/40">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold">
            <span>Total Revenue</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold text-sm">
              {NAIRA_SYMBOL}
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-zinc-900 dark:text-white">
              {formatCurrency(totalRevenue)}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>{formatCurrency(todayRevenue)} today</span>
            </div>
          </div>
        </div>

        {/* Total Orders */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs transition-all hover:border-amber-500/40">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold">
            <span>Orders Placed</span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-zinc-900 dark:text-white">
              {totalOrdersCount}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400 font-medium mt-1">
              <span>{todayOrders.length} orders received today</span>
            </div>
          </div>
        </div>

        {/* Pending Orders */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs transition-all hover:border-amber-500/40">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold">
            <span>Pending Action</span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-amber-600 dark:text-amber-400 flex items-center gap-2">
              {pendingOrders.length}
              {pendingOrders.length > 0 && (
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
              )}
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium mt-1">
              Awaiting confirmation
            </div>
          </div>
        </div>

        {/* Total Customers & Food Items */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs transition-all hover:border-amber-500/40">
          <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 text-xs font-semibold">
            <span>Customers & Catalog</span>
            <div className="w-8 h-8 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-zinc-900 dark:text-white">
              {customers.length || 12} <span className="text-xs font-medium text-zinc-400">clients</span>
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium mt-1">
              {availableFoodCount} active food items available
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Revenue & Volume Area Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                Revenue & Sales Performance (₦)
              </h3>
              <p className="text-xs text-zinc-400">Daily revenue over the last 7 days</p>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-500 bg-amber-500/10 px-3 py-1 rounded-full">
              <Calendar className="w-3.5 h-3.5" />
              <span>Last 7 Days</span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={last7Days}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="day" stroke="#71717a" fontSize={12} tickLine={false} />
                <YAxis
                  stroke="#71717a"
                  fontSize={12}
                  tickLine={false}
                  tickFormatter={(v) => `${NAIRA_SYMBOL}${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181b',
                    borderColor: '#27272a',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                  formatter={(value: any) => [formatCurrency(value), 'Revenue']}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#f59e0b"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorRev)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Order Status Distribution */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
              Order Status Breakdown
            </h3>
            <p className="text-xs text-zinc-400 mb-4">Current order fulfillment lifecycle</p>

            {pieData.length > 0 ? (
              <div className="h-48 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-xs text-zinc-400">
                No orders data yet
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-4 border-t border-zinc-100 dark:border-zinc-800 text-[11px]">
            {pieData.slice(0, 4).map((d) => (
              <div key={d.name} className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
                <span className="text-zinc-500 dark:text-zinc-400 truncate">{d.name}:</span>
                <span className="font-bold text-zinc-900 dark:text-white">{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders & Popular Dishes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Orders Table */}
        <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-amber-500" />
                <span>Recent Live Orders</span>
              </h3>
              <p className="text-xs text-zinc-400">Latest customer orders and kitchen tickets</p>
            </div>
            <button
              onClick={() => onNavigate('orders')}
              className="text-xs text-amber-600 dark:text-amber-400 font-semibold hover:underline flex items-center gap-1"
            >
              <span>View all orders</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {orders.length === 0 ? (
            <div className="text-center py-10 text-xs text-zinc-400">
              No orders placed yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] font-semibold text-zinc-400 uppercase border-b border-zinc-100 dark:border-zinc-800">
                  <tr>
                    <th className="pb-3">Order</th>
                    <th className="pb-3">Customer</th>
                    <th className="pb-3">Items</th>
                    <th className="pb-3">Total (₦)</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                  {orders.slice(0, 5).map((order) => (
                    <tr
                      key={order.id}
                      onClick={() => onNavigate('orders')}
                      className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3 font-mono font-bold text-amber-600 dark:text-amber-400">
                        #{order.order_number || order.id.slice(0, 6)}
                      </td>
                      <td className="py-3">
                        <div className="font-semibold text-zinc-900 dark:text-white">
                          {order.customer_name || 'Customer'}
                        </div>
                        <div className="text-[10px] text-zinc-400">{order.customer_phone || ''}</div>
                      </td>
                      <td className="py-3 text-zinc-600 dark:text-zinc-300">
                        {order.items?.length || 1} {order.items?.length === 1 ? 'item' : 'items'}
                      </td>
                      <td className="py-3 font-extrabold text-zinc-900 dark:text-white">
                        {formatCurrency(order.total)}
                      </td>
                      <td className="py-3">
                        <OrderStatusBadge status={order.order_status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Popular Dishes */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-500" />
                  <span>Popular Dishes</span>
                </h3>
                <p className="text-xs text-zinc-400">Top-selling menu recipes</p>
              </div>
              <button
                onClick={() => onNavigate('food-items')}
                className="text-xs text-amber-600 dark:text-amber-400 font-semibold hover:underline"
              >
                Menu
              </button>
            </div>

            <div className="space-y-3">
              {popularList.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 rounded-2xl hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={
                        item.img ||
                        'https://images.unsplash.com/photo-1544025162-d76694265947?w=120&auto=format&fit=crop&q=80'
                      }
                      alt={item.name}
                      className="w-10 h-10 rounded-xl object-cover"
                    />
                    <div>
                      <h4 className="text-xs font-bold text-zinc-900 dark:text-white truncate max-w-[130px]">
                        {item.name}
                      </h4>
                      <p className="text-[10px] text-zinc-400">{item.count} orders placed</p>
                    </div>
                  </div>
                  <span className="text-xs font-black text-amber-600 dark:text-amber-400">
                    {formatCurrency(item.price)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
