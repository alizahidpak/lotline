class LotlinePurchaseOptions extends HTMLElement {
  connectedCallback() {
    this.ac = new AbortController();
    const { signal } = this.ac;

    this.input = this.querySelector('[data-lotline-selling-plan-input]');
    this.select = this.querySelector('[data-lotline-plan-select]');
    this.oneTimePriceEl = this.querySelector('[data-lotline-onetime-price]');
    this.subPriceEl = this.querySelector('[data-lotline-sub-price]');
    this.subCompareEl = this.querySelector('[data-lotline-sub-compare]');
    this.subBadgeEl = this.querySelector('[data-lotline-sub-badge]');
    this.planPanel = this.querySelector('[data-lotline-plan-panel]');
    this.radios = Array.from(this.querySelectorAll('input[data-lotline-mode]'));

    try {
      const jsonEl = this.querySelector('script[data-lotline-variant-plans]');
      this.variantMap = jsonEl ? JSON.parse(jsonEl.textContent || '{}') : {};
    } catch {
      this.variantMap = {};
    }

    this.currentVariantId = this.dataset.variantId || '';
    this.selectedPlanIndex = 0;

    this.addEventListener('change', (event) => this.handleChange(event), { signal });

    const section = this.closest('.shopify-section');
    if (section) {
      section.addEventListener(
        'product:select',
        (event) => {
          const detail = event.detail || {};
          if (detail.variantId) {
            this.updateForVariant(String(detail.variantId));
          }
          if (event.promise && typeof event.promise.then === 'function') {
            event.promise
              .then((res) => {
                const resolvedId = res?.detail?.resource?.id;
                if (resolvedId) this.updateForVariant(String(resolvedId));
              })
              .catch(() => {});
          }
        },
        { signal }
      );
    }

    // Also sync if Horizon updates the hidden variant ID inside the product form
    const formId = this.dataset.formId;
    if (formId) {
      const form = document.getElementById(formId);
      const idInput = form?.querySelector('input[name="id"]');
      if (idInput) {
        this.observer = new MutationObserver(() => {
          if (idInput.value && idInput.value !== this.currentVariantId) {
            this.updateForVariant(String(idInput.value));
          }
        });
        this.observer.observe(idInput, { attributes: true, attributeFilter: ['value'] });
      }
    }

    this.syncState();
  }

  disconnectedCallback() {
    this.ac?.abort();
    this.observer?.disconnect();
  }

  handleChange(event) {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    if (target.matches('[data-lotline-plan-select]')) {
      this.selectedPlanIndex = target.selectedIndex >= 0 ? target.selectedIndex : 0;
      const subRadio = this.querySelector('input[data-lotline-mode="subscribe"]');
      if (subRadio instanceof HTMLInputElement && !subRadio.checked) {
        subRadio.checked = true;
      }
    }

    this.syncState();
  }

  updateForVariant(variantId) {
    if (!variantId || !this.variantMap[variantId]) return;
    this.currentVariantId = variantId;
    const vData = this.variantMap[variantId];

    if (this.oneTimePriceEl) {
      this.oneTimePriceEl.textContent = vData.priceFormatted;
    }

    const allocations = vData.allocations || [];
    if (this.select instanceof HTMLSelectElement && allocations.length > 0) {
      const prevIdx = Math.min(this.selectedPlanIndex, allocations.length - 1);
      this.select.innerHTML = '';
      allocations.forEach((alloc, idx) => {
        const opt = document.createElement('option');
        opt.value = String(alloc.id);
        opt.textContent = alloc.name;
        if (idx === prevIdx) opt.selected = true;
        this.select.appendChild(opt);
      });
      this.selectedPlanIndex = prevIdx;
    }

    this.syncState();
  }

  getActiveMode() {
    const checked = this.radios.find((r) => r instanceof HTMLInputElement && r.checked);
    return checked?.dataset.lotlineMode || 'onetime';
  }

  syncState() {
    const vData = this.variantMap[this.currentVariantId];
    const allocations = vData?.allocations || [];
    const activeAlloc = allocations[this.selectedPlanIndex] || allocations[0] || null;
    const mode = this.getActiveMode();
    const isSubscribe = mode === 'subscribe' && Boolean(activeAlloc);

    if (activeAlloc) {
      if (this.subPriceEl) this.subPriceEl.textContent = activeAlloc.priceFormatted;
      if (this.subCompareEl) {
        this.subCompareEl.textContent = vData.priceFormatted;
        this.subCompareEl.hidden = activeAlloc.price >= vData.price;
      }
      if (this.subBadgeEl) {
        if (activeAlloc.savePercent > 0) {
          const tpl = this.dataset.saveTemplate || 'Save __PERCENT__%';
          this.subBadgeEl.textContent = tpl.replace('__PERCENT__', String(activeAlloc.savePercent));
          this.subBadgeEl.hidden = false;
        } else {
          this.subBadgeEl.hidden = true;
        }
      }
    }

    if (this.planPanel) {
      this.planPanel.hidden = !isSubscribe;
    }

    if (this.input instanceof HTMLInputElement) {
      if (isSubscribe && activeAlloc) {
        this.input.value = String(activeAlloc.id);
        this.input.disabled = false;
      } else {
        this.input.value = '';
        this.input.disabled = true;
      }
    }

    this.dispatchEvent(
      new CustomEvent('lotline:purchase-option-change', {
        bubbles: true,
        detail: {
          mode: isSubscribe ? 'subscribe' : 'onetime',
          sellingPlanId: isSubscribe && activeAlloc ? String(activeAlloc.id) : '',
          planName: isSubscribe && activeAlloc ? activeAlloc.name : '',
          priceFormatted: isSubscribe && activeAlloc ? activeAlloc.priceFormatted : vData?.priceFormatted || '',
          comparePriceFormatted: isSubscribe && activeAlloc && activeAlloc.price < vData.price ? vData.priceFormatted : '',
        },
      })
    );
  }
}

if (!customElements.get('lotline-purchase-options')) {
  customElements.define('lotline-purchase-options', LotlinePurchaseOptions);
}
