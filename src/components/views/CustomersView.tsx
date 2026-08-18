import React, { useState } from 'react';
import {
  Users,
  Search,
  Mail,
  Phone,
  Calendar,
  ShoppingBag,
  LifeBuoy,
  Eye,
  ShieldCheck,
} from 'lucide-react';
import type { Profile, Order, SupportTicket } from '../../types/database';
import { Modal } from '../ui/Modal';
import { OrderStatusBadge, TicketStatusBadge } from '../ui/Badge';
import { EmptyState } from '../ui/EmptyState';
import { formatCurrency } from '../../lib/currency';

interface CustomersViewProps {
  customers: Profile[];
  orders: Order[];
  tickets: SupportTicket[];
  loading: boolean;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  customers,
  orders,
  tickets,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Profile | null>(null);

  const filteredCustomers = customers.filter((c) => {
    const q = searchQuery.toLowerCase();
    return (
      (c.full_name && c.full_name.toLowerCase().includes(q)) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      (c.phone && c.phone.toLowerCase().includes(q))
    );
  });

  const getCustomerMetrics = (customerId: string, customerEmail?: string | null) => {
    const custOrders = orders.filter(
      (o) => o.customer_id === customerId || (customerEmail && o.customer_name?.toLowerCase().includes(customerEmail.split('@')[0].toLowerCase()))
    );
    const totalSpent = custOrders
      .filter((o) => o.order_status !== 'Cancelled')
      .reduce((sum, o) => sum + Number(o.total || 0), 0);
    const custTickets = tickets.filter((t) => t.customer_id === customerId);

    return {
      orderCount: custOrders.length,
      totalSpent,
      custOrders,
      custTickets,
    };
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-500" />
            <span>Customer Directory ({customers.length})</span>
          </h2>
          <p className="text-xs text-zinc-400">
            View registered clients, their lifetime spending, order records, and open support cases
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, email or phone..."
            className="w-full pl-9 pr-3 py-2 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Table */}
      {filteredCustomers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No customers found"
          description={
            searchQuery
              ? 'No customer records match your search terms.'
              : 'Registered customers will automatically appear here once they create an account.'
          }
        />
      ) : (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 dark:bg-zinc-800/50 text-zinc-400 font-semibold uppercase text-[10px] border-b border-zinc-100 dark:border-zinc-800">
                <tr>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Contact Info</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Total Orders</th>
                  <th className="py-3.5 px-4">Lifetime Spend (₦)</th>
                  <th className="py-3.5 px-4">Registered</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                {filteredCustomers.map((cust) => {
                  const { orderCount, totalSpent } = getCustomerMetrics(cust.id, cust.email);

                  return (
                    <tr
                      key={cust.id}
                      onClick={() => setSelectedCustomer(cust)}
                      className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              cust.avatar_url ||
                              'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80'
                            }
                            alt={cust.full_name || 'Customer'}
                            className="w-9 h-9 rounded-xl object-cover border border-amber-500/20"
                          />
                          <div>
                            <div className="font-bold text-zinc-900 dark:text-white">
                              {cust.full_name || 'Unnamed Client'}
                            </div>
                            <div className="text-[10px] text-zinc-400">
                              {cust.email || 'No email registered'}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="text-zinc-600 dark:text-zinc-300">
                          {cust.email || 'No email registered'}
                        </div>
                        {cust.phone && (
                          <div className="text-[10px] text-zinc-400 flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            <span>{cust.phone}</span>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            cust.role === 'admin' || cust.role === 'superadmin'
                              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                          }`}
                        >
                          {cust.role || 'Customer'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-zinc-900 dark:text-white">
                        {orderCount} {orderCount === 1 ? 'order' : 'orders'}
                      </td>

                      <td className="py-3.5 px-4 font-extrabold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(totalSpent)}
                      </td>

                      <td className="py-3.5 px-4 text-zinc-500 dark:text-zinc-400 text-[11px]">
                        {new Date(cust.created_at || Date.now()).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-amber-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Customer Profile Modal */}
      <Modal
        isOpen={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomer(null)}
        title="Customer Profile & History"
        subtitle="Complete record of orders, spending, and support communication."
        maxWidth="3xl"
      >
        {selectedCustomer && (
          <div className="space-y-6">
            {/* Header info */}
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-800">
              <img
                src={
                  selectedCustomer.avatar_url ||
                  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80'
                }
                alt={selectedCustomer.full_name || 'Customer'}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-500/30 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base text-zinc-900 dark:text-white truncate">
                    {selectedCustomer.full_name || 'Customer'}
                  </h3>
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase bg-amber-500/10 text-amber-500 border border-amber-500/20">
                    {selectedCustomer.role || 'Customer'}
                  </span>
                </div>
                <div className="text-xs text-zinc-400 mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" />
                    {selectedCustomer.email || 'No email'}
                  </span>
                  {selectedCustomer.phone && (
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" />
                      {selectedCustomer.phone}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    Member since {new Date(selectedCustomer.created_at || Date.now()).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Metrics cards */}
            {(() => {
              const { orderCount, totalSpent, custOrders, custTickets } = getCustomerMetrics(
                selectedCustomer.id,
                selectedCustomer.email
              );
              return (
                <div className="space-y-5">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-800 text-center">
                      <div className="text-xs text-zinc-400 font-medium">Lifetime Spend</div>
                      <div className="text-lg font-black text-emerald-500 mt-0.5">
                        {formatCurrency(totalSpent)}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-800 text-center">
                      <div className="text-xs text-zinc-400 font-medium">Total Orders</div>
                      <div className="text-lg font-black text-zinc-900 dark:text-white mt-0.5">
                        {orderCount}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-800 text-center">
                      <div className="text-xs text-zinc-400 font-medium">Support Tickets</div>
                      <div className="text-lg font-black text-sky-500 mt-0.5">
                        {custTickets.length}
                      </div>
                    </div>
                  </div>

                  {/* Order History */}
                  <div>
                    <h4 className="text-xs font-bold text-zinc-900 dark:text-white mb-2 flex items-center gap-1.5">
                      <ShoppingBag className="w-4 h-4 text-amber-500" />
                      <span>Customer Order History ({custOrders.length})</span>
                    </h4>

                    {custOrders.length === 0 ? (
                      <p className="text-xs text-zinc-400 py-3 text-center border rounded-xl border-dashed border-zinc-700">
                        No orders recorded for this customer yet.
                      </p>
                    ) : (
                      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden max-h-48 overflow-y-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-zinc-50 dark:bg-zinc-800 text-zinc-400 text-[10px]">
                            <tr>
                              <th className="py-2 px-3">Order</th>
                              <th className="py-2 px-3">Date</th>
                              <th className="py-2 px-3">Total (₦)</th>
                              <th className="py-2 px-3">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                            {custOrders.map((o) => (
                              <tr key={o.id}>
                                <td className="py-2 px-3 font-mono font-bold">
                                  #{o.order_number || o.id.slice(0, 6)}
                                </td>
                                <td className="py-2 px-3 text-zinc-400">
                                  {new Date(o.created_at).toLocaleDateString()}
                                </td>
                                <td className="py-2 px-3 font-bold">{formatCurrency(o.total)}</td>
                                <td className="py-2 px-3">
                                  <OrderStatusBadge status={o.order_status} />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Support Tickets */}
                  <div>
                    <h4 className="text-xs font-bold text-zinc-900 dark:text-white mb-2 flex items-center gap-1.5">
                      <LifeBuoy className="w-4 h-4 text-amber-500" />
                      <span>Support Inquiries ({custTickets.length})</span>
                    </h4>

                    {custTickets.length === 0 ? (
                      <p className="text-xs text-zinc-400 py-3 text-center border rounded-xl border-dashed border-zinc-700">
                        No support tickets opened by this customer.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {custTickets.map((t) => (
                          <div
                            key={t.id}
                            className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs"
                          >
                            <div>
                              <div className="font-semibold text-zinc-900 dark:text-white">
                                {t.subject}
                              </div>
                              <div className="text-[10px] text-zinc-400">
                                Opened on {new Date(t.created_at).toLocaleDateString()}
                              </div>
                            </div>
                            <TicketStatusBadge status={t.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </Modal>
    </div>
  );
};
