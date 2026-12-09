export const BUSINESS_INFO = {
  name: 'Sai Cool Works',
  tagline: 'AC Repair & Maintenance Services',
  badge: '24/7 Service',
  owner: 'Sai Ram',
  phone: '9492085633',
  displayPhone: '+91 94920 85633',
  email: 'Pagadalasairam013@gmail.com',
  location: 'Darsipeta, Patamata, Vijayawada',
  fullAddress: 'Darsipeta, Patamata, Vijayawada, Andhra Pradesh - 520010',
  coverage: 'Across Andhra Pradesh',
  brands: 'All AC Brands Supported',
  customers: 'Residential & Commercial',
  payment: 'Cash & UPI Accepted',
  upiId: '9492085633@ybl',
  bookingChannels: 'Website & WhatsApp',
};

export function getWhatsAppUrl(customMessage, phone = BUSINESS_INFO.phone) {
  const cleanPhone = String(phone || BUSINESS_INFO.phone).replace(/\D/g, '').slice(-10) || BUSINESS_INFO.phone;
  const defaultMsg =
    'Hello Sai Cool Works (Sai Ram), I would like to book an AC service. Please share technician availability.';
  const text = encodeURIComponent(customMessage || defaultMsg);
  return `https://wa.me/91${cleanPhone}?text=${text}`;
}

export const GALLERY_CATEGORIES = ['Installation', 'Servicing', 'Gas Filling', 'Board Repair', 'Repair'];

export const SERVICES_LIST = [
  {
    id: 'ac-repair',
    name: 'AC Repair',
    shortDesc: 'Fast 24/7 fault diagnosis for no-cooling, compressor tripping, fan & thermostat issues.',
    startingPrice: 499,
    turnaround: '24/7 Emergency & Scheduled',
    image: '/images/hero-ac.jpg',
    highlights: [
      'Low / zero cooling troubleshooting & thermostat calibration',
      'Capacitor, fan motor, relay & temperature sensor replacement',
      'Abnormal noise, vibration & foul odor resolution',
      'Supports Split, Window, Cassette & Inverter ACs',
    ],
  },
  {
    id: 'ac-installation',
    name: 'AC Installation',
    shortDesc: 'Precision Split, Window, Cassette & Tower AC installation with heavy-duty mounting.',
    startingPrice: 1499,
    turnaround: 'Same-day scheduled setup',
    image: '/images/gallery-install.jpg',
    highlights: [
      'Laser-leveled indoor unit mounting & outdoor bracket setup',
      'Insulated copper pipe flaring, brazing & electrical wiring',
      'Mandatory vacuum pump pressure testing before gas release',
      'Clean finish for homes, offices & commercial spaces',
    ],
  },
  {
    id: 'ac-uninstallation',
    name: 'AC Uninstallation & Shifting',
    shortDesc: 'Safe refrigerant pump-down, careful dismantling & complete AC relocation.',
    startingPrice: 799,
    turnaround: 'Same-day shifting support',
    image: '/images/gallery-install.jpg',
    highlights: [
      'Refrigerant gas lock-in (pump-down) without gas loss',
      'Safe removal of indoor, outdoor unit & copper lines',
      'Careful packing & re-installation at your new location',
      'Full pressure and cooling check after shifting',
    ],
  },
  {
    id: 'ac-servicing',
    name: 'AC Servicing',
    shortDesc: '360° foam-jet deep wash for maximum cooling efficiency and lower electricity bills.',
    startingPrice: 599,
    turnaround: '45 mins per unit',
    image: '/images/gallery-servicing.jpg',
    highlights: [
      'Mess-free waterproof wash jacket protection for walls',
      'High-pressure jet wash of evaporator coils & blower wheel',
      'Outdoor condenser fin wash & anti-bacterial filter sanitization',
      'Airflow, amp-draw & drain pipe pressure check included',
    ],
  },
  {
    id: 'gas-filling',
    name: 'Gas Filling',
    shortDesc: 'Complete leak detection, nitrogen pressure test, vacuuming & genuine refrigerant refill.',
    startingPrice: 2499,
    turnaround: '60–90 mins complete job',
    image: '/images/gallery-gas-pcb.jpg',
    highlights: [
      'R32, R410A & R22 pure refrigerant top-up or full recharge',
      'Nitrogen leak testing & flare nut / copper joint sealing',
      'Digital manifold gauge pressure balancing & sub-cooling check',
      'Prevents compressor overheating & boosts cooling speed',
    ],
  },
  {
    id: 'board-repair',
    name: 'Board Repair',
    shortDesc: 'Expert Inverter & Non-Inverter AC PCB circuit board diagnostics & chip-level repair.',
    startingPrice: 1499,
    turnaround: 'Same-day / 24h turnaround',
    image: '/images/gallery-gas-pcb.jpg',
    highlights: [
      'Indoor & outdoor inverter PCB component-level diagnostics',
      'Error code fixes (E1, E5, E6, U4, CH, F1 & communication faults)',
      'IPM module, SMPS IC, relay, capacitor & thermistor replacement',
      'Saves up to 65% compared to buying a brand-new OEM board',
    ],
  },
  {
    id: 'water-leakage',
    name: 'Water Leakage & Drain Fix',
    shortDesc: 'Complete indoor water dripping repair, drain tray cleaning & line unclogging.',
    startingPrice: 499,
    turnaround: 'Quick 45-min fix',
    image: '/images/gallery-servicing.jpg',
    highlights: [
      'High-pressure drain line flushing & fungus/sludge removal',
      'Indoor unit tilt & spirit-level alignment check',
      'Damaged drain pipe, insulation & condensate pump repair',
      'Ice formation on coil & suction line troubleshooting',
    ],
  },
  {
    id: 'copper-piping',
    name: 'Copper Piping & Cabling',
    shortDesc: 'Concealed & open insulated copper piping, drain routing & power cabling.',
    startingPrice: 1299,
    turnaround: 'Custom site measurement',
    image: '/images/gallery-install.jpg',
    highlights: [
      'Heavy-gauge pure copper tubing with nitrile foam insulation',
      'Concealed wall-chasing piping for new homes & renovations',
      'Communication & 3/4-core copper power cable laying',
      'Nitrogen pressure-hold testing prior to wall plastering',
    ],
  },
  {
    id: 'compressor-overhaul',
    name: 'Compressor & Motor Service',
    shortDesc: 'Rotary/Inverter compressor testing, fan motor replacement & system flushing.',
    startingPrice: 1999,
    turnaround: 'Scheduled specialist job',
    image: '/images/gallery-gas-pcb.jpg',
    highlights: [
      'Winding resistance, amp draw & compression ratio testing',
      'Indoor blower motor & outdoor condenser fan motor replacement',
      'System nitrogen flushing, capillary cleaning & drier replacement',
      'Restores cooling on older Split, Window & Commercial units',
    ],
  },
  {
    id: 'commercial-amc',
    name: 'Commercial AC & AMC Plans',
    shortDesc: 'Preventative Annual Maintenance Contracts for offices, hotels, clinics & showrooms.',
    startingPrice: 2999,
    turnaround: 'Priority 24/7 Commercial SLA',
    image: '/images/hero-ac.jpg',
    highlights: [
      'Quarterly foam-jet servicing & pre-summer health audits',
      'Cassette, Tower, Ductable & Multi-Split VRF/VRV support',
      'Priority 24/7 emergency breakdown attendance across AP',
      'Dedicated billing & service logs via Cash or UPI',
    ],
  },
];

export const AC_TYPES = ['Split AC', 'Window AC', 'Cassette AC', 'Tower / VRV AC', 'Ductable AC'];

export const SUPPORTED_BRANDS = [
  'All Brands',
  'Daikin',
  'LG',
  'Voltas',
  'Blue Star',
  'Carrier',
  'Hitachi',
  'Samsung',
  'O General',
  'Panasonic',
  'Lloyd',
  'Whirlpool',
  'Godrej',
  'Haier',
  'Toshiba',
  'Mitsubishi',
];

export const ANDHRA_CITIES = [
  { city: 'Vijayawada', district: 'NTR District' },
  { city: 'Guntur', district: 'Guntur District' },
  { city: 'Tenali', district: 'Guntur District' },
  { city: 'Mangalagiri / Tadepalli', district: 'Guntur District' },
  { city: 'Eluru', district: 'Eluru District' },
  { city: 'Machilipatnam', district: 'Krishna District' },
  { city: 'Rajahmundry', district: 'East Godavari' },
  { city: 'Kakinada', district: 'Kakinada District' },
  { city: 'Visakhapatnam', district: 'Visakhapatnam' },
  { city: 'Tirupati', district: 'Tirupati District' },
  { city: 'Nellore', district: 'SPSR Nellore' },
  { city: 'Ongole', district: 'Prakasam District' },
  { city: 'Kurnool', district: 'Kurnool District' },
  { city: 'Anantapur', district: 'Anantapur District' },
  { city: 'Kadapa', district: 'YSR Kadapa' },
];

export const TIME_SLOTS = [
  'Immediate 24/7 Emergency',
  'Morning (8 AM - 12 PM)',
  'Afternoon (12 PM - 4 PM)',
  'Evening (4 PM - 8 PM)',
  'Night (8 PM - 12 AM)',
];

export const BOOKING_STATUS_COLORS = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Confirmed: 'bg-sky-50 text-sky-700 border-sky-200',
  'Technician Assigned': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'In Progress': 'bg-blue-100 text-blue-800 border-blue-300',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};
