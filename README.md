# Order & Commission Management API

A RESTful backend API built using **Node.js**, **Express**, and **PostgreSQL** that simulates a multi-vendor e-commerce order processing system.

This project demonstrates transactional order creation, vendor-wise order splitting, commission calculation, and revenue analytics.

---

## 🚀 Features

- Create master order
- Split order vendor-wise
- Commission calculation (10%)
- Transaction-safe operations (BEGIN / COMMIT / ROLLBACK)
- Get orders by user
- Get vendor-specific orders
- Update order status
- Revenue analytics endpoint

---

## 🏗️ Architecture Overview

One user checkout creates:

- 1 master order (`orders` table)
- Multiple vendor orders (`vendor_orders` table)

Relationship:

```
orders (1) → vendor_orders (many)
```

A single user checkout may include products from multiple vendors.

Each vendor order calculates:

- Subtotal
- Commission
- Vendor earnings
- Platform earnings

---

## 🛠️ Tech Stack

- Node.js
- Express.js
- PostgreSQL
- pg (node-postgres)
- dotenv

---

## ⚙️ Setup & Installation

Follow the steps below to run this project locally.

---

### 1️⃣ Clone the Repository

```bash
git clone 
cd multi-vendor-order-management-api
```

---

### 2️⃣ Install Dependencies

Make sure you have **Node.js (v18+)** and **PostgreSQL** installed.

```bash
npm install
```

---

### 3️⃣ Create PostgreSQL Database

```sql
CREATE DATABASE orderdb;
```

Connect to the database:

```sql
\c orderdb
```

---

### 4️⃣ Create Required Tables

```sql
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    total_amount NUMERIC NOT NULL,
    platform_earning NUMERIC NOT NULL DEFAULT 0,
    status VARCHAR(20) DEFAULT 'Pending',
    payment_status VARCHAR(20) DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE vendor_orders (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
    vendor_id INTEGER NOT NULL,
    subtotal NUMERIC NOT NULL,
    commission_amount NUMERIC NOT NULL,
    vendor_earning NUMERIC NOT NULL,
    status VARCHAR(20) DEFAULT 'Pending'
);
```

---

### 5️⃣ Create `.env` File

Create a `.env` file in the root directory:

```
PORT=5000
DB_USER=your_db_username
DB_PASS=your_db_password
DB_NAME=orderdb
DB_HOST=localhost
```

---

### 6️⃣ Start the Server

```bash
node server.js
```

Server will run at:

```
http://localhost:5000
```

---

### 7️⃣ Test Using Postman

Example endpoint:

```
POST http://localhost:5000/api/orders
```

Body (JSON):

```json
{
  "userId": 1,
  "items": [
    {
      "vendorId": 10,
      "quantity": 2,
      "price": 1000
    }
  ]
}
```

---