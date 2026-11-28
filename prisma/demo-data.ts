/* Demo restaurant data shared by the seed script and previews. */
export type T = { en: string; ar: string; ur: string };
export type Item = {
  name: T;
  desc: { en: string; ar: string };
  price: number; // QAR
  tags?: string[];
  spice?: number;
  featured?: boolean;
  groups?: { name: T; min: number; max: number; options: { name: T; delta: number }[] }[];
};

const SIZE = (half: number, full: number) => ({
  name: { en: "Portion", ar: "الحجم", ur: "مقدار" },
  min: 1,
  max: 1,
  options: [
    { name: { en: "Half", ar: "نصف", ur: "آدھا" }, delta: half },
    { name: { en: "Full", ar: "كامل", ur: "پورا" }, delta: full },
  ],
});
const SPICE = {
  name: { en: "Spice level", ar: "درجة الحرارة", ur: "مرچ" },
  min: 1,
  max: 1,
  options: [
    { name: { en: "Mild", ar: "خفيف", ur: "ہلکا" }, delta: 0 },
    { name: { en: "Medium", ar: "متوسط", ur: "درمیانہ" }, delta: 0 },
    { name: { en: "Hot", ar: "حار", ur: "تیز" }, delta: 0 },
  ],
};

export const MENU: { cat: T; items: Item[]; schedule?: { fromTime: string; toTime: string; days?: number[] } }[] = [
  {
    cat: { en: "Weekend Breakfast", ar: "فطور نهاية الأسبوع", ur: "ویک اینڈ ناشتہ" },
    schedule: { fromTime: "08:00", toTime: "11:30", days: [5, 6] },
    items: [
      { name: { en: "Lahori Halwa Puri", ar: "حلوة بوري لاهوري", ur: "لاہوری حلوہ پوری" }, desc: { en: "Puffed puri, semolina halwa, chickpea curry and achaar — the Lahore Sunday ritual.", ar: "بوري منفوخ مع حلوى السميد وكاري الحمص والمخلل." }, price: 35, tags: ["vegetarian", "bestseller"] },
      { name: { en: "Shakshuka with Saj", ar: "شكشوكة مع خبز الصاج", ur: "شکشوکہ ساج کے ساتھ" }, desc: { en: "Eggs poached in spiced tomato, feta, zaatar saj.", ar: "بيض مطهو في صلصة الطماطم المتبلة مع الفيتا وخبز الصاج بالزعتر." }, price: 38, tags: ["vegetarian"] },
      { name: { en: "Masala Omelette & Paratha", ar: "أومليت ماسالا مع البراتا", ur: "مسالہ آملیٹ پراٹھا" }, desc: { en: "Green chilli, onion and tomato omelette with flaky paratha.", ar: "أومليت بالفلفل الأخضر والبصل والطماطم مع البراتا." }, price: 32, tags: ["vegetarian"] },
    ],
  },
  {
    cat: { en: "From the Tandoor & Grill", ar: "من التنور والمشاوي", ur: "تندور اور باربی کیو" },
    items: [
      { name: { en: "Peshawari Seekh Kebab", ar: "سيخ كباب بيشاوري", ur: "پشاوری سیخ کباب" }, desc: { en: "Hand-minced lamb, green chilli and coriander, charred over coal. Mint chutney, pickled onion.", ar: "لحم ضأن مفروم يدويًا مع الفلفل الأخضر والكزبرة، مشوي على الفحم مع صلصة النعناع." }, price: 58, tags: ["halal", "chef"], spice: 2, featured: true },
      { name: { en: "Malai Chicken Tikka", ar: "تكا دجاج بالملاي", ur: "ملائی چکن تکہ" }, desc: { en: "Cream cheese, cardamom and white pepper marinade, finished in the tandoor.", ar: "دجاج متبل بالجبن الكريمي والهيل والفلفل الأبيض، مشوي في التنور." }, price: 54, tags: ["halal", "bestseller"], spice: 1 },
      { name: { en: "Royal Mixed Grill", ar: "مشاوي مشكلة ملكية", ur: "شاہی مکس گرل" }, desc: { en: "Lamb chops, shish tawook, kofta and tikka with garlic toum, grilled tomato and saj bread. Serves two.", ar: "ريش غنم، شيش طاووق، كفتة وتكا مع الثومية والطماطم المشوية وخبز الصاج. لشخصين." }, price: 165, tags: ["halal", "chef"], featured: true, groups: [{ name: { en: "Add-ons", ar: "إضافات", ur: "اضافی" }, min: 0, max: 3, options: [{ name: { en: "Extra toum", ar: "ثومية إضافية", ur: "اضافی لہسن ساس" }, delta: 4 }, { name: { en: "Extra saj bread", ar: "خبز صاج إضافي", ur: "اضافی ساج روٹی" }, delta: 5 }, { name: { en: "Grilled halloumi", ar: "حلوم مشوي", ur: "گرلڈ حلومی" }, delta: 18 }] }] },
      { name: { en: "Tandoori Lamb Chops", ar: "ريش غنم تندوري", ur: "تندوری مٹن چاپس" }, desc: { en: "Kashmiri chilli, raw papaya and garam masala; served pink with kachumber.", ar: "فلفل كشميري وبابايا وغرام ماسالا، تقدم مع سلطة كاتشومبر." }, price: 98, tags: ["halal"], spice: 2 },
    ],
  },
  {
    cat: { en: "From the Handi", ar: "من القدر", ur: "ہانڈی سے" },
    items: [
      { name: { en: "Murgh Makhani", ar: "دجاج بالزبدة", ur: "مرغ مکھنی" }, desc: { en: "Old-Delhi butter chicken: smoked tandoori chicken in a velvet tomato, fenugreek and cultured-butter gravy.", ar: "دجاج بالزبدة على طريقة دلهي القديمة بصلصة الطماطم والحلبة والزبدة." }, price: 62, tags: ["halal", "bestseller"], spice: 1, featured: true },
      { name: { en: "Lahori Chicken Karahi", ar: "كراهي دجاج لاهوري", ur: "لاہوری چکن کڑاہی" }, desc: { en: "Wok-fired in the karahi with tomato, ginger, green chilli and black pepper. Cooked to order.", ar: "مطهو في الكراهي مع الطماطم والزنجبيل والفلفل الأخضر والفلفل الأسود." }, price: 55, tags: ["halal", "chef"], spice: 2, featured: true, groups: [SIZE(0, 35)] },
      { name: { en: "Nalli Nihari", ar: "نهاري بالعظم", ur: "نلی نہاری" }, desc: { en: "Beef shank slow-cooked overnight with bone marrow, finished with ginger julienne and lemon.", ar: "لحم بقري مطهو طوال الليل مع نخاع العظم، يقدم مع الزنجبيل والليمون." }, price: 68, tags: ["halal"], spice: 2 },
      { name: { en: "Dal Makhani", ar: "دال مخني", ur: "دال مکھنی" }, desc: { en: "Black lentils simmered for 24 hours with butter and cream.", ar: "عدس أسود مطهو لمدة 24 ساعة بالزبدة والقشطة." }, price: 38, tags: ["vegetarian", "bestseller"] },
      { name: { en: "Palak Paneer", ar: "بالاك بانير", ur: "پالک پنیر" }, desc: { en: "House-pressed paneer in a silky spinach and fenugreek purée.", ar: "جبن بانير منزلي بصلصة السبانخ والحلبة الناعمة." }, price: 42, tags: ["vegetarian", "gluten_free"], spice: 1 },
    ],
  },
  {
    cat: { en: "Biryani & Rice", ar: "البرياني والأرز", ur: "بریانی اور چاول" },
    items: [
      { name: { en: "Hyderabadi Lamb Dum Biryani", ar: "برياني لحم حيدر أبادي", ur: "حیدرآبادی مٹن دم بریانی" }, desc: { en: "Aged basmati and lamb sealed under dough and slow-steamed with saffron, rose and fried onion. Raita & salan.", ar: "أرز بسمتي ولحم ضأن مطهو على البخار مع الزعفران وماء الورد والبصل المقرمش." }, price: 72, tags: ["halal", "chef"], spice: 2, featured: true, groups: [{ name: { en: "Size", ar: "الحجم", ur: "سائز" }, min: 1, max: 1, options: [{ name: { en: "Regular", ar: "عادي", ur: "ریگولر" }, delta: 0 }, { name: { en: "Family (serves 4)", ar: "عائلي (٤ أشخاص)", ur: "فیملی (۴ افراد)" }, delta: 95 }] }] },
      { name: { en: "Sindhi Chicken Biryani", ar: "برياني دجاج سندي", ur: "سندھی چکن بریانی" }, desc: { en: "Karachi-style with potato, plum and a bold layer of masala.", ar: "على طريقة كراتشي مع البطاطا والبرقوق وطبقة ماسالا غنية." }, price: 56, tags: ["halal", "bestseller"], spice: 3 },
      { name: { en: "Lamb Mandi", ar: "مندي لحم", ur: "لیمب مندی" }, desc: { en: "Yemeni-style smoked lamb shoulder on fragrant mandi rice with daqoos.", ar: "كتف ضأن مدخن على الطريقة اليمنية مع أرز المندي والدقوس." }, price: 89, tags: ["halal"], featured: true },
      { name: { en: "Chicken Machboos", ar: "مجبوس دجاج", ur: "چکن مچبوس" }, desc: { en: "The Gulf classic: loomi, baharat and caramelised onion rice with roast chicken.", ar: "الطبق الخليجي الأصيل: لومي وبهارات وأرز بالبصل المكرمل مع الدجاج." }, price: 58, tags: ["halal"] },
    ],
  },
  {
    cat: { en: "Mezze", ar: "المقبلات", ur: "مزہ" },
    items: [
      { name: { en: "Hummus Beiruti", ar: "حمص بيروتي", ur: "حمص بیروتی" }, desc: { en: "Chickpea, tahini, parsley, chilli and cumin. Warm pita.", ar: "حمص بالطحينة والبقدونس والفلفل والكمون. خبز دافئ." }, price: 28, tags: ["vegan"] },
      { name: { en: "Mutabbal", ar: "متبل", ur: "متبل" }, desc: { en: "Flame-smoked aubergine, tahini, pomegranate.", ar: "باذنجان مدخن على اللهب مع الطحينة والرمان." }, price: 28, tags: ["vegetarian", "gluten_free"] },
      { name: { en: "Fattoush", ar: "فتوش", ur: "فتوش" }, desc: { en: "Garden leaves, sumac, pomegranate molasses and crisp bread.", ar: "خضار طازجة، سماق، دبس الرمان وخبز محمص." }, price: 32, tags: ["vegan"] },
      { name: { en: "Samosa Chaat", ar: "سمبوسة تشات", ur: "سموسہ چاٹ" }, desc: { en: "Crushed samosa, chickpea curry, tamarind, yoghurt and sev.", ar: "سمبوسة مع كاري الحمص والتمر الهندي واللبن." }, price: 30, tags: ["vegetarian", "new"], spice: 1 },
    ],
  },
  {
    cat: { en: "Breads", ar: "الخبز", ur: "روٹیاں" },
    items: [
      { name: { en: "Garlic Butter Naan", ar: "خبز نان بالثوم", ur: "گارلک نان" }, desc: { en: "Blistered in the tandoor, brushed with garlic butter.", ar: "مخبوز في التنور ومدهون بزبدة الثوم." }, price: 12, tags: ["vegetarian"] },
      { name: { en: "Peshawari Naan", ar: "نان بيشاوري", ur: "پشاوری نان" }, desc: { en: "Stuffed with coconut, almond and sultana.", ar: "محشو بجوز الهند واللوز والزبيب." }, price: 16, tags: ["vegetarian"] },
      { name: { en: "Tandoori Roti", ar: "روتي تندوري", ur: "تندوری روٹی" }, desc: { en: "Whole-wheat, straight from the clay oven.", ar: "قمح كامل من الفرن الطيني مباشرة." }, price: 6, tags: ["vegan"] },
    ],
  },
  {
    cat: { en: "Desserts", ar: "الحلويات", ur: "میٹھا" },
    items: [
      { name: { en: "Kunafa Nabulsi", ar: "كنافة نابلسية", ur: "کنافہ نابلسی" }, desc: { en: "Crisp kataifi, molten Nabulsi cheese, orange-blossom syrup, pistachio.", ar: "كنافة مقرمشة بالجبنة النابلسية وقطر ماء الزهر والفستق." }, price: 36, tags: ["vegetarian", "bestseller"], featured: true },
      { name: { en: "Gulab Jamun", ar: "غلاب جامون", ur: "گلاب جامن" }, desc: { en: "Warm milk dumplings in cardamom-rose syrup, with kulfi.", ar: "كرات الحليب الدافئة بقطر الهيل والورد مع الكلفي." }, price: 26, tags: ["vegetarian"] },
      { name: { en: "Umm Ali", ar: "أم علي", ur: "ام علی" }, desc: { en: "Baked puff pastry pudding with cream, nuts and coconut.", ar: "حلوى العجين المورق بالقشطة والمكسرات وجوز الهند." }, price: 30, tags: ["vegetarian"] },
    ],
  },
  {
    cat: { en: "Drinks", ar: "المشروبات", ur: "مشروبات" },
    items: [
      { name: { en: "Karak Chai", ar: "شاي كرك", ur: "کڑک چائے" }, desc: { en: "Strong-brewed with cardamom, saffron and evaporated milk.", ar: "شاي قوي بالهيل والزعفران والحليب المبخر." }, price: 9, tags: ["vegetarian", "bestseller"], groups: [{ name: { en: "Sugar", ar: "السكر", ur: "چینی" }, min: 1, max: 1, options: [{ name: { en: "Regular", ar: "عادي", ur: "عام" }, delta: 0 }, { name: { en: "Less sugar", ar: "سكر خفيف", ur: "کم چینی" }, delta: 0 }, { name: { en: "No sugar", ar: "بدون سكر", ur: "بغیر چینی" }, delta: 0 }] }] },
      { name: { en: "Alphonso Mango Lassi", ar: "لاسي مانجو ألفونسو", ur: "آم کی لسی" }, desc: { en: "Alphonso mango, yoghurt and a pinch of cardamom.", ar: "مانجو ألفونسو مع اللبن ورشة هيل." }, price: 22, tags: ["vegetarian"] },
      { name: { en: "Lemon Mint", ar: "ليمون بالنعناع", ur: "لیموں پودینہ" }, desc: { en: "Fresh-pressed lemon blended with mint and ice.", ar: "ليمون طازج مع النعناع والثلج." }, price: 18, tags: ["vegan"] },
    ],
  },
];

export const DEMO_CONTENT = {
        tagline: { en: "Indian · Pakistani · Arabic", ar: "هندي · باكستاني · عربي", ur: "ہندوستانی · پاکستانی · عربی" },
        heroTitle: { en: "A table spread for kings.", ar: "مائدة تليق بالملوك.", ur: "شاہانہ دسترخوان۔" },
        heroSubtitle: {
          en: "Charcoal tandoors, overnight handis and the spice routes of Lahore, Hyderabad and the Gulf — served with Doha hospitality.",
          ar: "تنور على الفحم، قدور مطهوة طوال الليل، ونكهات طريق التوابل من لاهور وحيدر أباد والخليج — بضيافة الدوحة.",
          ur: "کوئلے کے تندور، رات بھر پکی ہانڈیاں اور لاہور، حیدرآباد اور خلیج کے ذائقے — دوحہ کی مہمان نوازی کے ساتھ۔",
        },
        announcement: { en: "Free delivery on orders over QAR 150", ar: "توصيل مجاني للطلبات فوق 150 ر.ق", ur: "150 ریال سے زائد آرڈر پر مفت ڈیلیوری" },
        aboutTitle: { en: "The dastarkhwan is a promise.", ar: "الدسترخوان وعد.", ur: "دسترخوان ایک وعدہ ہے۔" },
        aboutBody: {
          en: "In Urdu and Persian, the dastarkhwan is the cloth laid out for a feast — the moment a home opens itself to guests.\n\nOur kitchen brings together three cuisines that have shared spices, merchants and recipes for a thousand years. Every masala is ground in-house each morning; every biryani is sealed and slow-steamed the old way.",
          ar: "في الأردية والفارسية، الدسترخوان هو المفرش الذي يُمدّ للولائم — اللحظة التي يفتح فيها البيت أبوابه للضيوف.\n\nيجمع مطبخنا ثلاث مطابخ تشاركت التوابل والتجار والوصفات لألف عام. نطحن البهارات يوميًا، ونطهو البرياني على البخار بالطريقة الأصيلة.",
          ur: "اردو اور فارسی میں دسترخوان وہ کپڑا ہے جو دعوت کے لیے بچھایا جاتا ہے — وہ لمحہ جب گھر مہمانوں کے لیے کھل جاتا ہے۔\n\nہمارا باورچی خانہ تین ایسے کھانوں کو یکجا کرتا ہے جو ہزار سال سے مصالحے اور ترکیبیں بانٹتے آئے ہیں۔",
        },
        address: { en: "Building 12, Al Corniche Street, West Bay, Doha", ar: "مبنى 12، شارع الكورنيش، الخليج الغربي، الدوحة", ur: "بلڈنگ 12، کورنیش اسٹریٹ، ویسٹ بے، دوحہ" },
        phone: "+974 4000 0000",
        whatsapp: "+974 5000 0000",
        email: "hello@dastarkhwan.example",
        hours: [0, 1, 2, 3, 4, 5, 6].map((day) => (day === 5 ? { day, open: "13:00", close: "01:00" } : { day, open: "12:00", close: "00:30" })),
      };

export const DEMO_SEO = {
        title: { en: "Dastarkhwan — Indian, Pakistani & Arabic Fine Dining in Doha", ar: "دسترخوان — مطعم هندي وباكستاني وعربي فاخر في الدوحة", ur: "دسترخوان — دوحہ میں ہندوستانی، پاکستانی اور عربی کھانے" },
        description: { en: "Charcoal tandoor, dum biryani, karahi, mandi and kunafa. Order online for delivery or pickup across Doha.", ar: "تنور على الفحم، برياني، كراهي، مندي وكنافة. اطلب أونلاين للتوصيل أو الاستلام في الدوحة." },
        keywords: ["indian restaurant doha", "pakistani restaurant doha", "biryani doha", "arabic restaurant west bay", "karahi", "mandi"],
        cuisines: ["Indian", "Pakistani", "Arabic", "Middle Eastern"],
        priceRange: "$$$",
        geo: { lat: 25.3213, lng: 51.5308 },
      };

export const DEMO_SETTINGS = {
        modes: ["delivery", "pickup", "dine_in"],
        deliveryFee: 1500,
        freeDeliveryOver: 15000,
        minOrder: 4000,
        taxRate: 0,
        taxInclusive: true,
        acceptingOrders: true,
        prepMinutes: 35,
        countryCode: "974",
        cashEnabled: true,
      };

/** Dishes where guests shouldn't be asked Mild/Normal/Spicy. */
export const NO_SPICE_CATEGORIES = ["Breads", "Desserts", "Drinks", "Mezze"];

/** Approximate food-cost share per category (for menu-engineering demo). */
export const COST_SHARE: Record<string, number> = {
  "Weekend Breakfast": 0.27, "From the Tandoor & Grill": 0.36, "From the Handi": 0.3, "Biryani & Rice": 0.28, Mezze: 0.22, Breads: 0.12, Desserts: 0.24, Drinks: 0.15,
};

export const DEMO_BRANCHES = [
  {
    slug: "west-bay",
    name: { en: "West Bay", ar: "الخليج الغربي", ur: "ویسٹ بے" },
    address: { en: "Building 12, Al Corniche Street, West Bay, Doha", ar: "مبنى 12، شارع الكورنيش، الخليج الغربي، الدوحة", ur: "بلڈنگ 12، کورنیش اسٹریٹ، ویسٹ بے، دوحہ" },
    phone: "+974 4000 0000",
    whatsapp: "+974 5000 0000",
    lat: 25.3213,
    lng: 51.5308,
    tables: "1-12",
  },
  {
    slug: "the-pearl",
    name: { en: "The Pearl", ar: "اللؤلؤة", ur: "دی پرل" },
    address: { en: "Porto Arabia, Tower 4, The Pearl-Qatar", ar: "بورتو أرابيا، برج 4، اللؤلؤة-قطر", ur: "پورٹو عربیہ، ٹاور 4، دی پرل" },
    phone: "+974 4000 0001",
    whatsapp: "+974 5000 0001",
    lat: 25.3712,
    lng: 51.5503,
    tables: "1-8",
  },
];

export const DEMO_PROMOS = [
  { code: "WELCOME10", type: "PERCENT" as const, value: 10, maxDiscount: 3000, minOrder: 5000, perCustomer: 1, description: "First-order welcome" },
  { code: "FREEDEL", type: "FREE_DELIVERY" as const, value: 0, minOrder: 8000, description: "Free delivery weekend" },
  { code: "FAMILY25", type: "FIXED" as const, value: 2500, minOrder: 20000, description: "Family feast" },
];

/* ---------- 60 days of realistic orders (deterministic) ---------- */

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export interface DemoOrder {
  createdAt: Date;
  status: "COMPLETED" | "CANCELLED";
  mode: "DELIVERY" | "PICKUP" | "DINE_IN";
  branch: number;
  customer: number;
  items: { idx: number; qty: number; spice: "mild" | "normal" | "spicy" | null; rating: number | null }[];
  rating: number | null;
  promo: string | null;
}

/**
 * `flat` = the menu flattened in seed order. Popularity, time-of-day and weekday patterns
 * mimic a busy Doha restaurant (Thu/Fri peaks, lunch + late dinner).
 */
export function generateDemoOrders(flat: { name: string; cat: string; price: number }[], days = 60, now = new Date()) {
  const r = rng(42);
  const pick = <T,>(xs: T[], w: number[]) => {
    const t = w.reduce((a, b) => a + b, 0);
    let x = r() * t;
    for (let i = 0; i < xs.length; i++) if ((x -= w[i]) <= 0) return xs[i];
    return xs[xs.length - 1];
  };
  const pop = flat.map((f) => {
    const n = f.name;
    if (/Biryani|Makhani|Karahi/.test(n)) return 10;
    if (/Naan|Roti|Karak/.test(n)) return 9;
    if (/Seekh|Tikka|Mandi|Kunafa|Lassi/.test(n)) return 6;
    if (/Mixed Grill|Nihari|Hummus|Dal/.test(n)) return 4;
    if (/Halwa|Shakshuka|Omelette/.test(n)) return 3;
    if (/Umm Ali|Chops|Machboos/.test(n)) return 1.2;
    return 2.5;
  });
  // Trend: biryani and kunafa are growing; nihari is fading.
  const trend = (n: string, t: number) => (/Biryani|Kunafa/.test(n) ? 0.6 + t * 0.9 : /Nihari/.test(n) ? 1.3 - t * 0.8 : 1);
  const quality: Record<string, number> = { "Hyderabadi Lamb Dum Biryani": 4.9, "Kunafa Nabulsi": 4.8, "Murgh Makhani": 4.7, "Lahori Chicken Karahi": 4.6, "Tandoori Roti": 4.0, "Samosa Chaat": 3.9 };
  const hourW = [0.2, 0.15, 0.05, 0, 0, 0, 0, 0, 0.3, 0.6, 0.7, 1, 3, 4, 3.2, 1.6, 1, 1.3, 2.4, 4.2, 5.2, 5, 3.6, 1.6];
  const dayW = [1.0, 0.85, 0.85, 0.95, 1.35, 1.5, 1.2]; // Sun..Sat — Thu/Fri peaks
  const orders: DemoOrder[] = [];
  for (let d = days - 1; d >= 0; d--) {
    const date = new Date(now.getTime() - d * 864e5);
    const wd = new Date(date.getTime() + 3 * 3600e3).getUTCDay(); // Doha weekday
    const t = 1 - d / days;
    const count = Math.round((14 + r() * 8) * dayW[wd] * (0.85 + t * 0.3));
    for (let k = 0; k < count; k++) {
      const hour = pick([...Array(24).keys()], hourW);
      const createdAt = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), hour - 3, Math.floor(r() * 60)));
      if (createdAt > now) continue;
      const mode = pick(["DINE_IN", "DELIVERY", "PICKUP"] as const, [4, 4.5, 1.5]);
      const n = 1 + Math.floor(r() * (mode === "DINE_IN" ? 5 : 3.5));
      const used = new Set<number>();
      const items: DemoOrder["items"] = [];
      const breakfastNow = hour >= 8 && hour < 12 && (wd === 5 || wd === 6);
      for (let j = 0; j < n; j++) {
        const idx = pick([...flat.keys()], pop.map((p, i) => p * trend(flat[i].name, t) * (breakfastNow && flat[i].cat === "Weekend Breakfast" ? 8 : 1)));
        if (used.has(idx)) continue;
        if (flat[idx].cat === "Weekend Breakfast" && !(hour >= 8 && hour < 12 && (wd === 5 || wd === 6))) continue;
        used.add(idx);
        const q = quality[flat[idx].name] ?? 4.3;
        const spiceable = !NO_SPICE_CATEGORIES.includes(flat[idx].cat) && flat[idx].cat !== "Weekend Breakfast";
        items.push({
          idx,
          qty: /Naan|Roti/.test(flat[idx].name) ? 2 + Math.floor(r() * 3) : 1 + (r() < 0.2 ? 1 : 0),
          spice: spiceable ? pick(["mild", "normal", "spicy"] as const, [2, 5, 3]) : null,
          rating: r() < 0.3 ? Math.max(1, Math.min(5, Math.round(q + (r() - 0.5) * 1.4))) : null,
        });
        // Naan with curries; karak with breakfast
        if (/Makhani|Karahi|Nihari|Dal|Palak/.test(flat[idx].name) && r() < 0.75) {
          const naan = flat.findIndex((f) => f.name === (r() < 0.6 ? "Garlic Butter Naan" : "Tandoori Roti"));
          if (naan >= 0 && !used.has(naan)) { used.add(naan); items.push({ idx: naan, qty: 2, spice: null, rating: null }); }
        }
      }
      if (!items.length) continue;
      const rated = items.some((i) => i.rating != null);
      orders.push({
        createdAt,
        status: r() < 0.03 ? "CANCELLED" : "COMPLETED",
        mode,
        branch: r() < 0.62 ? 0 : 1,
        customer: Math.floor(Math.pow(r(), 1.8) * 220),
        items,
        rating: rated ? Math.max(1, Math.min(5, Math.round(4.5 + (r() - 0.6)))) : null,
        promo: r() < 0.06 ? "WELCOME10" : r() < 0.03 ? "FAMILY25" : null,
      });
    }
  }
  return orders;
}

export const DEMO_NAMES = ["Ahmed Al-Kuwari", "Fatima Hassan", "Rahul Menon", "Ayesha Khan", "Omar Haddad", "Priya Nair", "Bilal Siddiqui", "Mariam Al-Thani", "Imran Qureshi", "Sara Yousef", "Arjun Pillai", "Noor Fatima", "Khalid Mansour", "Zainab Raza", "Vikram Rao", "Huda Saleh"];
