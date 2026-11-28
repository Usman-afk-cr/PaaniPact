import { hoursAgo } from '../mockUtils';

/** MOCK DATA – advisory recommendations. Not agronomic advice from a verified source. */
export const recommendationsSeed = [
  {
    id: 'rec-1',
    title: 'Irrigate cotton in Field C today',
    summary: 'Soil moisture is 19%, below the 22% minimum for maturing cotton.',
    category: 'Irrigation',
    priority: 'High',
    crop: 'Cotton',
    field: 'Field C – East',
    status: 'open',
    createdAt: hoursAgo(2),
    details: [
      'Give a light furrow irrigation this evening (about 2 hours).',
      'Avoid heavy watering – bolls are opening and excess water delays picking.',
      'Re-check moisture in 3 days before the final picking.',
    ],
    i18n: {
      ur: {
        title: "آج کھیت C کی کپاس کو پانی دیں",
        summary: "زمین کی نمی 19٪ ہے جو پکتی ہوئی کپاس کے لیے کم از کم 22٪ سے کم ہے۔",
        details: [
          "آج شام ہلکی کھالی آبپاشی کریں (تقریباً 2 گھنٹے)۔",
          "زیادہ پانی نہ دیں — ٹینڈے کھل رہے ہیں اور زیادہ پانی چنائی میں تاخیر کرتا ہے۔",
          "آخری چنائی سے پہلے 3 دن بعد نمی دوبارہ چیک کریں۔",
        ],
      },
    },
  },
  {
    id: 'rec-2',
    title: 'Spray potatoes against late blight',
    summary: 'Foggy, humid mornings create ideal conditions for late blight.',
    category: 'Pest & Disease',
    priority: 'High',
    crop: 'Potato',
    field: 'Field F – Ridge Plot',
    status: 'open',
    createdAt: hoursAgo(5),
    details: [
      'Apply a preventive fungicide spray recommended by your local agriculture extension office.',
      'Spray after 10 AM once fog has cleared, so leaves are dry.',
      'Repeat after 7–10 days if humid conditions continue.',
      'Remove and destroy any infected plants.',
    ],
    i18n: {
      ur: {
        title: "آلو کو جھلساؤ سے بچانے کے لیے سپرے کریں",
        summary: "دھند والی اور نمی والی صبحیں جھلساؤ کی بیماری کے لیے موزوں ہیں۔",
        details: [
          "اپنے مقامی محکمہ زراعت کی تجویز کردہ پھپھوندی کش دوا کا حفاظتی سپرے کریں۔",
          "صبح 10 بجے کے بعد دھند ختم ہونے پر سپرے کریں تاکہ پتے خشک ہوں۔",
          "اگر نمی والا موسم جاری رہے تو 7 سے 10 دن بعد سپرے دہرائیں۔",
          "متاثرہ پودے نکال کر تلف کر دیں۔",
        ],
      },
    },
  },
  {
    id: 'rec-3',
    title: 'Hold wheat irrigation – rain expected',
    summary: 'About 6 mm of rain is forecast in 4 days. Skipping one irrigation can save water.',
    category: 'Weather',
    priority: 'Medium',
    crop: 'Wheat',
    field: 'Field A – North',
    status: 'open',
    createdAt: hoursAgo(8),
    details: [
      'Current soil moisture (31%) is within the healthy range.',
      'Postpone the scheduled tube well irrigation if rain arrives as forecast.',
      'Check the forecast again the evening before.',
    ],
    i18n: {
      ur: {
        title: "گندم کی آبپاشی روک لیں — بارش متوقع ہے",
        summary: "4 دن میں تقریباً 6 ملی میٹر بارش کی پیشگوئی ہے۔ ایک پانی چھوڑ کر پانی بچایا جا سکتا ہے۔",
        details: [
          "زمین کی موجودہ نمی (31٪) مناسب حد میں ہے۔",
          "اگر پیشگوئی کے مطابق بارش ہو تو ٹیوب ویل کی طے شدہ آبپاشی مؤخر کر دیں۔",
          "ایک دن پہلے شام کو دوبارہ موسم کی پیشگوئی دیکھیں۔",
        ],
      },
    },
  },
  {
    id: 'rec-4',
    title: 'Apply phosphorus to Field A wheat',
    summary: 'Soil test shows phosphorus at 9 kg/ha (low). Early growth needs adequate P.',
    category: 'Fertilizer',
    priority: 'Medium',
    crop: 'Wheat',
    field: 'Field A – North',
    status: 'open',
    createdAt: hoursAgo(20),
    details: [
      'Consult your local extension officer for the right DAP dose for your soil.',
      'Apply fertilizer just before an irrigation for better uptake.',
      'Do not apply fertilizer right before heavy rain – it can wash away.',
    ],
    i18n: {
      ur: {
        title: "کھیت A کی گندم کو فاسفورس دیں",
        summary: "مٹی کے ٹیسٹ میں فاسفورس 9 کلوگرام فی ہیکٹر (کم) ہے۔ ابتدائی نشوونما کے لیے فاسفورس ضروری ہے۔",
        details: [
          "اپنی زمین کے لیے ڈی اے پی کی درست مقدار اپنے زرعی افسر سے معلوم کریں۔",
          "بہتر اثر کے لیے کھاد آبپاشی سے ذرا پہلے ڈالیں۔",
          "تیز بارش سے پہلے کھاد نہ ڈالیں — یہ بہہ سکتی ہے۔",
        ],
      },
    },
  },
  {
    id: 'rec-5',
    title: 'Check cotton for whitefly',
    summary: 'Whitefly was reported on lower leaves in the eastern rows.',
    category: 'Pest & Disease',
    priority: 'Medium',
    crop: 'Cotton',
    field: 'Field C – East',
    status: 'open',
    createdAt: hoursAgo(26),
    details: [
      'Inspect 20 plants across the field, checking the underside of leaves.',
      'Use yellow sticky traps to monitor population.',
      'Spray only if numbers exceed the economic threshold advised by extension staff.',
    ],
    i18n: {
      ur: {
        title: "کپاس میں سفید مکھی کا معائنہ کریں",
        summary: "مشرقی قطاروں میں نچلے پتوں پر سفید مکھی دیکھی گئی ہے۔",
        details: [
          "کھیت کے مختلف حصوں سے 20 پودوں کے پتوں کی نچلی سطح دیکھیں۔",
          "تعداد جانچنے کے لیے پیلے چپکنے والے کارڈ لگائیں۔",
          "سپرے صرف تب کریں جب تعداد زرعی عملے کی بتائی ہوئی معاشی حد سے بڑھ جائے۔",
        ],
      },
    },
  },
  {
    id: 'rec-6',
    title: 'Book a harvester for Basmati rice',
    summary: 'Rice in Field B is 96% mature. Harvest within the next 7 days.',
    category: 'Harvest',
    priority: 'High',
    crop: 'Rice',
    field: 'Field B – Canal Side',
    status: 'open',
    createdAt: hoursAgo(30),
    details: [
      'Use the Nearby Services map to find equipment rentals close to you.',
      'Harvest when grain moisture is around 20–22% to reduce breakage.',
      'Avoid burning the residue – use a happy seeder or incorporate it into the soil.',
    ],
    i18n: {
      ur: {
        title: "باسمتی چاول کے لیے ہارویسٹر بک کریں",
        summary: "کھیت B میں چاول 96٪ پک چکے ہیں۔ اگلے 7 دن میں کٹائی کریں۔",
        details: [
          "قریبی سہولیات کے نقشے پر قریب ترین زرعی مشینری کرایہ مراکز دیکھیں۔",
          "دانے میں نمی تقریباً 20 سے 22٪ ہو تو کٹائی کریں تاکہ ٹوٹ کم ہو۔",
          "پرالی نہ جلائیں — ہیپی سیڈر استعمال کریں یا اسے زمین میں ملا دیں۔",
        ],
      },
    },
  },
  {
    id: 'rec-7',
    title: 'Add organic matter to Field C',
    summary: 'Organic matter is 0.62%, which is low for sandy loam soil.',
    category: 'Soil Health',
    priority: 'Low',
    crop: 'Cotton',
    field: 'Field C – East',
    status: 'open',
    createdAt: hoursAgo(48),
    details: [
      'Incorporate well-rotted farmyard manure after the cotton harvest.',
      'Consider a green manure crop (e.g. sesbania/jantar) before the next season.',
    ],
    i18n: {
      ur: {
        title: "کھیت C میں نامیاتی مادہ بڑھائیں",
        summary: "نامیاتی مادہ 0.62٪ ہے جو ریتلی میرا زمین کے لیے کم ہے۔",
        details: [
          "کپاس کی کٹائی کے بعد اچھی طرح گلی سڑی گوبر کی کھاد زمین میں ملائیں۔",
          "اگلے موسم سے پہلے سبز کھاد والی فصل (جیسے جنتر) لگانے پر غور کریں۔",
        ],
      },
    },
  },
  {
    id: 'rec-8',
    title: 'Monitor weather before applying urea',
    summary: 'Avoid applying nitrogen right before rain or during windy days.',
    category: 'Fertilizer',
    priority: 'Low',
    crop: 'Wheat',
    field: 'All wheat fields',
    status: 'done',
    createdAt: hoursAgo(72),
    details: [
      'Apply urea in split doses with irrigation.',
      'Check the 3-day forecast on the Weather page first.',
    ],
    i18n: {
      ur: {
        title: "یوریا ڈالنے سے پہلے موسم دیکھیں",
        summary: "بارش سے پہلے یا تیز ہوا والے دن نائٹروجن کھاد نہ ڈالیں۔",
        details: [
          "یوریا آبپاشی کے ساتھ قسطوں میں ڈالیں۔",
          "پہلے موسم کے صفحے پر 3 دن کی پیشگوئی دیکھیں۔",
        ],
      },
    },
  },
  {
    id: 'rec-9',
    title: 'Sell maize when Faisalabad price peaks',
    summary: 'Faisalabad maize prices are slightly higher than nearby mandis this week.',
    category: 'Market',
    priority: 'Low',
    crop: 'Maize',
    field: 'Field D – Tube Well Block',
    status: 'open',
    createdAt: hoursAgo(80),
    details: [
      'Compare prices on the Market Prices page before transporting.',
      'Dry cobs properly – moisture deductions reduce your price.',
    ],
    i18n: {
      ur: {
        title: "فیصل آباد میں قیمت زیادہ ہو تو مکئی بیچیں",
        summary: "اس ہفتے فیصل آباد میں مکئی کے نرخ قریبی منڈیوں سے کچھ زیادہ ہیں۔",
        details: [
          "فصل لے جانے سے پہلے منڈی کے نرخ کے صفحے پر قیمتوں کا موازنہ کریں۔",
          "چھلیاں اچھی طرح خشک کریں — نمی کی کٹوتی قیمت کم کر دیتی ہے۔",
        ],
      },
    },
  },
];
