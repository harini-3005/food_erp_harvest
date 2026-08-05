# HarvestERP Express & PostgreSQL Backend

Welcome to the backend folder for the **HarvestERP** manufacturing and ERP application.

---

## 📁 Backend Architecture & Folder Structure

```
backend/
├── db/
│   ├── index.ts        # PostgreSQL Pool & Drizzle ORM instance
│   └── schema.ts       # Full Drizzle ORM Database Schema (18+ ERP tables)
├── middleware/
│   └── auth.ts         # Firebase Authentication & User Synchronization
├── README.md           # Backend documentation & pgAdmin 4 setup guide
```

---

## ⚙️ Environment Variables

Configure your database connection settings in `.env`:

```env
# Full connection URI string (preferred)
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/harvest_db?sslmode=disable

# Alternative individual parameters
SQL_HOST=localhost
SQL_PORT=5432
SQL_USER=postgres
SQL_PASSWORD=your_password
SQL_DB_NAME=harvest_db
```

---

## 🐘 How to Connect pgAdmin 4 to the PostgreSQL Backend Database

Follow these steps to inspect and manage your PostgreSQL database using **pgAdmin 4**:

### Step 1: Open pgAdmin 4
Launch **pgAdmin 4** on your local machine or server.

### Step 2: Add a New Server Connection
1. In the left navigation tree, right-click on **Servers** -> **Register** -> **Server...**
2. In the **General** tab:
   - **Name**: `HarvestERP Database` (or any label of your choice).

### Step 3: Configure Connection Parameters
Navigate to the **Connection** tab and enter your PostgreSQL credentials:

| Parameter | Recommended Value | Notes |
| :--- | :--- | :--- |
| **Host name/address** | `localhost` or Cloud SQL IP / Host | Host address where PostgreSQL is running |
| **Port** | `5432` | Standard PostgreSQL port |
| **Maintenance database** | `harvest_db` or `postgres` | Default database name |
| **Username** | `postgres` (or your db user) | Database user |
| **Password** | *(Your PostgreSQL password)* | Check your `.env` or GCP Cloud SQL credentials |
| **Save password?** | ✅ Enable for quick reconnect | |

### Step 4: Configure SSL Settings (if applicable)
If connecting to Cloud SQL or a remote SSL-enabled PostgreSQL instance:
1. Go to the **Parameters** tab in pgAdmin 4.
2. Set **SSL mode** to `Require` or `Prefer`.

### Step 5: Save & Browse Tables
Click **Save**. You will now see `HarvestERP Database` in pgAdmin 4!
Expand **Databases** -> **harvest_db** -> **Schemas** -> **public** -> **Tables** to view and query all ERP tables:

- `users` — Registered system operators and admins
- `employees` & `attendance` — Workforce, shifts, and daily check-ins
- `suppliers` & `purchase_orders` — Vendor procurement & material orders
- `raw_materials` & `inventory` — Warehouse stock levels & lot tracking
- `products` & `recipe_bom` — Finished goods & Bill of Materials
- `customers`, `orders`, `invoices`, `payments` — Sales pipeline & GST invoicing
- `machines`, `production_plans`, `production_batches` — Factory floor execution & yield metrics
- `notifications` — Real-time plant alert system

---

## 🔑 Troubleshooting: Password Authentication Failed for User "postgres"

If pgAdmin 4 shows `FATAL: password authentication failed for user "postgres"`, follow these steps based on your operating system:

### Method 1: Using SQL Shell (`psql`) or Terminal (Windows / macOS / Linux)

1. Open **Command Prompt** (as Administrator on Windows) or **Terminal** (macOS/Linux).
2. Connect to PostgreSQL using local system user:
   - **Windows**: Search for **SQL Shell (psql)** in the Start Menu and press **Enter** for default options.
   - **macOS / Linux**: Run `sudo -u postgres psql`
3. Once logged into the `psql` prompt (`postgres=#`), execute this SQL query to change the password:
   ```sql
   ALTER USER postgres WITH PASSWORD 'new_password_here';
   ```
4. Type `\q` and press Enter to exit `psql`.
5. Return to **pgAdmin 4**, enter `new_password_here` in the **Password** field on the Connection tab, and click **Save**.

### Method 2: Temporarily Bypass Password Check (`pg_hba.conf` Method)

If you cannot log in via `psql`:
1. Locate your `pg_hba.conf` file (typically located in `C:\Program Files\PostgreSQL\<version>\data\` on Windows or `/etc/postgresql/<version>/main/` on Linux).
2. Open `pg_hba.conf` with a text editor and change authentication method for local IPv4/IPv6 from `scram-sha-256` or `md5` to `trust`:
   ```
   host    all             all             127.0.0.1/32            trust
   host    all             all             ::1/128                 trust
   ```
3. Restart the PostgreSQL service.
4. Open pgAdmin 4 or Command Prompt and run `ALTER USER postgres WITH PASSWORD 'your_new_password';`.
5. Change `trust` back to `scram-sha-256` or `md5` in `pg_hba.conf` and restart PostgreSQL.

---

## 🛠️ DB Migrations with Drizzle ORM

To push schema changes directly to PostgreSQL from the command line:

```bash
# Generate and push database schema using drizzle-kit
npx drizzle-kit push
```
