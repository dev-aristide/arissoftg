import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import bcrypt from "bcryptjs";
import session from "express-session";
import axios from "axios";
import nodemailer from "nodemailer";

declare module "express-session" {
  interface SessionData {
    userId: number;
  }
}

const db = new Database("database.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'admin',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    company TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL,
    service_type TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    status TEXT DEFAULT 'pending',
    deadline DATE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES clients(id)
  );

  CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    base_price REAL,
    turnaround_time TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL,
    status TEXT DEFAULT 'draft', -- draft, sent, paid, overdue
    tax_rate REAL DEFAULT 0,
    total_amount REAL DEFAULT 0,
    due_date DATE,
    payment_terms TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES clients(id)
  );

  CREATE TABLE IF NOT EXISTS invoice_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_id INTEGER NOT NULL,
    description TEXT NOT NULL,
    quantity INTEGER DEFAULT 1,
    unit_price REAL NOT NULL,
    amount REAL NOT NULL,
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL,
    order_id INTEGER,
    name TEXT NOT NULL,
    status TEXT DEFAULT 'planning', -- planning, active, completed, on_hold
    deadline DATE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES clients(id),
    FOREIGN KEY (order_id) REFERENCES orders(id)
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    assigned_to TEXT,
    status TEXT DEFAULT 'todo', -- todo, in_progress, done
    due_date DATE,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS client_notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'email', -- email, in-app
    status TEXT DEFAULT 'sent',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(session({
    secret: "designhub-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24 // 24 hours
    }
  }));

  // Auth Middleware
  const authenticate = (req: any, res: any, next: any) => {
    if (req.session.userId) {
      next();
    } else {
      res.status(401).json({ error: "Unauthorized" });
    }
  };

  // Auth Routes
  app.post("/api/register", async (req, res) => {
    const { username, password } = req.body;
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const info = db.prepare(
        "INSERT INTO users (username, password) VALUES (?, ?)"
      ).run(username, hashedPassword);
      req.session.userId = info.lastInsertRowid as number;
      res.json({ id: info.lastInsertRowid, username });
    } catch (error: any) {
      res.status(400).json({ error: "Username already exists or invalid data" });
    }
  });

  app.post("/api/login", async (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE username = ?").get(username) as any;
    if (user && await bcrypt.compare(password, user.password)) {
      req.session.userId = user.id;
      res.json({ id: user.id, username: user.username, role: user.role });
    } else {
      res.status(401).json({ error: "Invalid credentials" });
    }
  });

  app.post("/api/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ success: true });
    });
  });

  app.get("/api/me", (req, res) => {
    if (req.session.userId) {
      const user = db.prepare("SELECT id, username, role FROM users WHERE id = ?").get(req.session.userId) as any;
      res.json(user);
    } else {
      res.status(401).json({ error: "Not logged in" });
    }
  });

  // OAuth Routes
  app.get("/api/auth/:provider/url", (req, res) => {
    const { provider } = req.params;
    const redirectUri = `${req.query.origin}/auth/callback`;
    let authUrl = "";

    if (provider === "google") {
      const params = new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID || "",
        redirect_uri: redirectUri,
        response_type: "code",
        scope: "openid email profile",
        access_type: "offline",
        prompt: "select_account",
        state: "google"
      });
      authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
    } else if (provider === "facebook") {
      const params = new URLSearchParams({
        client_id: process.env.FACEBOOK_CLIENT_ID || "",
        redirect_uri: redirectUri,
        scope: "email,public_profile",
        state: "facebook"
      });
      authUrl = `https://www.facebook.com/v12.0/dialog/oauth?${params}`;
    } else if (provider === "apple") {
      const params = new URLSearchParams({
        client_id: process.env.APPLE_CLIENT_ID || "",
        redirect_uri: redirectUri,
        response_type: "code",
        scope: "name email",
        response_mode: "form_post",
        state: "apple"
      });
      authUrl = `https://appleid.apple.com/auth/authorize?${params}`;
    }

    res.json({ url: authUrl });
  });

  app.all("/auth/callback", async (req, res) => {
    const code = req.query.code || req.body.code;
    const state = req.query.state || req.body.state;
    const origin = process.env.APP_URL || "http://localhost:3000";
    const redirectUri = `${origin}/auth/callback`;

    try {
      let userData: { email: string, name: string, id: string } | null = null;

      if (state === "google") {
        const tokenRes = await axios.post("https://oauth2.googleapis.com/token", {
          code,
          client_id: process.env.GOOGLE_CLIENT_ID,
          client_secret: process.env.GOOGLE_CLIENT_SECRET,
          redirect_uri: redirectUri,
          grant_type: "authorization_code"
        });
        const userRes = await axios.get("https://www.googleapis.com/oauth2/v2/userinfo", {
          headers: { Authorization: `Bearer ${tokenRes.data.access_token}` }
        });
        userData = { email: userRes.data.email, name: userRes.data.name, id: userRes.data.id };
      } else if (state === "facebook") {
        const tokenRes = await axios.get(`https://graph.facebook.com/v12.0/oauth/access_token`, {
          params: {
            client_id: process.env.FACEBOOK_CLIENT_ID,
            client_secret: process.env.FACEBOOK_CLIENT_SECRET,
            redirect_uri: redirectUri,
            code
          }
        });
        const userRes = await axios.get(`https://graph.facebook.com/me`, {
          params: {
            access_token: tokenRes.data.access_token,
            fields: "id,name,email"
          }
        });
        userData = { email: userRes.data.email, name: userRes.data.name, id: userRes.data.id };
      }

      if (userData) {
        // Find or create user
        let user = db.prepare("SELECT * FROM users WHERE username = ?").get(userData.email) as any;
        if (!user) {
          const info = db.prepare(
            "INSERT INTO users (username, password) VALUES (?, ?)"
          ).run(userData.email, "OAUTH_USER_" + Math.random());
          user = { id: info.lastInsertRowid, username: userData.email };
        }
        req.session.userId = user.id;
      }

      res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, '*');
                window.close();
              } else {
                window.location.href = '/';
              }
            </script>
            <p>Authentification réussie. Cette fenêtre va se fermer.</p>
          </body>
        </html>
      `);
    } catch (error) {
      console.error("OAuth Error:", error);
      res.status(500).send("Erreur d'authentification");
    }
  });

  // API Routes (Protected)
  
  // Users / Team
  app.get("/api/users", authenticate, (req, res) => {
    const users = db.prepare("SELECT id, username, role FROM users").all();
    res.json(users);
  });

  // Clients
  app.get("/api/clients", authenticate, (req, res) => {
    const clients = db.prepare("SELECT * FROM clients ORDER BY name ASC").all();
    res.json(clients);
  });

  app.post("/api/clients", authenticate, (req, res) => {
    const { name, email, phone, company } = req.body;
    try {
      const info = db.prepare(
        "INSERT INTO clients (name, email, phone, company) VALUES (?, ?, ?, ?)"
      ).run(name, email, phone, company);
      res.json({ id: info.lastInsertRowid });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Orders
  app.get("/api/orders", authenticate, (req, res) => {
    const orders = db.prepare(`
      SELECT orders.*, clients.name as client_name 
      FROM orders 
      JOIN clients ON orders.client_id = clients.id 
      ORDER BY orders.created_at DESC
    `).all();
    res.json(orders);
  });

  app.post("/api/orders", authenticate, (req, res) => {
    const { client_id, service_type, description, price, deadline } = req.body;
    try {
      const info = db.prepare(
        "INSERT INTO orders (client_id, service_type, description, price, deadline) VALUES (?, ?, ?, ?, ?)"
      ).run(client_id, service_type, description, price, deadline);
      res.json({ id: info.lastInsertRowid });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.patch("/api/orders/:id", authenticate, (req, res) => {
    const { status } = req.body;
    const { id } = req.params;
    try {
      db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Services Catalog
  app.get("/api/services", authenticate, (req, res) => {
    const services = db.prepare("SELECT * FROM services ORDER BY category, name").all();
    res.json(services);
  });

  app.post("/api/services", authenticate, (req, res) => {
    const { name, category, description, base_price, turnaround_time } = req.body;
    try {
      const info = db.prepare(
        "INSERT INTO services (name, category, description, base_price, turnaround_time) VALUES (?, ?, ?, ?, ?)"
      ).run(name, category, description, base_price, turnaround_time);
      res.json({ id: info.lastInsertRowid });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Invoices
  app.get("/api/invoices", authenticate, (req, res) => {
    const invoices = db.prepare(`
      SELECT invoices.*, clients.name as client_name 
      FROM invoices 
      JOIN clients ON invoices.client_id = clients.id 
      ORDER BY invoices.created_at DESC
    `).all();
    
    const invoicesWithItems = invoices.map((inv: any) => {
      const items = db.prepare("SELECT * FROM invoice_items WHERE invoice_id = ?").all(inv.id);
      return { ...inv, items };
    });
    
    res.json(invoicesWithItems);
  });

  app.post("/api/invoices", authenticate, (req, res) => {
    const { client_id, tax_rate, due_date, payment_terms, items } = req.body;
    
    const transaction = db.transaction(() => {
      let total = 0;
      items.forEach((item: any) => {
        total += item.quantity * item.unit_price;
      });
      const totalWithTax = total * (1 + (tax_rate / 100));

      const info = db.prepare(
        "INSERT INTO invoices (client_id, tax_rate, total_amount, due_date, payment_terms) VALUES (?, ?, ?, ?, ?)"
      ).run(client_id, tax_rate, totalWithTax, due_date, payment_terms);
      
      const invoiceId = info.lastInsertRowid;
      
      const insertItem = db.prepare(
        "INSERT INTO invoice_items (invoice_id, description, quantity, unit_price, amount) VALUES (?, ?, ?, ?, ?)"
      );
      
      for (const item of items) {
        insertItem.run(invoiceId, item.description, item.quantity, item.unit_price, item.quantity * item.unit_price);
      }
      
      return invoiceId;
    });

    try {
      const id = transaction();
      res.json({ id });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.patch("/api/invoices/:id", authenticate, (req, res) => {
    const { status } = req.body;
    try {
      db.prepare("UPDATE invoices SET status = ? WHERE id = ?").run(status, req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Projects
  app.get("/api/projects", authenticate, (req, res) => {
    const projects = db.prepare(`
      SELECT projects.*, clients.name as client_name 
      FROM projects 
      JOIN clients ON projects.client_id = clients.id 
      ORDER BY projects.created_at DESC
    `).all();
    
    const projectsWithTasks = projects.map((proj: any) => {
      const tasks = db.prepare("SELECT * FROM tasks WHERE project_id = ?").all(proj.id);
      return { ...proj, tasks };
    });
    
    res.json(projectsWithTasks);
  });

  app.post("/api/projects", authenticate, (req, res) => {
    const { client_id, order_id, name, deadline } = req.body;
    try {
      const info = db.prepare(
        "INSERT INTO projects (client_id, order_id, name, deadline) VALUES (?, ?, ?, ?)"
      ).run(client_id, order_id, name, deadline);
      res.json({ id: info.lastInsertRowid });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/tasks", authenticate, (req, res) => {
    const { project_id, title, description, assigned_to, due_date } = req.body;
    try {
      const info = db.prepare(
        "INSERT INTO tasks (project_id, title, description, assigned_to, due_date) VALUES (?, ?, ?, ?, ?)"
      ).run(project_id, title, description, assigned_to, due_date);
      res.json({ id: info.lastInsertRowid });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.patch("/api/tasks/:id", authenticate, (req, res) => {
    const fields = req.body;
    const allowedFields = ['title', 'description', 'assigned_to', 'due_date', 'status'];
    const updates: string[] = [];
    const values: any[] = [];

    Object.keys(fields).forEach(key => {
      if (allowedFields.includes(key)) {
        updates.push(`${key} = ?`);
        values.push(fields[key]);
      }
    });

    if (updates.length === 0) {
      return res.status(400).json({ error: "No valid fields provided" });
    }

    values.push(req.params.id);

    try {
      db.prepare(`UPDATE tasks SET ${updates.join(', ')} WHERE id = ?`).run(...values);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Notifications & Deadlines
  app.get("/api/notifications", authenticate, (req, res) => {
    const upcomingTasks = db.prepare(`
      SELECT tasks.*, projects.name as project_name 
      FROM tasks 
      JOIN projects ON tasks.project_id = projects.id 
      WHERE tasks.status != 'done' 
      AND tasks.due_date <= date('now', '+1 day')
      AND tasks.due_date >= date('now')
    `).all();
    res.json(upcomingTasks);
  });

  // Client Notifications
  app.get("/api/client-notifications/:clientId", authenticate, (req, res) => {
    const notifications = db.prepare(`
      SELECT * FROM client_notifications 
      WHERE client_id = ? 
      ORDER BY created_at DESC
    `).all(req.params.clientId);
    res.json(notifications);
  });

  app.post("/api/client-notifications", authenticate, async (req, res) => {
    const { client_id, subject, message, type } = req.body;
    try {
      // 1. Save to database
      const info = db.prepare(
        "INSERT INTO client_notifications (client_id, subject, message, type) VALUES (?, ?, ?, ?)"
      ).run(client_id, subject, message, type || 'email');

      // 2. If type is email, try to send real email
      if ((type === 'email' || !type) && process.env.SMTP_HOST) {
        const client = db.prepare("SELECT email, name FROM clients WHERE id = ?").get(client_id) as any;
        
        if (client && client.email) {
          const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: parseInt(process.env.SMTP_PORT || "587"),
            secure: process.env.SMTP_PORT === "465",
            auth: {
              user: process.env.SMTP_USER,
              pass: process.env.SMTP_PASS,
            },
          });

          try {
            await transporter.sendMail({
              from: process.env.SMTP_FROM || `"Dashboard Admin" <${process.env.SMTP_USER}>`,
              to: client.email,
              subject: subject,
              text: message,
              html: `
                <div style="font-family: sans-serif; padding: 20px; color: #333;">
                  <h2 style="color: #4f46e5;">Bonjour ${client.name},</h2>
                  <p style="font-size: 16px; line-height: 1.5;">${message.replace(/\n/g, '<br>')}</p>
                  <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
                  <p style="font-size: 12px; color: #666;">Ceci est une notification automatique de votre tableau de bord.</p>
                </div>
              `,
            });
            console.log(`Email sent to ${client.email}`);
          } catch (emailError) {
            console.error("Failed to send email:", emailError);
            // We don't fail the request if email fails, as it's already saved in history
          }
        }
      }

      res.json({ id: info.lastInsertRowid });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Stats
  app.get("/api/stats", authenticate, (req, res) => {
    const totalClients = db.prepare("SELECT COUNT(*) as count FROM clients").get() as any;
    const totalOrders = db.prepare("SELECT COUNT(*) as count FROM orders").get() as any;
    const pendingOrders = db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'pending'").get() as any;
    const totalRevenue = db.prepare("SELECT SUM(price) as sum FROM orders WHERE status = 'completed'").get() as any;

    // Revenue by month (last 6 months)
    const revenueByMonth = db.prepare(`
      SELECT 
        strftime('%m/%Y', created_at) as month,
        SUM(price) as total
      FROM orders 
      WHERE status = 'completed'
      GROUP BY month
      ORDER BY created_at DESC
      LIMIT 6
    `).all().reverse();

    // Orders by status
    const ordersByStatus = db.prepare(`
      SELECT status, COUNT(*) as count
      FROM orders
      GROUP BY status
    `).all();

    res.json({
      totalClients: totalClients.count,
      totalOrders: totalOrders.count,
      pendingOrders: pendingOrders.count,
      totalRevenue: totalRevenue.sum || 0,
      revenueByMonth,
      ordersByStatus
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
