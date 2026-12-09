# Sai Cool Works — 24/7 AC Repair & Maintenance Web Application

Full-stack web application for **Sai Cool Works** (Owner: **Sai Ram**), located at **Darsipeta, Patamata, Vijayawada**, serving residential and commercial customers across **Andhra Pradesh**.

## Business Profile
- **Business Name:** Sai Cool Works
- **Owner:** Sai Ram
- **Phone / WhatsApp:** 9492085633
- **Email:** Pagadalasairam013@gmail.com
- **Location:** Darsipeta, Patamata, Vijayawada
- **Service Coverage:** Across Andhra Pradesh (24/7)
- **Services:** AC Repair, AC Installation, AC Uninstallation & Shifting, AC Servicing, Gas Filling, Board Repair, Water Leakage & Drain Fix, Copper Piping & Cabling, Compressor & Motor Service, Thermostat/Sensor/Stabilizer Setup, Commercial AC & AMC Plans, and Other AC Service
- **Brands & Customers:** All AC Brands • Residential & Commercial
- **Payment & Booking:** Cash & UPI • Website & WhatsApp

## Key Features
- **Modern Blue-and-White Design** with custom SVG **Sai Cool Works** logo, brand logos grid, and responsive mobile/desktop layouts.
- **Core Pages:** Home (`/`), Services (`/services`), About (`/about`), Contact (`/contact`), Booking & Tracking (`/book`).
- **Customer Accounts:** Registration (`/register`), Login (`/login`), Profile management (`/profile`), and Booking History (`/bookings`).
- **Admin Dashboard (`/admin`):** Manage bookings, services, site & email settings, customers, service gallery items, contact inquiries, and email notification logs.
- **Email Booking Notifications:** Automated alerts via Nodemailer to both customers and the business owner (`Pagadalasairam013@gmail.com`).

## Running Locally

```bash
cp .env.example .env
# Edit .env and set a strong random JWT_SECRET (min 32 chars)
npm install
npm run build
npm start
```

Server starts at `http://localhost:5000`.

### Enabling Live Gmail Notifications
Edit `.env` (or configure in **Admin Dashboard → Site & Email Settings**) with a Gmail App Password:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=Pagadalasairam013@gmail.com
SMTP_PASS=your-16-char-app-password
```

### Initial Admin Setup
Set `SEED_ADMIN_PASSWORD` in `.env` before first run if initializing a fresh database.
