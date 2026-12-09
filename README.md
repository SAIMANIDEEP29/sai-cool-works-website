# Sai Cool Works — 24/7 AC Repair & Maintenance Web Application

Full-stack web application for **Sai Cool Works** (Owner: **Sai Ram**), located at **Darsipeta, Patamata, Vijayawada**, serving residential and commercial customers across **Andhra Pradesh**.

## Business Profile
- **Business Name:** Sai Cool Works
- **Owner:** Sai Ram
- **Phone / WhatsApp:** 9492085633
- **Email:** Pagadalasairam013@gmail.com
- **Location:** Darsipeta, Patamata, Vijayawada
- **Service Coverage:** Vijayawada & All Across Andhra Pradesh (24/7)
- **Services:** AC Repair, AC Installation, AC Servicing, Gas Filling, Board (PCB) Repairs
- **Brands & Customers:** All AC Brands • Residential & Commercial
- **Payment & Booking:** Cash & UPI • Website & WhatsApp

## Key Features
- **Modern Blue-and-White Design** with custom SVG **Sai Cool Works** logo & responsive mobile/desktop layouts.
- **Core Pages:** Home (`/`), Services (`/services`), About (`/about`), Contact (`/contact`), Booking (`/book`).
- **Customer Accounts:** Registration (`/register`), Login (`/login`), Profile management (`/profile`), and Booking History (`/bookings`) with booking tracking and cancellation.
- **Admin Dashboard (`/admin`):** Manage all bookings, assign technicians, update booking/payment status, view customers, manage Service Gallery items, review Contact Inquiries, and monitor Email Notifications.
- **Email Booking Notifications:** Automated alerts via Nodemailer (live SMTP when `SMTP_USER` and `SMTP_PASS` are configured in `.env`, plus local SQLite notification logging).

## Running Locally

```bash
npm install
npm run build
npm start
```

Server starts at `http://localhost:5000`.

### Enabling Live Gmail Notifications
Edit `.env` and add a Gmail App Password for `Pagadalasairam013@gmail.com`:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=Pagadalasairam013@gmail.com
SMTP_PASS=your-16-char-app-password
```

## Demo Accounts (Pre-seeded)
- **Admin (Sai Ram):** `Pagadalasairam013@gmail.com` / `SaiCoolAdmin@2026`
- **Customer:** `ravi.vja@example.com` / `Customer@123`
