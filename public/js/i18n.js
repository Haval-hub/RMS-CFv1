// i18n.js — Kurdish Sorani, Kurdish Bahdini, English translations
const TRANSLATIONS = {
  en: {
    dir: 'ltr',
    lang: 'en',
    font: "'Poppins', sans-serif",
    nav: {
      home: 'Home',
      menu: 'Menu',
      kitchen: 'Kitchen',
      about: 'About',
      contact: 'Contact',
      cart: 'Cart',
    },
    hero: {
      title: 'Scan. Order. Enjoy.',
      subtitle: 'Experience contactless dining at its finest',
      cta: 'View Menu',
    },
    menu: {
      title: 'Our Menu',
      all: 'All',
      addToCart: 'Add to Cart',
      allergens: 'Allergens',
      unavailable: 'Unavailable',
    },
    cart: {
      title: 'Your Cart',
      empty: 'Your cart is empty',
      total: 'Total',
      specialRequests: 'Special Requests',
      specialPlaceholder: 'Any special requests?',
      placeOrder: 'Place Order',
      remove: 'Remove',
      table: 'Table',
    },
    order: {
      success: 'Order placed successfully!',
      successSub: 'We\'re preparing your food.',
      error: 'Error placing order. Please try again.',
      added: 'Added to cart',
      removed: 'Removed from cart',
    },
    about: {
      title: 'About Us',
      text: 'Experience the future of dining with our innovative QR code ordering system.',
      quick: 'Quick Service',
      quickText: 'Order directly from your table',
      fresh: 'Fresh Food',
      freshText: 'Made with premium ingredients',
    },
    contact: {
      title: 'Contact Us',
      name: 'Name',
      email: 'Email',
      message: 'Message',
      send: 'Send Message',
      location: 'Location',
      hours: 'Hours',
      hoursVal: 'Mon – Fri: 11am – 10pm\nSat – Sun: 10am – 11pm',
    },
    footer: {
      about: 'About Us',
      aboutText: 'Modern dining experience with traditional values.',
      links: 'Quick Links',
      contact: 'Contact',
      follow: 'Follow Us',
    },
  },

  sorani: {
    dir: 'rtl',
    lang: 'ckb',
    font: "'Noto Sans Arabic', 'Segoe UI', sans-serif",
    nav: {
      home: 'ماڵ',
      menu: 'مینیو',
      kitchen: 'خواردنخانە',
      about: 'دەربارەی ئێمە',
      contact: 'پەیوەندی',
      cart: 'سەبەت',
    },
    hero: {
      title: 'سکان بکە. داواکاری بکە. ببواری.',
      subtitle: 'تاقیکردنەوەی خواردنی نوێ بەبێ دەستکرد',
      cta: 'مینیو ببینە',
    },
    menu: {
      title: 'مینیوی ئێمە',
      all: 'هەمووی',
      addToCart: 'زیاد بکە بۆ سەبەت',
      allergens: 'ئاگرداری',
      unavailable: 'بەردەست نییە',
    },
    cart: {
      title: 'سەبەتەکەت',
      empty: 'سەبەتەکەت بەتاڵە',
      total: 'کۆی گشتی',
      specialRequests: 'داواکاری تایبەت',
      specialPlaceholder: 'هیچ داواکاریەکی تایبەتت هەیە؟',
      placeOrder: 'داواکاری بکە',
      remove: 'لابردن',
      table: 'میز',
    },
    order: {
      success: '!داواکارییەکەت تۆمارکرا',
      successSub: 'خواردنەکەت ئامادە دەکرێت.',
      error: 'هەڵە ڕووی دا. تکایە دووبارە هەوڵ بدەوە.',
      added: 'زیادکرا بۆ سەبەت',
      removed: 'لابرا لە سەبەت',
    },
    about: {
      title: 'دەربارەی ئێمە',
      text: 'ئەزموونی خواردنی داهاتوو لەگەڵ سیستەمی داواکاری بە QR کۆد.',
      quick: 'خزمەتگوزاری خێرا',
      quickText: 'ڕاستەوخۆ لە میزەکەت داواکاری بکە',
      fresh: 'خواردنی تازە',
      freshText: 'لەگەڵ باشترین کەرەستە دروستکراوە',
    },
    contact: {
      title: 'پەیوەندیمان پێوە بکە',
      name: 'ناو',
      email: 'ئیمەیڵ',
      message: 'پەیام',
      send: 'ناردنی پەیام',
      location: 'شوێن',
      hours: 'کاتژمێرەکان',
      hoursVal: 'دووشەممە – جومعە: ١١ی بەیانی – ١٠ی شەو\nشەممە – یەکشەممە: ١٠ی بەیانی – ١١ی شەو',
    },
    footer: {
      about: 'دەربارەی ئێمە',
      aboutText: 'ئەزموونی خواردنی مۆدێرن لەگەڵ بەهاکانی نەریتی.',
      links: 'بەستەرە خێراکان',
      contact: 'پەیوەندی',
      follow: 'شوێنمان بکەوە',
    },
  },

  bahdini: {
    dir: 'ltr',
    lang: 'kmr',
    font: "'Poppins', sans-serif",
    nav: {
      home: 'Mal',
      menu: 'Mênû',
      kitchen: 'Xwaringeh',
      about: 'Derbarê me',
      contact: 'Têkilî',
      cart: 'Sebet',
    },
    hero: {
      title: 'Scan bike. Ferman bide. Xweş bike.',
      subtitle: 'Xwarina bê destikê bi awayekî herî baş biceribîne',
      cta: 'Mênûyê Bibîne',
    },
    menu: {
      title: 'Mênûya me',
      all: 'Hemû',
      addToCart: 'Zêde bike',
      allergens: 'Alerjî',
      unavailable: 'Ne amade',
    },
    cart: {
      title: 'Sebeta te',
      empty: 'Sebeta te vala ye',
      total: 'Tevahî',
      specialRequests: 'Daxwazên taybet',
      specialPlaceholder: 'Daxwazên taybet hene?',
      placeOrder: 'Fermanê bide',
      remove: 'Rake',
      table: 'Mêz',
    },
    order: {
      success: 'Fermana te hat tomar kirin!',
      successSub: 'Xwarina te tê amadekirin.',
      error: 'Xelet çêbû. Ji kerema xwe dîsa biceribîne.',
      added: 'Hate sebetê zêdekirin',
      removed: 'Ji sebetê hate rakirin',
    },
    about: {
      title: 'Derbarê me',
      text: 'Ezmûna xwarinê ya pêşerojê bi pergala fermankirina QR code.',
      quick: 'Karûbarê bilez',
      quickText: 'Rasterast ji mêza xwe ferman bide',
      fresh: 'Xwarina taze',
      freshText: 'Bi malzemeyên herî baş tê çêkirin',
    },
    contact: {
      title: 'Pêwendiya me bikin',
      name: 'Nav',
      email: 'E-posta',
      message: 'Peyam',
      send: 'Peyamê bişîne',
      location: 'Cih',
      hours: 'Saetan',
      hoursVal: 'Duşem – Înê: 11:00 – 22:00\nŞemî – Yekşemê: 10:00 – 23:00',
    },
    footer: {
      about: 'Derbarê me',
      aboutText: 'Ezmûna xwarinê ya nûjen bi nirxên kevneşopî.',
      links: 'Girêdanên bilez',
      contact: 'Têkilî',
      follow: 'Me bişopîne',
    },
  },
}

// ─── Language Manager ─────────────────────────────────────────────────────────
const I18n = {
  current: localStorage.getItem('lang') || 'en',

  get t() {
    return TRANSLATIONS[this.current]
  },

  set(lang) {
    if (!TRANSLATIONS[lang]) return
    this.current = lang
    localStorage.setItem('lang', lang)
    document.documentElement.lang = this.t.lang
    document.documentElement.dir = this.t.dir
    document.documentElement.style.setProperty('--body-font', this.t.font)
    document.dispatchEvent(new CustomEvent('langchange', { detail: lang }))
  },

  init() {
    this.set(this.current)
  },

  // Returns localised field value from a DB object
  localise(obj, field) {
    if (this.current === 'sorani' && obj[`${field}_sorani`]) return obj[`${field}_sorani`]
    if (this.current === 'bahdini' && obj[`${field}_bahdini`]) return obj[`${field}_bahdini`]
    return obj[field] || obj[`${field}_sorani`] || obj[`${field}_bahdini`] || ''
  },
}

// Auto-init when script is loaded
I18n.init()
