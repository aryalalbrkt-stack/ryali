(function () {
  'use strict';

  const config = window.RYALI_CONFIG;
  if (!config?.supabaseUrl || !config?.supabaseKey || !window.supabase?.createClient) {
    throw new Error('تعذر تهيئة Supabase. تحقق من config.js.');
  }

  const supabase = window.supabase.createClient(config.supabaseUrl, config.supabaseKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true
    }
  });
  const ACCESS_CODE = 'D717662';
  const UNLOCK_KEY = 'ryali_admin_code_unlocked';
  const LANGUAGE_KEY = 'ryali_admin_language';
  const THEME_KEY = 'ryali_admin_theme';
  const DESIGN_KEY = 'ryali_admin_design';
  const STATUS_META = {
    new: { label: 'جديد', cls: 'status-new' },
    preparing: { label: 'قيد التجهيز', cls: 'status-preparing' },
    ready: { label: 'جاهز', cls: 'status-ready' },
    completed: { label: 'مكتمل', cls: 'status-completed' },
    cancelled: { label: 'ملغي', cls: 'status-cancelled' }
  };

  let categories = [];
  let products = [];
  let orders = [];
  let adminNotifications = [];
  let adminNotificationChannel = null;
  let dataLoaded = false;
  let activeOrderFilter = 'all';
  let currentOrderId = '';
  let existingGallery = [];
  let pendingLogoFile = null;
  let pendingBannerFile = null;
  let pendingVideoFile = null;
  let adminPromoMediaRows = [];
  let designDraft = loadDesignDraft();
  let language = localStorage.getItem(LANGUAGE_KEY) || 'ar';
  let theme = localStorage.getItem(THEME_KEY) || 'light';
  let mainProductFile = null;
  let galleryProductFiles = [];
  let enhancementQueue = [];
  let enhancementKind = 'main';

  const translations = {
    ar: {
      appTitle: 'ريال البركة - لوحة الإدارة',
      appSubtitle: 'إدارة الأقسام والمنتجات وطلبات التجهيز',
      adminLogin: 'دخول لوحة الإدارة',
      enterCode: 'أدخل رمز الدخول للوصول إلى لوحة تحكم ريالي البركة.',
      accessCode: 'رمز الدخول',
      login: 'دخول',
      notifications: 'الإشعارات',
      home: 'الرئيسية',
      chooseSection: 'اختر القسم المطلوب',
      prepOrders: 'تجهيز الطلبات',
      prepOrdersDesc: 'عرض الطلبات وتحديث حالة التجهيز والاستلام.',
      inventory: 'إدارة المخزون',
      inventoryDesc: 'إضافة الأقسام والمنتجات وتعديل الأسعار والتوفر.',
      storeDesign: 'تصميم واجهات المتجر',
      storeDesignDesc: 'تخصيص الهوية الأساسية ومعاينة واجهة المتجر.',
      prepProducts: 'تجهيز المنتجات',
      inventoryTitle: 'الأقسام والمنتجات',
      addProduct: 'إدراج منتج',
      categories: 'الأقسام',
      addCategory: 'إضافة قسم',
      searchProduct: 'بحث باسم المنتج أو SKU...',
      allCategories: 'كل الأقسام',
      allStates: 'كل الحالات',
      available: 'متوفر',
      hidden: 'مخفي',
      lowStock: 'مخزون منخفض',
      noProducts: 'لا توجد منتجات حالياً',
      ordersTitle: 'قائمة الطلبات',
      searchOrder: 'بحث برقم الطلب أو العميل...',
      noOrders: 'لا توجد طلبات حالياً',
      orderDetails: 'تفاصيل الطلب',
      back: 'رجوع',
      designTitle: 'هوية واجهة المتجر',
      storeName: 'اسم المتجر',
      storeDescription: 'الوصف',
      storeLogo: 'شعار المتجر',
      removeLogo: 'إزالة الشعار',
      promoBanners: 'البنرات الترويجية',
      bannerImage: 'صورة البنر',
      bannerText: 'عنوان/نص مختصر اختياري',
      addBanner: 'إضافة بنر',
      promoVideo: 'الفيديو الترويجي',
      promoVideoFile: 'رفع فيديو ترويجي',
      removeVideo: 'إزالة الفيديو',
      primaryColor: 'اللون الأساسي',
      save: 'حفظ',
      profile: 'الملف الشخصي',
      adminSettings: 'إعدادات لوحة التحكم',
      adminPanel: 'لوحة تحكم الإدارة',
      locked: 'اللوحة مقفلة',
      unlocked: 'اللوحة مفتوحة',
      loginWithCode: 'تسجيل الدخول بالرمز',
      logout: 'تسجيل الخروج',
      language: 'اللغة',
      languageDesc: 'التبديل بين العربية والإنجليزية',
      appearance: 'المظهر',
      appearanceDesc: 'الوضع الفاتح أو الداكن',
      darkMode: 'داكن',
      lightMode: 'فاتح',
      categoryName: 'اسم القسم',
      categoryImage: 'صورة رئيسية للقسم',
      cancel: 'إلغاء',
      saveCategory: 'حفظ القسم',
      productName: 'اسم المنتج',
      category: 'القسم',
      price: 'السعر',
      itemPrice: 'سعر الصنف',
      quantity: 'الكمية',
      unit: 'الوحدة',
      availability: 'حالة التوفر/الموجود',
      mainImage: 'الصورة الرئيسية',
      multipleImages: 'صور متعددة',
      description: 'وصف الصنف',
      prepPolicy: 'سياسة التجهيز',
      saveProduct: 'حفظ المنتج'
    },
    en: {
      appTitle: 'Riyali Albaraka - Admin Panel',
      appSubtitle: 'Categories, products and preparation orders',
      adminLogin: 'Admin Login',
      enterCode: 'Enter the access code to open the Riyali Albaraka admin panel.',
      accessCode: 'Access Code',
      login: 'Login',
      notifications: 'Notifications',
      home: 'Home',
      chooseSection: 'Choose a section',
      prepOrders: 'Preparation Orders',
      prepOrdersDesc: 'Review orders and update preparation and pickup status.',
      inventory: 'Inventory Management',
      inventoryDesc: 'Manage categories, products, prices and availability.',
      storeDesign: 'Store Interface Design',
      storeDesignDesc: 'Customize the core identity and preview the store interface.',
      prepProducts: 'Product Preparation',
      inventoryTitle: 'Categories and Products',
      addProduct: 'Add Product',
      categories: 'Categories',
      addCategory: 'Add Category',
      searchProduct: 'Search by product name or SKU...',
      allCategories: 'All Categories',
      allStates: 'All States',
      available: 'Available',
      hidden: 'Hidden',
      lowStock: 'Low Stock',
      noProducts: 'No products available',
      ordersTitle: 'Order List',
      searchOrder: 'Search by order number or customer...',
      noOrders: 'No orders available',
      orderDetails: 'Order Details',
      back: 'Back',
      designTitle: 'Store Interface Identity',
      storeName: 'Store Name',
      storeDescription: 'Description',
      storeLogo: 'Store Logo',
      removeLogo: 'Remove Logo',
      promoBanners: 'Promotional Banners',
      bannerImage: 'Banner Image',
      bannerText: 'Optional short title/text',
      addBanner: 'Add Banner',
      promoVideo: 'Promotional Video',
      promoVideoFile: 'Upload Promotional Video',
      removeVideo: 'Remove Video',
      primaryColor: 'Primary Color',
      save: 'Save',
      profile: 'Profile',
      adminSettings: 'Admin Panel Settings',
      adminPanel: 'Administration Panel',
      locked: 'Panel locked',
      unlocked: 'Panel unlocked',
      loginWithCode: 'Login with Code',
      logout: 'Logout',
      language: 'Language',
      languageDesc: 'Switch between Arabic and English',
      appearance: 'Appearance',
      appearanceDesc: 'Light or dark mode',
      darkMode: 'Dark',
      lightMode: 'Light',
      categoryName: 'Category Name',
      categoryImage: 'Primary Category Image',
      cancel: 'Cancel',
      saveCategory: 'Save Category',
      productName: 'Product Name',
      category: 'Category',
      price: 'Price',
      itemPrice: 'Item Price',
      quantity: 'Quantity',
      unit: 'Unit',
      availability: 'Availability',
      mainImage: 'Primary Image',
      multipleImages: 'Multiple Images',
      description: 'Product Description',
      prepPolicy: 'Preparation Policy',
      saveProduct: 'Save Product'
    }
  };

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function toast(message, type = 'success') {
    const element = document.createElement('div');
    element.className = `toast ${type === 'error' ? 'error' : ''}`;
    element.textContent = message;
    document.getElementById('toastContainer').appendChild(element);
    setTimeout(() => element.remove(), 3600);
  }

  function showToast(message, type = 'info') {
    const safeMessage = String(message ?? '').trim() || 'تمت العملية بنجاح.';
    toast(safeMessage, type === 'error' ? 'error' : 'success');
  }
  window.showToast = showToast;

  function showConfirmModal({
    title = 'تأكيد الإجراء',
    message = 'هل أنت متأكد؟',
    detail = '',
    detailDir = 'ltr',
    confirmText = 'تأكيد',
    cancelText = 'تراجع',
    variant = 'danger',
    onConfirm
  } = {}) {
    return new Promise(resolve => {
      const overlay = document.createElement('div');
      overlay.className = 'modal confirm-modal';
      overlay.setAttribute('role', 'presentation');
      overlay.innerHTML = `
        <div class="confirm-modal-card" role="dialog" aria-modal="true" aria-labelledby="confirmModalTitle" aria-describedby="confirmModalMessage">
          <button type="button" class="confirm-modal-close" aria-label="${esc(cancelText)}">
            <i class="fa-solid fa-xmark"></i>
          </button>
          <div class="confirm-modal-icon ${variant === 'warning' ? 'warning' : 'danger'}">
            <i class="fa-solid ${variant === 'warning' ? 'fa-circle-exclamation' : 'fa-trash-can'}"></i>
          </div>
          <h2 id="confirmModalTitle">${esc(title)}</h2>
          <p id="confirmModalMessage">
            ${esc(message)}
            ${detail ? `<span class="confirm-modal-detail" dir="${detailDir === 'rtl' ? 'rtl' : 'ltr'}">${esc(detail)}</span>` : ''}
          </p>
          <div class="confirm-modal-actions">
            <button type="button" class="secondary-button confirm-modal-cancel">${esc(cancelText)}</button>
            <button type="button" class="confirm-modal-confirm">${esc(confirmText)}</button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);

      const closeButton = overlay.querySelector('.confirm-modal-close');
      const cancelButton = overlay.querySelector('.confirm-modal-cancel');
      const confirmButton = overlay.querySelector('.confirm-modal-confirm');
      const originalConfirmContent = confirmButton.innerHTML;
      let busy = false;

      function finish(result) {
        document.removeEventListener('keydown', handleKeydown);
        if (history.state?.modal === 'confirmModal') {
          history.back();
        }
        overlay.remove();
        resolve(Boolean(result));
      }

      function cancel(force = false) {
        if (!busy || force) finish(false);
      }

      function handleKeydown(event) {
        if (event.key === 'Escape') {
          event.preventDefault();
          cancel();
        }
      }

      closeButton.addEventListener('click', () => cancel());
      cancelButton.addEventListener('click', () => cancel());
      overlay.addEventListener('confirm-modal-cancel', event => cancel(event.detail?.force));
      overlay.addEventListener('pointerdown', event => {
        if (event.target === overlay) cancel();
      });
      document.addEventListener('keydown', handleKeydown);

      confirmButton.addEventListener('click', async () => {
        if (busy) return;
        busy = true;
        confirmButton.disabled = true;
        confirmButton.setAttribute('aria-busy', 'true');
        confirmButton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جارٍ التنفيذ...';
        try {
          const result = onConfirm ? await onConfirm() : true;
          finish(result !== false);
        } catch (error) {
          busy = false;
          confirmButton.disabled = false;
          confirmButton.removeAttribute('aria-busy');
          confirmButton.innerHTML = originalConfirmContent;
          showToast(error?.message || 'تعذر تنفيذ العملية.', 'error');
        }
      });

      confirmButton.focus();
      history.pushState({
        ...(history.state || {}),
        modal: 'confirmModal',
        modalState: true
      }, '', location.hash || '#home');
    });
  }
  window.showConfirmModal = showConfirmModal;

  function isUnlocked() {
    try {
      return sessionStorage.getItem(UNLOCK_KEY) === 'true';
    } catch {
      return false;
    }
  }

  function unlock() {
    sessionStorage.setItem(UNLOCK_KEY, 'true');
  }

  function lock() {
    sessionStorage.removeItem(UNLOCK_KEY);
  }

  function showAuth() {
    document.getElementById('adminAuthScreen').classList.remove('hidden');
    document.getElementById('adminApp').classList.add('hidden');
  }

  function showApp() {
    document.getElementById('adminAuthScreen').classList.add('hidden');
    document.getElementById('adminApp').classList.remove('hidden');
    updateProfileAuth();
  }

  function requireUnlock() {
    if (!isUnlocked()) {
      showAuth();
      throw new Error('يجب إدخال رمز لوحة الإدارة أولاً.');
    }
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.remove('hidden');
    if (history.state?.modal !== id) {
      history.pushState({
        ...(history.state || {}),
        modal: id,
        modalState: true
      }, '', location.hash || '#home');
    }
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    if (history.state?.modal === id) {
      history.back();
    } else {
      modal.classList.add('hidden');
    }
  }

  function closeAllModals() {
    document.querySelectorAll('.modal').forEach(modal => {
      if (modal.classList.contains('confirm-modal')) {
        modal.dispatchEvent(new CustomEvent('confirm-modal-cancel', {
          detail: { force: true }
        }));
      } else {
        modal.classList.add('hidden');
      }
    });
  }

  function routeHash(route, id = '') {
    if (route === 'order-detail' && id) return `#order-${id}`;
    return `#${route}`;
  }

  function parseRouteHash() {
    const hash = location.hash.replace(/^#/, '');
    if (hash.startsWith('order-')) {
      return { route: 'order-detail', id: hash.slice(6) };
    }
    const validRoutes = ['home', 'inventory', 'orders', 'order-detail', 'design', 'profile'];
    return validRoutes.includes(hash)
      ? { route: hash, id: '' }
      : { route: 'home', id: '' };
  }

  function setLanguage(nextLanguage) {
    language = nextLanguage === 'en' ? 'en' : 'ar';
    localStorage.setItem(LANGUAGE_KEY, language);
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach(element => {
      const key = element.dataset.i18n;
      if (translations[language][key]) element.textContent = translations[language][key];
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
      const key = element.dataset.i18nPlaceholder;
      if (translations[language][key]) element.placeholder = translations[language][key];
    });
    updateCategoryDropdown();
    updateAvailabilityDropdown();
    document.getElementById('languageToggle').textContent = language === 'ar' ? 'English' : 'العربية';
  }

  function setTheme(nextTheme) {
    theme = nextTheme === 'dark' ? 'dark' : 'light';
    localStorage.setItem(THEME_KEY, theme);
    document.body.classList.toggle('dark-mode', theme === 'dark');
    const button = document.getElementById('themeToggle');
    button.innerHTML = theme === 'dark'
      ? '<i class="fa-solid fa-sun"></i><span data-i18n="lightMode">فاتح</span>'
      : '<i class="fa-solid fa-moon"></i><span data-i18n="darkMode">داكن</span>';
    setLanguage(language);
  }

  function updateProfileAuth() {
    const unlocked = isUnlocked();
    document.getElementById('profileAuthStatus').textContent =
      translations[language][unlocked ? 'unlocked' : 'locked'];
    document.getElementById('profileLoginBtn').classList.toggle('hidden', unlocked);
    document.getElementById('profileLogoutBtn').classList.toggle('hidden', !unlocked);
  }

  function navigate(route, options = {}) {
    const state = { route, id: options.id || '' };
    const hash = routeHash(route, options.id);
    if (options.replace) {
      history.replaceState(state, '', hash);
    } else {
      history.pushState(state, '', hash);
    }
    renderRoute(route, options.id);
  }

  function renderRoute(route, id = '') {
    const validRoutes = ['home', 'inventory', 'orders', 'order-detail', 'design', 'profile'];
    const target = validRoutes.includes(route) ? route : 'home';
    document.querySelectorAll('.screen').forEach(screen => screen.classList.add('hidden'));
    document.getElementById(`screen-${target}`).classList.remove('hidden');

    document.querySelectorAll('.bottom-nav-item').forEach(button => {
      const navRoute = target === 'order-detail' ? 'orders' : target;
      button.classList.toggle('active', button.dataset.route === navRoute);
    });

    if (target === 'order-detail') {
      currentOrderId = id;
      renderOrderDetail(id);
    }
    if (target === 'inventory') renderInventory();
    if (target === 'orders') renderOrders();
    if (target === 'profile') updateProfileAuth();
    if (target === 'design') renderDesign();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function initializeHistory() {
    const initial = parseRouteHash();
    const rootState = { route: 'home', root: true };
    if (initial.route === 'home') {
      history.replaceState(rootState, '', '#home');
      history.pushState({ route: 'home', guard: true }, '', '#home');
    } else {
      history.replaceState(initial, '', routeHash(initial.route, initial.id));
    }

    window.addEventListener('popstate', event => {
      const state = event.state || parseRouteHash();
      if (state.modal) {
        const modal = document.getElementById(state.modal);
        if (modal && !modal.classList.contains('confirm-modal')) {
          modal.classList.remove('hidden');
        }
      } else {
        closeAllModals();
      }

      if (state.root) {
        showToast('اضغط مرة أخرى للخروج');
        history.pushState(rootState, '', '#home');
        renderRoute('home');
        return;
      }
      renderRoute(state.route || 'home', state.id || '');
    });
  }

  function mapCategory(row) {
    return {
      id: String(row.id),
      name: row.name || '',
      image: row.image_url || '',
      active: row.active ?? row.is_active ?? true
    };
  }

  function mapProduct(row) {
    const hidden = row.is_hidden;
    const available = row.is_available ?? row.available;
    return {
      id: String(row.id),
      name: row.name || '',
      sku: row.sku || '',
      categoryId: String(row.category_id ?? ''),
      price: Number(row.price) || 0,
      itemPrice: Number(row.item_price) || 0,
      stock: Number(row.stock) || 0,
      discountPercent: Number(row.discount_percent) || 0,
      unit: row.unit || 'حبة',
      available: hidden === undefined ? (available ?? true) : !Boolean(hidden),
      image: row.image_url || row.image || '',
      images: Array.isArray(row.image_urls)
        ? row.image_urls
        : Array.isArray(row.gallery_urls) ? row.gallery_urls : [],
      description: row.description || '',
      prepPolicy: row.preparation_policy || '',
      sortOrder: Number.isInteger(row.sort_order) ? row.sort_order : 0
    };
  }

  function mapOrder(row, itemRows) {
    return {
      id: String(row.id),
      number: row.order_number ?? row.number ?? row.id,
      customerName: row.customer_name ?? '',
      phone: row.phone ?? '',
      notes: row.notes ?? '',
      status: row.status ?? 'new',
      stockDeducted: Boolean(row.stock_deducted),
      createdAt: row.created_at ?? '',
      pickupTime: row.pickup_time ?? '',
      sourceOrderId: row.source_order_id ?? row.order_id ?? row.public_order_id ?? null,
      items: itemRows.map(item => ({
        name: item.product_name_snapshot || item.name || '',
        price: Number(item.unit_price_snapshot ?? item.price) || 0,
        qty: Number(item.quantity ?? item.qty) || 0,
        image: item.image_url || ''
      }))
    };
  }

  async function resolvePublicOrderId(order) {
    const candidates = [order.sourceOrderId, order.id]
      .filter((value, index, values) =>
        value !== null && value !== undefined && String(value).trim()
        && values.indexOf(value) === index
      )
      .map(value => String(value));

    for (const candidate of candidates) {
      try {
        const { data, error } = await supabase.from('orders')
          .select('id')
          .eq('id', candidate)
          .maybeSingle();
        if (error) {
          console.error('تعذر التحقق من السجل المطابق في public.orders.', {
            candidate,
            error
          });
          continue;
        }
        if (data?.id) return String(data.id);
      } catch (error) {
        console.error('تعذر التحقق من السجل المطابق في public.orders.', {
          candidate,
          error
        });
      }
    }
    return null;
  }

  async function syncPublicOrderStatus(publicOrderId, status) {
    try {
      const { error } = await supabase.from('orders')
        .update({ status })
        .eq('id', publicOrderId);
      if (error) {
        console.error('تعذر مزامنة حالة public.orders.', {
          publicOrderId,
          status,
          error
        });
      }
    } catch (error) {
      console.error('تعذر مزامنة حالة public.orders.', {
        publicOrderId,
        status,
        error
      });
    }
  }

  async function syncPublicOrderDeletion(publicOrderId) {
    try {
      const { error } = await supabase.from('orders')
        .delete()
        .eq('id', publicOrderId);
      if (error) {
        console.error('تعذر حذف السجل المطابق من public.orders.', {
          publicOrderId,
          error
        });
      }
    } catch (error) {
      console.error('تعذر حذف السجل المطابق من public.orders.', {
        publicOrderId,
        error
      });
    }
  }

  function supabaseErrorMessage(error, table) {
    const status = error?.status || error?.statusCode;
    const code = error?.code || '';
    const message = error?.message || '';
    if (status === 401 || code === 'PGRST301' || /JWT|401|unauthorized/i.test(message)) {
      return `خطأ 401 في جدول ${table}. تأكد من تفعيل Supabase Anonymous Auth وتنفيذ supabase-setup.sql ثم أعد تسجيل الدخول.`;
    }
    if (code === 'PGRST205' || /schema cache|does not exist/i.test(message)) {
      return `جدول ${table} غير موجود في schema cache. نفّذ supabase-setup.sql ثم حدّث schema cache.`;
    }
    const details = error?.details ? ` — ${error.details}` : '';
    const hint = error?.hint ? ` — ${error.hint}` : '';
    const codeText = code ? ` (${code})` : '';
    return `${table}${codeText}: ${message || 'فشل الاتصال بـ Supabase.'}${details}${hint}`;
  }

  function logDeleteError(error, table) {
    console.error(`[Supabase] فشل حذف ${table}`, {
      code: error?.code,
      message: error?.message,
      details: error?.details,
      hint: error?.hint
    });
  }

  function deleteErrorMessage(error, table) {
    const code = error?.code || '';
    const message = error?.message || '';
    if (code === '23503' || /foreign key|violates foreign key/i.test(message)) {
      return table === 'categories'
        ? 'لا يمكن حذف القسم بسبب قيد قاعدة البيانات 23503: قد يكون القسم مرتبطاً بمنتجات أو بسجل آخر. احذف المنتجات/السجلات المرتبطة أولاً.'
        : 'لا يمكن حذف المنتج لأنه مرتبط بسجلات أخرى.';
    }
    if (code === '42501' || code === 'PGRST301' || /row-level security|permission denied|unauthorized/i.test(message)) {
      return 'لا تملك صلاحية حذف هذا العنصر. تحقق من إعدادات صلاحيات Supabase RLS.';
    }
    return `تعذر حذف ${table === 'categories' ? 'القسم' : 'المنتج'} من Supabase.`;
  }

  async function ensureSupabaseSession() {
    try {
      const sessionResult = await supabase.auth.getSession();
      if (sessionResult.error) throw sessionResult.error;
      let session = sessionResult.data.session;
      const expiresAt = session?.expires_at;
      if (session && expiresAt && expiresAt <= Math.floor(Date.now() / 1000)) {
        const refreshResult = await supabase.auth.refreshSession();
        if (refreshResult.error) {
          await supabase.auth.signOut({ scope: 'local' });
          session = null;
        } else {
          session = refreshResult.data.session;
        }
      }
      if (session) return;
      const { error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
    } catch (error) {
      throw new Error(supabaseErrorMessage(error, 'Supabase Auth'));
    }
  }

  function promoMediaErrorMessage(error, source) {
      const status = error?.status || error?.statusCode || 'unknown';
      const message = error?.message || 'فشل الاتصال بـ Supabase.';
      const code = error?.code ? ` (${error.code})` : '';
      return `${source} [status ${status}]${code}: ${message}`;
  }

  function warnPromoMediaQueryError(error) {
    console.warn(error?.code, error?.message, error?.details, error?.hint);
  }

    function promoMediaFileExtension(file) {
      const extension = file?.name?.split('.').pop()?.toLowerCase();
      if (extension && /^[a-z0-9]{1,8}$/.test(extension)) return extension;
      if (file?.type === 'image/webp') return 'webp';
      if (file?.type === 'image/png') return 'png';
      if (file?.type === 'image/jpeg') return 'jpg';
      if (file?.type === 'video/webm') return 'webm';
      return file?.type?.startsWith('video/') ? 'mp4' : 'bin';
    }

    async function uploadAndSavePromoMedia(file, mediaType, title = '', placement = 'home', sortOrder = 0) {
      if (!file) throw new Error('اختر ملفاً للترويج أولاً.');
      if (!['image', 'video'].includes(mediaType)) throw new Error('نوع الوسائط غير مدعوم.');
      if (mediaType === 'image' && !file.type?.startsWith('image/')) {
        throw new Error('الملف المختار ليس صورة.');
      }
      if (mediaType === 'video' && !file.type?.startsWith('video/')) {
        throw new Error('الملف المختار ليس فيديو.');
      }

      await ensureSupabaseSession();
      const storagePath = mediaType === 'image'
        ? `banners/promo-${Date.now()}-${crypto.randomUUID()}.${promoMediaFileExtension(file)}`
        : `design/promo-${Date.now()}.mp4`;
      const uploadOptions = {
        contentType: file.type || (mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
        cacheControl: '3600',
        upsert: true
      };
      let uploadResult;
      try {
        uploadResult = await supabase.storage.from('product-images').upload(storagePath, file, uploadOptions);
      } catch (error) {
        uploadResult = { error };
      }
      if (uploadResult.error) {
        let uploadError = uploadResult.error;
        const statusCode = Number(uploadError?.statusCode ?? uploadError?.status);
        if (mediaType === 'video' && (statusCode === 520 || statusCode === 503)) {
          await new Promise(resolve => setTimeout(resolve, 1500));
          try {
            uploadResult = await supabase.storage.from('product-images').upload(storagePath, file, uploadOptions);
            uploadError = uploadResult.error;
          } catch (error) {
            uploadError = error;
          }
        }
        if (uploadError) {
          const finalStatusCode = Number(uploadError?.statusCode ?? uploadError?.status);
          const message = finalStatusCode === 520 || finalStatusCode === 503
            ? `تعذر رفع الفيديو حالياً من خادم التخزين (${finalStatusCode})، جرّب ملفاً أصغر أو أعد المحاولة لاحقاً.`
            : `Supabase Storage upload [statusCode ${finalStatusCode || 'unknown'}]: ${uploadError?.message || 'فشل رفع الملف.'}`;
          console.error(message);
          throw new Error(message);
        }
      }

      const publicUrl = supabase.storage.from('product-images').getPublicUrl(storagePath).data.publicUrl;
      if (!publicUrl) {
        await supabase.storage.from('product-images').remove([storagePath]);
        throw new Error('Supabase Storage [status unknown]: تعذر استخراج الرابط العام للملف.');
      }

      const payload = {
        title: String(title || '').trim(),
        media_type: mediaType,
        media_url: publicUrl,
        storage_path: storagePath,
        placement: String(placement || 'home').trim() || 'home',
        sort_order: Number.isFinite(Number(sortOrder)) ? Number(sortOrder) : 0,
        is_active: true
      };
      let insertResult;
      try {
        insertResult = await supabase.from('promo_media')
          .insert(payload)
          .select('*')
          .single();
      } catch (error) {
        await supabase.storage.from('product-images').remove([storagePath]);
        throw new Error(promoMediaErrorMessage(error, 'Postgres insert promo_media'));
      }
      if (insertResult.error) {
        await supabase.storage.from('product-images').remove([storagePath]);
        throw new Error(promoMediaErrorMessage(insertResult.error, 'Postgres insert promo_media'));
      }

      adminPromoMediaRows.unshift(insertResult.data);
      renderAdminPromoMedia();
      showToast('تم رفع الوسائط وحفظها في المتجر.');
      return insertResult.data;
    }

    function renderAdminPromoMedia() {
      const list = document.getElementById('adminPromoMediaList');
      if (!list) return;
      list.innerHTML = adminPromoMediaRows.map(row => {
        const media = row.media_type === 'video'
          ? `<video src="${esc(row.media_url)}" controls muted playsinline preload="metadata"></video>`
          : `<img src="${esc(row.media_url)}" alt="${esc(row.title || '')}" />`;
        return `
          <article class="banner-preview-item">
            ${media}
            <div>
              <strong>${esc(row.title || (row.media_type === 'video' ? 'فيديو ترويجي' : 'بنر ترويجي'))}</strong>
              <small>${row.is_active ? 'مفعّل' : 'متوقف'} · ${esc(row.placement || 'home')}</small>
            </div>
            <div class="banner-preview-actions">
              <button type="button" class="secondary-button" data-toggle-promo-media="${esc(row.id)}">
                ${row.is_active ? 'إيقاف' : 'تفعيل'}
              </button>
              <button type="button" class="danger-button" data-delete-promo-media="${esc(row.id)}">
                حذف
              </button>
            </div>
          </article>
        `;
      }).join('');

      list.querySelectorAll('[data-toggle-promo-media]').forEach(button =>
        button.addEventListener('click', () => togglePromoMediaActive(button.dataset.togglePromoMedia))
      );
      list.querySelectorAll('[data-delete-promo-media]').forEach(button =>
        button.addEventListener('click', () => deletePromoMedia(button.dataset.deletePromoMedia))
      );
    }

    async function loadAdminPromoMedia() {
      try {
        requireUnlock();
        await ensureSupabaseSession();
        const { data, error } = await supabase.from('promo_media')
          .select('*')
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: false });
        if (error) {
          warnPromoMediaQueryError(error);
          throw new Error(promoMediaErrorMessage(error, 'Postgres select promo_media'));
        }
        adminPromoMediaRows = data || [];
        renderAdminPromoMedia();
        return adminPromoMediaRows;
      } catch (error) {
        showToast(error?.message || 'تعذر جلب الوسائط الترويجية.', 'error');
        return [];
      }
    }

    async function togglePromoMediaActive(id) {
      try {
        requireUnlock();
        await ensureSupabaseSession();
        const row = adminPromoMediaRows.find(item => item.id === id);
        if (!row) throw new Error('السجل الترويجي غير موجود.');
        const nextActive = !row.is_active;
        const { data, error } = await supabase.from('promo_media')
          .update({ is_active: nextActive, updated_at: new Date().toISOString() })
          .eq('id', id)
          .select('*')
          .single();
        if (error) throw new Error(promoMediaErrorMessage(error, 'Postgres update promo_media'));
        Object.assign(row, data);
        renderAdminPromoMedia();
        showToast(nextActive ? 'تم تفعيل الوسائط.' : 'تم إيقاف الوسائط.');
        return data;
      } catch (error) {
        showToast(error?.message || 'تعذر تحديث حالة الوسائط.', 'error');
        return null;
      }
    }

    async function deletePromoMedia(id) {
      const row = adminPromoMediaRows.find(item => item.id === id);
      if (!row) {
        showToast('السجل الترويجي غير موجود.', 'error');
        return false;
      }
      const confirmed = await showConfirmModal({
        title: 'حذف الوسائط الترويجية',
        message: 'هل تريد حذف هذه الوسائط نهائياً؟',
        detail: row.title || 'وسائط ترويجية',
        detailDir: 'rtl',
        confirmText: 'حذف نهائي',
        variant: 'danger',
        onConfirm: () => performDeletePromoMedia(id)
      });
      return confirmed;
    }

    async function performDeletePromoMedia(id) {
      try {
        requireUnlock();
        await ensureSupabaseSession();
        const row = adminPromoMediaRows.find(item => item.id === id);
        if (!row) throw new Error('السجل الترويجي غير موجود.');
        if (row.storage_path) {
          const { error: storageError } = await supabase.storage
            .from('product-images')
            .remove([row.storage_path]);
          if (storageError) {
            throw new Error(promoMediaErrorMessage(storageError, 'Supabase Storage delete'));
          }
        }
        const { error } = await supabase.from('promo_media').delete().eq('id', id);
        if (error) throw new Error(promoMediaErrorMessage(error, 'Postgres delete promo_media'));
        adminPromoMediaRows = adminPromoMediaRows.filter(item => item.id !== id);
        renderAdminPromoMedia();
        showToast('تم حذف الوسائط الترويجية.');
        return true;
      } catch (error) {
        showToast(error?.message || 'تعذر حذف الوسائط.', 'error');
        return false;
      }
    }

  window.uploadAndSavePromoMedia = uploadAndSavePromoMedia;
  window.loadAdminPromoMedia = loadAdminPromoMedia;
  window.togglePromoMediaActive = togglePromoMediaActive;
  window.deletePromoMedia = deletePromoMedia;

  async function loadData() {
    try {
      await ensureSupabaseSession();
      const requests = [
        supabase.from('categories').select('*').order('name'),
        supabase.from('products').select('*').order('name'),
        supabase.from('prep_orders').select('*').order('created_at', { ascending: false }),
        supabase.from('prep_order_items').select('*')
      ];
      const results = await Promise.all(requests);
      const tables = ['categories', 'products', 'prep_orders', 'prep_order_items'];
      results.forEach((result, index) => {
        if (result.error) throw new Error(supabaseErrorMessage(result.error, tables[index]));
      });

      categories = (results[0].data || []).map(mapCategory);
      products = (results[1].data || []).map(mapProduct);
      const itemRows = results[3].data || [];
      orders = (results[2].data || []).map(row =>
        mapOrder(row, itemRows.filter(item => String(item.prep_order_id) === String(row.id)))
      );
      dataLoaded = true;
      renderAll();
      await loadAdminNotifications();
      subscribeAdminNotifications();
    } catch (error) {
      toast(error?.message || 'تعذر تحميل بيانات Supabase.', 'error');
    }
  }

  function categoryName(id) {
    return categories.find(category => category.id === id)?.name || 'غير مصنف';
  }

  function renderKpis() {
    const hidden = products.filter(product => !product.available).length;
    const newOrders = orders.filter(order => order.status === 'new').length;
    const values = [
      ['عدد المنتجات', products.length, 'fa-boxes-stacked'],
      ['المنتجات المخفية', hidden, 'fa-eye-slash'],
      ['طلبات جديدة', newOrders, 'fa-bell'],
      ['إجمالي الطلبات', orders.length, 'fa-clipboard-list']
    ];
    document.getElementById('inventoryKpis').innerHTML = values.map(value => `
      <div class="kpi-card">
        <i class="fa-solid ${value[2]}"></i>
        <strong>${value[1]}</strong>
        <small>${value[0]}</small>
      </div>
    `).join('');
  }

  function renderCategories() {
    const list = document.getElementById('categoriesList');
    list.innerHTML = categories.map(category => `
      <div class="category-chip">
        ${category.image ? `<img src="${esc(category.image)}" alt="" />` : '<span><i class="fa-solid fa-folder"></i></span>'}
        <span>${esc(category.name)}</span>
        <button type="button" class="category-edit" data-edit-category="${esc(category.id)}" aria-label="تعديل القسم">
          <i class="fa-solid fa-pencil"></i>
        </button>
        <button type="button" data-delete-category="${esc(category.id)}" aria-label="حذف القسم">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
    `).join('');
    list.querySelectorAll('[data-edit-category]').forEach(button =>
      button.addEventListener('click', () => openEditCategory(button.dataset.editCategory))
    );
    list.querySelectorAll('[data-delete-category]').forEach(button =>
      button.addEventListener('click', () => deleteCategory(button.dataset.deleteCategory))
    );

    updateCategoryDropdown();
    document.getElementById('prodCategory').innerHTML =
      categories.map(category => `<option value="${esc(category.id)}">${esc(category.name)}</option>`).join('');
  }

  function closeCustomDropdown(dropdown) {
    if (!dropdown) return;
    dropdown.classList.remove('open');
    const trigger = dropdown.querySelector('.custom-dropdown-trigger');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
  }

  function closeAllCustomDropdowns(except) {
    document.querySelectorAll('.custom-dropdown.open').forEach(dropdown => {
      if (dropdown !== except) closeCustomDropdown(dropdown);
    });
  }

  function setCustomDropdownOptions(dropdownId, options, selectedValue) {
    const dropdown = document.getElementById(dropdownId);
    if (!dropdown) return;
    const currentValue = selectedValue ?? dropdown.dataset.value ?? 'all';
    const selected = options.some(option => option.value === currentValue)
      ? currentValue
      : options[0]?.value || 'all';
    const label = dropdown.querySelector('.custom-dropdown-label');
    dropdown.dataset.value = selected;
    dropdown.querySelector('.custom-dropdown-menu').innerHTML = options.map(option => `
      <button type="button"
        class="custom-dropdown-option ${option.value === selected ? 'selected' : ''}"
        role="option"
        aria-selected="${option.value === selected}"
        data-value="${esc(option.value)}">
        ${esc(option.label)}
      </button>
    `).join('');
    const selectedOption = options.find(option => option.value === selected);
    if (label) label.textContent = selectedOption?.label || options[0]?.label || '';
  }

  function updateCategoryDropdown() {
    const dropdown = document.getElementById('filterCategoryDropdown');
    const selectedValue = dropdown?.dataset.value || 'all';
    const options = [
      { value: 'all', label: translations[language].allCategories },
      ...categories.map(category => ({ value: category.id, label: category.name }))
    ];
    setCustomDropdownOptions('filterCategoryDropdown', options, selectedValue);
  }

  function updateAvailabilityDropdown() {
    const options = [
      { value: 'all', label: translations[language].allStates },
      { value: 'available', label: translations[language].available },
      { value: 'hidden', label: translations[language].hidden },
      { value: 'low', label: translations[language].lowStock }
    ];
    setCustomDropdownOptions('filterAvailabilityDropdown', options);
  }

  function initializeCustomDropdowns() {
    updateCategoryDropdown();
    updateAvailabilityDropdown();

    document.querySelectorAll('.custom-dropdown').forEach(dropdown => {
      const trigger = dropdown.querySelector('.custom-dropdown-trigger');
      trigger.addEventListener('click', event => {
        event.stopPropagation();
        const opening = !dropdown.classList.contains('open');
        closeAllCustomDropdowns(dropdown);
        dropdown.classList.toggle('open', opening);
        trigger.setAttribute('aria-expanded', String(opening));
      });

      dropdown.querySelector('.custom-dropdown-menu').addEventListener('click', event => {
        const option = event.target.closest('.custom-dropdown-option');
        if (!option) return;
        dropdown.dataset.value = option.dataset.value;
        setCustomDropdownOptions(
          dropdown.id,
          Array.from(dropdown.querySelectorAll('.custom-dropdown-option')).map(button => ({
            value: button.dataset.value,
            label: button.textContent.trim()
          })),
          option.dataset.value
        );
        closeCustomDropdown(dropdown);
        renderProducts();
      });
    });

    document.addEventListener('click', event => {
      if (!event.target.closest('.custom-dropdown')) closeAllCustomDropdowns();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        closeAllCustomDropdowns();
        if (!document.getElementById('imageEnhancementModal').classList.contains('hidden')) {
          closeImageEnhancement();
        }
      }
    });
  }

  function filteredProducts() {
    const term = document.getElementById('productSearchInput').value.trim().toLowerCase();
    const category = document.getElementById('filterCategoryDropdown')?.dataset.value || 'all';
    const state = document.getElementById('filterAvailabilityDropdown')?.dataset.value || 'all';
    return products.filter(product => {
      if (term && !product.name.toLowerCase().includes(term) && !product.sku.toLowerCase().includes(term)) return false;
      if (category !== 'all' && product.categoryId !== category) return false;
      if (state === 'available' && !product.available) return false;
      if (state === 'hidden' && product.available) return false;
      if (state === 'low' && !(product.stock > 0 && product.stock <= 10)) return false;
      return true;
    });
  }

  function renderProducts() {
    const list = filteredProducts();
    const grid = document.getElementById('productsGrid');
    document.getElementById('productsEmptyState').classList.toggle('hidden', list.length > 0);
    grid.innerHTML = list.map(product => `
      <article class="product-card ${product.available ? '' : 'opacity-70'}">
        <div class="product-media">
          ${product.image
            ? `<img src="${esc(product.image)}" alt="${esc(product.name)}" />`
            : '<div class="product-media-placeholder"></div>'}
        </div>
        <div class="product-card-body">
          <small>${esc(categoryName(product.categoryId))} · ${esc(product.sku || '-')}</small>
          <h3>${esc(product.name)}</h3>
          <div><strong>${product.price.toFixed(2)} ر.س</strong> · <span>${product.stock} ${esc(product.unit)}</span></div>
          <div class="product-card-actions">
            <button type="button" data-edit-product="${esc(product.id)}">تعديل</button>
            <button type="button" data-toggle-product="${esc(product.id)}">${product.available ? 'إخفاء' : 'إظهار'}</button>
            <button type="button" class="danger" data-delete-product="${esc(product.id)}">حذف</button>
          </div>
        </div>
      </article>
    `).join('');

    grid.querySelectorAll('[data-edit-product]').forEach(button =>
      button.addEventListener('click', () => openEditProduct(button.dataset.editProduct))
    );
    grid.querySelectorAll('[data-toggle-product]').forEach(button =>
      button.addEventListener('click', () => toggleProduct(button.dataset.toggleProduct))
    );
    grid.querySelectorAll('[data-delete-product]').forEach(button =>
      button.addEventListener('click', () => deleteProduct(button.dataset.deleteProduct))
    );
  }

  function renderInventory() {
    renderKpis();
    renderCategories();
    renderProducts();
  }

  function renderOrderFilters() {
    const keys = ['all', 'new', 'preparing', 'ready', 'completed', 'cancelled'];
    document.getElementById('orderStatusFilters').innerHTML = keys.map(key => {
      const label = key === 'all' ? 'الكل' : STATUS_META[key].label;
      const count = key === 'all' ? orders.length : orders.filter(order => order.status === key).length;
      return `<button type="button" class="filter-chip ${activeOrderFilter === key ? 'active' : ''}" data-order-filter="${key}">${label} (${count})</button>`;
    }).join('');
    document.querySelectorAll('[data-order-filter]').forEach(button =>
      button.addEventListener('click', () => {
        activeOrderFilter = button.dataset.orderFilter;
        renderOrderFilters();
        renderOrders();
      })
    );
  }

  function filteredOrders() {
    const term = document.getElementById('orderSearchInput').value.trim().toLowerCase();
    return orders.filter(order => {
      if (activeOrderFilter !== 'all' && order.status !== activeOrderFilter) return false;
      if (term && !String(order.number).includes(term) && !order.customerName.toLowerCase().includes(term) && !order.phone.includes(term)) return false;
      return true;
    });
  }

  function orderTotal(order) {
    return order.items.reduce((sum, item) => sum + item.price * item.qty, 0);
  }

  function shortOrderNumber(number) {
    const value = String(number ?? '').trim();
    return value.length > 8 ? value.slice(0, 8) : value;
  }

  function renderOrders() {
    renderOrderFilters();
    const list = filteredOrders();
    document.getElementById('ordersEmptyState').classList.toggle('hidden', list.length > 0);
    document.getElementById('ordersList').innerHTML = list.map(order => `
      <article class="order-card">
        <div class="order-card-body">
          <div class="order-card-summary">
            <span class="status-badge ${STATUS_META[order.status]?.cls || ''}">${STATUS_META[order.status]?.label || order.status}</span>
            <strong class="order-number" dir="ltr" title="${esc(order.number)}">طلب #${esc(shortOrderNumber(order.number))}</strong>
            <span>${esc(order.customerName || '-')}</span>
            <span class="order-phone" dir="ltr">${esc(order.phone || '-')}</span>
            <span>${order.items.length} عناصر</span>
            <strong>${orderTotal(order).toFixed(2)} ر.س</strong>
          </div>
          <div class="order-card-actions">
            <button type="button" class="secondary-button" data-open-order="${esc(order.id)}">التفاصيل</button>
            ${order.status === 'cancelled'
              ? `<button type="button" class="danger-button" data-delete-order="${esc(order.id)}">حذف الطلب</button>`
              : `<button type="button" class="danger-button" data-cancel-order="${esc(order.id)}">إلغاء الطلب</button>`}
          </div>
        </div>
      </article>
    `).join('');
    document.querySelectorAll('[data-open-order]').forEach(button =>
      button.addEventListener('click', () => navigate('order-detail', { id: button.dataset.openOrder }))
    );
    document.querySelectorAll('[data-cancel-order]').forEach(button =>
      button.addEventListener('click', () => cancelOrder(button.dataset.cancelOrder))
    );
    document.querySelectorAll('[data-delete-order]').forEach(button =>
      button.addEventListener('click', () => deleteOrder(button.dataset.deleteOrder))
    );
  }

  function renderOrderDetail(id) {
    const order = orders.find(item => item.id === id);
    const content = document.getElementById('orderDetailContent');
    if (!order) {
      content.innerHTML = '<div class="empty-state"><strong>الطلب غير موجود.</strong></div>';
      return;
    }
    document.getElementById('orderDetailTitle').textContent = `طلب #${order.number}`;
    content.innerHTML = `
      <div class="detail-grid">
        <section class="detail-card">
          <h3>بيانات العميل</h3>
          <p><strong>العميل:</strong> ${esc(order.customerName)}</p>
          <p><strong>الجوال:</strong> ${esc(order.phone)}</p>
          <p><strong>موعد الاستلام:</strong> ${esc(order.pickupTime || 'غير محدد')}</p>
          ${order.notes ? `<p><strong>ملاحظات:</strong> ${esc(order.notes)}</p>` : ''}
        </section>
        <section class="detail-card">
          <h3>المنتجات</h3>
          ${order.items.map(item => `
            <div class="detail-item">
              ${item.image ? `<img src="${esc(item.image)}" alt="" />` : '<div></div>'}
              <div><strong>${esc(item.name)}</strong><small>${item.price.toFixed(2)} ر.س × ${item.qty}</small></div>
              <strong>${(item.price * item.qty).toFixed(2)} ر.س</strong>
            </div>
          `).join('')}
          <div class="flex justify-between mt-3"><strong>الإجمالي</strong><strong>${orderTotal(order).toFixed(2)} ر.س</strong></div>
        </section>
        <section class="detail-card">
          <h3>حالة الطلب</h3>
          <span class="status-badge ${STATUS_META[order.status]?.cls || ''}">${STATUS_META[order.status]?.label || order.status}</span>
          <div class="status-actions">
            ${Object.entries(STATUS_META).map(([key, meta]) =>
              `<button type="button" data-set-status="${key}" class="${order.status === key ? 'active' : ''}">${meta.label}</button>`
            ).join('')}
          </div>
        </section>
      </div>
    `;
    content.querySelectorAll('[data-set-status]').forEach(button =>
      button.addEventListener('click', () => updateOrderStatus(order.id, button.dataset.setStatus))
    );
  }

  function renderNotifications() {
    const unread = adminNotifications.filter(notification => !notification.isRead);
    const count = document.getElementById('notificationCount');
    count.textContent = unread.length;
    count.classList.toggle('hidden', unread.length === 0);
    document.getElementById('notificationSummary').textContent =
      `${unread.length} إشعار غير مقروء`;
    document.getElementById('notificationList').innerHTML = adminNotifications.length
      ? adminNotifications.slice(0, 8).map(notification => `
        <div class="notification-item ${notification.isRead ? '' : 'unread'}">
          <strong>${esc(notification.title || notification.type || 'إشعار')}</strong>
          <small>${esc(notification.message || '')}</small>
          <time>${notification.createdAt ? esc(new Date(notification.createdAt).toLocaleString('ar-SA')) : ''}</time>
        </div>
      `).join('')
      : '<div class="notification-item">لا توجد إشعارات.</div>';
    document.getElementById('markNotificationsReadBtn').disabled = unread.length === 0;
  }

  function mapAdminNotification(row) {
    return {
      id: String(row.id),
      type: row.type || '',
      productId: row.product_id ? String(row.product_id) : '',
      title: row.title || '',
      message: row.message || '',
      isRead: Boolean(row.is_read),
      createdAt: row.created_at || ''
    };
  }

  async function loadAdminNotifications() {
    try {
      requireUnlock();
      await ensureSupabaseSession();
      const { data, error } = await supabase.from('admin_notifications')
        .select('id,type,product_id,title,message,is_read,created_at')
        .order('created_at', { ascending: false });
      if (error) throw new Error(supabaseErrorMessage(error, 'admin_notifications'));
      adminNotifications = (data || []).map(mapAdminNotification);
      renderNotifications();
    } catch (error) {
      toast(error?.message || 'تعذر تحميل الإشعارات.', 'error');
    }
  }

  function subscribeAdminNotifications() {
    if (adminNotificationChannel) return;
    adminNotificationChannel = supabase.channel('admin_notifications_realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'admin_notifications'
      }, payload => {
        if (payload.eventType === 'DELETE') {
          adminNotifications = adminNotifications.filter(item => item.id !== String(payload.old.id));
        } else {
          const notification = mapAdminNotification(payload.new);
          const index = adminNotifications.findIndex(item => item.id === notification.id);
          if (index === -1) adminNotifications.unshift(notification);
          else adminNotifications[index] = notification;
          adminNotifications.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        }
        renderNotifications();
      })
      .subscribe();
  }

  async function markAllNotificationsRead() {
    try {
      requireUnlock();
      await ensureSupabaseSession();
      const { error } = await supabase.from('admin_notifications')
        .update({ is_read: true })
        .eq('is_read', false);
      if (error) throw new Error(supabaseErrorMessage(error, 'admin_notifications'));
      adminNotifications.forEach(notification => {
        notification.isRead = true;
      });
      renderNotifications();
      showToast('تم تعليم جميع الإشعارات كمقروءة.');
    } catch (error) {
      toast(error?.message || 'تعذر تحديث الإشعارات.', 'error');
    }
  }

  function renderAll() {
    renderKpis();
    renderCategories();
    renderProducts();
    renderOrderFilters();
    renderOrders();
    renderNotifications();
  }

  function renderInventory() {
    renderKpis();
    renderCategories();
    renderProducts();
  }

  function loadDesignDraft() {
    try {
      const design = JSON.parse(localStorage.getItem(DESIGN_KEY) || '{}');
      return {
        name: design.name || 'ريال البركة',
        description: design.description || '',
        color: design.color || '#123f2b',
        logo: design.logo && typeof design.logo === 'object'
          ? design.logo
          : { url: design.logo || '', path: '', dataUrl: '' },
        banners: Array.isArray(design.banners) ? design.banners : [],
        video: design.video && typeof design.video === 'object'
          ? design.video
          : { url: design.video || '', path: '', dataUrl: '' }
      };
    } catch {
      return {
        name: 'ريال البركة',
        description: '',
        color: '#123f2b',
        logo: { url: '', path: '', dataUrl: '' },
        banners: [],
        video: { url: '', path: '', dataUrl: '' }
      };
    }
  }

  function mediaSource(media) {
    if (media?.url || media?.dataUrl || media?.previewUrl) {
      return media.url || media.dataUrl || media.previewUrl;
    }
    if (!media?.path) return '';
    return supabase.storage.from('product-images').getPublicUrl(media.path).data.publicUrl || '';
  }

  function updateLogoPreview(source) {
    const preview = document.getElementById('designLogoPreview');
    const headerLogo = document.getElementById('headerStoreLogo');
    const cardLogo = document.getElementById('designPreviewLogo');
    const html = source
      ? `<img src="${esc(source)}" alt="" />`
      : '<i class="fa-solid fa-store"></i>';
    preview.innerHTML = html;
    cardLogo.innerHTML = html;
    headerLogo.innerHTML = html;
    document.getElementById('removeLogoBtn').classList.toggle('hidden', !source);
  }

  function renderBannerList() {
    const list = document.getElementById('bannerList');
    list.innerHTML = designDraft.banners.map((banner, index) => `
      <div class="banner-preview-item">
        ${mediaSource(banner)
          ? `<img src="${esc(mediaSource(banner))}" alt="" />`
          : '<div class="banner-placeholder"><i class="fa-solid fa-image"></i></div>'}
        <div>
          <strong>${esc(banner.text || 'بنر ترويجي')}</strong>
          <small>${banner.file ? 'جاهز للحفظ' : 'محفوظ'}</small>
        </div>
        <button type="button" class="danger-button" data-remove-banner="${index}">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
    `).join('');
    list.querySelectorAll('[data-remove-banner]').forEach(button =>
      button.addEventListener('click', () => {
        designDraft.banners.splice(Number(button.dataset.removeBanner), 1);
        renderBannerList();
      })
    );
  }

  function updateVideoPreview(source) {
    const video = document.getElementById('promoVideoPreview');
    const removeButton = document.getElementById('removeVideoBtn');
    if (source) {
      video.preload = 'metadata';
      video.playsInline = true;
      video.muted = true;
      video.src = source;
      video.classList.remove('hidden');
      removeButton.classList.remove('hidden');
    } else {
      video.removeAttribute('src');
      video.load();
      video.classList.add('hidden');
      removeButton.classList.add('hidden');
    }
  }

  function renderDesign() {
    document.getElementById('designStoreName').value = designDraft.name || 'ريال البركة';
    document.getElementById('designStoreDesc').value = designDraft.description || '';
    document.getElementById('designPrimaryColor').value = designDraft.color || '#123f2b';
    document.getElementById('designPreviewName').textContent = designDraft.name || 'ريال البركة';
    document.getElementById('designPreviewDesc').textContent = designDraft.description || '';
    const logoSource = mediaSource(designDraft.logo);
    updateLogoPreview(logoSource);
    document.getElementById('designPreviewLogo').style.background = designDraft.color || '#123f2b';
    renderBannerList();
    updateVideoPreview(mediaSource(designDraft.video));
  }

  async function compressImage(file) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return new Promise((resolve, reject) =>
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('تعذر ضغط الصورة.')), 'image/webp', 0.82)
    );
  }

  let enhancementRawUrl = '';

  function setImagePreviewFromFile(file, kind) {
    const url = URL.createObjectURL(file);
    if (kind === 'main') {
      document.getElementById('prodMainImagePreview').src = url;
    } else {
      document.getElementById('prodGalleryPreview').insertAdjacentHTML(
        'beforeend',
        `<img src="${esc(url)}" alt="" />`
      );
    }
  }

  function closeImageEnhancement() {
    if (enhancementRawUrl) {
      URL.revokeObjectURL(enhancementRawUrl);
      enhancementRawUrl = '';
    }
    enhancementQueue = [];
    document.getElementById('imageEnhancementModal').classList.add('hidden');
  }

  async function renderEnhancementCanvas() {
    if (!enhancementQueue.length) return;
    const current = enhancementQueue[0];
    const canvas = document.getElementById('imageEnhancementCanvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const bitmap = await createImageBitmap(current.file);
    const size = 900;
    const side = Math.min(bitmap.width, bitmap.height);
    const sx = Math.round((bitmap.width - side) / 2);
    const sy = Math.round((bitmap.height - side) / 2);
    canvas.width = size;
    canvas.height = size;
    ctx.clearRect(0, 0, size, size);
    const brightness = Number(document.getElementById('imageBrightness').value);
    const contrast = Number(document.getElementById('imageContrast').value);
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);
    ctx.filter = 'none';
    bitmap.close();

    if (document.getElementById('imageRemoveBackground').checked) {
      await applyOptionalBackgroundRemoval(canvas, ctx);
      applyBackgroundChoice(ctx, size);
    }

    const sharpness = Number(document.getElementById('imageSharpness').value);
    if (sharpness > 0) applySharpness(ctx, size, sharpness / 100);
  }

  function applyBackgroundChoice(ctx, size) {
    const choice = document.getElementById('imageBackgroundChoice').value;
    if (choice === 'studio') {
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);
      ctx.globalCompositeOperation = 'source-over';
    } else if (choice === 'dark') {
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = '#182027';
      ctx.fillRect(0, 0, size, size);
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  async function applyLocalBackgroundRemoval(canvas, ctx) {
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = image.data;
    const samples = [
      [0, 0], [canvas.width - 1, 0], [0, canvas.height - 1],
      [canvas.width - 1, canvas.height - 1]
    ];
    let r = 0;
    let g = 0;
    let b = 0;
    samples.forEach(([x, y]) => {
      const index = (y * canvas.width + x) * 4;
      r += data[index]; g += data[index + 1]; b += data[index + 2];
    });
    r /= 4; g /= 4; b /= 4;
    for (let index = 0; index < data.length; index += 4) {
      const distance = Math.abs(data[index] - r) + Math.abs(data[index + 1] - g) + Math.abs(data[index + 2] - b);
      if (distance < 48) data[index + 3] = 0;
      else if (distance < 75) data[index + 3] = Math.round(255 * (distance - 48) / 27);
    }
    ctx.putImageData(image, 0, 0);
  }

  async function applyOptionalBackgroundRemoval(canvas, ctx) {
    const endpoint = window.RYALI_REMOVE_BG_API;
    if (!endpoint) {
      await applyLocalBackgroundRemoval(canvas, ctx);
      document.getElementById('imageEnhancementStatus').textContent =
        'تمت إزالة الخلفية بمحرك محلي آمن (المزود الخارجي غير مضبوط).';
      return;
    }

    try {
      const sourceBlob = await new Promise((resolve, reject) =>
        canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('تعذر تجهيز الصورة.')), 'image/png')
      );
      const form = new FormData();
      form.append('image', sourceBlob, 'product.png');
      const headers = {};
      if (window.RYALI_REMOVE_BG_API_KEY) {
        headers.Authorization = `Bearer ${window.RYALI_REMOVE_BG_API_KEY}`;
      }
      const response = await fetch(endpoint, { method: 'POST', headers, body: form });
      if (!response.ok) throw new Error(`فشل مزود إزالة الخلفية (${response.status})`);
      const contentType = response.headers.get('content-type') || '';
      let resultBlob = null;
      if (contentType.includes('image/')) {
        resultBlob = await response.blob();
      } else {
        const result = await response.json();
        const source = result.image_url || result.url || result.data;
        if (!source) throw new Error('استجابة مزود إزالة الخلفية غير صالحة.');
        if (source.startsWith('data:image/')) {
          const dataResponse = await fetch(source);
          resultBlob = await dataResponse.blob();
        } else {
          const dataResponse = await fetch(source);
          if (!dataResponse.ok) throw new Error('تعذر تنزيل صورة مزود إزالة الخلفية.');
          resultBlob = await dataResponse.blob();
        }
      }
      const bitmap = await createImageBitmap(resultBlob);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      document.getElementById('imageEnhancementStatus').textContent = 'تمت إزالة الخلفية عبر المزود.';
    } catch (error) {
      console.error('تعذر إزالة الخلفية بالمزود؛ تم استخدام البديل المحلي.', error);
      await applyLocalBackgroundRemoval(canvas, ctx);
      document.getElementById('imageEnhancementStatus').textContent =
        'تعذر المزود؛ تم تطبيق إزالة خلفية محلية آمنة كبديل.';
    }
  }

  function applySharpness(ctx, size, amount) {
    if (amount <= 0) return;
    const image = ctx.getImageData(0, 0, size, size);
    const original = new Uint8ClampedArray(image.data);
    const data = image.data;
    const factor = amount * 0.75;
    for (let y = 1; y < size - 1; y++) {
      for (let x = 1; x < size - 1; x++) {
        const index = (y * size + x) * 4;
        for (let channel = 0; channel < 3; channel++) {
          const center = original[index + channel];
          const left = original[(y * size + x - 1) * 4 + channel];
          const right = original[(y * size + x + 1) * 4 + channel];
          const top = original[((y - 1) * size + x) * 4 + channel];
          const bottom = original[((y + 1) * size + x) * 4 + channel];
          data[index + channel] = Math.max(0, Math.min(255,
            center + (center * 5 - left - right - top - bottom) * factor / 5
          ));
        }
      }
    }
    ctx.putImageData(image, 0, 0);
  }

  function queueImageEnhancement(files, kind) {
    const validFiles = Array.from(files || []).filter(file => file?.type?.startsWith('image/'));
    if (!validFiles.length) {
      showToast('اختر ملف صورة صالحاً.', 'error');
      return;
    }
    enhancementQueue.push(...validFiles.map(file => ({ file, kind })));
    if (document.getElementById('imageEnhancementModal').classList.contains('hidden')) {
      processNextEnhancedImage();
    }
  }

  async function processNextEnhancedImage() {
    if (!enhancementQueue.length) {
      closeImageEnhancement();
      return;
    }
    enhancementKind = enhancementQueue[0].kind;
    const file = enhancementQueue[0].file;
    document.getElementById('imageBrightness').value = '100';
    document.getElementById('imageContrast').value = '100';
    document.getElementById('imageSharpness').value = '15';
    document.getElementById('imageRemoveBackground').checked = false;
    document.getElementById('imageBackgroundChoice').value = 'studio';
    document.getElementById('imageEnhancementStatus').textContent = '';
    if (enhancementRawUrl) URL.revokeObjectURL(enhancementRawUrl);
    enhancementRawUrl = URL.createObjectURL(file);
    document.getElementById('imageEnhancementModal').classList.remove('hidden');
    try {
      await renderEnhancementCanvas();
    } catch (error) {
      console.error('تعذر معاينة وتعديل الصورة.', error);
      showToast('تعذرت معاينة الصورة. يمكنك التخطي ورفعها أصلاً.', 'error');
    }
  }

  function finishEnhancedImage(file, skipped = false) {
    try {
      Object.defineProperty(file, 'ryaliOptimized', { value: !skipped, configurable: true });
    } catch (error) {
      console.error('تعذر تمييز حالة الصورة المحسّنة.', error);
    }
    if (enhancementKind === 'main') {
      mainProductFile = file;
      setImagePreviewFromFile(file, 'main');
    } else {
      galleryProductFiles.push(file);
      setImagePreviewFromFile(file, 'gallery');
    }
    enhancementQueue.shift();
    if (enhancementQueue.length) {
      processNextEnhancedImage();
    } else {
      closeImageEnhancement();
      showToast('تم اعتماد صورة المنتج.');
    }
  }

  async function applyEnhancedImage() {
    if (!enhancementQueue.length) return;
    try {
      const canvas = document.getElementById('imageEnhancementCanvas');
      const blob = await new Promise((resolve, reject) =>
        canvas.toBlob(value => value ? resolve(value) : reject(new Error('تعذر إنشاء الصورة النهائية.')), 'image/webp', 0.92)
      );
      const file = new File([blob], `product-${Date.now()}.webp`, { type: 'image/webp' });
      finishEnhancedImage(file);
    } catch (error) {
      console.error('تعذر اعتماد صورة المنتج المحسّنة.', error);
      showToast(error?.message || 'تعذر اعتماد الصورة المحسّنة.', 'error');
    }
  }

  function skipEnhancedImage() {
    if (!enhancementQueue.length) return;
    finishEnhancedImage(enhancementQueue[0].file, true);
  }

  async function resetEnhancedImage() {
    document.getElementById('imageBrightness').value = '100';
    document.getElementById('imageContrast').value = '100';
    document.getElementById('imageSharpness').value = '15';
    document.getElementById('imageRemoveBackground').checked = false;
    document.getElementById('imageBackgroundChoice').value = 'studio';
    document.getElementById('imageEnhancementStatus').textContent = '';
    try {
      if (!enhancementQueue.length) return;
      const canvas = document.getElementById('imageEnhancementCanvas');
      const ctx = canvas.getContext('2d');
      const bitmap = await createImageBitmap(enhancementQueue[0].file);
      const size = 900;
      const side = Math.min(bitmap.width, bitmap.height);
      const sx = Math.round((bitmap.width - side) / 2);
      const sy = Math.round((bitmap.height - side) / 2);
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);
      bitmap.close();
    } catch (error) {
      console.error('تعذر إرجاع الصورة إلى الأصل.', error);
      showToast('تعذر إرجاع الصورة إلى الأصل.', 'error');
    }
  }

  async function uploadImage(file, prefix) {
    const blob = await compressImage(file);
    const path = `${prefix}/${Date.now()}-${crypto.randomUUID()}.webp`;
    const { error } = await supabase.storage.from('product-images').upload(path, blob, {
      contentType: 'image/webp',
      upsert: false
    });
    if (error) throw error;
    const url = supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
    return { url, path };
  }

  async function uploadProductFinalImage(file, prefix) {
    const extension = file.type === 'image/png'
      ? 'png'
      : file.type === 'image/jpeg'
        ? 'jpg'
        : file.type === 'image/webp'
          ? 'webp'
          : 'img';
    const path = `${prefix}/${Date.now()}-${crypto.randomUUID()}.${extension}`;
    const { error } = await supabase.storage.from('product-images').upload(path, file, {
      contentType: file.type || 'application/octet-stream',
      upsert: false
    });
    if (error) throw error;
    const url = supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
    return { url, path };
  }

  async function uploadVideo(file) {
    const path = `design/video/promo-${Date.now()}-${crypto.randomUUID()}.mp4`;
    const { error } = await supabase.storage.from('product-images').upload(path, file, {
      contentType: file.type || 'video/mp4',
      upsert: false
    });
    if (error) throw error;
    const url = supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
    return { url, path };
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('تعذر قراءة الملف للمعاينة المحلية.'));
      reader.readAsDataURL(file);
    });
  }

  async function tryUploadDesignFile(file, kind) {
    try {
      await ensureSupabaseSession();
      return kind === 'video'
        ? await uploadVideo(file)
        : await uploadImage(file, kind === 'banner' ? 'design/banners' : 'design/logo');
    } catch (error) {
      showToast(`تعذر رفع الملف إلى Supabase (${error?.message || 'خطأ غير معروف'}). سيتم استخدام نسخة معاينة محلية.`, 'error');
      return null;
    }
  }

  function serializeDesign() {
    const cleanMedia = media => ({
      url: media?.url || '',
      path: media?.path || '',
      dataUrl: media?.dataUrl || ''
    });
    return {
      name: designDraft.name,
      description: designDraft.description,
      color: designDraft.color,
      logo: cleanMedia(designDraft.logo),
      banners: designDraft.banners.map(banner => ({
        text: banner.text || '',
        ...cleanMedia(banner)
      })),
      video: cleanMedia(designDraft.video)
    };
  }

  async function saveDesign() {
    try {
      requireUnlock();
      designDraft.name = document.getElementById('designStoreName').value.trim() || 'ريال البركة';
      designDraft.description = document.getElementById('designStoreDesc').value.trim();
      designDraft.color = document.getElementById('designPrimaryColor').value;

      if (pendingLogoFile) {
        const uploaded = await tryUploadDesignFile(pendingLogoFile, 'logo');
        if (uploaded) {
          designDraft.logo = { url: uploaded.url, path: uploaded.path, dataUrl: '' };
        } else {
          designDraft.logo = {
            url: '',
            path: '',
            dataUrl: await fileToDataUrl(pendingLogoFile)
          };
        }
        pendingLogoFile = null;
      }

      for (const banner of designDraft.banners) {
        if (!banner.file) continue;
        const uploaded = await tryUploadDesignFile(banner.file, 'banner');
        if (uploaded) {
          banner.url = uploaded.url;
          banner.path = uploaded.path;
          banner.dataUrl = '';
        } else {
          banner.url = '';
          banner.path = '';
          banner.dataUrl = await fileToDataUrl(banner.file);
        }
        delete banner.file;
        delete banner.previewUrl;
      }

      if (pendingVideoFile) {
        const maxLocalBytes = 25 * 1024 * 1024;
        const uploaded = await tryUploadDesignFile(pendingVideoFile, 'video');
        if (uploaded) {
          designDraft.video = { url: uploaded.url, path: uploaded.path, dataUrl: '' };
        } else if (pendingVideoFile.size <= maxLocalBytes) {
          designDraft.video = {
            url: '',
            path: '',
            dataUrl: await fileToDataUrl(pendingVideoFile)
          };
          showToast('تم حفظ معاينة الفيديو محلياً. يفضّل رفع الفيديو إلى Supabase لتجنب امتلاء التخزين المحلي.', 'error');
        } else {
          designDraft.video = { url: '', path: '', dataUrl: '' };
          showToast('حجم الفيديو كبير جداً للتخزين المحلي. لم يتم حفظه؛ ارفع الفيديو إلى Supabase أو اختر ملفاً أصغر.', 'error');
        }
        pendingVideoFile = null;
      }

      localStorage.setItem(DESIGN_KEY, JSON.stringify(serializeDesign()));
      renderDesign();
      showToast('تم حفظ هوية واجهة المتجر.');
    } catch (error) {
      showToast(error?.message || 'تعذر حفظ إعدادات المتجر.', 'error');
    }
  }

  async function saveCategory(event) {
    event.preventDefault();
    try {
      requireUnlock();
      await ensureSupabaseSession();
      const id = document.getElementById('catId').value;
      const existingCategory = id ? categories.find(category => category.id === id) : null;
      const name = document.getElementById('catNameInput').value.trim();
      if (!name) throw new Error('اسم القسم مطلوب.');
      const file = document.getElementById('catImageFile').files?.[0];
      let imageUrl = existingCategory?.image || '';
      if (file) {
        const uploaded = await uploadImage(file, 'categories');
        imageUrl = uploaded.url;
      }
      const payload = {
        name,
        image_url: imageUrl || null,
        active: existingCategory?.active ?? true
      };
      const result = id
        ? await supabase.from('categories').update(payload).eq('id', id).select('*').single()
        : await supabase.from('categories').insert(payload).select('*').single();
      if (result.error) {
        console.error('Supabase categories error:', {
          code: result.error?.code,
          message: result.error?.message,
          details: result.error?.details,
          hint: result.error?.hint
        });
        throw new Error(supabaseErrorMessage(result.error, 'categories'));
      }
      const mapped = mapCategory(result.data);
      if (id) {
        const index = categories.findIndex(category => category.id === id);
        categories[index] = mapped;
      } else {
        categories.push(mapped);
      }
      renderInventory();
      closeModal('categoryModal');
      document.getElementById('categoryForm').reset();
      showToast(id ? 'تم تحديث القسم.' : 'تمت إضافة القسم.');
    } catch (error) {
      toast(error?.message || 'تعذر حفظ القسم.', 'error');
    }
  }

  function openEditCategory(id) {
    const category = categories.find(item => item.id === id);
    if (!category) return;
    document.getElementById('categoryModalTitle').textContent = 'تعديل القسم';
    document.getElementById('catId').value = category.id;
    document.getElementById('catNameInput').value = category.name;
    document.getElementById('catImageFile').value = '';
    document.getElementById('catImagePreview').src = category.image;
    openModal('categoryModal');
  }

  async function deleteCategory(id) {
    const category = categories.find(item => item.id === id);
    if (!category) return;
    const confirmed = await showConfirmModal({
      title: 'هل أنت متأكد من الحذف؟',
      message: 'سيتم حذف القسم نهائياً.',
      detail: category.name,
      detailDir: 'rtl',
      confirmText: 'تأكيد الحذف',
      cancelText: 'إلغاء',
      variant: 'danger',
      onConfirm: () => performDeleteCategory(id)
    });
    return confirmed;
  }

  async function performDeleteCategory(id) {
    try {
      requireUnlock();
      await ensureSupabaseSession();
      if (products.some(product => product.categoryId === id)) {
        toast('لا يمكن حذف القسم لأنه يحتوي على منتجات مرتبطة. احذف المنتجات المرتبطة أولاً.', 'error');
        return false;
      }
      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) {
        logDeleteError(error, 'categories');
        if (error.code === '23503' || /foreign key|violates foreign key/i.test(error.message || '')) {
          toast('لا يمكن حذف القسم بسبب قيد قاعدة البيانات 23503: القسم مرتبط بمنتجات أو سجل آخر.', 'error');
        } else {
          toast(deleteErrorMessage(error, 'categories'), 'error');
        }
        return false;
      }
      categories = categories.filter(category => category.id !== id);
      renderCategories();
      showToast('تم حذف القسم.');
    } catch (error) {
      toast(error?.message || 'تعذر حذف القسم.', 'error');
      return false;
    }
  }

  function openEditProduct(id) {
    const product = products.find(item => item.id === id);
    if (!product) return;
    existingGallery = product.images.slice();
    mainProductFile = null;
    galleryProductFiles = [];
    enhancementQueue = [];
    document.getElementById('productModalTitle').textContent = 'تعديل المنتج';
    document.getElementById('prodId').value = product.id;
    document.getElementById('prodName').value = product.name;
    document.getElementById('prodSku').value = product.sku;
    document.getElementById('prodCategory').value = product.categoryId;
    document.getElementById('prodPrice').value = product.price;
    document.getElementById('prodItemPrice').value = product.itemPrice;
    document.getElementById('prodStock').value = product.stock;
    document.getElementById('prodDiscountPercent').value = product.discountPercent;
    document.getElementById('prodUnit').value = product.unit;
    document.getElementById('prodAvailable').value = String(product.available);
    document.getElementById('prodDescription').value = product.description;
    document.getElementById('prodPrepPolicy').value = product.prepPolicy;
    document.getElementById('prodMainImagePreview').src = product.image;
    document.getElementById('prodGalleryPreview').innerHTML =
      product.images.map(url => `<img src="${esc(url)}" alt="" />`).join('');
    openModal('productModal');
  }

  async function saveProduct(event) {
    event.preventDefault();
    try {
      requireUnlock();
      await ensureSupabaseSession();
      const id = document.getElementById('prodId').value;
      const existingProduct = id ? products.find(product => product.id === id) : null;
      let mainImage = existingProduct?.image || '';
      if (mainProductFile) {
        const uploaded = await uploadProductFinalImage(mainProductFile, 'products/main');
        mainImage = uploaded.url;
      }
      const galleryUrls = existingGallery.slice();
      if (galleryProductFiles.length) {
        const uploadedGallery = await Promise.all(
          galleryProductFiles.map(file => uploadProductFinalImage(file, 'products/gallery'))
        );
        galleryUrls.push(...uploadedGallery.map(uploaded => uploaded.url));
      }

      const categoryId = document.getElementById('prodCategory').value.trim();
      const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      const safeCategoryId = uuidPattern.test(categoryId) ? categoryId : null;
      const normalizeDigits = value => value
        .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
        .replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
        .replace(/[\u066B\u066C]/g, '.');
      const priceValue = normalizeDigits(document.getElementById('prodPrice').value.trim());
      const stockValue = normalizeDigits(document.getElementById('prodStock').value.trim());
      const discountValue = normalizeDigits(document.getElementById('prodDiscountPercent').value.trim());
      const parsedPrice = priceValue === '' ? null : Number(priceValue);
      const parsedStock = stockValue === '' ? null : Number(stockValue);
      const parsedDiscount = discountValue === '' ? 0 : Number(discountValue);
      const safePrice = Number.isFinite(parsedPrice) ? parsedPrice : null;
      const safeStock = Number.isInteger(parsedStock) ? parsedStock : null;
      const safeDiscount = Number.isFinite(parsedDiscount)
        ? Math.min(100, Math.max(0, parsedDiscount))
        : 0;

      const payload = {
        name: document.getElementById('prodName').value.trim(),
        sku: null,
        category_id: safeCategoryId,
        description: document.getElementById('prodDescription').value.trim() || '',
        price: safePrice,
        discount_percent: safeDiscount,
        unit: 'حبة',
        image_url: mainImage || null,
        image_urls: galleryUrls,
        is_available: document.getElementById('prodAvailable').value === 'true',
        stock: safeStock
      };

      console.log('Supabase products payload:', payload);
      const result = id
        ? await supabase.from('products').update(payload).eq('id', id).select('*').single()
        : await supabase.from('products').insert(payload).select('*').single();
      if (result.error) {
        console.error('Supabase products error:', {
          code: result.error?.code,
          message: result.error?.message,
          details: result.error?.details
        });
        throw new Error(supabaseErrorMessage(result.error, 'products'));
      }
      const mapped = mapProduct(result.data);
      if (id) {
        const index = products.findIndex(product => product.id === id);
        products[index] = mapped;
      } else {
        products.unshift(mapped);
      }
      closeModal('productModal');
      document.getElementById('productForm').reset();
      existingGallery = [];
      renderInventory();
      showToast(id ? 'تم تحديث المنتج.' : 'تمت إضافة المنتج.');
    } catch (error) {
      toast(error?.message || 'تعذر حفظ المنتج.', 'error');
    }
  }

  async function toggleProduct(id) {
    try {
      requireUnlock();
      await ensureSupabaseSession();
      const product = products.find(item => item.id === id);
      if (!product) return;
      const available = !product.available;
      const { error } = await supabase.from('products').update({ is_available: available }).eq('id', id);
      if (error) throw new Error(supabaseErrorMessage(error, 'products'));
      product.available = available;
      renderProducts();
      showToast(available ? 'تم إظهار المنتج.' : 'تم إخفاء المنتج.');
    } catch (error) {
      toast(error?.message || 'تعذر تحديث حالة المنتج.', 'error');
    }
  }

  async function deleteProduct(id) {
    const product = products.find(item => item.id === id);
    if (!product) return;
    const confirmed = await showConfirmModal({
      title: 'هل أنت متأكد من الحذف؟',
      message: 'سيتم حذف المنتج نهائياً.',
      detail: product.name,
      detailDir: 'rtl',
      confirmText: 'تأكيد الحذف',
      cancelText: 'إلغاء',
      variant: 'danger',
      onConfirm: () => performDeleteProduct(id)
    });
    return confirmed;
  }

  async function performDeleteProduct(id) {
    try {
      requireUnlock();
      await ensureSupabaseSession();
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) {
        logDeleteError(error, 'products');
        toast(deleteErrorMessage(error, 'products'), 'error');
        return false;
      }
      products = products.filter(product => product.id !== id);
      renderInventory();
      showToast('تم حذف المنتج.');
    } catch (error) {
      toast(error?.message || 'تعذر حذف المنتج.', 'error');
      return false;
    }
  }

  async function updateOrderStatus(id, status) {
    try {
      requireUnlock();
      await ensureSupabaseSession();
      if (!STATUS_META[status]) return;
      const order = orders.find(item => item.id === id);
      if (!order) return;
      const publicOrderId = await resolvePublicOrderId(order);
      if (status === 'cancelled' && order.stockDeducted) {
        const restoreOrderId = publicOrderId || id;
        if (!publicOrderId) {
          console.error('لم يُعثر على سجل public.orders مطابق؛ سيتم تمرير prep_orders.id إلى restore_stock_for_order.', {
            prepOrderId: id
          });
        }
        let restoreResult;
        try {
          restoreResult = await supabase.rpc('restore_stock_for_order', {
            order_id: restoreOrderId
          });
        } catch (error) {
          console.error('فشل استدعاء restore_stock_for_order.', {
            order_id: restoreOrderId,
            error
          });
          throw error;
        }
        const restoreError = restoreResult?.error;
        if (restoreError) {
          console.error('فشل restore_stock_for_order.', {
            order_id: restoreOrderId,
            error: restoreError
          });
          throw new Error(supabaseErrorMessage(restoreError, 'restore_stock_for_order'));
        }
        order.stockDeducted = false;
      }
      const { error } = await supabase.from('prep_orders').update({ status }).eq('id', id);
      if (error) throw new Error(supabaseErrorMessage(error, 'prep_orders'));
      if (publicOrderId) await syncPublicOrderStatus(publicOrderId, status);
      order.status = status;
      renderOrderDetail(id);
      renderOrders();
      renderKpis();
      renderNotifications();
      showToast(status === 'cancelled' ? 'تم إلغاء الطلب.' : 'تم تحديث حالة الطلب.');
      return true;
    } catch (error) {
      toast(error?.message || 'تعذر تحديث الطلب.', 'error');
      return false;
    }
  }

  async function cancelOrder(id) {
    const order = orders.find(item => item.id === id);
    if (!order || order.status === 'cancelled') return;
    await showConfirmModal({
      title: 'إلغاء الطلب',
      message: 'هل تريد إلغاء هذا الطلب؟',
      detail: `#${shortOrderNumber(order.number)}`,
      confirmText: 'إلغاء الطلب',
      cancelText: 'تراجع',
      variant: 'warning',
      onConfirm: () => updateOrderStatus(id, 'cancelled')
    });
  }

  async function deleteOrder(id) {
    const order = orders.find(item => item.id === id);
    if (!order || order.status !== 'cancelled') return;
    await showConfirmModal({
      title: 'حذف الطلب نهائياً',
      message: 'هل تريد حذف هذا الطلب نهائياً؟',
      detail: `#${shortOrderNumber(order.number)}`,
      confirmText: 'حذف نهائي',
      cancelText: 'تراجع',
      variant: 'danger',
      onConfirm: () => performDeleteOrder(id)
    });
  }

  async function performDeleteOrder(id) {
    try {
      requireUnlock();
      await ensureSupabaseSession();
      const order = orders.find(item => item.id === id);
      const publicOrderId = order ? await resolvePublicOrderId(order) : null;
      const { error } = await supabase.from('prep_orders').delete().eq('id', id);
      if (error) throw new Error(supabaseErrorMessage(error, 'prep_orders'));
      if (publicOrderId) await syncPublicOrderDeletion(publicOrderId);
      orders = orders.filter(item => item.id !== id);
      renderOrders();
      renderKpis();
      renderNotifications();
      showToast('تم حذف الطلب.');
      return true;
    } catch (error) {
      toast(error?.message || 'تعذر حذف الطلب.', 'error');
      return false;
    }
  }

  function bindEvents() {
    document.getElementById('adminAuthForm').addEventListener('submit', event => {
      event.preventDefault();
      const code = document.getElementById('adminAuthCode').value;
      if (code !== ACCESS_CODE) {
        document.getElementById('adminAuthError').textContent = 'رمز الدخول غير صحيح.';
        return;
      }
      try {
        unlock();
        document.getElementById('adminAuthCode').value = '';
        document.getElementById('adminAuthError').textContent = '';
        showApp();
        if (!dataLoaded) loadData();
        navigate('home', { replace: true });
      } catch (error) {
        document.getElementById('adminAuthError').textContent = error?.message || 'تعذر حفظ الجلسة.';
      }
    });

    document.getElementById('adminAuthForm').addEventListener('submit', () => {
      if (isUnlocked()) loadAdminPromoMedia();
    });

    document.getElementById('profileLoginBtn').addEventListener('click', showAuth);
    document.getElementById('profileLogoutBtn').addEventListener('click', () => {
      lock();
      showAuth();
    });
    document.getElementById('languageToggle').addEventListener('click', () =>
      setLanguage(language === 'ar' ? 'en' : 'ar')
    );
    document.getElementById('themeToggle').addEventListener('click', () =>
      setTheme(theme === 'dark' ? 'light' : 'dark')
    );

    document.querySelectorAll('[data-nav]').forEach(button =>
      button.addEventListener('click', () => navigate(button.dataset.nav))
    );
    document.querySelectorAll('[data-route]').forEach(button =>
      button.addEventListener('click', () => navigate(button.dataset.route))
    );
    document.getElementById('orderDetailBackBtn').addEventListener('click', () => {
      if (history.state?.route === 'order-detail') {
        history.back();
      } else {
        navigate('orders');
      }
    });

    document.getElementById('notificationBtn').addEventListener('click', () =>
      document.getElementById('notificationDropdown').classList.toggle('hidden')
    );
    document.getElementById('markNotificationsReadBtn').addEventListener('click', markAllNotificationsRead);

    document.getElementById('openAddCategoryBtn').addEventListener('click', () => {
      document.getElementById('categoryForm').reset();
      document.getElementById('catId').value = '';
      document.getElementById('categoryModalTitle').textContent = 'إضافة قسم';
      document.getElementById('catImagePreview').src = '';
      openModal('categoryModal');
    });
    document.getElementById('openAddProductBtn').addEventListener('click', () => {
      existingGallery = [];
      mainProductFile = null;
      galleryProductFiles = [];
      enhancementQueue = [];
      document.getElementById('productForm').reset();
      document.getElementById('prodId').value = '';
      document.getElementById('productModalTitle').textContent = 'إدراج منتج';
      document.getElementById('prodMainImagePreview').src = '';
      document.getElementById('prodGalleryPreview').innerHTML = '';
      openModal('productModal');
    });

    document.querySelectorAll('[data-close]').forEach(button =>
      button.addEventListener('click', () => closeModal(button.dataset.close))
    );
    document.getElementById('categoryForm').addEventListener('submit', saveCategory);
    document.getElementById('productForm').addEventListener('submit', saveProduct);
    document.getElementById('productSearchInput').addEventListener('input', renderProducts);
    document.getElementById('orderSearchInput').addEventListener('input', renderOrders);

    document.getElementById('catImageFile').addEventListener('change', event => {
      const file = event.target.files?.[0];
      if (file) document.getElementById('catImagePreview').src = URL.createObjectURL(file);
    });
    document.getElementById('openMainCamera').addEventListener('click', () =>
      document.getElementById('prodMainCameraFile').click()
    );
    document.getElementById('importMainImage').addEventListener('click', () =>
      document.getElementById('prodMainImageFile').click()
    );
    document.getElementById('openGalleryCamera').addEventListener('click', () =>
      document.getElementById('prodGalleryCameraFile').click()
    );
    document.getElementById('importGalleryImages').addEventListener('click', () =>
      document.getElementById('prodGalleryFiles').click()
    );
    document.getElementById('prodMainCameraFile').addEventListener('change', event => {
      const file = event.target.files?.[0];
      if (file) queueImageEnhancement([file], 'main');
      event.target.value = '';
    });
    document.getElementById('prodMainImageFile').addEventListener('change', event => {
      const file = event.target.files?.[0];
      if (file) queueImageEnhancement([file], 'main');
      event.target.value = '';
    });
    document.getElementById('prodGalleryCameraFile').addEventListener('change', event => {
      const files = Array.from(event.target.files || []);
      if (files.length) queueImageEnhancement(files, 'gallery');
      event.target.value = '';
    });
    document.getElementById('prodGalleryFiles').addEventListener('change', event => {
      const files = Array.from(event.target.files || []);
      if (files.length) queueImageEnhancement(files, 'gallery');
      event.target.value = '';
    });
    ['imageBrightness', 'imageContrast', 'imageSharpness'].forEach(id =>
      document.getElementById(id).addEventListener('input', () => {
        renderEnhancementCanvas();
      })
    );
    document.getElementById('imageRemoveBackground').addEventListener('change', renderEnhancementCanvas);
    document.getElementById('imageBackgroundChoice').addEventListener('change', renderEnhancementCanvas);
    document.getElementById('applyImageEnhancement').addEventListener('click', applyEnhancedImage);
    document.getElementById('skipImageEnhancement').addEventListener('click', skipEnhancedImage);
    document.getElementById('resetImageEnhancement').addEventListener('click', resetEnhancedImage);
    document.getElementById('closeImageEnhancement').addEventListener('click', closeImageEnhancement);

    document.getElementById('saveDesignBtn').addEventListener('click', saveDesign);

    document.getElementById('designLogoFile').addEventListener('change', event => {
      pendingLogoFile = event.target.files?.[0] || null;
      if (pendingLogoFile) {
        updateLogoPreview(URL.createObjectURL(pendingLogoFile));
      }
    });

    document.getElementById('removeLogoBtn').addEventListener('click', () => {
      pendingLogoFile = null;
      designDraft.logo = { url: '', path: '', dataUrl: '' };
      document.getElementById('designLogoFile').value = '';
      updateLogoPreview('');
    });

    document.getElementById('bannerImageFile').addEventListener('change', event => {
      pendingBannerFile = event.target.files?.[0] || null;
    });

    document.getElementById('addBannerBtn').addEventListener('click', () => {
      if (!pendingBannerFile) {
        showToast('اختر صورة البنر أولاً.', 'error');
        return;
      }
      designDraft.banners.push({
        text: document.getElementById('bannerTextInput').value.trim(),
        file: pendingBannerFile,
        previewUrl: URL.createObjectURL(pendingBannerFile),
        url: '',
        path: '',
        dataUrl: ''
      });
      pendingBannerFile = null;
      document.getElementById('bannerImageFile').value = '';
      document.getElementById('bannerTextInput').value = '';
      renderBannerList();
      showToast('تمت إضافة البنر إلى المعاينة. اضغط حفظ للتثبيت.');
    });

    document.getElementById('promoVideoFile').addEventListener('change', event => {
      pendingVideoFile = event.target.files?.[0] || null;
      if (!pendingVideoFile) return;
      updateVideoPreview(URL.createObjectURL(pendingVideoFile));
      if (pendingVideoFile.size > 25 * 1024 * 1024) {
        showToast('الفيديو أكبر من 25 ميجابايت. سيُرفع إلى Supabase إن كان متاحاً، وإلا لن يُحفظ محلياً لتجنب امتلاء التخزين.', 'error');
      }
    });

    document.getElementById('promoVideoPreview').addEventListener('error', () => {
      showToast('تعذر تحميل الفيديو الترويجي. تحقق من رابط الملف أو ارفعه مجدداً.', 'error');
    });

    document.getElementById('uploadPromoBannerBtn').addEventListener('click', async () => {
      try {
        requireUnlock();
        const file = pendingBannerFile || document.getElementById('bannerImageFile').files?.[0];
        const title = document.getElementById('bannerTextInput').value.trim();
        await uploadAndSavePromoMedia(file, 'image', title, 'home', adminPromoMediaRows.length);
        pendingBannerFile = null;
        document.getElementById('bannerImageFile').value = '';
        document.getElementById('bannerTextInput').value = '';
        await loadAdminPromoMedia();
      } catch (error) {
        showToast(error?.message || 'تعذر رفع البنر.', 'error');
      }
    });

    document.getElementById('uploadPromoVideoBtn').addEventListener('click', async () => {
      try {
        requireUnlock();
        const file = pendingVideoFile || document.getElementById('promoVideoFile').files?.[0];
        await uploadAndSavePromoMedia(file, 'video', 'الفيديو الترويجي', 'home', adminPromoMediaRows.length);
        pendingVideoFile = null;
        document.getElementById('promoVideoFile').value = '';
        await loadAdminPromoMedia();
      } catch (error) {
        showToast(error?.message || 'تعذر رفع الفيديو.', 'error');
      }
    });

    document.getElementById('removeVideoBtn').addEventListener('click', () => {
      pendingVideoFile = null;
      designDraft.video = { url: '', path: '', dataUrl: '' };
      document.getElementById('promoVideoFile').value = '';
      updateVideoPreview('');
      try {
        localStorage.setItem(DESIGN_KEY, JSON.stringify(serializeDesign()));
        showToast('تمت إزالة الفيديو الترويجي.');
      } catch (error) {
        showToast(error?.message || 'تعذر تحديث الفيديو المحفوظ.', 'error');
      }
    });
  }

  initializeHistory();
  bindEvents();
  initializeCustomDropdowns();
  window.keepHomePromoPanelsHidden = function () {
    document.querySelectorAll('#screen-home .home-promo-panel, #screen-home .home-video-panel')
      .forEach(panel => panel.classList.add('hidden'));
  };
  window.keepHomePromoPanelsHidden();
  if (isUnlocked()) loadAdminPromoMedia();
  setLanguage(language);
  setTheme(theme);
  showAuth();
  if (isUnlocked()) {
    showApp();
    loadData();
    renderRoute('home');
  }
})();
