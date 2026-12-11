class LotlineCollectionTabs extends HTMLElement {
  connectedCallback() {
    this.ac = new AbortController();
    const { signal } = this.ac;

    const mapScript = this.querySelector('[data-lotline-collection-map]');
    try {
      this.formatMap = mapScript ? JSON.parse(mapScript.textContent || '{}') : {};
    } catch {
      this.formatMap = {};
    }

    this.tabs = Array.from(this.querySelectorAll('[data-lotline-col-tab]'));
    this.activeFormat = 'all';

    this.tabs.forEach((tab) => {
      tab.addEventListener(
        'click',
        () => {
          this.activeFormat = tab.getAttribute('data-lotline-col-tab') || 'all';
          this.tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
          this.applyFilter();
        },
        { signal }
      );
    });

    const results = document.getElementById('ResultsList');
    if (results) {
      this.observer = new MutationObserver(() => {
        if (this.activeFormat !== 'all') this.applyFilter();
      });
      this.observer.observe(results, { childList: true, subtree: true });
    }
  }

  disconnectedCallback() {
    this.ac?.abort();
    this.observer?.disconnect();
  }

  applyFilter() {
    const items = Array.from(document.querySelectorAll('#ResultsList .product-grid__item'));
    let visibleCount = 0;

    items.forEach((item) => {
      const card = item.querySelector('product-card[data-product-id]');
      const pid = card?.getAttribute('data-product-id');
      const fmt = pid ? this.formatMap[pid] : null;
      const show = this.activeFormat === 'all' || !fmt || fmt === this.activeFormat;
      item.hidden = !show;
      if (show) visibleCount += 1;
    });

    const liveStatus = this.querySelector('[data-lotline-col-status]');
    if (liveStatus) {
      liveStatus.textContent = `${visibleCount} ${visibleCount === 1 ? 'formula' : 'formulas'} shown`;
    }
  }
}

if (!customElements.get('lotline-collection-tabs')) {
  customElements.define('lotline-collection-tabs', LotlineCollectionTabs);
}
