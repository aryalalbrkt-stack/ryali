(function () {
  'use strict';

  const config = window.RYALI_CONFIG;
  if (!config?.supabaseUrl || !config?.supabaseKey || !window.supabase?.createClient) {
    throw new Error('تعذر تهيئة Supabase. تحقق من config.js.');
  }

  const supabase = window.supabase.createClient(config.supabaseUrl, config.supabaseKey);
  const cart = new Map();
  let products = [];

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function loadStoreStyles() {
    if (document.querySelector('link[href="store.css"]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'store.css';
    document.head.appendChild(link);
  }

  function ensureStoreLayout() {
    const main = document.querySelector('main');
    if (!main || document.getElementById('storeCatalog')) return;
    const section = document.createElement('section');
    section.id = 'storeCatalog';
    section.className = 'store-catalog';
    section.innerHTML = `
      <div class="store-catalog-head">
        <div>
          <span class="store-eyebrow">ريال البركة</span>
          <h2>المنتجات المتاحة</h2>
        </div>
        <span id="storeCartCount" class="store-cart-count">0 منتجات</span>
      </div>
      <div class="store-layout">
        <div id="storeProductsGrid" class="store-products-grid"></div>
        <aside class="store-cart">
          <h2>سلة الطلب</h2>
          <div id="storeCartItems" class="store-cart-items"></div>
          <div class="store-cart-total"><span>الإجمالي</span><strong id="storeCartTotal">0.00 ر.س</strong></div>
          <form id="storeOrderForm" class="store-order-form">
            <label><span>اسم العميل</span><input id="storeCustomerName" required autocomplete="name" /></label>
            <label><span>رقم الجوال</span><input id="storePhone" required dir="ltr" autocomplete="tel" /></label>
            <button type="submit" id="storeSubmitOrder" class="store-submit">إرسال الطلب</button>
            <p id="storeOrderStatus" role="status"></p>
          </form>
        </aside>
      </div>
    `;
    main.appendChild(section);
  }

  function finalPrice(product) {
    const discount = Math.min(100, Math.max(0, Number(product.discountPercent) || 0));
    return Number(product.price) * (1 - discount / 100);
  }

  function isPurchasable(product) {
    return product.isAvailable !== false && product.stock > 0;
  }

  function renderProducts() {
    const grid = document.getElementById('storeProductsGrid');
    if (!grid) return;
    grid.innerHTML = products.map(product => {
      const purchasable = isPurchasable(product);
      const price = finalPrice(product);
      const discount = Number(product.discountPercent) || 0;
      return `
        <article class="store-product-card ${purchasable ? '' : 'sold-out'}">
          ${product.image
            ? `<img src="${esc(product.image)}" alt="${esc(product.name)}" />`
            : '<div class="store-product-placeholder"><i class="fa-solid fa-box"></i></div>'}
          <div class="store-product-body">
            <div class="store-product-title">
              <h3>${esc(product.name)}</h3>
              ${discount > 0 ? `<span class="store-discount-badge">خصم ${discount}%</span>` : ''}
            </div>
            ${product.description ? `<p>${esc(product.description)}</p>` : ''}
            <div class="store-price">
              <strong>${price.toFixed(2)} ر.س</strong>
              ${discount > 0 ? `<del>${Number(product.price).toFixed(2)} ر.س</del>` : ''}
            </div>
            <div class="store-stock">
              ${purchasable
                ? `<span>متوفر: ${product.stock}</span>`
                : '<span class="store-sold-out-badge">نفدت الكمية</span>'}
            </div>
            <button type="button" class="store-add-button" data-store-add="${esc(product.id)}"
              ${purchasable ? '' : 'disabled'}>
              ${purchasable ? 'إضافة للسلة' : 'نفدت الكمية'}
            </button>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-store-add]').forEach(button =>
      button.addEventListener('click', () => addToCart(button.dataset.storeAdd))
    );
  }

  function cartCount() {
    return [...cart.values()].reduce((sum, quantity) => sum + quantity, 0);
  }

  function cartTotal() {
    return [...cart.entries()].reduce((sum, [id, quantity]) => {
      const product = products.find(item => item.id === id);
      return product ? sum + finalPrice(product) * quantity : sum;
    }, 0);
  }

  function renderCart() {
    const items = document.getElementById('storeCartItems');
    if (!items) return;
    document.getElementById('storeCartCount').textContent = `${cartCount()} منتجات`;
    document.getElementById('storeCartTotal').textContent = `${cartTotal().toFixed(2)} ر.س`;
    items.innerHTML = cart.size
      ? [...cart.entries()].map(([id, quantity]) => {
        const product = products.find(item => item.id === id);
        if (!product) return '';
        const max = Math.max(0, product.stock);
        return `
          <div class="store-cart-item">
            <div><strong>${esc(product.name)}</strong><small>${(finalPrice(product) * quantity).toFixed(2)} ر.س</small></div>
            <div class="store-cart-controls">
              <button type="button" data-store-minus="${esc(id)}" aria-label="تقليل الكمية">−</button>
              <span>${quantity}</span>
              <button type="button" data-store-plus="${esc(id)}" aria-label="زيادة الكمية" ${quantity >= max ? 'disabled' : ''}>+</button>
            </div>
          </div>
        `;
      }).join('')
      : '<p class="store-cart-empty">السلة فارغة.</p>';

    items.querySelectorAll('[data-store-minus]').forEach(button =>
      button.addEventListener('click', () => changeCartQuantity(button.dataset.storeMinus, -1))
    );
    items.querySelectorAll('[data-store-plus]').forEach(button =>
      button.addEventListener('click', () => changeCartQuantity(button.dataset.storePlus, 1))
    );
  }

  function addToCart(id) {
    const product = products.find(item => item.id === id);
    if (!product || !isPurchasable(product)) return;
    const quantity = Math.min(product.stock, (cart.get(id) || 0) + 1);
    cart.set(id, quantity);
    renderCart();
  }

  function changeCartQuantity(id, delta) {
    const product = products.find(item => item.id === id);
    if (!product) return;
    const next = Math.min(product.stock, Math.max(0, (cart.get(id) || 0) + delta));
    if (next === 0) cart.delete(id);
    else cart.set(id, next);
    renderCart();
  }

  async function submitOrder(event) {
    event.preventDefault();
    if (!cart.size) {
      document.getElementById('storeOrderStatus').textContent = 'أضف منتجاً إلى السلة أولاً.';
      return;
    }
    const submitButton = document.getElementById('storeSubmitOrder');
    const status = document.getElementById('storeOrderStatus');
    submitButton.disabled = true;
    submitButton.textContent = 'جارٍ إرسال الطلب...';
    status.textContent = '';
    try {
      const customerName = document.getElementById('storeCustomerName').value.trim();
      const phone = document.getElementById('storePhone').value.trim();
      if (!customerName || !phone) throw new Error('يرجى إدخال اسم العميل ورقم الجوال.');

      const orderPayload = {
        customer_name: customerName,
        phone,
        status: 'new',
        total: cartTotal()
      };
      const { data: order, error: orderError } = await supabase.from('orders')
        .insert(orderPayload)
        .select('id')
        .single();
      if (orderError) throw orderError;

      const itemRows = [...cart.entries()].map(([productId, quantity]) => {
        const product = products.find(item => item.id === productId);
        const unitPrice = finalPrice(product);
        return {
          order_id: order.id,
          product_id: productId,
          quantity,
          unit_price_snapshot: unitPrice,
          line_total: unitPrice * quantity
        };
      });
      const { error: itemsError } = await supabase.from('order_items').insert(itemRows);
      if (itemsError) throw itemsError;

      const { error: rpcError } = await supabase.rpc('deduct_stock_for_order', {
        order_id: order.id
      });
      if (rpcError) throw rpcError;

      cart.forEach((quantity, productId) => {
        const product = products.find(item => item.id === productId);
        if (product) product.stock = Math.max(0, product.stock - quantity);
      });
      cart.clear();
      document.getElementById('storeOrderForm').reset();
      renderProducts();
      renderCart();
      status.textContent = 'تم إرسال الطلب بنجاح.';
    } catch (error) {
      status.textContent = error?.message || 'تعذر إرسال الطلب.';
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = 'إرسال الطلب';
    }
  }

  async function loadStoreProducts() {
    try {
      const { data, error } = await supabase.from('products')
        .select('id,name,description,price,discount_percent,stock,is_available,image_url')
        .order('name');
      if (error) throw error;
      products = (data || []).map(row => ({
        id: String(row.id),
        name: row.name || '',
        description: row.description || '',
        price: Number(row.price) || 0,
        discountPercent: Number(row.discount_percent) || 0,
        stock: Number(row.stock) || 0,
        isAvailable: row.is_available !== false,
        image: row.image_url || ''
      }));
      renderProducts();
      renderCart();
    } catch (error) {
      const grid = document.getElementById('storeProductsGrid');
      if (grid) grid.innerHTML = `<p class="store-load-error">${esc(error?.message || 'تعذر تحميل المنتجات.')}</p>`;
    }
  }

  function createStoreMediaElement(row) {
    if (row.media_type === 'video') {
      const video = document.createElement('video');
      video.src = row.media_url;
      video.controls = true;
      video.playsInline = true;
      video.muted = true;
      video.loop = true;
      video.setAttribute('aria-label', row.title || 'فيديو ترويجي');
      return video;
    }
    const image = document.createElement('img');
    image.src = row.media_url;
    image.alt = row.title || 'بنر ترويجي';
    return image;
  }

  function renderStorePromoMedia(rows) {
    const bannerStrip = document.getElementById('storeBannerStrip');
    const videoContainer = document.getElementById('storeVideoContainer');
    if (bannerStrip) bannerStrip.replaceChildren();
    if (videoContainer) videoContainer.replaceChildren();
    rows.forEach(row => {
      const element = createStoreMediaElement(row);
      if (row.media_type === 'video') videoContainer?.appendChild(element);
      else bannerStrip?.appendChild(element);
    });
  }

  async function loadStorePromoMedia() {
    try {
      const { data, error } = await supabase.from('promo_media')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });
      if (error) throw error;
      renderStorePromoMedia(data || []);
    } catch (error) {
      console.error(error?.message || 'تعذر جلب الوسائط الترويجية.');
    }
  }

  async function init() {
    loadStoreStyles();
    ensureStoreLayout();
    document.getElementById('storeOrderForm').addEventListener('submit', submitOrder);
    await Promise.all([loadStoreProducts(), loadStorePromoMedia()]);
  }

  window.loadStorePromoMedia = loadStorePromoMedia;
  window.renderStorePromoMedia = renderStorePromoMedia;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
