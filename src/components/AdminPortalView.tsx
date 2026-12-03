import { Lock, LogOut, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { AdminStats, MenuCategory, MenuItem, OrderRecord, OrderStatus } from '../types';

interface AdminPortalViewProps {
  onMenuUpdated: () => void;
}

const ORDER_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Preparing',
  'In the Oven',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export function AdminPortalView({ onMenuUpdated }: AdminPortalViewProps) {
  const [token, setToken] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'loading' | 'unclaimed' | 'env' | 'claimed'>('loading');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [dashError, setDashError] = useState<string | null>(null);

  // Add Menu Dish Form
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<MenuCategory>('pizza');
  const [newPrice, setNewPrice] = useState('690');
  const [newPrep, setNewPrep] = useState('15');
  const [newSpice, setNewSpice] = useState<'Mild' | 'Medium' | 'Hot'>('Medium');
  const [newDesc, setNewDesc] = useState('');
  const [creatingDish, setCreatingDish] = useState(false);

  const loadAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/auth-status');
      const data = await res.json();
      setAuthMode(data.mode || 'unclaimed');
    } catch {
      setAuthMode('claimed');
    }
  }, []);

  const loadDashboard = useCallback(
    async (bearer: string) => {
      setDashError(null);
      try {
        const res = await fetch('/api/admin/dashboard', {
          headers: { Authorization: `Bearer ${bearer}` },
        });
        if (res.status === 401) {
          setToken(null);
          return;
        }
        const data = await res.json();
        setStats(data.stats);
        setOrders(data.orders);
        setMenuItems(data.menuItems);
      } catch {
        setDashError('Failed to load kitchen dashboard.');
      }
    },
    []
  );

  useEffect(() => {
    void loadAuthStatus();
  }, [loadAuthStatus]);

  useEffect(() => {
    if (token) {
      void loadDashboard(token);
    }
  }, [token, loadDashboard]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const endpoint = authMode === 'unclaimed' ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
        if (res.status === 409) {
          setAuthMode('claimed');
        }
        return;
      }
      setPasscodeInput('');
      setToken(data.token);
    } catch {
      setAuthError('Network error while signing in.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleStatusChange = async (orderCode: string, status: OrderStatus) => {
    if (!token) return;
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderCode)}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await loadDashboard(token);
    }
  };

  const handleToggleMenuAvailability = async (item: MenuItem) => {
    if (!token) return;
    const res = await fetch(`/api/admin/menu/${item.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ isAvailable: !item.isAvailable }),
    });
    if (res.ok) {
      await loadDashboard(token);
      onMenuUpdated();
    }
  };

  const handleDeleteMenu = async (id: number) => {
    if (!token) return;
    const res = await fetch(`/api/admin/menu/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await loadDashboard(token);
      onMenuUpdated();
    }
  };

  const handleAddMenu = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setCreatingDish(true);
    setDashError(null);
    try {
      const res = await fetch('/api/admin/menu', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newName,
          category: newCategory,
          basePrice: Number(newPrice),
          prepMinutes: Number(newPrep),
          spiceLevel: newSpice,
          description: newDesc,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDashError(data.error || 'Could not add menu dish.');
        return;
      }
      setNewName('');
      setNewDesc('');
      await loadDashboard(token);
      onMenuUpdated();
    } finally {
      setCreatingDish(false);
    }
  };

  if (!token) {
    return (
      <section className="mx-auto max-w-[480px] px-4 py-16">
        <div className="rounded-2xl border border-[#E7E5E0] bg-white p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#C81E1E]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-[#141312]">
            {authMode === 'unclaimed'
              ? 'Set Up Kitchen Admin Passcode'
              : 'Kitchen Admin Sign In'}
          </h1>
          <p className="mt-2 text-sm text-[#57534E]">
            {authMode === 'unclaimed'
              ? 'First-time setup: create a secure kitchen passcode (min. 6 characters) to manage live orders and menu items.'
              : 'Enter your kitchen admin passcode to update live orders and menu availability.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            <input
              type="password"
              required
              minLength={authMode === 'unclaimed' ? 6 : 1}
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder={
                authMode === 'unclaimed' ? 'Create passcode (6+ chars)' : 'Enter admin passcode'
              }
              className="h-11 w-full rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] px-3.5 text-sm text-[#141312] focus:border-[#C81E1E] focus:bg-white focus:outline-none"
            />
            {authError && (
              <p className="rounded-lg bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#991B1B]">
                {authError}
              </p>
            )}
            <button
              type="submit"
              disabled={authBusy || authMode === 'loading'}
              className="min-h-[44px] w-full cursor-pointer rounded-lg bg-[#C81E1E] px-5 text-sm font-semibold text-white hover:bg-[#A61818] disabled:opacity-60"
            >
              {authBusy
                ? 'Verifying...'
                : authMode === 'unclaimed'
                  ? 'Claim Admin Access'
                  : 'Open Kitchen Console'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-10 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E5E0] pb-6">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#C81E1E]">
            Kitchen Operations Console
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#141312]">
            Orders &amp; Menu Management
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setToken(null)}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#E7E5E0] bg-white px-4 py-2 text-xs font-semibold text-[#141312] hover:border-[#141312]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>

      {dashError && (
        <div className="mt-6 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
          {dashError}
        </div>
      )}

      {/* KPI Strip */}
      {stats && (
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-[#E7E5E0] bg-white p-5">
            <p className="text-xs text-[#57534E]">Active Kitchen Queue</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#C81E1E] tabular-nums">
              {stats.activeOrders}
            </p>
          </div>
          <div className="rounded-xl border border-[#E7E5E0] bg-white p-5">
            <p className="text-xs text-[#57534E]">Delivered Orders</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#141312] tabular-nums">
              {stats.deliveredOrders}
            </p>
          </div>
          <div className="rounded-xl border border-[#E7E5E0] bg-white p-5">
            <p className="text-xs text-[#57534E]">Gross Order Volume</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#141312] tabular-nums">
              Rs. {stats.totalRevenue.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl border border-[#E7E5E0] bg-white p-5">
            <p className="text-xs text-[#57534E]">Live Menu Items</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#141312] tabular-nums">
              {stats.availableMenuCount} / {menuItems.length}
            </p>
          </div>
        </div>
      )}

      {/* Orders Table */}
      <div className="mt-8 rounded-2xl border border-[#E7E5E0] bg-white p-6">
        <h2 className="font-display text-xl font-bold text-[#141312]">
          Live Customer Orders
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E7E5E0] text-xs font-semibold text-[#57534E]">
                <th className="pb-3 pr-4">Ticket</th>
                <th className="pb-3 pr-4">Customer &amp; Zone</th>
                <th className="pb-3 pr-4">Dishes</th>
                <th className="pb-3 pr-4">Total</th>
                <th className="pb-3">Kitchen Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EFEA]">
              {orders.map((ord) => (
                <tr key={ord.id}>
                  <td className="py-4 pr-4 font-mono font-semibold text-[#141312]">
                    {ord.orderCode}
                  </td>
                  <td className="py-4 pr-4">
                    <div className="font-medium text-[#141312]">{ord.customerName}</div>
                    <div className="text-xs text-[#57534E]">
                      {ord.customerPhone} · {ord.deliveryZone}
                    </div>
                  </td>
                  <td className="py-4 pr-4 text-xs text-[#44403C]">
                    {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                  </td>
                  <td className="py-4 pr-4 font-mono font-semibold text-[#141312] tabular-nums">
                    Rs. {ord.total.toLocaleString()}
                  </td>
                  <td className="py-4">
                    <select
                      value={ord.status}
                      onChange={(e) =>
                        void handleStatusChange(ord.orderCode, e.target.value as OrderStatus)
                      }
                      aria-label={`Update status for ${ord.orderCode}`}
                      className="h-9 rounded-lg border border-[#E7E5E0] bg-[#FAF9F6] px-2.5 text-xs font-semibold text-[#141312] focus:border-[#C81E1E] focus:outline-none"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add New Dish + Manage Menu */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleAddMenu}
          className="space-y-4 rounded-2xl border border-[#E7E5E0] bg-white p-6 lg:col-span-5"
        >
          <h2 className="font-display text-xl font-bold text-[#141312]">
            Add New Menu Dish
          </h2>
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Dish Name (e.g. Peri-Peri Fire Pizza)"
            className="h-11 w-full rounded-lg border border-[#E7E5E0] px-3 text-sm focus:border-[#C81E1E] focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as MenuCategory)}
              className="h-11 rounded-lg border border-[#E7E5E0] px-3 text-sm"
            >
              <option value="burgers">Burgers</option>
              <option value="pizza">Artisan Pizza</option>
              <option value="pasta">Pasta</option>
              <option value="sides">Fries &amp; Sides</option>
              <option value="wraps">Charcoal Wraps</option>
              <option value="shakes">Shakes</option>
              <option value="icecream">Ice Creams</option>
              <option value="cakes">Cakes</option>
              <option value="drinks">Beverages</option>
              <option value="deals">Combo Deals</option>
            </select>
            <input
              type="number"
              required
              min={50}
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder="Base Price (PKR)"
              className="h-11 rounded-lg border border-[#E7E5E0] px-3 font-mono text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              required
              min={3}
              max={60}
              value={newPrep}
              onChange={(e) => setNewPrep(e.target.value)}
              placeholder="Prep mins"
              className="h-11 rounded-lg border border-[#E7E5E0] px-3 font-mono text-sm"
            />
            <select
              value={newSpice}
              onChange={(e) => setNewSpice(e.target.value as 'Mild' | 'Medium' | 'Hot')}
              className="h-11 rounded-lg border border-[#E7E5E0] px-3 text-sm"
            >
              <option value="Mild">Mild</option>
              <option value="Medium">Medium</option>
              <option value="Hot">Hot</option>
            </select>
          </div>
          <textarea
            required
            rows={3}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Describe ingredients, crust, or crispiness..."
            className="w-full rounded-lg border border-[#E7E5E0] p-3 text-sm focus:border-[#C81E1E] focus:outline-none"
          />
          <button
            type="submit"
            disabled={creatingDish}
            className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#141312] px-5 text-sm font-semibold text-white hover:bg-[#292524]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{creatingDish ? 'Saving Dish...' : 'Publish to Live Menu'}</span>
          </button>
        </form>

        <div className="rounded-2xl border border-[#E7E5E0] bg-white p-6 lg:col-span-7">
          <h2 className="font-display text-xl font-bold text-[#141312]">
            Active Menu Catalog
          </h2>
          <div className="mt-4 divide-y divide-[#F1EFEA]">
            {menuItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold text-[#141312]">
                    {item.name}
                  </p>
                  <p className="text-xs text-[#57534E]">
                    <span className="capitalize">{item.category}</span> ·{' '}
                    <span className="font-mono tabular-nums">
                      Rs. {item.basePrice.toLocaleString()}
                    </span>{' '}
                    · {item.isAvailable ? 'In Stock' : 'Paused'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleToggleMenuAvailability(item)}
                    className={`min-h-[34px] cursor-pointer rounded-lg border px-3 text-xs font-semibold ${
                      item.isAvailable
                        ? 'border-[#E7E5E0] bg-[#FAF9F6] text-[#141312]'
                        : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                    }`}
                  >
                    {item.isAvailable ? 'Pause' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteMenu(item.id)}
                    aria-label={`Delete ${item.name}`}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#78716C] hover:bg-[#FEF2F2] hover:text-[#C81E1E]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
