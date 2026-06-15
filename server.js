const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mysql = require("mysql2");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

// Povezivanje na bazu
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "ecommerce"
});

// Middleware za autentifikaciju
function auth(req, res, next) {
  const token = req.headers.authorization;
  if (!token) return res.status(401).json({ error: "Nema tokena" });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: "Neispravan token" });
  }
}

// Registracija
app.post("/register", async (req, res) => {
  const { username, password } = req.body;
  console.log("Primljen zahtev:", req.body);

  if (!username || !password) return res.status(400).json({ error: "Nedostaju podaci" });

  try {
    const hashed = await bcrypt.hash(password, 10);
    db.query(
      "INSERT INTO users (username, password, role) VALUES (?, ?, 'user')",
      [username, hashed],
      (err, result) => {
        if (err) {
          console.error("Greška u bazi:", err.sqlMessage);
          return res.status(500).json({ error: "Greška u bazi" });
        }
        console.log("Rezultat INSERT-a:", result);
        res.json({ message: "Registrovan" });
      }
    );
  } catch (error) {
    console.error("Greška prilikom hashiranja:", error);
    res.status(500).json({ error: "Greška na serveru" });
  }
});

// Login
app.post("/login", (req, res) => {
  const { username, password } = req.body;
  console.log("Login zahtev:", req.body);

  db.query("SELECT * FROM users WHERE username=?", [username], async (err, results) => {
    if (err) {
      console.error("Greška u bazi:", err.sqlMessage);
      return res.status(500).json({ error: "Greška u bazi" });
    }
    if (results.length === 0) return res.status(401).json({ error: "Korisnik ne postoji" });

    const user = results[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: "Pogrešna lozinka" });

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    res.json({ token });
  });
});

// Prikaz proizvoda
app.get("/products", (req, res) => {
  db.query("SELECT * FROM products", (err, results) => {
    if (err) {
      console.error("Greška u bazi:", err.sqlMessage);
      return res.status(500).json({ error: "Greška u bazi" });
    }
    res.json(results);
  });
});

// Dodavanje proizvoda (admin)
app.post("/products", auth, (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Samo admin može dodavati proizvode" });
  const { name, description, price, image_url } = req.body;
  db.query(
    "INSERT INTO products (name, description, price, image_url) VALUES (?, ?, ?, ?)",
    [name, description, price, image_url],
    (err) => {
      if (err) {
        console.error("Greška u bazi:", err.sqlMessage);
        return res.status(500).json({ error: "Greška u bazi" });
      }
      res.json({ message: "Proizvod dodat" });
    }
  );
});

// Poručivanje
app.post("/orders", auth, (req, res) => {
  const { items } = req.body;
  if (!items || items.length === 0) return res.status(400).json({ error: "Korpa je prazna" });

  let total = 0;
  const ids = items.map(i => i.product_id);

  db.query("SELECT id, price FROM products WHERE id IN (?)", [ids], (err, results) => {
    if (err) {
      console.error("Greška u bazi:", err.sqlMessage);
      return res.status(500).json({ error: "Greška u bazi" });
    }

    items.forEach(i => {
      const product = results.find(p => p.id === i.product_id);
      if (product) total += product.price * i.quantity;
    });

    db.query("INSERT INTO orders (user_id, total_price) VALUES (?, ?)", [req.user.id, total], (err, orderResult) => {
      if (err) {
        console.error("Greška u bazi:", err.sqlMessage);
        return res.status(500).json({ error: "Greška u bazi" });
      }
      const orderId = orderResult.insertId;

      items.forEach(i => {
        db.query("INSERT INTO order_items (order_id, product_id, quantity) VALUES (?, ?, ?)", [orderId, i.product_id, i.quantity]);
      });

      res.json({ message: "Porudžbina uspešno kreirana" });
    });
  });
});

app.listen(5000, () => console.log("Server radi na portu 5000"));
