import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  ShoppingBag, 
  Plus, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  TrendingUp,
  Search,
  Filter,
  ChevronRight,
  Facebook,
  FileText,
  Palette,
  Megaphone,
  BookOpen,
  Receipt,
  Briefcase,
  Calendar,
  CheckSquare,
  MoreVertical,
  Trash2,
  Mail,
  Download,
  LogOut,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  ShieldCheck,
  Github,
  Chrome,
  Apple as AppleIcon,
  Bell,
  BellOff,
  History,
  ArrowUpDown,
  SortAsc,
  SortDesc
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useReactToPrint } from 'react-to-print';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell,
  BarChart,
  Bar
} from 'recharts';
import { Client, Order, Stats, Service, Invoice, Project, Task, Notification, User, ClientNotification } from './types';
import { InvoicePDF } from './components/InvoicePDF';

const SERVICE_CATEGORIES = ['Design', 'Documents', 'Social Media', 'Marketing', 'Autre'];

const STATUS_COLORS = {
  pending: 'bg-amber-100 text-amber-700 border-amber-200',
  in_progress: 'bg-blue-100 text-blue-700 border-blue-200',
  completed: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-100 text-rose-700 border-rose-200',
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  sent: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  paid: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  overdue: 'bg-rose-100 text-rose-700 border-rose-200',
  planning: 'bg-slate-100 text-slate-700 border-slate-200',
  active: 'bg-blue-100 text-blue-700 border-blue-200',
  on_hold: 'bg-amber-100 text-amber-700 border-amber-200',
  todo: 'bg-slate-100 text-slate-700 border-slate-200',
  done: 'bg-emerald-100 text-emerald-700 border-emerald-200',
};

const STATUS_LABELS = {
  pending: 'En attente',
  in_progress: 'En cours',
  completed: 'Terminé',
  cancelled: 'Annulé',
  draft: 'Brouillon',
  sent: 'Envoyé',
  paid: 'Payé',
  overdue: 'En retard',
  planning: 'Planification',
  active: 'Actif',
  on_hold: 'En pause',
  todo: 'À faire',
  done: 'Terminé',
};

type Tab = 'dashboard' | 'clients' | 'orders' | 'catalog' | 'invoices' | 'projects';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [stats, setStats] = useState<Stats | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [clientNotifications, setClientNotifications] = useState<ClientNotification[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<Tab | 'task' | 'client_notification' | 'client_history'>('client');
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [editTaskData, setEditTaskData] = useState<Partial<Task>>({});
  const [isAddingTaskToProjectId, setIsAddingTaskToProjectId] = useState<number | null>(null);
  const [newTaskData, setNewTaskData] = useState<Partial<Task>>({
    title: '',
    description: '',
    assigned_to: '',
    due_date: new Date().toISOString().split('T')[0]
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [projectSortBy, setProjectSortBy] = useState<'name' | 'deadline' | 'status' | 'client'>('deadline');
  const [projectSortOrder, setProjectSortOrder] = useState<'asc' | 'desc'>('asc');
  const [projectFilterStatus, setProjectFilterStatus] = useState<string>('all');

  const filteredOrders = orders.filter(order => 
    order.client_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    order.service_type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredClients = clients.filter(client =>
    client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    client.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (client.company && client.company.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredServices = services.filter(service =>
    service.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    service.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredInvoices = invoices.filter(invoice =>
    invoice.client_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    invoice.id.toString().includes(searchQuery)
  );

  const filteredProjects = projects
    .filter(project => {
      const matchesSearch = project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           project.client_name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = projectFilterStatus === 'all' || project.status === projectFilterStatus;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      let comparison = 0;
      if (projectSortBy === 'name') comparison = a.name.localeCompare(b.name);
      else if (projectSortBy === 'deadline') comparison = new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      else if (projectSortBy === 'status') comparison = a.status.localeCompare(b.status);
      else if (projectSortBy === 'client') comparison = a.client_name.localeCompare(b.client_name);
      
      return projectSortOrder === 'asc' ? comparison : -comparison;
    });

  // Invoice creation state
  const [invoiceItems, setInvoiceItems] = useState<{description: string, quantity: number, unit_price: number}[]>([{description: '', quantity: 1, unit_price: 0}]);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const invoiceRef = React.useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: invoiceRef,
  });

  useEffect(() => {
    checkAuth();
    
    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost')) {
        return;
      }
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        checkAuth();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/me');
      if (res.ok) {
        const userData = await res.json();
        setUser(userData);
        fetchData();
      }
    } catch (error) {
      console.error('Auth check failed');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());
    const endpoint = authMode === 'login' ? '/api/login' : '/api/register';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const userData = await res.json();
        setUser(userData);
        fetchData();
      } else {
        alert('Authentication failed');
      }
    } catch (error) {
      alert('An error occurred');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/logout', { method: 'POST' });
    setUser(null);
  };

  const handleSocialLogin = async (provider: string) => {
    try {
      const res = await fetch(`/api/auth/${provider}/url?origin=${encodeURIComponent(window.location.origin)}`);
      if (res.ok) {
        const { url } = await res.json();
        window.open(url, 'oauth_popup', 'width=600,height=700');
      }
    } catch (error) {
      console.error('Social login failed:', error);
    }
  };

  const getPasswordStrength = (pass: string) => {
    if (!pass) return 0;
    let strength = 0;
    if (pass.length > 6) strength += 1;
    if (/[A-Z]/.test(pass)) strength += 1;
    if (/[0-9]/.test(pass)) strength += 1;
    if (/[^A-Za-z0-9]/.test(pass)) strength += 1;
    return strength;
  };

  const strength = getPasswordStrength(password);
  const strengthColor = ['bg-slate-200', 'bg-rose-500', 'bg-amber-500', 'bg-blue-500', 'bg-emerald-500'][strength];
  const strengthLabel = ['', 'Faible', 'Moyen', 'Fort', 'Excellent'][strength];

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, clientsRes, ordersRes, servicesRes, invoicesRes, projectsRes, notifRes, usersRes] = await Promise.all([
        fetch('/api/stats'),
        fetch('/api/clients'),
        fetch('/api/orders'),
        fetch('/api/services'),
        fetch('/api/invoices'),
        fetch('/api/projects'),
        fetch('/api/notifications'),
        fetch('/api/users')
      ]);
      
      setStats(await statsRes.json());
      setClients(await clientsRes.json());
      setOrders(await ordersRes.json());
      setServices(await servicesRes.json());
      setInvoices(await invoicesRes.json());
      setProjects(await projectsRes.json());
      setNotifications(await notifRes.json());
      if (usersRes.ok) setUsers(await usersRes.json());
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchClientNotifications = async (clientId: number) => {
    try {
      const res = await fetch(`/api/client-notifications/${clientId}`);
      if (res.ok) {
        setClientNotifications(await res.json());
      }
    } catch (error) {
      console.error('Error fetching client notifications:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());

    let endpoint = '';
    let body: any = data;

    if (modalType === 'client') endpoint = '/api/clients';
    else if (modalType === 'orders') endpoint = '/api/orders';
    else if (modalType === 'catalog') endpoint = '/api/services';
    else if (modalType === 'projects') endpoint = '/api/projects';
    else if (modalType === 'task') {
      endpoint = '/api/tasks';
      body = { ...data, project_id: selectedProjectId };
    }
    else if (modalType === 'client_notification') {
      endpoint = '/api/client-notifications';
      body = { ...data, client_id: selectedClientId };
    }
    else if (modalType === 'invoices') {
      endpoint = '/api/invoices';
      body = {
        client_id: parseInt(data.client_id as string),
        tax_rate: parseFloat(data.tax_rate as string),
        due_date: data.due_date,
        payment_terms: data.payment_terms,
        items: invoiceItems
      };
    }

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setIsModalOpen(false);
        setInvoiceItems([{description: '', quantity: 1, unit_price: 0}]);
        fetchData();
      }
    } catch (error) {
      console.error('Error submitting form:', error);
    }
  };

  const updateStatus = async (type: 'orders' | 'invoices' | 'tasks', id: number, status: string) => {
    try {
      const res = await fetch(`/api/${type}/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        fetchData();
      }
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const handleTaskUpdate = async (id: number) => {
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editTaskData),
      });
      if (res.ok) {
        setEditingTaskId(null);
        setEditTaskData({});
        fetchData();
      }
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const handleInlineTaskCreate = async (projectId: number) => {
    if (!newTaskData.title) return;
    
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newTaskData,
          project_id: projectId,
          status: 'todo'
        }),
      });
      if (res.ok) {
        setIsAddingTaskToProjectId(null);
        setNewTaskData({
          title: '',
          description: '',
          assigned_to: '',
          due_date: new Date().toISOString().split('T')[0]
        });
        fetchData();
      }
    } catch (error) {
      console.error('Error creating task:', error);
    }
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F0F2F5] flex items-center justify-center sm:p-4 font-sans">
        <div className="absolute inset-0 overflow-hidden pointer-events-none hidden sm:block">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-100/50 rounded-full blur-3xl" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-100/50 rounded-full blur-3xl" />
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="w-full h-screen sm:h-auto sm:max-w-[440px] bg-white sm:bg-white/80 backdrop-blur-xl sm:rounded-[2.5rem] shadow-2xl sm:border border-white overflow-y-auto relative z-10"
        >
          <div className="p-8 sm:p-10 pb-6 text-center">
            <motion.div 
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="w-20 h-20 bg-gradient-to-br from-indigo-600 to-blue-700 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-indigo-200 rotate-3"
            >
              <Palette size={40} className="text-white" />
            </motion.div>
            <motion.h1 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="text-3xl font-black tracking-tight text-slate-900"
            >
              DesignHub
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-slate-500 mt-2 font-medium"
            >
              {authMode === 'login' ? 'Ravi de vous revoir !' : 'Commencez votre aventure'}
            </motion.p>
          </div>
          
          <div className="px-8 sm:px-10 pb-10">
            <form onSubmit={handleAuth} className="space-y-5">
              <div className="space-y-4">
                <div className="group">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1 mb-2 block">
                    Utilisateur
                  </label>
                  <div className="relative">
                    <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors" size={18} />
                    <input 
                      name="username" 
                      required 
                      className="w-full pl-12 pr-4 py-4 bg-slate-100/50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-indigo-600 outline-none transition-all font-medium"
                      placeholder="votre_nom"
                    />
                  </div>
                </div>
                
                <div className="group">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-1 mb-2 block">
                    Mot de passe
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors" size={18} />
                    <input 
                      name="password" 
                      type={showPassword ? "text" : "password"} 
                      required 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-12 pr-12 py-4 bg-slate-100/50 border-2 border-transparent rounded-2xl focus:bg-white focus:border-indigo-600 outline-none transition-all font-medium"
                      placeholder="••••••••"
                    />
                    <button 
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  
                  {authMode === 'register' && password.length > 0 && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="mt-3 px-1"
                    >
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Force du mot de passe</span>
                        <span className={`text-[10px] font-bold uppercase tracking-wider ${strength > 2 ? 'text-emerald-600' : 'text-slate-500'}`}>{strengthLabel}</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex gap-1">
                        {[1, 2, 3, 4].map((i) => (
                          <div 
                            key={i} 
                            className={`h-full flex-1 transition-all duration-500 ${i <= strength ? strengthColor : 'bg-slate-200'}`} 
                          />
                        ))}
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>
              
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200 flex items-center justify-center gap-2 group"
              >
                {authMode === 'login' ? 'Se connecter' : "Créer mon compte"}
                <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </motion.button>
              
              <div className="relative py-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-100"></div>
                </div>
                <div className="relative flex justify-center text-xs uppercase tracking-widest font-bold">
                  <span className="bg-white px-4 text-slate-400">Ou continuer avec</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <SocialButton icon={<Chrome size={20} />} label="Google" color="hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200" onClick={() => handleSocialLogin('google')} />
                <SocialButton icon={<Facebook size={20} />} label="Facebook" color="hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200" onClick={() => handleSocialLogin('facebook')} />
                <SocialButton icon={<AppleIcon size={20} />} label="Apple" color="hover:bg-slate-900 hover:text-white hover:border-slate-900" onClick={() => handleSocialLogin('apple')} />
              </div>
              
              <div className="text-center mt-6">
                <button 
                  type="button"
                  onClick={() => {
                    setAuthMode(authMode === 'login' ? 'register' : 'login');
                    setPassword('');
                  }}
                  className="text-sm text-slate-500 font-medium hover:text-indigo-600 transition-colors"
                >
                  {authMode === 'login' ? (
                    <>Pas encore de compte ? <span className="text-indigo-600 font-bold">S'inscrire</span></>
                  ) : (
                    <>Déjà un compte ? <span className="text-indigo-600 font-bold">Se connecter</span></>
                  )}
                </button>
              </div>
            </form>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans">
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-30 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={`fixed left-0 top-0 h-full w-64 bg-white border-r border-slate-200 z-40 transition-transform duration-300 lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 h-full flex flex-col">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
                <Palette size={24} />
              </div>
              <h1 className="font-bold text-xl tracking-tight">DesignHub</h1>
            </div>
            <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-2 text-slate-400 hover:bg-slate-100 rounded-lg">
              <Plus className="rotate-45" size={20} />
            </button>
          </div>

          <nav className="space-y-1 flex-1">
            <NavItem active={activeTab === 'dashboard'} onClick={() => { setActiveTab('dashboard'); setIsSidebarOpen(false); }} icon={LayoutDashboard} label="Tableau de bord" />
            <NavItem active={activeTab === 'clients'} onClick={() => { setActiveTab('clients'); setIsSidebarOpen(false); }} icon={Users} label="Clients" />
            <NavItem active={activeTab === 'orders'} onClick={() => { setActiveTab('orders'); setIsSidebarOpen(false); }} icon={ShoppingBag} label="Commandes" />
            <NavItem active={activeTab === 'catalog'} onClick={() => { setActiveTab('catalog'); setIsSidebarOpen(false); }} icon={BookOpen} label="Catalogue" />
            <NavItem active={activeTab === 'invoices'} onClick={() => { setActiveTab('invoices'); setIsSidebarOpen(false); }} icon={Receipt} label="Factures" />
            <NavItem active={activeTab === 'projects'} onClick={() => { setActiveTab('projects'); setIsSidebarOpen(false); }} icon={Briefcase} label="Projets" />
          </nav>

          <div className="pt-6 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-xs">
                  {user.username[0].toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium truncate max-w-[100px]">{user.username}</p>
                  <p className="text-xs text-slate-500 capitalize">{user.role}</p>
                </div>
              </div>
              <button 
                onClick={handleLogout}
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                title="Déconnexion"
              >
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:pl-64 min-h-screen">
        <header className="h-auto min-h-[4rem] bg-white/80 backdrop-blur-md border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between px-4 lg:px-8 py-3 sm:py-0 sticky top-0 z-20 gap-4 sm:gap-0">
          <div className="flex items-center justify-between w-full sm:w-auto gap-4">
            <div className="flex items-center gap-4">
              <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors">
                <Filter size={20} />
              </button>
              <h2 className="text-lg font-bold text-slate-800">
                {activeTab === 'dashboard' && 'Vue d\'ensemble'}
                {activeTab === 'clients' && 'Clients'}
                {activeTab === 'orders' && 'Commandes'}
                {activeTab === 'catalog' && 'Catalogue'}
                {activeTab === 'invoices' && 'Factures'}
                {activeTab === 'projects' && 'Projets'}
              </h2>
            </div>
            
            {/* Mobile Notifications (visible only on mobile) */}
            <div className="sm:hidden relative group">
              <button className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg relative">
                <AlertCircle size={20} />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
                )}
              </button>
            </div>
          </div>
          
          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            {/* Desktop Notifications */}
            <div className="hidden sm:block relative group">
              <button className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg relative transition-colors">
                <AlertCircle size={20} />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
                )}
              </button>
              
              {notifications.length > 0 && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 p-4">
                  <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
                    <AlertCircle size={16} className="text-rose-500" />
                    Échéances imminentes
                  </h3>
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {notifications.map(notif => (
                      <div key={notif.id} className="p-3 bg-rose-50 rounded-xl border border-rose-100">
                        <p className="text-sm font-bold text-rose-800">{notif.title}</p>
                        <p className="text-xs text-rose-600 mb-1">{notif.project_name}</p>
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] font-medium text-rose-500 uppercase">Dû demain</span>
                          <span className="text-[10px] bg-white px-1.5 py-0.5 rounded text-rose-700 border border-rose-200">{notif.assigned_to}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="relative flex-1 sm:flex-none">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Rechercher..." 
                className="w-full sm:w-48 lg:w-64 pl-10 pr-4 py-2 bg-slate-100 border-none rounded-lg text-sm focus:ring-4 focus:ring-indigo-500/10 focus:bg-white transition-all"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            {activeTab !== 'dashboard' && (
              <button 
                onClick={() => {
                  setModalType(activeTab);
                  setIsModalOpen(true);
                }}
                className="bg-indigo-600 text-white p-2 sm:px-4 sm:py-2 rounded-lg text-sm font-medium flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 active:scale-95"
              >
                <Plus size={18} />
                <span className="hidden sm:inline">Ajouter</span>
              </button>
            )}
          </div>
        </header>

        <div className="p-8">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div key="dashboard" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <StatCard title="Total Clients" value={stats?.totalClients || 0} icon={Users} color="text-blue-600" bg="bg-blue-50" />
                  <StatCard title="Commandes" value={stats?.totalOrders || 0} icon={ShoppingBag} color="text-indigo-600" bg="bg-indigo-50" />
                  <StatCard title="En attente" value={stats?.pendingOrders || 0} icon={Clock} color="text-amber-600" bg="bg-amber-50" />
                  <StatCard title="Chiffre d'affaires" value={`${stats?.totalRevenue.toLocaleString()} €`} icon={TrendingUp} color="text-emerald-600" bg="bg-emerald-50" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-6">Revenus Mensuels</h3>
                    <div className="h-[300px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={stats?.revenueByMonth || []}>
                          <defs>
                            <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                              <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#64748b'}} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#64748b'}} />
                          <Tooltip 
                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                            cursor={{ stroke: '#4f46e5', strokeWidth: 2 }}
                          />
                          <Area type="monotone" dataKey="total" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorTotal)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                    <h3 className="font-bold text-slate-800 mb-6">Commandes par Statut</h3>
                    <div className="h-[300px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stats?.ordersByStatus || []}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis 
                            dataKey="status" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{fontSize: 12, fill: '#64748b'}} 
                            tickFormatter={(val) => STATUS_LABELS[val as keyof typeof STATUS_LABELS] || val}
                            dy={10}
                          />
                          <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#64748b'}} />
                          <Tooltip 
                            cursor={{fill: '#f8fafc'}}
                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                          />
                          <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                            {stats?.ordersByStatus.map((entry: any, index: number) => (
                              <Cell key={`cell-${index}`} fill={
                                entry.status === 'completed' ? '#10b981' : 
                                entry.status === 'pending' ? '#f59e0b' : 
                                entry.status === 'in_progress' ? '#3b82f6' : '#ef4444'
                              } />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                    <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                      <h3 className="font-bold text-slate-800">Projets Actifs</h3>
                      <button onClick={() => setActiveTab('projects')} className="text-sm text-indigo-600 font-medium hover:underline">Voir tout</button>
                    </div>
                    <div className="p-6 space-y-4">
                      {filteredProjects.filter(p => p.status === 'active').slice(0, 3).map(project => (
                        <div key={project.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-100">
                          <div>
                            <h4 className="font-semibold text-slate-800">{project.name}</h4>
                            <p className="text-xs text-slate-500">{project.client_name}</p>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <p className="text-xs font-medium text-slate-700">Deadline</p>
                              <p className="text-xs text-slate-500">{new Date(project.deadline).toLocaleDateString()}</p>
                            </div>
                            <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${STATUS_COLORS[project.status]}`}>
                              {STATUS_LABELS[project.status]}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 p-6">
                    <h3 className="font-bold text-slate-800 mb-6">Factures Impayées</h3>
                    <div className="space-y-4">
                      {filteredInvoices.filter(i => i.status !== 'paid').slice(0, 4).map(invoice => (
                        <div key={invoice.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
                          <div>
                            <p className="text-sm font-medium text-slate-800">{invoice.client_name}</p>
                            <p className="text-xs text-slate-500">Due: {new Date(invoice.due_date).toLocaleDateString()}</p>
                          </div>
                          <p className="font-bold text-slate-900">{invoice.total_amount.toLocaleString()} €</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'clients' && (
              <motion.div key="clients" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <Table headers={['Nom', 'Email', 'Téléphone', 'Entreprise', 'Date d\'ajout', 'Actions']}>
                  {filteredClients.map((client) => (
                    <tr key={client.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-medium">{client.name}</td>
                      <td className="px-6 py-4 text-slate-600">{client.email}</td>
                      <td className="px-6 py-4 text-slate-600">{client.phone || '-'}</td>
                      <td className="px-6 py-4 text-slate-600">{client.company || '-'}</td>
                      <td className="px-6 py-4 text-slate-500 text-sm">{new Date(client.created_at).toLocaleDateString()}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => {
                              setSelectedClientId(client.id);
                              setModalType('client_notification');
                              setIsModalOpen(true);
                            }}
                            className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            title="Envoyer une notification"
                          >
                            <Bell size={18} />
                          </button>
                          <button 
                            onClick={() => {
                              setSelectedClientId(client.id);
                              setModalType('client_history');
                              setIsModalOpen(true);
                              fetchClientNotifications(client.id);
                            }}
                            className="p-2 text-slate-400 hover:bg-slate-50 rounded-lg transition-colors"
                            title="Historique des notifications"
                          >
                            <History size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </Table>
              </motion.div>
            )}

            {activeTab === 'orders' && (
              <motion.div key="orders" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <Table headers={['Client', 'Service', 'Deadline', 'Prix', 'Status', 'Actions']}>
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-medium">{order.client_name}</td>
                      <td className="px-6 py-4">
                        <div className="text-slate-900 font-medium">{order.service_type}</div>
                        <div className="text-xs text-slate-500 truncate max-w-xs">{order.description}</div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">{order.deadline ? new Date(order.deadline).toLocaleDateString() : '-'}</td>
                      <td className="px-6 py-4 font-semibold">{order.price} €</td>
                      <td className="px-6 py-4">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <select value={order.status} onChange={(e) => updateStatus('orders', order.id, e.target.value)} className="text-xs bg-slate-100 border-none rounded p-1">
                            <option value="pending">En attente</option>
                            <option value="in_progress">En cours</option>
                            <option value="completed">Terminé</option>
                            <option value="cancelled">Annulé</option>
                          </select>
                          <button 
                            onClick={() => {
                              setSelectedClientId(order.client_id);
                              setModalType('client_notification');
                              setIsModalOpen(true);
                            }}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                            title="Notifier le client"
                          >
                            <Bell size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </Table>
              </motion.div>
            )}

            {activeTab === 'catalog' && (
              <motion.div key="catalog" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredServices.map(service => (
                  <div key={service.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all">
                    <div className="flex justify-between items-start mb-4">
                      <span className="px-2 py-1 bg-indigo-50 text-indigo-600 text-xs font-bold rounded-lg uppercase">{service.category}</span>
                      <p className="font-bold text-lg text-slate-900">{service.base_price} €</p>
                    </div>
                    <h4 className="font-bold text-slate-800 mb-2">{service.name}</h4>
                    <p className="text-sm text-slate-500 mb-4 line-clamp-2">{service.description}</p>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <Clock size={14} />
                      <span>Délai estimé: {service.turnaround_time}</span>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}

            {activeTab === 'invoices' && (
              <motion.div key="invoices" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <Table headers={['N°', 'Client', 'Date', 'Due Date', 'Total', 'Status', 'Actions']}>
                  {filteredInvoices.map((invoice) => (
                    <tr key={invoice.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-mono text-xs">INV-{invoice.id.toString().padStart(4, '0')}</td>
                      <td className="px-6 py-4 font-medium">{invoice.client_name}</td>
                      <td className="px-6 py-4 text-slate-600 text-sm">{new Date(invoice.created_at).toLocaleDateString()}</td>
                      <td className="px-6 py-4 text-slate-600 text-sm">{new Date(invoice.due_date).toLocaleDateString()}</td>
                      <td className="px-6 py-4 font-bold">{invoice.total_amount.toLocaleString()} €</td>
                      <td className="px-6 py-4">
                        <StatusBadge status={invoice.status} />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <button onClick={() => updateStatus('invoices', invoice.id, 'paid')} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded" title="Marquer comme payé"><CheckCircle2 size={16} /></button>
                          <button 
                            onClick={() => {
                              setSelectedInvoice(invoice);
                              setTimeout(handlePrint, 100);
                            }} 
                            className="p-1.5 text-slate-400 hover:bg-slate-50 rounded" 
                            title="Imprimer / PDF"
                          >
                            <Download size={16} />
                          </button>
                          <button 
                            onClick={() => {
                              const text = `Bonjour, voici votre facture INV-${invoice.id.toString().padStart(4, '0')} d'un montant de ${invoice.total_amount}€.`;
                              window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                            }}
                            className="p-1.5 text-slate-400 hover:bg-slate-50 rounded" 
                            title="Partager via WhatsApp"
                          >
                            <Mail size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </Table>
              </motion.div>
            )}

            {activeTab === 'projects' && (
              <motion.div key="projects" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
                {/* Controls Bar */}
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="flex flex-wrap gap-4 items-center">
                    <div className="flex items-center gap-2">
                      <Filter size={16} className="text-slate-400" />
                      <select 
                        className="text-sm font-medium bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-indigo-500 p-2"
                        value={projectFilterStatus}
                        onChange={(e) => setProjectFilterStatus(e.target.value)}
                      >
                        <option value="all">Tous les statuts</option>
                        <option value="planning">Planification</option>
                        <option value="active">Actif</option>
                        <option value="on_hold">En pause</option>
                        <option value="completed">Terminé</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <ArrowUpDown size={16} className="text-slate-400" />
                      <select 
                        className="text-sm font-medium bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-indigo-500 p-2"
                        value={projectSortBy}
                        onChange={(e) => setProjectSortBy(e.target.value as any)}
                      >
                        <option value="deadline">Échéance</option>
                        <option value="name">Nom du projet</option>
                        <option value="client">Client</option>
                        <option value="status">Statut</option>
                      </select>
                      <button 
                        onClick={() => setProjectSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                        className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
                        title={projectSortOrder === 'asc' ? 'Croissant' : 'Décroissant'}
                      >
                        {projectSortOrder === 'asc' ? <SortAsc size={18} /> : <SortDesc size={18} />}
                      </button>
                    </div>
                  </div>
                  <div className="text-xs text-slate-400 font-medium">
                    {filteredProjects.length} projet(s) trouvé(s)
                  </div>
                </div>

                {filteredProjects.map(project => (
                  <div key={project.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                    <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="font-bold text-lg text-slate-800">{project.name}</h3>
                          <StatusBadge status={project.status} />
                        </div>
                        <p className="text-sm text-slate-500">Client: {project.client_name} • Deadline: {new Date(project.deadline).toLocaleDateString()}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <button 
                          onClick={() => {
                            setSelectedClientId(project.client_id);
                            setModalType('client_notification');
                            setIsModalOpen(true);
                          }}
                          className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors"
                        >
                          <Bell size={16} /> Notifier
                        </button>
                        <button 
                          onClick={() => {
                            setSelectedProjectId(project.id);
                            setModalType('task');
                            setIsModalOpen(true);
                          }}
                          className="flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                        >
                          <Plus size={16} /> Ajouter une tâche
                        </button>
                      </div>
                    </div>
                    <div className="p-6">
                      <div className="space-y-3">
                        {project.tasks?.map(task => (
                          <div key={task.id} className="p-3 rounded-xl border border-slate-100 hover:border-slate-200 transition-all">
                            {editingTaskId === task.id ? (
                              <div className="space-y-3">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <input 
                                    type="text" 
                                    className="text-sm font-medium p-2 border border-slate-200 rounded-lg w-full focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all"
                                    value={editTaskData.title ?? task.title}
                                    onChange={e => setEditTaskData({ ...editTaskData, title: e.target.value })}
                                    placeholder="Titre de la tâche"
                                  />
                                  <input 
                                    type="date" 
                                    className="text-sm p-2 border border-slate-200 rounded-lg w-full focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all"
                                    value={editTaskData.due_date ?? task.due_date}
                                    onChange={e => setEditTaskData({ ...editTaskData, due_date: e.target.value })}
                                  />
                                </div>
                                <textarea 
                                  className="text-sm p-2 border border-slate-200 rounded-lg w-full focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all resize-none"
                                  value={editTaskData.description ?? task.description ?? ''}
                                  onChange={e => setEditTaskData({ ...editTaskData, description: e.target.value })}
                                  placeholder="Description"
                                  rows={2}
                                />
                                <div className="flex items-center justify-between gap-3">
                                  <select 
                                    className="text-xs p-2 border border-slate-200 rounded-lg flex-1 bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all"
                                    value={editTaskData.assigned_to ?? task.assigned_to ?? ''}
                                    onChange={e => setEditTaskData({ ...editTaskData, assigned_to: e.target.value })}
                                  >
                                    <option value="">Non assigné</option>
                                    {users.map(u => (
                                      <option key={u.id} value={u.username}>{u.username}</option>
                                    ))}
                                  </select>
                                  <div className="flex gap-2">
                                    <button 
                                      onClick={() => {
                                        setEditingTaskId(null);
                                        setEditTaskData({});
                                      }}
                                      className="px-3 py-1 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-lg transition-colors"
                                    >
                                      Annuler
                                    </button>
                                    <button 
                                      onClick={() => handleTaskUpdate(task.id)}
                                      className="px-3 py-1 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
                                    >
                                      Enregistrer
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div 
                                className="flex items-center justify-between cursor-pointer"
                                onClick={() => {
                                  setEditingTaskId(task.id);
                                  setEditTaskData({
                                    title: task.title,
                                    description: task.description,
                                    assigned_to: task.assigned_to,
                                    due_date: task.due_date
                                  });
                                }}
                              >
                                <div className="flex items-center gap-3">
                                  <select 
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={(e) => {
                                      e.stopPropagation();
                                      updateStatus('tasks', task.id, e.target.value);
                                    }}
                                    value={task.status}
                                    className={`text-[10px] font-bold uppercase px-2 py-1 rounded-lg border transition-all cursor-pointer ${
                                      task.status === 'done' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 
                                      task.status === 'in_progress' ? 'bg-blue-50 text-blue-600 border-blue-100' : 
                                      'bg-slate-50 text-slate-600 border-slate-100'
                                    }`}
                                  >
                                    <option value="todo">À faire</option>
                                    <option value="in_progress">En cours</option>
                                    <option value="done">Terminé</option>
                                  </select>
                                  <div>
                                    <p className={`text-sm font-medium ${task.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-700'}`}>{task.title}</p>
                                    <p className="text-xs text-slate-400">Assigné à: {task.assigned_to || 'Non assigné'}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-4">
                                  <span className="text-xs text-slate-400 flex items-center gap-1"><Calendar size={12} /> {new Date(task.due_date).toLocaleDateString()}</span>
                                  <StatusBadge status={task.status} />
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                        {(!project.tasks || project.tasks.length === 0) && !isAddingTaskToProjectId && (
                          <p className="text-sm text-slate-400 text-center py-4 italic">Aucune tâche pour ce projet.</p>
                        )}

                        {isAddingTaskToProjectId === project.id ? (
                          <div className="p-4 border-2 border-dashed border-indigo-200 rounded-xl bg-indigo-50/30 space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <input 
                                type="text" 
                                autoFocus
                                className="text-sm font-medium p-2 border border-slate-200 rounded-lg w-full bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all"
                                value={newTaskData.title}
                                onChange={e => setNewTaskData({ ...newTaskData, title: e.target.value })}
                                placeholder="Titre de la tâche *"
                              />
                              <input 
                                type="date" 
                                className="text-sm p-2 border border-slate-200 rounded-lg w-full bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all"
                                value={newTaskData.due_date}
                                onChange={e => setNewTaskData({ ...newTaskData, due_date: e.target.value })}
                              />
                            </div>
                            <textarea 
                              className="text-sm p-2 border border-slate-200 rounded-lg w-full bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all resize-none"
                              value={newTaskData.description}
                              onChange={e => setNewTaskData({ ...newTaskData, description: e.target.value })}
                              placeholder="Description (optionnel)"
                              rows={2}
                            />
                                <div className="flex items-center justify-between gap-3">
                                  <select 
                                    className="text-xs p-2 border border-slate-200 rounded-lg flex-1 bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all"
                                    value={newTaskData.assigned_to}
                                    onChange={e => setNewTaskData({ ...newTaskData, assigned_to: e.target.value })}
                                  >
                                    <option value="">Non assigné</option>
                                    {users.map(u => (
                                      <option key={u.id} value={u.username}>{u.username}</option>
                                    ))}
                                  </select>
                                  <div className="flex gap-2">
                                <button 
                                  onClick={() => setIsAddingTaskToProjectId(null)}
                                  className="px-3 py-1 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-lg transition-colors"
                                >
                                  Annuler
                                </button>
                                <button 
                                  onClick={() => handleInlineTaskCreate(project.id)}
                                  disabled={!newTaskData.title}
                                  className="px-3 py-1 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
                                >
                                  Créer
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <button 
                            onClick={() => setIsAddingTaskToProjectId(project.id)}
                            className="w-full flex items-center justify-center gap-2 p-3 border border-dashed border-slate-200 rounded-xl text-slate-400 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all group"
                          >
                            <Plus size={16} className="group-hover:scale-110 transition-transform" />
                            <span className="text-sm font-medium">Ajouter une tâche rapide</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => setIsModalOpen(false)} 
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" 
            />
            <motion.div 
              initial={{ opacity: 0, y: 100 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: 100 }} 
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className={`relative w-full h-[92vh] sm:h-auto ${modalType === 'invoices' ? 'sm:max-w-2xl' : 'sm:max-w-lg'} bg-white rounded-t-[2.5rem] sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col`}
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
                <h3 className="text-xl font-black text-slate-800 tracking-tight">
                  {modalType === 'client' && 'Nouveau Client'}
                  {modalType === 'orders' && 'Nouvelle Commande'}
                  {modalType === 'catalog' && 'Nouveau Service'}
                  {modalType === 'invoices' && 'Nouvelle Facture'}
                  {modalType === 'projects' && 'Nouveau Projet'}
                  {modalType === 'task' && 'Nouvelle Tâche'}
                  {modalType === 'client_notification' && 'Envoyer un Email au Client'}
                  {modalType === 'client_history' && 'Historique des Notifications'}
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
                  <Plus className="rotate-45 text-slate-400" size={24} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6 overflow-y-auto flex-1 pb-24 sm:pb-8">
                {modalType === 'client' && (
                  <>
                    <Input label="Nom complet" name="name" required />
                    <Input label="Email" name="email" type="email" required />
                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Téléphone" name="phone" />
                      <Input label="Entreprise" name="company" />
                    </div>
                  </>
                )}

                {modalType === 'orders' && (
                  <>
                    <Select label="Client" name="client_id" required options={clients.map(c => ({ value: c.id, label: c.name }))} />
                    <Select label="Service" name="service_type" required options={services.map(s => ({ value: s.name, label: s.name }))} />
                    <TextArea label="Description" name="description" />
                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Prix (€)" name="price" type="number" step="0.01" required />
                      <Input label="Deadline" name="deadline" type="date" />
                    </div>
                  </>
                )}

                {modalType === 'catalog' && (
                  <>
                    <Input label="Nom du service" name="name" required />
                    <Select label="Catégorie" name="category" required options={SERVICE_CATEGORIES.map(c => ({ value: c, label: c }))} />
                    <TextArea label="Description" name="description" />
                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Prix de base (€)" name="base_price" type="number" step="0.01" required />
                      <Input label="Délai estimé" name="turnaround_time" placeholder="ex: 3-5 jours" />
                    </div>
                  </>
                )}

                {modalType === 'invoices' && (
                  <>
                    <Select label="Client" name="client_id" required options={clients.map(c => ({ value: c.id, label: c.name }))} />
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">Articles</label>
                      {invoiceItems.map((item, idx) => (
                        <div key={idx} className="flex gap-2 items-end">
                          <div className="flex-[3]"><Input label={idx === 0 ? "Description" : ""} value={item.description} onChange={e => {
                            const newItems = [...invoiceItems];
                            newItems[idx].description = e.target.value;
                            setInvoiceItems(newItems);
                          }} /></div>
                          <div className="flex-1"><Input label={idx === 0 ? "Qté" : ""} type="number" value={item.quantity} onChange={e => {
                            const newItems = [...invoiceItems];
                            newItems[idx].quantity = parseInt(e.target.value);
                            setInvoiceItems(newItems);
                          }} /></div>
                          <div className="flex-1"><Input label={idx === 0 ? "Prix" : ""} type="number" value={item.unit_price} onChange={e => {
                            const newItems = [...invoiceItems];
                            newItems[idx].unit_price = parseFloat(e.target.value);
                            setInvoiceItems(newItems);
                          }} /></div>
                          <button type="button" onClick={() => setInvoiceItems(invoiceItems.filter((_, i) => i !== idx))} className="p-2 text-rose-500 hover:bg-rose-50 rounded mb-1"><Trash2 size={18} /></button>
                        </div>
                      ))}
                      <button type="button" onClick={() => setInvoiceItems([...invoiceItems, {description: '', quantity: 1, unit_price: 0}])} className="text-xs text-indigo-600 font-medium flex items-center gap-1"><Plus size={14} /> Ajouter un article</button>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <Input label="TVA (%)" name="tax_rate" type="number" defaultValue="20" />
                      <Input label="Date d'échéance" name="due_date" type="date" required />
                      <Input label="Conditions" name="payment_terms" defaultValue="30 jours" />
                    </div>
                  </>
                )}

                {modalType === 'projects' && (
                  <>
                    <Select label="Client" name="client_id" required options={clients.map(c => ({ value: c.id, label: c.name }))} />
                    <Input label="Nom du projet" name="name" required />
                    <Input label="Deadline" name="deadline" type="date" required />
                  </>
                )}

                {modalType === 'task' && (
                  <>
                    <Input label="Titre de la tâche" name="title" required />
                    <TextArea label="Description" name="description" />
                    <div className="grid grid-cols-2 gap-4">
                      <Input label="Assigné à" name="assigned_to" placeholder="Nom du membre" />
                      <Input label="Échéance" name="due_date" type="date" required />
                    </div>
                  </>
                )}

                {modalType === 'client_notification' && (
                  <>
                    <div className="p-4 bg-indigo-50 rounded-xl mb-4">
                      <p className="text-sm text-indigo-700 font-medium">
                        Destinataire: {clients.find(c => c.id === selectedClientId)?.name}
                      </p>
                      <p className="text-xs text-indigo-500">
                        {clients.find(c => c.id === selectedClientId)?.email}
                      </p>
                    </div>
                    <Input label="Objet" name="subject" required placeholder="ex: Mise à jour de votre commande" />
                    <TextArea label="Message" name="message" required rows={5} placeholder="Écrivez votre message ici..." />
                    <Select 
                      label="Canal d'envoi" 
                      name="type" 
                      defaultValue="email"
                      options={[
                        { value: 'email', label: 'Email' },
                        { value: 'in-app', label: 'Notification In-App' }
                      ]} 
                    />
                  </>
                )}

                {modalType === 'client_history' && (
                  <div className="space-y-4">
                    <div className="p-4 bg-slate-50 rounded-xl mb-4">
                      <p className="text-sm text-slate-700 font-medium">
                        Client: {clients.find(c => c.id === selectedClientId)?.name}
                      </p>
                    </div>
                    {clientNotifications.length === 0 ? (
                      <div className="text-center py-8 text-slate-400">
                        <BellOff size={48} className="mx-auto mb-3 opacity-20" />
                        <p>Aucune notification envoyée</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {clientNotifications.map(notif => (
                          <div key={notif.id} className="p-4 border border-slate-100 rounded-2xl bg-white shadow-sm">
                            <div className="flex justify-between items-start mb-2">
                              <h4 className="font-bold text-slate-800">{notif.subject}</h4>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                {new Date(notif.created_at).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-sm text-slate-600 whitespace-pre-wrap">{notif.message}</p>
                            <div className="mt-3 pt-3 border-t border-slate-50 flex justify-between items-center">
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${notif.type === 'email' ? 'bg-blue-50 text-blue-600' : 'bg-indigo-50 text-indigo-600'}`}>
                                {notif.type}
                              </span>
                              <span className="text-[10px] text-emerald-600 font-bold uppercase">Envoyé</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="pt-4">
                      <button 
                        type="button" 
                        onClick={() => setIsModalOpen(false)}
                        className="w-full px-6 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all"
                      >
                        Fermer
                      </button>
                    </div>
                  </div>
                )}

                {modalType !== 'client_history' && (
                  <div className="sticky bottom-0 left-0 w-full p-6 bg-white border-t border-slate-100 flex gap-3 sm:static sm:p-0 sm:border-0 sm:mt-8">
                  <button 
                    type="button" 
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 sm:flex-none px-6 py-3 border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 transition-all"
                  >
                    Annuler
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 sm:flex-none px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                  >
                    Enregistrer
                  </button>
                </div>
                )}
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Hidden Print Content */}
      <div className="hidden">
        {selectedInvoice && (
          <InvoicePDF 
            ref={invoiceRef} 
            invoice={selectedInvoice} 
            client={clients.find(c => c.id === selectedInvoice.client_id)} 
          />
        )}
      </div>
    </div>
  );
}

function NavItem({ active, onClick, icon: Icon, label }: { active: boolean, onClick: () => void, icon: any, label: string }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${active ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-slate-500 hover:bg-slate-50'}`}>
      <Icon size={20} />
      {label}
    </button>
  );
}

function SocialButton({ icon, label, color, onClick }: { icon: React.ReactNode, label: string, color: string, onClick: () => void }) {
  return (
    <motion.button
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.95 }}
      type="button"
      className={`flex flex-col items-center justify-center gap-2 p-3 border border-slate-100 rounded-2xl transition-all ${color}`}
      onClick={onClick}
    >
      {icon}
      <span className="text-[10px] font-bold uppercase tracking-tighter">{label}</span>
    </motion.button>
  );
}

function StatCard({ title, value, icon: Icon, color, bg }: { title: string, value: string | number, icon: any, color: string, bg: string }) {
  return (
    <motion.div 
      whileHover={{ y: -5, scale: 1.02 }}
      className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-300"
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`w-12 h-12 ${bg} ${color} rounded-xl flex items-center justify-center shadow-inner`}><Icon size={24} /></div>
        <div className="flex flex-col items-end">
          <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg uppercase tracking-wider">En hausse</span>
          <span className="text-[10px] text-slate-400 mt-1">vs mois dernier</span>
        </div>
      </div>
      <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">{title}</p>
      <h4 className="text-2xl font-black text-slate-900 mt-1">{value}</h4>
    </motion.div>
  );
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${STATUS_COLORS[status as keyof typeof STATUS_COLORS] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
      {STATUS_LABELS[status as keyof typeof STATUS_LABELS] || status}
    </span>
  );
}

function Table({ headers, children }: { headers: string[], children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left min-w-[800px]">
        <thead>
          <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider font-semibold">
            {headers.map(h => <th key={h} className="px-6 py-4">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  );
}

function Input({ label, ...props }: any) {
  return (
    <div className="space-y-1">
      {label && <label className="text-sm font-medium text-slate-700">{label}</label>}
      <input {...props} className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all" />
    </div>
  );
}

function Select({ label, options, ...props }: any) {
  return (
    <div className="space-y-1">
      {label && <label className="text-sm font-medium text-slate-700">{label}</label>}
      <select {...props} className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all bg-white">
        {options.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function TextArea({ label, ...props }: any) {
  return (
    <div className="space-y-1">
      {label && <label className="text-sm font-medium text-slate-700">{label}</label>}
      <textarea {...props} className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all resize-none" />
    </div>
  );
}
