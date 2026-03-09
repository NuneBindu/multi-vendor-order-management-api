require("dotenv").config();
const express = require("express");
const { Pool } = require("pg");

const app = express();
app.use(express.json());

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASS,
  port: 5432,
});


app.post("/api/orders", async (req, res) => {
  const { userId, items } = req.body;
  if (!userId || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Invalid order data" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    let totalAmount = 0;
    let platformEarning = 0;

    // 1️⃣ Calculate total
    items.forEach(item => {
      totalAmount += item.price * item.quantity;
    });

    // 2️⃣ Insert master order
    const orderResult = await client.query(
      `INSERT INTO orders (user_id, total_amount)
       VALUES ($1, $2)
       RETURNING id`,
      [userId, totalAmount]
    );

    const orderId = orderResult.rows[0].id;

    // 3️⃣ Group items by vendor
    const vendorMap = {};

    items.forEach(item => {
      if (!vendorMap[item.vendorId]) {
        vendorMap[item.vendorId] = [];
      }
      vendorMap[item.vendorId].push(item);
    });

    // 4️⃣ Create vendor orders
    for (let vendorId in vendorMap) {
      let subtotal = 0;

      vendorMap[vendorId].forEach(item => {
        subtotal += item.price * item.quantity;
      });

      const commission = subtotal * 0.10;
      const vendorEarning = subtotal - commission;

      platformEarning += commission;

      await client.query(
        `INSERT INTO vendor_orders 
         (order_id, vendor_id, subtotal, commission_amount, vendor_earning)
         VALUES ($1, $2, $3, $4, $5)`,
        [orderId, vendorId, subtotal, commission, vendorEarning]
      );
    }

    // 5️⃣ Update platform earning
    await client.query(
      `UPDATE orders 
       SET platform_earning = $1 
       WHERE id = $2`,
      [platformEarning, orderId]
    );

    await client.query("COMMIT");

    res.status(201).json({ message: "Order created successfully" });

  } catch (error) {
    await client.query("ROLLBACK");
    res.status(500).json({ error: error.message });
  } finally {
    client.release();
  }
});

app.get("/api/orders/user/:userId", async (req, res) => {
  const { userId } = req.params;

  try {
    const result = await pool.query(
      "SELECT * FROM orders WHERE user_id = $1",
      [userId]
    );

    res.status(200).json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/orders/vendor/:vendorId", async (req, res) => {
  const { vendorId } = req.params;

  try {
    const result = await pool.query(
      "SELECT * FROM vendor_orders WHERE vendor_id = $1",
      [vendorId]
    );

    res.status(200).json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch("/api/orders/:id/status", async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const allowedStatuses = ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"];

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ error: "Invalid status" });
  }
  try {
    await pool.query(
      "UPDATE orders SET status = $1 WHERE id = $2",
      [status, id]
    );

    res.json({ message: "Order status updated" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/analytics/revenue", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
         SUM(total_amount) AS total_sales,
         SUM(platform_earning) AS total_platform_earning
       FROM orders`
    );

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});