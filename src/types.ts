export interface User {
  id: number;
  username: string;
  role: string;
}

export interface Client {
  id: number;
  name: string;
  email: string;
  phone: string;
  company: string;
  created_at: string;
}

export interface Order {
  id: number;
  client_id: number;
  client_name?: string;
  service_type: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  price: number;
  deadline: string;
  created_at: string;
}

export interface Service {
  id: number;
  name: string;
  category: string;
  description: string;
  base_price: number;
  turnaround_time: string;
  created_at: string;
}

export interface InvoiceItem {
  id: number;
  invoice_id: number;
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
}

export interface Invoice {
  id: number;
  client_id: number;
  client_name?: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  tax_rate: number;
  total_amount: number;
  due_date: string;
  payment_terms: string;
  created_at: string;
  items?: InvoiceItem[];
}

export interface Task {
  id: number;
  project_id: number;
  title: string;
  description: string;
  assigned_to: string;
  status: 'todo' | 'in_progress' | 'done';
  due_date: string;
}

export interface Project {
  id: number;
  client_id: number;
  client_name?: string;
  order_id?: number;
  name: string;
  status: 'planning' | 'active' | 'completed' | 'on_hold';
  deadline: string;
  created_at: string;
  tasks?: Task[];
}

export interface Notification {
  id: number;
  project_id: number;
  project_name: string;
  title: string;
  description: string;
  assigned_to: string;
  status: string;
  due_date: string;
}

export interface ClientNotification {
  id: number;
  client_id: number;
  subject: string;
  message: string;
  type: 'email' | 'in-app';
  status: string;
  created_at: string;
}

export interface Stats {
  totalClients: number;
  totalOrders: number;
  pendingOrders: number;
  totalRevenue: number;
}
