/**
 * MOCK DATA – agricultural service providers around Faisalabad.
 *
 * Shops, water sources, machinery and nearby farmers (all fictional, `isMock: true`).
 * Tube wells are NOT here – they are registered records in tubeWells.js (shared with the
 * owner and admin dashboards).
 *
 * "Nearby farmers" use rounded (approximate) coordinates only – a farmer's precise
 * location must never be shared without consent.
 */

export const MOCK_CENTER = { lat: 31.4187, lng: 73.0791 };

const at = (dLat, dLng) => ({ lat: +(MOCK_CENTER.lat + dLat).toFixed(5), lng: +(MOCK_CENTER.lng + dLng).toFixed(5) });

export const serviceProvidersSeed = [
  // ---------------- Water sources ----------------
  {
    id: 'loc-ws-1', name: 'Rakh Branch Canal Outlet', category: 'water', ...at(0.032, -0.048),
    address: 'Near Chak 202 RB', phone: '0300-0000201', availability: 'Available', rating: 4.3, hours: 'As per warabandi',
    description: 'Canal outlet (mogha) feeding the Chak 202 watercourse.',
    details: { sourceType: 'Canal outlet', access: 'Shared watercourse', waterQuality: 'Good for irrigation', turnSchedule: 'Warabandi: Tue & Fri' },
  },
  {
    id: 'loc-ws-2', name: 'Village Pond – Chak 214', category: 'water', ...at(-0.038, 0.009),
    address: 'Chak 214 RB', phone: '0300-0000202', availability: 'Available', rating: 3.8, hours: 'Open',
    description: 'Community pond. Suitable for livestock and emergency irrigation.',
    details: { sourceType: 'Pond', access: 'Community', waterQuality: 'Moderate (test before use)', turnSchedule: 'No fixed schedule' },
  },
  {
    id: 'loc-ws-3', name: 'Lined Watercourse Junction', category: 'water', ...at(0.055, 0.045),
    address: 'Chak 70 JB', phone: '0300-0000203', availability: 'Busy', rating: 4.1, hours: 'As per warabandi',
    description: 'High demand this week due to wheat sowing.',
    details: { sourceType: 'Watercourse', access: 'Shared watercourse', waterQuality: 'Good for irrigation', turnSchedule: 'Warabandi: Mon & Thu' },
  },

  // ---------------- Fertilizer shops ----------------
  {
    id: 'loc-fs-1', name: 'Kissan Fertilizer Store', category: 'fertilizer', ...at(0.004, 0.006),
    address: 'Main Bazaar, Jhang Road', phone: '0300-0000301', availability: 'Available', rating: 4.6, hours: '8 AM – 8 PM',
    description: 'Authorised dealer for urea, DAP and potash.',
    details: { products: ['Urea', 'DAP', 'SOP (Potash)', 'NP', 'Zinc sulphate'], delivery: true },
  },
  {
    id: 'loc-fs-2', name: 'Al-Rehman Khaad Center', category: 'fertilizer', ...at(-0.021, -0.015),
    address: 'Chak 220 RB Adda', phone: '0300-0000302', availability: 'Available', rating: 4.3, hours: '7 AM – 7 PM',
    description: 'Fertilizer and gypsum supply with village delivery.',
    details: { products: ['Urea', 'DAP', 'Gypsum', 'CAN'], delivery: true },
  },
  {
    id: 'loc-fs-3', name: 'Zarai Markaz Khurrianwala', category: 'fertilizer', ...at(0.021, 0.066),
    address: 'GT Road, Khurrianwala', phone: '0300-0000303', availability: 'Busy', rating: 4.0, hours: '8 AM – 6 PM',
    description: 'DAP stock running low this week.',
    details: { products: ['Urea', 'NPK blends', 'Micronutrients'], delivery: false },
  },

  // ---------------- Equipment rentals ----------------
  {
    id: 'loc-eq-1', name: 'Bhatti Tractor & Harvester Rental', category: 'equipment', ...at(-0.008, 0.024),
    address: 'Samundri Road Adda', phone: '0300-0000401', availability: 'Available', rating: 4.7, hours: '6 AM – 8 PM',
    description: 'Combine harvesters available for rice and wheat. Operator included.',
    details: { equipment: [{ name: 'Combine harvester', rate: 'PKR 4,500 / acre' }, { name: 'Tractor (85 HP)', rate: 'PKR 3,000 / hour' }, { name: 'Rotavator', rate: 'PKR 2,500 / acre' }], operatorIncluded: true },
  },
  {
    id: 'loc-eq-2', name: 'Kashif Agri Machinery', category: 'equipment', ...at(0.047, -0.03),
    address: 'Chak 64 JB, Sargodha Road', phone: '0300-0000402', availability: 'Busy', rating: 4.4, hours: '7 AM – 7 PM',
    description: 'Laser land leveller and seed drills. Booked 3 days ahead.',
    details: { equipment: [{ name: 'Laser land leveller', rate: 'PKR 2,800 / hour' }, { name: 'Wheat seed drill', rate: 'PKR 1,800 / acre' }], operatorIncluded: true },
  },
  {
    id: 'loc-eq-3', name: 'Happy Seeder Service Point', category: 'equipment', ...at(-0.045, 0.05),
    address: 'Chak 230 RB', phone: '0300-0000403', availability: 'Available', rating: 4.6, hours: '6 AM – 6 PM',
    description: 'Sow wheat directly into rice residue – no burning needed.',
    details: { equipment: [{ name: 'Happy seeder', rate: 'PKR 3,200 / acre' }, { name: 'Straw chopper', rate: 'PKR 2,000 / acre' }], operatorIncluded: true },
  },
  {
    id: 'loc-eq-4', name: 'Warraich Trolley & Thresher', category: 'equipment', ...at(0.027, 0.028),
    address: 'Chak 3 JB', phone: '0300-0000404', availability: 'Closed', rating: 3.7, hours: 'Opens Monday',
    description: 'Trolleys and threshers for hire.',
    details: { equipment: [{ name: 'Tractor trolley', rate: 'PKR 2,500 / day' }, { name: 'Thresher', rate: 'PKR 6,000 / day' }], operatorIncluded: false },
  },

  // ---------------- Pesticide shops ----------------
  {
    id: 'loc-ps-1', name: 'Crop Care Pesticides', category: 'pesticide', ...at(0.011, -0.009),
    address: 'Jhang Road Market', phone: '0300-0000501', availability: 'Available', rating: 4.4, hours: '8 AM – 8 PM',
    description: 'Fungicides, insecticides and sprayers. Field advisor on Saturdays.',
    details: { products: ['Fungicides', 'Insecticides', 'Herbicides', 'Knapsack sprayers'], delivery: false },
  },
  {
    id: 'loc-ps-2', name: 'Green Shield Agro Chemicals', category: 'pesticide', ...at(-0.033, -0.052),
    address: 'Satiana Road', phone: '0300-0000502', availability: 'Available', rating: 4.1, hours: '9 AM – 7 PM',
    description: 'Crop protection products and spray equipment rental.',
    details: { products: ['Insecticides', 'Fungicides', 'Power sprayer rental'], delivery: true },
  },
  {
    id: 'loc-ps-3', name: 'Faisal Kisan Dawai Ghar', category: 'pesticide', ...at(0.062, -0.006),
    address: 'Chak Jhumra Road', phone: '0300-0000503', availability: 'Busy', rating: 3.9, hours: '8 AM – 6 PM',
    description: 'Busy during the cotton spray season.',
    details: { products: ['Insecticides', 'Weedicides'], delivery: false },
  },

  // ---------------- Seed suppliers ----------------
  {
    id: 'loc-sd-1', name: 'Punjab Seed Corner', category: 'seed', ...at(-0.004, -0.03),
    address: 'Jaranwala Road', phone: '0300-0000601', availability: 'Available', rating: 4.5, hours: '8 AM – 7 PM',
    description: 'Certified wheat and mustard seed for the rabi season.',
    details: { products: ['Wheat (Akbar-2019)', 'Wheat (Dilkash-2020)', 'Mustard (Super Raya)', 'Gram'], delivery: true },
  },
  {
    id: 'loc-sd-2', name: 'Hybrid Seeds Depot', category: 'seed', ...at(0.036, 0.04),
    address: 'Chak 8 JB', phone: '0300-0000602', availability: 'Available', rating: 4.2, hours: '9 AM – 6 PM',
    description: 'Hybrid maize and vegetable seed.',
    details: { products: ['Hybrid maize', 'Potato seed (Cardinal)', 'Onion', 'Tomato'], delivery: false },
  },
  {
    id: 'loc-sd-3', name: 'Al-Barkat Beej Store', category: 'seed', ...at(-0.058, 0.018),
    address: 'Chak 245 RB', phone: '0300-0000603', availability: 'Closed', rating: 3.8, hours: 'Closed today',
    description: 'Local seed store.',
    details: { products: ['Wheat', 'Berseem (fodder)', 'Oats'], delivery: false },
  },

  // ---------------- Nearby farmers (approximate locations only) ----------------
  {
    id: 'loc-fm-1', name: 'Imran Ahmed', category: 'farmer', ...at(0.02, 0.01),
    address: 'Near Chak 209 RB (approximate)', phone: '0300-0000701', availability: 'Available', rating: null, hours: '—',
    description: 'Open to sharing tractor time and watercourse turns.',
    details: { crops: ['Wheat', 'Sugarcane'], farmSizeAcres: 25, openTo: ['Equipment sharing', 'Water turn exchange'], approximateLocation: true },
  },
  {
    id: 'loc-fm-2', name: 'Shahid Iqbal', category: 'farmer', ...at(-0.02, 0.04),
    address: 'Near Chak 213 RB (approximate)', phone: '0300-0000702', availability: 'Available', rating: null, hours: '—',
    description: 'Grows vegetables and is interested in group fertilizer purchase.',
    details: { crops: ['Potato', 'Onion'], farmSizeAcres: 12, openTo: ['Group purchasing'], approximateLocation: true },
  },
  {
    id: 'loc-fm-3', name: 'Abdul Ghafoor', category: 'farmer', ...at(0.03, -0.06),
    address: 'Near Chak 201 RB (approximate)', phone: '0300-0000703', availability: 'Busy', rating: null, hours: '—',
    description: 'Experienced cotton grower.',
    details: { crops: ['Cotton', 'Wheat'], farmSizeAcres: 40, openTo: ['Advice', 'Labour sharing'], approximateLocation: true },
  },
  {
    id: 'loc-fm-4', name: 'Nasreen Bibi', category: 'farmer', ...at(-0.05, -0.01),
    address: 'Near Chak 238 RB (approximate)', phone: '0300-0000704', availability: 'Available', rating: null, hours: '—',
    description: 'Runs a small dairy and fodder farm.',
    details: { crops: ['Berseem', 'Maize (fodder)'], farmSizeAcres: 8, openTo: ['Fodder sales', 'Water turn exchange'], approximateLocation: true },
  },
];
