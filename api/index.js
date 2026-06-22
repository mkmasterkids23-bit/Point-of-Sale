const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join('/tmp', 'bins_pos.db');
let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    initSchema();
  }
  return db;
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Cashier'
    );
    CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      cat TEXT NOT NULL,
      price REAL NOT NULL DEFAULT 0,
      cost REAL NOT NULL DEFAULT 0,
      emoji TEXT NOT NULL DEFAULT '',
      description TEXT,
      status TEXT NOT NULL DEFAULT 'Available',
      badge TEXT
    );
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      visits INTEGER NOT NULL DEFAULT 0,
      spent REAL NOT NULL DEFAULT 0,
      due REAL NOT NULL DEFAULT 0,
      last_visit TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Active',
      points INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS staff (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Active',
      salary REAL NOT NULL DEFAULT 0,
      joined_date TEXT,
      orders_count INTEGER NOT NULL DEFAULT 0,
      color TEXT NOT NULL DEFAULT '#c8502a'
    );
    CREATE TABLE IF NOT EXISTS restaurant_tables (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 4,
      section_name TEXT NOT NULL DEFAULT 'Indoor',
      status TEXT NOT NULL DEFAULT 'available',
      active_order TEXT
    );
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      table_name TEXT NOT NULL DEFAULT 'Takeaway',
      customer_name TEXT NOT NULL DEFAULT 'Walk-in',
      items TEXT NOT NULL DEFAULT '[]',
      total REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Active',
      time_str TEXT NOT NULL DEFAULT '',
      method TEXT NOT NULL DEFAULT 'Dine-in'
    );
    CREATE TABLE IF NOT EXISTS inventory (
      sku TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      cat TEXT NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT 'pcs',
      min_stock INTEGER NOT NULL DEFAULT 0,
      cost REAL NOT NULL DEFAULT 0,
      supplier TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'ok'
    );
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date_str TEXT NOT NULL,
      description TEXT NOT NULL,
      cat TEXT NOT NULL,
      amount REAL NOT NULL DEFAULT 0,
      paid_by TEXT NOT NULL DEFAULT 'Cash',
      reference TEXT DEFAULT ''
    );
  `);

  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  if (userCount === 0) {
    const ins = db.prepare('INSERT INTO users (email, password, role) VALUES (?, ?, ?)');
    ins.run('admin@gmail.com', 'admin123', 'Owner');
    ins.run('staff@gmail.com', 'staff123', 'Staff');

    const insMenu = db.prepare('INSERT INTO menu_items (name,cat,price,cost,emoji,description,status,badge) VALUES (?,?,?,?,?,?,?,?)');
    insMenu.run('Ice Cream','Desserts',1.5,0.6,'🍦','Classic vanilla ice cream scoop','Available',null);
    insMenu.run('Biryani','Mains',2.2,0.9,'🍚','Fragrant basmati rice with tender spiced meat','Available','Popular');
    insMenu.run('Shawarma','Starters',1.8,0.7,'🌯','Grilled chicken shawarma wrap','Available',null);
    insMenu.run('Doner Kabab','Starters',2.0,0.8,'🥙','Turkish-style doner kabab plate','Available',null);
    insMenu.run('Kinza Cola','Beverages',0.5,0.15,'🥤','Refreshing Kinza Cola drink','Available',null);

    const insCust = db.prepare('INSERT INTO customers (name,phone,email,visits,spent,due,last_visit,status,points) VALUES (?,?,?,?,?,?,?,?,?)');
    insCust.run('Maria Khan','+968 9123-4567','maria@email.com',24,42.8,0,'2026-06-20','Active',428);
    insCust.run('James Doe','+968 9876-5432','james@email.com',11,18.6,3.2,'2026-06-19','Active',186);

    const insStaff = db.prepare('INSERT INTO staff (name,role,phone,email,status,salary,joined_date,orders_count,color) VALUES (?,?,?,?,?,?,?,?,?)');
    insStaff.run('Arif Hossain','Manager','+968 9111-1111','staff@gmail.com','Active',400,'2024-03-15',156,'#c8502a');
    insStaff.run('Sadia Islam','Cashier','+968 9222-2222','sadia@BINS.com','Active',220,'2025-01-10',312,'#4a7c59');

    const insTbl = db.prepare('INSERT INTO restaurant_tables (name,capacity,section_name,status,active_order) VALUES (?,?,?,?,?)');
    insTbl.run('T-01',4,'Indoor','occupied','ORD-001');
    insTbl.run('T-02',2,'Indoor','available',null);
    insTbl.run('T-03',6,'Indoor','available',null);
    insTbl.run('T-04',4,'Indoor','occupied','ORD-002');
    insTbl.run('T-05',4,'Outdoor','reserved',null);

    const insOrd = db.prepare('INSERT INTO orders (id,table_name,customer_name,items,total,status,time_str,method) VALUES (?,?,?,?,?,?,?,?)');
    insOrd.run('ORD-001','T-01','Maria Khan',JSON.stringify([{name:'Biryani',qty:2,price:2.2},{name:'Shawarma',qty:1,price:1.8},{name:'Kinza Cola',qty:2,price:0.5}]),7.2,'Active','07:30 PM','Dine-in');
    insOrd.run('ORD-002','T-04','Walk-in',JSON.stringify([{name:'Doner Kabab',qty:1,price:2.0},{name:'Ice Cream',qty:2,price:1.5},{name:'Kinza Cola',qty:2,price:0.5}]),6.0,'Active','07:45 PM','Dine-in');

    const inv = db.prepare('INSERT INTO inventory (sku,name,cat,stock,unit,min_stock,cost,supplier,status) VALUES (?,?,?,?,?,?,?,?,?)');
    inv.run('INV-001','Chicken Breast','Meat',25,'kg',10,2.8,'Fresh Farms Ltd.','ok');
    inv.run('INV-002','Mutton','Meat',8,'kg',10,6.5,'Fresh Farms Ltd.','low');

    const exp = db.prepare('INSERT INTO expenses (date_str,description,cat,amount,paid_by,reference) VALUES (?,?,?,?,?,?)');
    exp.run('2026-04-30','Chef Salary - April 2026','Salary & Wages',350,'Bank Transfer','SAL-APR-001');
  }
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const d = getDb();
  const url = req.url.split('?')[0];
  const action = url.replace('/api/', '').split('?')[0];
  const body = req.method === 'POST' ? (req.body || {}) : {};

  try {
    if (action === 'login') {
      const { email = '', password: pass = '' } = body;
      const user = d.prepare('SELECT id,email,role FROM users WHERE email=? AND password=?').get(email, pass);
      if (user) return res.json({ success: true, user });
      return res.json({ success: true, user: { id: 0, email, role: 'Customer' } });
    }

    if (action === 'getdata') {
      const loadData = (table) => d.prepare('SELECT * FROM ' + table).all();
      const menuItems = loadData('menu_items');
      const customers = loadData('customers');
      const staff = loadData('staff');
      const tables = loadData('restaurant_tables');
      const orders = loadData('orders').map(o => { try { o.items = JSON.parse(o.items); } catch(e) { o.items = []; } return o; });
      const inventory = loadData('inventory');
      const expenses = loadData('expenses');
      return res.json({ menuItems, customers, staff, tables, orders, inventory, expenses });
    }

    if (action === 'add_order') {
      const id = 'ORD-' + String(Math.floor(Math.random() * 999999)).padStart(6, '0');
      const { table_name = 'Takeaway', customer_name = 'Walk-in', items = [], total = 0, status = 'Active', time_str = '', method = 'Dine-in' } = body;
      d.prepare('INSERT INTO orders (id,table_name,customer_name,items,total,status,time_str,method) VALUES (?,?,?,?,?,?,?,?)').run(id, table_name, customer_name, JSON.stringify(items), total, status, time_str, method);
      return res.json({ success: true, order_id: id });
    }

    if (action === 'update_order') {
      const { id = '', status = '' } = body;
      d.prepare('UPDATE orders SET status=? WHERE id=?').run(status, id);
      return res.json({ success: true });
    }

    if (action === 'update_table') {
      const { name = '', status = 'available', active_order = null } = body;
      d.prepare('UPDATE restaurant_tables SET status=?, active_order=? WHERE name=?').run(status, active_order, name);
      return res.json({ success: true });
    }

    if (action === 'add_table') {
      const { name = '', capacity = 4, section_name = 'Indoor' } = body;
      d.prepare('INSERT INTO restaurant_tables (name,capacity,section_name,status) VALUES (?, ?, ?, ?)').run(name, capacity, section_name, 'available');
      return res.json({ success: true });
    }

    if (action === 'save_menu') {
      const { id = 0, name = '', cat = '', price = 0, cost = 0, emoji = '', description = '', status = 'Available', badge = '' } = body;
      if (id > 0) {
        d.prepare('UPDATE menu_items SET name=?,cat=?,price=?,cost=?,emoji=?,description=?,status=?,badge=? WHERE id=?').run(name, cat, price, cost, emoji, description, status, badge, id);
      } else {
        d.prepare('INSERT INTO menu_items (name,cat,price,cost,emoji,description,status,badge) VALUES (?,?,?,?,?,?,?,?)').run(name, cat, price, cost, emoji, description, status, badge);
      }
      return res.json({ success: true });
    }

    if (action === 'del_menu') {
      d.prepare('DELETE FROM menu_items WHERE id=?').run(body.id || 0);
      return res.json({ success: true });
    }

    if (action === 'save_cust') {
      const { id = 0, name = '', phone = '', email = '', visits = 0, spent = 0, due = 0, last_visit = '', status = 'Active', points = 0 } = body;
      if (id > 0) {
        d.prepare('UPDATE customers SET name=?,phone=?,email=?,visits=?,spent=?,due=?,last_visit=?,status=?,points=? WHERE id=?').run(name, phone, email, visits, spent, due, last_visit, status, points, id);
      } else {
        d.prepare('INSERT INTO customers (name,phone,email,visits,spent,due,last_visit,status,points) VALUES (?,?,?,?,?,?,?,?,?)').run(name, phone, email, visits, spent, due, last_visit, status, points);
      }
      return res.json({ success: true });
    }

    if (action === 'del_cust') {
      d.prepare('DELETE FROM customers WHERE id=?').run(body.id || 0);
      return res.json({ success: true });
    }

    if (action === 'save_staff') {
      const { id = 0, name = '', role = '', phone = '', email = '', status = 'Active', salary = 0, joined_date = '', orders_count = 0, color = '#c8502a' } = body;
      if (id > 0) {
        d.prepare('UPDATE staff SET name=?,role=?,phone=?,email=?,status=?,salary=?,joined_date=?,orders_count=?,color=? WHERE id=?').run(name, role, phone, email, status, salary, joined_date, orders_count, color, id);
      } else {
        d.prepare('INSERT INTO staff (name,role,phone,email,status,salary,joined_date,orders_count,color) VALUES (?,?,?,?,?,?,?,?,?)').run(name, role, phone, email, status, salary, joined_date, orders_count, color);
      }
      return res.json({ success: true });
    }

    if (action === 'del_staff') {
      d.prepare('DELETE FROM staff WHERE id=?').run(body.id || 0);
      return res.json({ success: true });
    }

    if (action === 'save_inv') {
      const { sku = '', name = '', cat = '', stock = 0, unit = 'pcs', min_stock = 0, cost = 0, supplier = '' } = body;
      let status = 'ok';
      if (stock <= 0) status = 'out';
      else if (stock <= min_stock) status = 'low';
      const ex = d.prepare('SELECT sku FROM inventory WHERE sku=?').get(sku);
      if (ex) {
        d.prepare('UPDATE inventory SET name=?,cat=?,stock=?,unit=?,min_stock=?,cost=?,supplier=?,status=? WHERE sku=?').run(name, cat, stock, unit, min_stock, cost, supplier, status, sku);
      } else {
        d.prepare('INSERT INTO inventory (sku,name,cat,stock,unit,min_stock,cost,supplier,status) VALUES (?,?,?,?,?,?,?,?,?)').run(sku, name, cat, stock, unit, min_stock, cost, supplier, status);
      }
      return res.json({ success: true });
    }

    if (action === 'del_inv') {
      d.prepare('DELETE FROM inventory WHERE sku=?').run(body.sku || '');
      return res.json({ success: true });
    }

    if (action === 'save_exp') {
      const { id = 0, date_str = '', description = '', cat = '', amount = 0, paid_by = 'Cash', reference = '' } = body;
      if (id > 0) {
        d.prepare('UPDATE expenses SET date_str=?,description=?,cat=?,amount=?,paid_by=?,reference=? WHERE id=?').run(date_str, description, cat, amount, paid_by, reference, id);
      } else {
        d.prepare('INSERT INTO expenses (date_str,description,cat,amount,paid_by,reference) VALUES (?,?,?,?,?,?)').run(date_str, description, cat, amount, paid_by, reference);
      }
      return res.json({ success: true });
    }

    if (action === 'del_exp') {
      d.prepare('DELETE FROM expenses WHERE id=?').run(body.id || 0);
      return res.json({ success: true });
    }

    return res.status(400).json({ error: 'Unknown action: ' + action });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
