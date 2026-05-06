import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  Star, Gift, Users, Plus, QrCode, BarChart3,
  Award, Crown, Sparkles, Search, Clock, Calendar,
  ChevronDown, Ban, User
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import { toast } from 'sonner';

import StatCard from '@/components/StatCard';
import { restaurantAPI } from '@/api/endpoints';
import type { LoyaltyCard, Restaurant, Visit } from '@/api/endpoints';
import ProgressBar from '@/components/ProgressBar';

const levelColors: Record<string, string> = {
  bronze: 'bg-amber-600/20 text-amber-600 border-amber-600/30',
  silver: 'bg-gray-400/20 text-gray-400 border-gray-400/30',
  gold:   'bg-yellow-500/20 text-yellow-500 border-yellow-500/30',
  vip:    'bg-purple-500/20 text-purple-500 border-purple-500/30',
};

interface RestaurantDashboardProps { tab: string; onTabChange?: (tab: string) => void; }
interface LevelStats { bronze: number; silver: number; gold: number; vip: number; }

const safeNumber = (value: any, defaultValue = 0): number => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return parseFloat(value) || defaultValue;
  if (typeof value === 'object' && value !== null) {
    if ('count' in value) return safeNumber(value.count);
    if ('value' in value) return safeNumber(value.value);
    if ('total' in value) return safeNumber(value.total);
  }
  return defaultValue;
};

function CreateRestaurantForm({ onSuccess }: { onSuccess: () => void }) {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({ name: '', location: '', category: '', visits_required: 10, reward_description: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:8000/api/restaurant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t('common.error'));
      toast.success(t('common.success'));
      onSuccess();
    } catch (err: any) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="max-w-md mx-auto">
      <h2 className="text-2xl font-display font-bold text-foreground mb-6 text-center">{t('restaurant.settings_title')}</h2>
      {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">{error}</div>}
      <form onSubmit={handleSubmit} className="card-elegant space-y-4 p-6">
        {[
          { label: t('restaurant.restaurant_name'), key: 'name', type: 'text' },
          { label: t('restaurant.location'),        key: 'location', type: 'text' },
          { label: t('restaurant.category'),        key: 'category', type: 'text' },
        ].map(({ label, key, type }) => (
          <div key={key}>
            <label className="block text-sm font-medium mb-1">{label} *</label>
            <input type={type} required value={(formData as any)[key]}
              onChange={(e) => setFormData({ ...formData, [key]: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg bg-background text-foreground" />
          </div>
        ))}
        <div>
          <label className="block text-sm font-medium mb-1">{t('restaurant.visits_required')} *</label>
          <input type="number" required min="1" max="50" value={formData.visits_required}
            onChange={(e) => setFormData({ ...formData, visits_required: parseInt(e.target.value) })}
            className="w-full px-3 py-2 border rounded-lg bg-background text-foreground" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">{t('restaurant.reward_desc')} *</label>
          <input type="text" required value={formData.reward_description}
            onChange={(e) => setFormData({ ...formData, reward_description: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg bg-background text-foreground" />
        </div>
        <button type="submit" disabled={loading}
          className="w-full bg-orange-500 text-white py-2 px-4 rounded-lg hover:bg-orange-600 disabled:opacity-50 transition-colors">
          {loading ? t('common.loading') : t('common.confirm')}
        </button>
      </form>
    </div>
  );
}

export default function RestaurantDashboard({ tab, onTabChange }: RestaurantDashboardProps) {
  const { t } = useTranslation();

  const [loading, setLoading]               = useState<boolean>(true);
  const [restaurant, setRestaurant]         = useState<Restaurant | null>(null);
  const [stats, setStats]                   = useState<any>(null);
  const [levelStats, setLevelStats]         = useState<LevelStats | null>(null);
  const [clients, setClients]               = useState<LoyaltyCard[]>([]);
  const [recentVisits, setRecentVisits]     = useState<Visit[]>([]);
  const [weeklyData, setWeeklyData]         = useState<any[]>([]);
  const [showAddClient, setShowAddClient]   = useState<boolean>(false);
  const [newClientEmail, setNewClientEmail] = useState<string>('');
  const [searchTerm, setSearchTerm]         = useState<string>('');
  const [showAllVisits, setShowAllVisits]   = useState<boolean>(false);
  const [showAllClients, setShowAllClients] = useState<boolean>(false);
  const [isSaving, setIsSaving]             = useState<boolean>(false);
  const [manualClientId, setManualClientId] = useState<string>('');
  const [isRecording, setIsRecording]       = useState<boolean>(false);
  const [settings, setSettings]             = useState({
    name: '', location: '', category: '', visits_required: 10, reward_description: '',
  });

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await restaurantAPI.dashboard();
      setRestaurant(res.data.restaurant);
      setStats(res.data.stats);
      setLevelStats(res.data.level_stats || null);
      setRecentVisits(res.data.recent_visits || []);
      const clientsRes = await restaurantAPI.clients();
      setClients(clientsRes.data);
      const weeklyRes = await restaurantAPI.weeklyStats();
      setWeeklyData(weeklyRes.data);
    } catch (err: any) {
      if (err.response?.status === 404) setRestaurant(null);
      else toast.error(t('common.error'));
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchDashboard(); }, []);

  useEffect(() => {
    if (restaurant) {
      setSettings({
        name:               restaurant.name               || '',
        location:           restaurant.location           || '',
        category:           restaurant.category           || '',
        visits_required:    restaurant.visits_required    || 10,
        reward_description: restaurant.reward_description || '',
      });
    }
  }, [restaurant]);

  const handleAddClient    = async () => {
    if (!newClientEmail) return;
    try {
      await restaurantAPI.addClient({ email: newClientEmail });
      toast.success(t('common.success'));
      setNewClientEmail(''); setShowAddClient(false);
      setClients((await restaurantAPI.clients()).data);
    } catch { toast.error(t('common.error')); }
  };

  const handleRecordVisit  = async (clientId: number) => {
    try { await restaurantAPI.addVisit(clientId); toast.success(t('common.success')); await fetchDashboard(); }
    catch { toast.error(t('common.error')); }
  };

  const handleManualRecord = async () => {
    if (!manualClientId) { toast.error(t('common.error')); return; }
    setIsRecording(true);
    try { await restaurantAPI.addVisit(parseInt(manualClientId)); toast.success(`✅ #${manualClientId} 🎉`); setManualClientId(''); await fetchDashboard(); }
    catch { toast.error(t('common.error')); }
    finally { setIsRecording(false); }
  };

  const handleBlockClient  = async (clientId: number) => {
    try { await restaurantAPI.blockClient(clientId); toast.success(t('common.success')); setClients((await restaurantAPI.clients()).data); }
    catch { toast.error(t('common.error')); }
  };

  const handleUpdateSettings = async () => {
    setIsSaving(true);
    try {
      await restaurantAPI.updateSettings(settings);
      toast.success(t('common.success'));
      setRestaurant(prev => prev ? { ...prev, ...settings } : null);
    } catch (err: any) {
      const msg = err.response?.data?.errors
        ? Object.values(err.response.data.errors).flat().join(', ')
        : err.response?.data?.message || t('common.error');
      toast.error(String(msg));
    } finally { setIsSaving(false); }
  };

  const filteredClients  = clients.filter(c =>
    c.client?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.client?.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const displayedClients = showAllClients ? filteredClients : filteredClients.slice(0, 5);
  const displayedVisits  = showAllVisits  ? recentVisits    : recentVisits.slice(0, 5);

  const levelChartData = levelStats ? [
    { name: t('client.level_bronze'), value: safeNumber(levelStats.bronze), fill: 'hsl(28, 80%, 52%)'  },
    { name: t('client.level_silver'), value: safeNumber(levelStats.silver), fill: 'hsl(0, 0%, 60%)'    },
    { name: t('client.level_gold'),   value: safeNumber(levelStats.gold),   fill: 'hsl(45, 100%, 55%)' },
    { name: t('client.level_vip'),    value: safeNumber(levelStats.vip),    fill: 'hsl(270, 70%, 60%)' },
  ] : [];

  const getProgressTowardNext = (card: LoyaltyCard) => {
    const v = card.current_visits, l = card.loyalty_level || 'bronze';
    if (l === 'bronze') return { current: v,      total: 5  };
    if (l === 'silver') return { current: v - 5,  total: 5  };
    if (l === 'gold')   return { current: v - 10, total: 10 };
    return { current: 0, total: 1 };
  };

  if (!loading && !restaurant) return <CreateRestaurantForm onSuccess={fetchDashboard} />;

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  // ==================== CLIENTS ====================
  if (tab === 'clients') return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-display font-bold text-foreground">{t('dashboard.clients')}</h2>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input type="text" placeholder={t('restaurant.search_clients')} value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="ps-9 pe-4 py-2 rounded-lg border border-input bg-background text-foreground text-sm" />
          </div>
          <button onClick={() => setShowAddClient(!showAddClient)} className="btn-warm text-sm flex items-center gap-2">
            <Plus className="w-4 h-4" /> {t('restaurant.add_client')}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showAddClient && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden mb-4">
            <div className="card-elegant">
              <div className="flex gap-3">
                <input type="email" value={newClientEmail} onChange={(e) => setNewClientEmail(e.target.value)}
                  placeholder={t('restaurant.client_email')}
                  className="flex-1 px-4 py-2 rounded-lg border border-input bg-background text-foreground" />
                <button onClick={handleAddClient} className="btn-warm">{t('common.confirm')}</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-3">
        {filteredClients.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">{t('common.no_data')}</p>
        ) : (
          <>
            {displayedClients.map((card) => {
              const progress = getProgressTowardNext(card);
              return (
                <div key={card.id} className="card-elegant flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary">
                    {card.client?.name?.charAt(0) || 'U'}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-foreground">{card.client?.name || 'Client'}</p>
                    <p className="text-xs text-muted-foreground">{card.client?.email}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${levelColors[card.loyalty_level || 'bronze']}`}>
                        {t(`client.level_${card.loyalty_level || 'bronze'}`)}
                      </span>
                      <span className="text-xs text-muted-foreground">{card.current_visits} {t('common.visits')}</span>
                    </div>
                    {progress.total > 0 && (
                      <div className="mt-2">
                        <ProgressBar current={progress.current} total={progress.total} className="h-1.5" />
                        <p className="text-xs text-muted-foreground mt-1">
                          {progress.total - progress.current} {t('client.visits_to_next')}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleRecordVisit(card.client_id)}
                      className="px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-sm hover:bg-primary/20 transition-colors">
                      {t('restaurant.record_visit')}
                    </button>
                    <button onClick={() => handleBlockClient(card.client_id)}
                      className="text-muted-foreground hover:text-destructive transition-colors" title={t('restaurant.block')}>
                      <Ban className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
            {filteredClients.length > 5 && (
              <button onClick={() => setShowAllClients(!showAllClients)}
                className="w-full text-center text-sm text-primary hover:underline py-2 flex items-center justify-center gap-1">
                {showAllClients ? t('restaurant.see_less') : `${t('restaurant.see_all')} (${filteredClients.length})`}
                <ChevronDown className={`w-4 h-4 transition-transform ${showAllClients ? 'rotate-180' : ''}`} />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );

  // ==================== SCAN ====================
  if (tab === 'scan') return (
    <div className="max-w-md mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-display font-bold text-foreground mb-2">{t('restaurant.scan_title')}</h2>
        <p className="text-sm text-muted-foreground">{t('restaurant.scan_sub')}</p>
      </div>
      <div className="card-elegant p-6">
        <div className="bg-primary/10 rounded-xl p-6 mb-6 text-center">
          <User className="w-12 h-12 text-primary mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">{t('restaurant.manual_id')}</p>
        </div>
        <div className="flex flex-col gap-4">
          <div className="relative">
            <User className="absolute start-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input type="number" value={manualClientId} onChange={(e) => setManualClientId(e.target.value)}
              placeholder={t('client.client_id')}
              className="w-full ps-10 pe-4 py-3 rounded-lg border border-input bg-background text-foreground text-center text-lg"
              onKeyDown={(e) => { if (e.key === 'Enter') handleManualRecord(); }} />
          </div>
          <button onClick={handleManualRecord} disabled={isRecording}
            className="btn-warm w-full py-3 flex items-center justify-center gap-2 disabled:opacity-50">
            <QrCode className="w-5 h-5" />
            {isRecording ? t('restaurant.recording') : t('restaurant.record')}
          </button>
        </div>
      </div>
    </div>
  );

  // ==================== ANALYTICS ====================
  if (tab === 'analytics') return (
    <div className="space-y-6">
      <h2 className="text-2xl font-display font-bold text-foreground">{t('dashboard.analytics')}</h2>
      <div className="card-elegant">
        <h3 className="font-display text-lg font-semibold text-foreground mb-4">{t('restaurant.loyalty_levels')}</h3>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={levelChartData} dataKey="value" cx="50%" cy="50%" outerRadius={80} innerRadius={40} label>
                  {levelChartData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                </Pie>
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-3">
            {levelChartData.map((level) => (
              <div key={level.name} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: level.fill }} />
                  <span className="text-sm text-foreground">{level.name}</span>
                </div>
                <span className="text-sm font-semibold text-foreground">{level.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {weeklyData.length > 0 && (
        <div className="card-elegant">
          <h3 className="font-display text-lg font-semibold text-foreground mb-4">{t('restaurant.weekly_stats')}</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
              <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
              <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8 }} />
              <Bar dataKey="visits" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="card-elegant">
        <h3 className="font-display text-lg font-semibold text-foreground mb-4">{t('restaurant.recent_visits')}</h3>
        <div className="space-y-3">
          {recentVisits.length === 0
            ? <p className="text-center text-muted-foreground py-4">{t('restaurant.no_visits')}</p>
            : recentVisits.slice(0, 5).map((visit) => (
              <div key={visit.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <Clock className="w-4 h-4 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">{visit.client?.name || 'Client'}</p>
                  <p className="text-xs text-muted-foreground">{new Date(visit.created_at).toLocaleDateString()}</p>
                </div>
                <span className="text-xs font-medium text-primary">+1 {t('common.points')}</span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );

  // ==================== SETTINGS ====================
  if (tab === 'settings') return (
    <div className="max-w-lg">
      <h2 className="text-2xl font-display font-bold text-foreground mb-6">{t('restaurant.settings_title')}</h2>
      <div className="card-elegant space-y-4">
        {[
          { label: t('restaurant.restaurant_name'), key: 'name',     type: 'text' },
          { label: t('restaurant.location'),        key: 'location', type: 'text' },
          { label: t('restaurant.category'),        key: 'category', type: 'text' },
        ].map(({ label, key, type }) => (
          <div key={key}>
            <label className="text-sm font-medium text-foreground mb-1 block">{label}</label>
            <input type={type} value={(settings as any)[key]}
              onChange={(e) => setSettings({ ...settings, [key]: e.target.value })}
              className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-foreground" />
          </div>
        ))}
        <div>
          <label className="text-sm font-medium text-foreground mb-1 block">{t('restaurant.visits_required')}</label>
          <input type="number" value={settings.visits_required}
            onChange={(e) => setSettings({ ...settings, visits_required: parseInt(e.target.value) })}
            className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-foreground" />
        </div>
        <div>
          <label className="text-sm font-medium text-foreground mb-1 block">{t('restaurant.reward_desc')}</label>
          <textarea value={settings.reward_description} rows={3}
            onChange={(e) => setSettings({ ...settings, reward_description: e.target.value })}
            className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-foreground" />
        </div>
        <button onClick={handleUpdateSettings} disabled={isSaving} className="btn-warm text-sm w-full disabled:opacity-50">
          {isSaving ? t('restaurant.saving') : t('restaurant.save')}
        </button>
      </div>
    </div>
  );

  // ==================== MAIN DASHBOARD ====================
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title={t('restaurant.total_clients')} value={safeNumber(stats?.total_clients)} icon={Users}    delay={0}   />
        <StatCard title={t('restaurant.visits_today')}  value={safeNumber(stats?.visits_today)}  icon={Star}    delay={0.1} />
        <StatCard title={t('restaurant.visits_week')}   value={safeNumber(stats?.visits_week)}   icon={BarChart3} delay={0.2} />
        <StatCard title={t('restaurant.rewards_given')} value={safeNumber(stats?.rewards_given)} icon={Gift}    delay={0.3} />
      </div>

      <div className="card-elegant">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-lg font-semibold text-foreground">{t('restaurant.loyalty_levels')}</h3>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Sparkles className="w-4 h-4" />
            <span>Bronze → Silver → Gold → VIP</span>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { key: 'bronze', stat: levelStats?.bronze, color: 'text-amber-600',  bg: 'bg-amber-600/10'  },
            { key: 'silver', stat: levelStats?.silver, color: 'text-gray-400',   bg: 'bg-gray-400/10'   },
            { key: 'gold',   stat: levelStats?.gold,   color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
            { key: 'vip',    stat: levelStats?.vip,    color: 'text-purple-500', bg: 'bg-purple-500/10' },
          ].map(({ key, stat, color, bg }) => (
            <div key={key} className={`text-center p-3 rounded-lg ${bg}`}>
              <p className={`text-2xl font-bold ${color}`}>{safeNumber(stat)}</p>
              <p className="text-xs text-muted-foreground">{t(`client.level_${key}`)}</p>
            </div>
          ))}
        </div>
      </div>

      {weeklyData.length > 0 && (
        <div className="card-elegant">
          <h3 className="font-display text-lg font-semibold text-foreground mb-4">{t('restaurant.weekly_stats')}</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
              <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
              <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: 8 }} />
              <Bar dataKey="visits" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-lg font-semibold text-foreground">{t('restaurant.recent_visits')}</h3>
          <button onClick={() => setShowAllVisits(!showAllVisits)} className="text-sm text-primary hover:underline flex items-center gap-1">
            {showAllVisits ? t('restaurant.see_less') : t('restaurant.see_all')}
            <ChevronDown className={`w-4 h-4 transition-transform ${showAllVisits ? 'rotate-180' : ''}`} />
          </button>
        </div>
        <div className="space-y-2">
          {displayedVisits.length === 0
            ? <p className="text-center text-muted-foreground py-8">{t('restaurant.no_visits')}</p>
            : displayedVisits.map((v) => (
              <div key={v.id} className="card-elegant flex items-center justify-between py-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <Calendar className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground text-sm">{v.client?.name || 'Client'}</p>
                    <p className="text-xs text-muted-foreground">{new Date(v.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
                <span className="text-xs font-medium text-primary">+1 {t('common.points')}</span>
              </div>
            ))
          }
          {recentVisits.length > 5 && !showAllVisits && (
            <button onClick={() => setShowAllVisits(true)} className="w-full text-center text-sm text-primary hover:underline py-2">
              {t('restaurant.see_all')} ({recentVisits.length})
            </button>
          )}
        </div>
      </div>
    </div>
  );
}