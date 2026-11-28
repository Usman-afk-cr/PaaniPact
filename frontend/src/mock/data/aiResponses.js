/**
 * MOCK DATA – predefined answers for the SIMULATED farming assistant.
 *
 * ⚠ This is NOT an AI model. The mock service picks the answer whose keywords best match the
 * question. Answers are general guidance and always remind farmers to confirm with local
 * agriculture extension staff. A real AI backend will replace this later.
 */
export const aiTopics = [
  {
    id: 'wheat-irrigation',
    keywords: {
      en: ['wheat', 'irrigate', 'irrigation', 'water', 'crown root', 'when'],
      ur: ['گندم', 'آبپاشی', 'پانی', 'کب', 'سیراب'],
    },
    answer: {
      en: 'Wheat generally needs irrigation at its key growth stages. The crown root initiation stage (about 20–25 days after sowing) is the most important one; other critical stages are tillering, booting, flowering and grain filling. Actual timing should depend on your soil moisture and local weather – if rain is forecast, you can often skip one irrigation. Avoid irrigating just before strong wind to prevent lodging.',
      ur: 'گندم کو عام طور پر اس کی اہم نشوونما کے مراحل پر پانی کی ضرورت ہوتی ہے۔ سب سے اہم مرحلہ جڑیں بننے کا ہے (بوائی کے تقریباً 20 سے 25 دن بعد)۔ اس کے علاوہ شاخیں نکلنے، سٹہ نکلنے، پھول آنے اور دانہ بننے کے وقت بھی پانی ضروری ہے۔ اصل وقت زمین کی نمی اور مقامی موسم کے مطابق طے کریں — اگر بارش کی پیشگوئی ہو تو اکثر ایک پانی بچایا جا سکتا ہے۔ تیز ہوا سے پہلے پانی نہ لگائیں تاکہ فصل نہ گرے۔',
    },
    followUps: { en: ['How much water does wheat need?', 'Should I irrigate before rain?'], ur: ['گندم کو کتنا پانی چاہیے؟', 'کیا بارش سے پہلے پانی لگاؤں؟'] },
  },
  {
    id: 'yellow-leaves',
    keywords: {
      en: ['yellow', 'yellowing', 'leaves', 'leaf', 'pale'],
      ur: ['پیلے', 'پیلا', 'زرد', 'پتے', 'پتوں'],
    },
    answer: {
      en: 'Yellowing leaves can have several causes: nitrogen deficiency (older, lower leaves turn yellow first), too much water or waterlogging, zinc or iron deficiency (yellow between the veins of young leaves), or pests and diseases such as whitefly, jassid or rust. Inspect the leaves (top and underside) and check the soil moisture before applying any treatment. A soil test helps confirm a nutrient problem.',
      ur: 'پتے پیلے ہونے کی کئی وجوہات ہو سکتی ہیں: نائٹروجن کی کمی (پہلے نیچے والے پرانے پتے پیلے ہوتے ہیں)، زیادہ پانی یا پانی کھڑا رہنا، زنک یا آئرن کی کمی (نئے پتوں کی رگوں کے درمیان پیلا پن)، یا کیڑے اور بیماریاں جیسے سفید مکھی، جیسڈ یا کنگی۔ کوئی بھی دوا یا کھاد ڈالنے سے پہلے پتوں (اوپر اور نیچے) کا معائنہ کریں اور زمین کی نمی دیکھیں۔ مٹی کا ٹیسٹ غذائی کمی کی تصدیق میں مدد دیتا ہے۔',
    },
    followUps: { en: ['How can I improve soil fertility?', 'How do I control whitefly?'], ur: ['زمین کی زرخیزی کیسے بڑھاؤں؟', 'سفید مکھی کا کنٹرول کیسے کروں؟'] },
  },
  {
    id: 'soil-fertility',
    keywords: {
      en: ['soil', 'fertility', 'fertile', 'organic', 'manure', 'improve'],
      ur: ['زمین', 'مٹی', 'زرخیزی', 'زرخیز', 'گوبر', 'نامیاتی'],
    },
    answer: {
      en: 'To improve soil fertility: add well-rotted farmyard manure or compost; grow a green manure crop (e.g. jantar/sesbania) and plough it in; rotate cereals with legumes such as gram or berseem; avoid burning crop residue; and apply fertilizers based on a soil test rather than guesswork. Most Punjab soils are low in organic matter and phosphorus, so these practices make a big difference over a few seasons.',
      ur: 'زمین کی زرخیزی بڑھانے کے لیے: اچھی طرح گلی سڑی گوبر کی کھاد یا کمپوسٹ ڈالیں؛ سبز کھاد والی فصل (جیسے جنتر) اگا کر زمین میں ملا دیں؛ اناج والی فصلوں کے ساتھ دالیں جیسے چنا یا برسیم ہیر پھیر سے لگائیں؛ فصل کی باقیات نہ جلائیں؛ اور اندازے کے بجائے مٹی کے ٹیسٹ کے مطابق کھاد ڈالیں۔ پنجاب کی زیادہ تر زمینوں میں نامیاتی مادہ اور فاسفورس کم ہے، اس لیے یہ طریقے چند موسموں میں بڑا فرق ڈالتے ہیں۔',
    },
    followUps: { en: ['Which fertilizer should I use for wheat?'], ur: ['گندم کے لیے کون سی کھاد استعمال کروں؟'] },
  },
  {
    id: 'heavy-rain',
    keywords: {
      en: ['rain', 'rainfall', 'heavy', 'storm', 'flood', 'precaution'],
      ur: ['بارش', 'طوفان', 'سیلاب', 'احتیاط', 'تیز'],
    },
    answer: {
      en: 'Before heavy rainfall: clear field drains and watercourses so water does not stand in the field; postpone irrigation and fertilizer or pesticide application (they can wash away); harvest mature crops if possible and cover harvested produce; secure stored grain and fodder; and keep livestock in a safe, raised place. After the rain, check for waterlogging and disease, especially in vegetables and cotton.',
      ur: 'تیز بارش سے پہلے: کھیت کی نالیاں اور کھال صاف کریں تاکہ پانی کھیت میں کھڑا نہ ہو؛ آبپاشی، کھاد اور سپرے مؤخر کر دیں (یہ بہہ سکتے ہیں)؛ پکی ہوئی فصل ممکن ہو تو کاٹ لیں اور کٹی ہوئی فصل کو ڈھانپ دیں؛ ذخیرہ شدہ اناج اور چارہ محفوظ کریں؛ اور مویشیوں کو اونچی اور محفوظ جگہ رکھیں۔ بارش کے بعد پانی کھڑا ہونے اور بیماریوں کا خاص طور پر سبزیوں اور کپاس میں معائنہ کریں۔',
    },
    followUps: { en: ['What is the weather this week?'], ur: ['اس ہفتے موسم کیسا ہے؟'] },
  },
  {
    id: 'cotton-pests',
    keywords: {
      en: ['cotton', 'pest', 'pests', 'whitefly', 'bollworm', 'jassid', 'insect'],
      ur: ['کپاس', 'کیڑے', 'کیڑا', 'سفید مکھی', 'سنڈی', 'جیسڈ'],
    },
    answer: {
      en: 'For pest control in cotton, use integrated pest management: scout 20–25 plants across the field twice a week; use yellow sticky traps for whitefly and pheromone traps for pink bollworm; spray only when pests cross the economic threshold advised by the agriculture extension department; rotate pesticide groups to avoid resistance; spray in the evening or early morning when wind is calm; and destroy crop residue after the last picking to break the pest cycle.',
      ur: 'کپاس میں کیڑوں کے کنٹرول کے لیے مربوط طریقہ اپنائیں: ہفتے میں دو بار کھیت کے مختلف حصوں سے 20 سے 25 پودوں کا معائنہ کریں؛ سفید مکھی کے لیے پیلے چپکنے والے کارڈ اور گلابی سنڈی کے لیے فیرومون ٹریپ لگائیں؛ سپرے صرف تب کریں جب کیڑے محکمہ زراعت کی بتائی ہوئی معاشی حد سے بڑھ جائیں؛ مزاحمت سے بچنے کے لیے زہر کے گروپ بدلتے رہیں؛ ہوا رکی ہو تو شام یا صبح سویرے سپرے کریں؛ اور آخری چنائی کے بعد باقیات تلف کریں تاکہ کیڑوں کا چکر ٹوٹے۔',
    },
    followUps: { en: ['Why are my crop leaves turning yellow?'], ur: ['میری فصل کے پتے پیلے کیوں ہو رہے ہیں؟'] },
  },
  {
    id: 'fertilizer',
    keywords: {
      en: ['fertilizer', 'fertiliser', 'urea', 'dap', 'potash', 'npk', 'nitrogen'],
      ur: ['کھاد', 'یوریا', 'ڈی اے پی', 'پوٹاش', 'نائٹروجن'],
    },
    answer: {
      en: 'Fertilizer needs depend on your soil test and crop. As a general practice for wheat, phosphorus (DAP) and potash are applied at sowing, and nitrogen (urea) is split into two or three doses with irrigation. Do not apply urea just before heavy rain or on very windy days. Please confirm exact doses with your local agriculture extension officer – this assistant gives general guidance only.',
      ur: 'کھاد کی ضرورت آپ کی زمین کے ٹیسٹ اور فصل پر منحصر ہے۔ گندم میں عام طور پر فاسفورس (ڈی اے پی) اور پوٹاش بوائی کے وقت ڈالی جاتی ہے، اور نائٹروجن (یوریا) دو یا تین قسطوں میں پانی کے ساتھ دی جاتی ہے۔ تیز بارش سے پہلے یا بہت تیز ہوا میں یوریا نہ ڈالیں۔ درست مقدار اپنے مقامی زرعی افسر سے ضرور معلوم کریں — یہ مددگار صرف عمومی رہنمائی دیتا ہے۔',
    },
    followUps: { en: ['How can I improve soil fertility?'], ur: ['زمین کی زرخیزی کیسے بڑھاؤں؟'] },
  },
  {
    id: 'fog-weather',
    keywords: {
      en: ['fog', 'weather', 'forecast', 'frost', 'cold', 'spray'],
      ur: ['دھند', 'موسم', 'پیشگوئی', 'کہر', 'سردی', 'سپرے'],
    },
    answer: {
      en: 'In winter fog, avoid spraying until the fog lifts and leaves are dry (usually after 10 AM). Humid, foggy weather increases the risk of fungal diseases like late blight in potato and rust in wheat, so monitor those crops closely. If frost is expected, a light evening irrigation can protect sensitive crops. Check the Weather page for this week\'s forecast.',
      ur: 'سردیوں کی دھند میں سپرے تب تک نہ کریں جب تک دھند ختم نہ ہو اور پتے خشک نہ ہوں (عموماً صبح 10 بجے کے بعد)۔ نمی والا اور دھند والا موسم آلو میں جھلساؤ اور گندم میں کنگی جیسی پھپھوندی کی بیماریوں کا خطرہ بڑھاتا ہے، اس لیے ان فصلوں پر نظر رکھیں۔ اگر کہر پڑنے کا امکان ہو تو شام کو ہلکا پانی حساس فصلوں کو بچا سکتا ہے۔ اس ہفتے کی پیشگوئی موسم کے صفحے پر دیکھیں۔',
    },
    followUps: { en: ['What precautions should I take before heavy rainfall?'], ur: ['تیز بارش سے پہلے کیا احتیاط کروں؟'] },
  },
  {
    id: 'tube-well',
    keywords: {
      en: ['tube well', 'tubewell', 'book', 'request', 'water access', 'owner'],
      ur: ['ٹیوب ویل', 'درخواست', 'بک', 'مالک'],
    },
    answer: {
      en: 'To get water from a nearby tube well: open "Nearby Services", choose "Tube Well Owners", tap a tube well on the map, check its availability, timings and rate, then press "Request Access" and choose your date, time and duration. The owner will accept, reject or suggest another time – you can follow the status under "My Tube Well Requests".',
      ur: 'قریبی ٹیوب ویل سے پانی لینے کے لیے: "قریبی سہولیات" کھولیں، "ٹیوب ویل مالکان" منتخب کریں، نقشے پر ٹیوب ویل پر ٹیپ کریں، اس کی دستیابی، اوقات اور ریٹ دیکھیں، پھر "رسائی کی درخواست" دبا کر تاریخ، وقت اور دورانیہ منتخب کریں۔ مالک درخواست منظور، مسترد یا کوئی دوسرا وقت تجویز کرے گا — آپ "میری ٹیوب ویل درخواستیں" میں اس کی صورتحال دیکھ سکتے ہیں۔',
    },
    followUps: { en: ['What is the best time to irrigate wheat?'], ur: ['گندم کو پانی دینے کا بہترین وقت کیا ہے؟'] },
  },
  {
    id: 'market',
    keywords: {
      en: ['price', 'prices', 'market', 'mandi', 'sell', 'rate'],
      ur: ['قیمت', 'نرخ', 'منڈی', 'بیچ', 'ریٹ'],
    },
    answer: {
      en: 'You can compare crop prices across mandis on the "Market Prices" page and see the six-month trend for each crop. Before selling, compare nearby markets, include transport cost, and make sure your produce is properly dried and cleaned – moisture and dirt deductions reduce the price you receive.',
      ur: 'آپ "منڈی کے نرخ" کے صفحے پر مختلف منڈیوں میں فصلوں کی قیمتوں کا موازنہ اور ہر فصل کا چھ ماہ کا رجحان دیکھ سکتے ہیں۔ فصل بیچنے سے پہلے قریبی منڈیوں کا موازنہ کریں، کرایہ بھی شامل کریں، اور یقینی بنائیں کہ فصل اچھی طرح خشک اور صاف ہو — نمی اور مٹی کی کٹوتی آپ کی قیمت کم کر دیتی ہے۔',
    },
    followUps: { en: ['When should I sell my wheat?'], ur: ['مجھے گندم کب بیچنی چاہیے؟'] },
  },
  {
    id: 'greeting',
    keywords: {
      en: ['hello', 'hi', 'salam', 'assalam', 'help'],
      ur: ['سلام', 'السلام', 'مدد', 'ہیلو'],
    },
    answer: {
      en: 'Wa alaikum assalam! I am the PaaniPact farming assistant (a simulated prototype). You can ask me about irrigation, crop problems, soil fertility, fertilizer, pests, weather precautions, market prices or how to request water from a tube well.',
      ur: 'وعلیکم السلام! میں پانی پیکٹ کا زرعی مددگار ہوں (ایک فرضی نمونہ)۔ آپ مجھ سے آبپاشی، فصل کے مسائل، زمین کی زرخیزی، کھاد، کیڑوں، موسم کی احتیاط، منڈی کے نرخ یا ٹیوب ویل سے پانی کی درخواست کے بارے میں پوچھ سکتے ہیں۔',
    },
    followUps: { en: ['What is the best time to irrigate wheat?', 'How can I control pests in cotton crops?'], ur: ['گندم کو پانی دینے کا بہترین وقت کیا ہے؟', 'کپاس میں کیڑوں کا کنٹرول کیسے کروں؟'] },
  },
];

export const aiFallback = {
  en: 'I am a simulated assistant with a limited set of prepared answers, so I could not find a good match for that question. Try asking about irrigation, yellow leaves, soil fertility, fertilizer, cotton pests, rain or fog precautions, market prices or tube well requests. For specific problems, please contact your local agriculture extension office.',
  ur: 'میں ایک فرضی مددگار ہوں جس کے پاس محدود تیار شدہ جوابات ہیں، اس لیے اس سوال کا مناسب جواب نہیں ملا۔ آبپاشی، پیلے پتوں، زمین کی زرخیزی، کھاد، کپاس کے کیڑوں، بارش یا دھند کی احتیاط، منڈی کے نرخ یا ٹیوب ویل درخواست کے بارے میں پوچھ کر دیکھیں۔ کسی خاص مسئلے کے لیے اپنے مقامی محکمہ زراعت کے دفتر سے رابطہ کریں۔',
};
