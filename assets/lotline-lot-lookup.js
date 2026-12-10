class LotlineLotLookup extends HTMLElement {
  static cache = new Map();

  connectedCallback() {
    this.ac = new AbortController();
    const { signal } = this.ac;

    this.form = this.querySelector('[data-lotline-lookup-form]');
    this.input = this.querySelector('[data-lotline-lookup-input]');
    this.submitBtn = this.querySelector('[data-lotline-lookup-submit]');
    this.statusEl = this.querySelector('[data-lotline-lookup-status]');
    this.resultEl = this.querySelector('[data-lotline-lookup-result]');
    this.currentBatchBtn = this.querySelector('[data-lotline-current-batch]');
    this.requestAbort = null;

    try {
      const jsonEl = this.querySelector('script[data-lotline-variant-batches]');
      this.variantBatches = jsonEl ? JSON.parse(jsonEl.textContent || '{}') : {};
    } catch {
      this.variantBatches = {};
    }

    this.form?.addEventListener(
      'submit',
      (event) => {
        event.preventDefault();
        this.lookup(this.input?.value || '');
      },
      { signal }
    );

    this.addEventListener(
      'click',
      (event) => {
        const chip = event.target instanceof Element ? event.target.closest('[data-lotline-sample-code]') : null;
        if (!chip) return;
        const code = chip.getAttribute('data-lotline-sample-code') || '';
        if (this.input instanceof HTMLInputElement) {
          this.input.value = code;
        }
        this.lookup(code);
      },
      { signal }
    );

    // Keep PDP current shipping lot synced when shopper changes Flavor / Pack
    const section = this.closest('.shopify-section');
    if (section && Object.keys(this.variantBatches).length > 0) {
      section.addEventListener(
        'product:select',
        (event) => {
          const id = event.detail?.variantId;
          if (id) this.updateCurrentBatch(String(id));
          if (event.promise && typeof event.promise.then === 'function') {
            event.promise
              .then((res) => {
                const resolvedId = res?.detail?.resource?.id;
                if (resolvedId) this.updateCurrentBatch(String(resolvedId));
              })
              .catch(() => {});
          }
        },
        { signal }
      );
    }
  }

  disconnectedCallback() {
    this.ac?.abort();
    this.requestAbort?.abort();
  }

  updateCurrentBatch(variantId) {
    const code = this.variantBatches[variantId];
    if (!code || !this.currentBatchBtn) return;
    this.currentBatchBtn.setAttribute('data-lotline-sample-code', code);
    this.currentBatchBtn.textContent = code;
  }

  normalizeCode(raw) {
    const cleaned = String(raw || '')
      .trim()
      .toUpperCase()
      .replace(/[\s_]+/g, '-');
    // Accept compact form like LL240613 and format to LL-24-0613
    const compactMatch = cleaned.match(/^LL(\d{2})(\d{4})$/);
    if (compactMatch) return `LL-${compactMatch[1]}-${compactMatch[2]}`;
    return cleaned;
  }

  setStatus(message, type = 'info') {
    if (!this.statusEl) return;
    this.statusEl.textContent = message;
    this.statusEl.dataset.state = type;
    this.statusEl.hidden = !message;
  }

  clearResult() {
    if (this.resultEl) {
      this.resultEl.innerHTML = '';
      this.resultEl.hidden = true;
    }
  }

  async lookup(rawInput) {
    const code = this.normalizeCode(rawInput);
    if (this.input instanceof HTMLInputElement && code) {
      this.input.value = code;
    }

    if (!/^LL-\d{2}-\d{4}$/.test(code)) {
      this.clearResult();
      this.setStatus(this.dataset.malformedMsg || 'Lot codes look like LL-24-0613 and are printed under the barcode.', 'error');
      this.input?.setAttribute('aria-invalid', 'true');
      return;
    }

    this.input?.removeAttribute('aria-invalid');
    const handle = code.toLowerCase();
    const root = window.Shopify?.routes?.root || '/';
    const reportUrl = `${root}pages/batch/${encodeURIComponent(handle)}`;

    if (LotlineLotLookup.cache.has(handle)) {
      this.renderReportCard(LotlineLotLookup.cache.get(handle), reportUrl);
      return;
    }

    this.requestAbort?.abort();
    this.requestAbort = new AbortController();

    this.setStatus(this.dataset.loadingMsg || 'Checking lab records...', 'loading');
    if (this.submitBtn instanceof HTMLButtonElement) this.submitBtn.disabled = true;

    try {
      const fetchUrl = `${reportUrl}?section_id=lotline-batch-report`;
      const res = await fetch(fetchUrl, {
        signal: this.requestAbort.signal,
        headers: { Accept: 'text/html' },
      });

      if (!res.ok) {
        this.clearResult();
        const tpl = this.dataset.notFoundMsg || 'No published report matched __CODE__. Lot codes look like LL-24-0613 and are printed under the barcode.';
        this.setStatus(tpl.replace('__CODE__', code), 'error');
        return;
      }

      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const card = doc.querySelector('[data-lotline-batch-card]');

      if (!card) {
        this.clearResult();
        const tpl = this.dataset.notFoundMsg || 'No published report matched __CODE__. Lot codes look like LL-24-0613 and are printed under the barcode.';
        this.setStatus(tpl.replace('__CODE__', code), 'error');
        return;
      }

      // Convert standalone h1 into h3 for inline embedding and add permalink
      const h1 = card.querySelector('h1.lotline-report__title');
      if (h1) {
        const h3 = document.createElement('h3');
        h3.className = h1.className;
        h3.textContent = h1.textContent;
        h1.replaceWith(h3);
      }

      const secondaryLink = card.querySelector('.lotline-report__secondary-link');
      if (secondaryLink instanceof HTMLAnchorElement) {
        secondaryLink.href = reportUrl;
        secondaryLink.textContent = this.dataset.permalinkLabel || 'Open shareable report link';
      }

      const cardMarkup = card.outerHTML;
      LotlineLotLookup.cache.set(handle, cardMarkup);
      this.renderReportCard(cardMarkup, reportUrl);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      this.clearResult();
      this.setStatus(this.dataset.networkErrorMsg || 'Unable to load that lab report right now. Try again in a moment.', 'error');
    } finally {
      if (this.submitBtn instanceof HTMLButtonElement) this.submitBtn.disabled = false;
    }
  }

  renderReportCard(cardMarkup) {
    if (!this.resultEl) return;
    this.setStatus('', 'success');
    this.resultEl.innerHTML = cardMarkup;
    this.resultEl.hidden = false;

    const card = this.resultEl.querySelector('[data-lotline-batch-card]');
    if (card) {
      card.classList.remove('is-stamping');
      // Force single reflow so repeated lookups replay the 250ms stamp settle
      void card.offsetWidth;
      card.classList.add('is-stamping');
    }
  }
}

if (!customElements.get('lotline-lot-lookup')) {
  customElements.define('lotline-lot-lookup', LotlineLotLookup);
}
