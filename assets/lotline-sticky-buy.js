class LotlineStickyBuy extends HTMLElement {
  connectedCallback() {
    this.ac = new AbortController();
    const { signal } = this.ac;

    this.bar = this.querySelector('[data-lotline-sticky-bar]');
    this.variantEl = this.querySelector('[data-lotline-sticky-variant]');
    this.priceEl = this.querySelector('[data-lotline-sticky-price]');
    this.button = this.querySelector('[data-lotline-sticky-button]');
    this.section = this.closest('.shopify-section');

    try {
      const jsonEl = this.querySelector('script[data-lotline-sticky-variants]');
      this.variantMap = jsonEl ? JSON.parse(jsonEl.textContent || '{}') : {};
    } catch {
      this.variantMap = {};
    }

    this.state = {
      variantId: this.dataset.variantId || '',
      variantTitle: this.variantEl?.dataset.variantTitle || '',
      priceFormatted: this.priceEl?.textContent?.trim() || '',
      planName: '',
      mode: 'onetime',
      available: this.dataset.available !== 'false',
    };

    this.isPastMain = false;
    this.isFooterVisible = false;

    this.button?.addEventListener('click', () => this.triggerMainAdd(), { signal });

    if (this.section) {
      this.section.addEventListener(
        'product:select',
        (event) => {
          const detail = event.detail || {};
          if (detail.variantId) this.applyVariant(String(detail.variantId));
          if (event.promise && typeof event.promise.then === 'function') {
            event.promise
              .then((res) => {
                const resolvedId = res?.detail?.resource?.id;
                if (resolvedId) this.applyVariant(String(resolvedId));
              })
              .catch(() => {});
          }
        },
        { signal }
      );

      this.section.addEventListener(
        'lotline:purchase-option-change',
        (event) => {
          const d = event.detail || {};
          this.state.mode = d.mode || 'onetime';
          this.state.planName = d.planName || '';
          if (d.priceFormatted) this.state.priceFormatted = d.priceFormatted;
          this.render();
        },
        { signal }
      );
    }

    this.setupObservers();
    this.render();
  }

  disconnectedCallback() {
    this.ac?.abort();
    this.mainObserver?.disconnect();
    this.footerObserver?.disconnect();
  }

  getMainBuyButtons() {
    return this.section?.querySelector('.buy-buttons-block') || null;
  }

  getMainAddButton() {
    return (
      this.section?.querySelector('product-form-component [ref="addToCartButton"]') ||
      this.section?.querySelector('product-form-component button[type="submit"]') ||
      null
    );
  }

  setupObservers() {
    const buyBlock = this.getMainBuyButtons();
    if (!buyBlock || typeof IntersectionObserver === 'undefined') return;

    this.mainObserver = new IntersectionObserver((entries) => {
      const [entry] = entries;
      if (!entry) return;
      const rect = entry.target.getBoundingClientRect();
      this.isPastMain = !entry.isIntersecting && rect.top < 0;
      this.updateVisibility();
    });
    this.mainObserver.observe(buyBlock);

    const footer =
      document.querySelector('.page-wrapper > footer') ||
      document.querySelector('[class*="footer-group"]');
    if (footer) {
      this.footerObserver = new IntersectionObserver(
        (entries) => {
          const [entry] = entries;
          if (!entry) return;
          this.isFooterVisible = entry.isIntersecting;
          this.updateVisibility();
        },
        { rootMargin: '120px 0px 0px 0px' }
      );
      this.footerObserver.observe(footer);
    }
  }

  updateVisibility() {
    if (!this.bar) return;
    const show = this.isPastMain && !this.isFooterVisible;
    this.bar.dataset.visible = show ? 'true' : 'false';
    this.bar.setAttribute('aria-hidden', show ? 'false' : 'true');
  }

  applyVariant(variantId) {
    const v = this.variantMap[variantId];
    if (!v) return;
    this.state.variantId = variantId;
    this.state.variantTitle = v.title;
    this.state.available = Boolean(v.available);
    if (this.state.mode !== 'subscribe') {
      this.state.priceFormatted = v.priceFormatted;
    }
    this.render();
  }

  render() {
    if (this.variantEl) {
      const parts = [];
      if (this.state.variantTitle && this.state.variantTitle !== 'Default Title') {
        parts.push(this.state.variantTitle);
      }
      if (this.state.mode === 'subscribe' && this.state.planName) {
        parts.push(this.state.planName);
      }
      this.variantEl.textContent = parts.join(' — ');
      this.variantEl.hidden = parts.length === 0;
    }

    if (this.priceEl && this.state.priceFormatted) {
      this.priceEl.textContent = this.state.priceFormatted;
    }

    if (this.button instanceof HTMLButtonElement) {
      this.button.disabled = !this.state.available;
      this.button.textContent = this.state.available
        ? this.dataset.addLabel || 'Add to cart'
        : this.dataset.soldOutLabel || 'Sold out';
    }
  }

  triggerMainAdd() {
    const mainBtn = this.getMainAddButton();
    if (mainBtn instanceof HTMLElement) {
      mainBtn.click();
    }
  }
}

if (!customElements.get('lotline-sticky-buy')) {
  customElements.define('lotline-sticky-buy', LotlineStickyBuy);
}
