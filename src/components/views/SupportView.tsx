import React, { useState, useEffect, useRef } from 'react';
import {
  LifeBuoy,
  Search,
  Send,
  User,
  Clock,
  CheckCircle2,
  AlertTriangle,
  MessageSquare,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import type { SupportTicket, SupportMessage, Profile } from '../../types/database';
import { TicketStatusBadge, TicketPriorityBadge } from '../ui/Badge';
import { EmptyState } from '../ui/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface SupportViewProps {
  tickets: SupportTicket[];
  messages: SupportMessage[];
  customers: Profile[];
  loading: boolean;
  onSendMessage: (ticketId: string, message: string) => Promise<void>;
  onUpdateTicketStatus: (ticketId: string, status: any) => Promise<void>;
  onUpdateTicketPriority: (ticketId: string, priority: any) => Promise<void>;
  onRefreshMessages: (ticketId: string) => Promise<void>;
}

export const SupportView: React.FC<SupportViewProps> = ({
  tickets,
  messages,
  customers,
  loading,
  onSendMessage,
  onUpdateTicketStatus,
  onUpdateTicketPriority,
  onRefreshMessages,
}) => {
  const { profile } = useAuth();
  const { success, error } = useToast();
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(() => {
    return tickets[0]?.id || null;
  });
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) || tickets[0] || null;
  const ticketCustomer = customers.find((c) => c.id === selectedTicket?.customer_id);

  const currentMessages = messages.filter((m) => m.ticket_id === selectedTicket?.id);

  useEffect(() => {
    if (selectedTicket?.id) {
      onRefreshMessages(selectedTicket.id);
    }
  }, [selectedTicket?.id]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;

    const text = replyText.trim();
    setReplyText('');
    setSending(true);

    try {
      await onSendMessage(selectedTicket.id, text);
      if (selectedTicket.status === 'Open') {
        await onUpdateTicketStatus(selectedTicket.id, 'In Progress');
      }
      success('Reply Dispatched', 'Message sent to customer via Supabase Realtime.');
    } catch (err: any) {
      error('Failed to send', err.message || 'Error sending message');
      setReplyText(text);
    } finally {
      setSending(false);
    }
  };

  const handleAiAutoReply = () => {
    if (!selectedTicket) return;
    const suggestions = [
      `Hello ${ticketCustomer?.full_name || 'there'}! Thank you for reaching out to MUNAJ Support. We are actively reviewing your request regarding "${selectedTicket.subject}" and our team is making sure everything is taken care of right away.`,
      `Hi ${ticketCustomer?.full_name || 'valued customer'}, our kitchen and dispatch operations have been notified about your inquiry. Your order details are confirmed and we are ensuring immediate resolution.`,
      `Thank you for contacting MUNAJ. We have updated your ticket status and will follow up with complete tracking shortly!`,
    ];
    setReplyText(suggestions[Math.floor(Math.random() * suggestions.length)]);
  };

  const filteredTickets = tickets.filter((t) => {
    const matchStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchSearch =
      t.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchStatus && matchSearch;
  });

  return (
    <div className="space-y-4 h-[calc(100vh-8.5rem)] flex flex-col">
      {/* Top Controls Header */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-amber-500" />
            <span>Live Support Inbox</span>
          </h2>
          <p className="text-xs text-zinc-400">
            Realtime customer support tickets, live messaging, and issue resolution
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-48 sm:w-64">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search inquiries..."
              className="w-full pl-9 pr-3 py-1.5 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-amber-500"
          >
            <option value="all">All Inquiries</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>
        </div>
      </div>

      {/* Main Inbox Container: Left Tickets List & Right Chat Panel */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Ticket Conversations List (4 cols) */}
        <div className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-xs flex flex-col">
          <div className="p-3 border-b border-zinc-100 dark:border-zinc-800 text-xs font-bold text-zinc-500 dark:text-zinc-400">
            Open Support Tickets ({filteredTickets.length})
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/60 custom-scrollbar">
            {filteredTickets.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-400">
                No support tickets found matching filter.
              </div>
            ) : (
              filteredTickets.map((ticket) => {
                const cust = customers.find((c) => c.id === ticket.customer_id);
                const isSelected = selectedTicket?.id === ticket.id;
                return (
                  <div
                    key={ticket.id}
                    onClick={() => setSelectedTicketId(ticket.id)}
                    className={`p-3.5 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-amber-500/10 border-l-4 border-amber-500'
                        : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-xs text-zinc-900 dark:text-white truncate">
                        {ticket.subject}
                      </h4>
                      <TicketPriorityBadge priority={ticket.priority} />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-zinc-400 mt-1">
                      <span className="truncate">{cust?.full_name || 'Customer'}</span>
                      <span>
                        {new Date(ticket.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
                        {ticket.category}
                      </span>
                      <TicketStatusBadge status={ticket.status} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Active Ticket Conversation Thread (8 cols) */}
        <div className="lg:col-span-8 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-xs flex flex-col">
          {selectedTicket ? (
            <>
              {/* Ticket Top Header & Actions */}
              <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 bg-zinc-50/50 dark:bg-zinc-800/30">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-zinc-900 dark:text-white">
                      {selectedTicket.subject}
                    </h3>
                    <TicketStatusBadge status={selectedTicket.status} />
                  </div>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Customer: <span className="text-zinc-200 font-semibold">{ticketCustomer?.full_name || 'Client'}</span> ({ticketCustomer?.email || 'N/A'}) • Category: {selectedTicket.category}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={selectedTicket.status}
                    onChange={(e) => onUpdateTicketStatus(selectedTicket.id, e.target.value)}
                    className="px-2.5 py-1 text-xs rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-white focus:outline-none"
                  >
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Closed">Closed</option>
                  </select>

                  <select
                    value={selectedTicket.priority}
                    onChange={(e) => onUpdateTicketPriority(selectedTicket.id, e.target.value)}
                    className="px-2.5 py-1 text-xs rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-white focus:outline-none"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              {/* Chat Thread Messages */}
              <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-zinc-100/50 dark:bg-zinc-950/40 custom-scrollbar">
                {currentMessages.length === 0 ? (
                  <div className="py-12 text-center text-xs text-zinc-400">
                    No messages in this ticket yet. Reply below to initiate live conversation.
                  </div>
                ) : (
                  currentMessages.map((msg) => {
                    const isAdminMsg =
                      msg.sender_id === profile?.id ||
                      msg.sender?.role === 'admin' ||
                      msg.sender?.role === 'superadmin';

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isAdminMsg ? 'items-end' : 'items-start'}`}
                      >
                        <div className="flex items-center gap-1.5 mb-1 px-1">
                          <span className="text-[10px] font-semibold text-zinc-400">
                            {isAdminMsg ? 'MUNAJ Support (You)' : ticketCustomer?.full_name || 'Customer'}
                          </span>
                          <span className="text-[9px] text-zinc-500">
                            {new Date(msg.created_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <div
                          className={`max-w-lg p-3 rounded-2xl text-xs leading-relaxed ${
                            isAdminMsg
                              ? 'bg-amber-500 text-zinc-950 font-medium rounded-tr-xs shadow-sm shadow-amber-500/10'
                              : 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-tl-xs border border-zinc-200 dark:border-zinc-700 shadow-xs'
                          }`}
                        >
                          {msg.message}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={chatBottomRef} />
              </div>

              {/* Reply Form */}
              <form
                onSubmit={handleSend}
                className="p-3 border-t border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-zinc-400 font-medium">
                    Reply to customer via Supabase Realtime
                  </span>
                  <button
                    type="button"
                    onClick={handleAiAutoReply}
                    className="text-[10px] text-amber-500 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Quick Suggestion</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type your reply to the customer..."
                    className="flex-1 px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyText.trim()}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md shadow-amber-500/20 transition-transform active:scale-95 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8">
              <EmptyState
                icon={LifeBuoy}
                title="No ticket selected"
                description="Select an inquiry from the list on the left to start communicating."
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
