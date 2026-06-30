# MarketHub

MarketHub is a robust, full-stack multi-vendor marketplace application designed to connect buyers and sellers in a seamless shopping experience. It features comprehensive role-based access control, allowing customers to browse and purchase products, vendors to manage their inventory and track sales, and administrators to oversee the entire platform, including user management and commission tracking.

## Tech Stack

**Frontend:**
- React
- Zustand (State Management)
- Tailwind CSS

**Backend:**
- Flask (Python Web Framework)
- PostgreSQL (Relational Database)
- SQLAlchemy (ORM)
- Flask-JWT-Extended (Authentication)

## Features

- **Multi-Vendor Ecosystem**: Vendors can sign up, list items, and manage their own product catalogs.
- **Role-Based Authentication**: Distinct dashboards and access levels for Customers, Vendors, and Administrators.
- **Product Catalog**: Dynamic product listings with category filtering and search capabilities.
- **Cart & Checkout**: Streamlined shopping cart and checkout process for customers.
- **Order Management**: End-to-end order tracking for both customers (purchases) and vendors (sales).
- **Admin Panel**: Centralized control for administrators to manage users, vendors, and products.
- **Commission Tracking**: Automated platform commission calculation on orders.

## Local Setup Instructions

Follow these steps to run the application locally on your machine.

### Prerequisites
- Node.js (v16+)
- Python (3.9+)
- PostgreSQL installed and running

### 1. Database Setup
Create a new PostgreSQL database for the application (e.g., `markethub`).

### 2. Backend Setup
Navigate to the backend directory, set up your virtual environment, and install dependencies:

```bash
cd marketplace-api
python -m venv venv

# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
```

Apply the database migrations to set up the schema:
```bash
flask db upgrade
```

*(Optional: Run `python seed.py` to populate the database with initial test data).*

Start the Flask backend server:
```bash
flask run
```
The API will run at `http://127.0.0.1:5000`.

### 3. Frontend Setup
Open a new terminal window, navigate to the project root, and install the frontend dependencies:

```bash
npm install
```

Start the Vite development server:
```bash
npm run dev
```
The frontend will run at `http://localhost:5173` by default.

## Environment Variables

This project requires `.env` files for both the frontend and backend to function correctly. **Do not commit these files to version control.**

### Backend (`marketplace-api/.env`)
Create a `.env` file in the `marketplace-api/` directory with the following variables:
- `FLASK_APP`
- `FLASK_ENV`
- `SECRET_KEY`
- `JWT_SECRET_KEY`
- `DATABASE_URL` (Your PostgreSQL connection string)

### Frontend (`.env`)
Create a `.env` file in the project root with the following variables:
- `VITE_API_BASE_URL` (The base URL of your backend, e.g., `http://127.0.0.1:5000/api`)
