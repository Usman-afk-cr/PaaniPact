/**
 * Shared option lists and status values. Values are stored exactly as listed (they are what
 * the API will exchange); `label(value)` returns the text shown to users.
 */

// ---------- Tubewells ----------
export const TUBEWELL_STATUSES = ['Available', 'Unavailable', 'Under maintenance'];
export const WATER_LEVELS = ['High', 'Moderate', 'Low'];
export const POWER_SOURCES = ['Electric', 'Solar', 'Diesel'];

// ---------- Availability slots ----------
/** Stored slot status; "booked"/"requested"/"shared" are derived from bookings and sessions. */
export const SLOT_STATUSES = ['open', 'blocked'];
export const SLOT_LENGTHS = [1, 2, 3, 4];

// ---------- Bookings ----------
export const BOOKING_STATUSES = ['Pending', 'Accepted', 'Rejected', 'Cancelled', 'Completed'];
export const OPEN_BOOKING_STATUSES = ['Pending', 'Accepted'];

// ---------- Water sharing ----------
export const SESSION_STATUSES = ['Pending approval', 'Open', 'Allocated', 'Completed', 'Declined', 'Cancelled'];

// ---------- Crop profiles / AquaCrop ----------
export const CROP_TYPES = ['Wheat', 'Rice', 'Cotton', 'Maize', 'Sugarcane', 'Potato', 'Mustard', 'Gram', 'Vegetables', 'Fodder'];
export const GROWTH_STAGES = ['Initial', 'Development', 'Mid-season', 'Late season', 'Harvest'];
export const SOIL_TYPES = ['Sandy loam', 'Loam', 'Clay loam', 'Clay'];
export const IRRIGATION_METHODS = ['Flood', 'Furrow', 'Drip', 'Sprinkler'];
export const SOIL_MOISTURE_OBSERVATIONS = ['Dry', 'Slightly moist', 'Moist', 'Wet'];
export const WATER_NEED_STATUSES = ['Water appears sufficient', 'Irrigation may be needed', 'Irrigation needed now'];

// ---------- Badge colours ----------
export const BADGE_VARIANTS = {
  Available: 'green',
  Unavailable: 'red',
  'Under maintenance': 'yellow',
  High: 'green',
  Moderate: 'yellow',
  Low: 'red',
  open: 'green',
  blocked: 'neutral',
  booked: 'blue',
  requested: 'yellow',
  shared: 'blue',
  Pending: 'yellow',
  Accepted: 'green',
  Rejected: 'red',
  Cancelled: 'neutral',
  Completed: 'blue',
  'Pending approval': 'yellow',
  Open: 'green',
  Allocated: 'blue',
  Declined: 'red',
  'Water appears sufficient': 'green',
  'Irrigation may be needed': 'yellow',
  'Irrigation needed now': 'red',
  farmer: 'green',
  owner: 'blue',
  verified: 'green',
  confirmed: 'green',
  unconfirmed: 'yellow',
};

/** Display text for stored values that aren't already human-readable. */
const LABELS = {
  open: 'Open',
  blocked: 'Blocked',
  booked: 'Booked',
  requested: 'Requested',
  shared: 'Shared session',
  farmer: 'Farmer',
  owner: 'Tubewell owner',
  confirmed: 'Confirmed',
  unconfirmed: 'Farmer-reported',
};
export const label = (value) => (value === null || value === undefined ? '' : LABELS[value] ?? String(value));

export const ROLE_LABELS = { farmer: 'Farmer', owner: 'Tubewell owner' };

// ---------- Locations ----------
/** District centres – manual location fallback and map defaults. */
export const PRESET_LOCATIONS = [
  { name: 'Faisalabad', lat: 31.4187, lng: 73.0791 },
  { name: 'Lahore', lat: 31.5204, lng: 74.3587 },
  { name: 'Multan', lat: 30.1575, lng: 71.5249 },
  { name: 'Sahiwal', lat: 30.6682, lng: 73.1114 },
  { name: 'Okara', lat: 30.8138, lng: 73.4534 },
  { name: 'Sargodha', lat: 32.0836, lng: 72.6711 },
  { name: 'Gujranwala', lat: 32.1877, lng: 74.1945 },
  { name: 'Jhang', lat: 31.2681, lng: 72.3181 },
  { name: 'Bahawalpur', lat: 29.3956, lng: 71.6836 },
  { name: 'Rahim Yar Khan', lat: 28.4202, lng: 70.2952 },
];
export const DEFAULT_LOCATION = PRESET_LOCATIONS[0];

export const TEHSILS = {
  Faisalabad: ['Faisalabad City', 'Faisalabad Saddar', 'Jaranwala', 'Samundri', 'Tandlianwala', 'Chak Jhumra'],
  Lahore: ['Lahore City', 'Lahore Cantt', 'Model Town', 'Raiwind', 'Shalimar'],
  Multan: ['Multan City', 'Multan Saddar', 'Jalalpur Pirwala', 'Shujabad'],
  Sahiwal: ['Sahiwal', 'Chichawatni'],
  Okara: ['Okara', 'Depalpur', 'Renala Khurd'],
  Sargodha: ['Sargodha', 'Bhalwal', 'Kot Momin', 'Shahpur', 'Sillanwali'],
  Gujranwala: ['Gujranwala City', 'Gujranwala Saddar', 'Kamoke', 'Nowshera Virkan'],
  Jhang: ['Jhang', 'Shorkot', 'Ahmadpur Sial', '18-Hazari'],
  Bahawalpur: ['Bahawalpur City', 'Bahawalpur Saddar', 'Ahmadpur East', 'Hasilpur', 'Yazman'],
  'Rahim Yar Khan': ['Rahim Yar Khan', 'Khanpur', 'Liaquatpur', 'Sadiqabad'],
};
