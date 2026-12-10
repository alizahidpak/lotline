class LotlineBatchDirectory extends HTMLElement {
  connectedCallback() {
    this.ac = new AbortController();
    const { signal } = this.ac;

    this.rows = Array.from(this.querySelectorAll('[data-lotline-batch-row]'));
    this.tabs = Array.from(this.querySelectorAll('[data-lotline-filter-product]'));
    this.searchInput = this.querySelector('[data-lotline-batch-search]');
    this.countEl = this.querySelector('[data-lotline-batch-count]');
    this.emptyEl = this.querySelector('[data-lotline-batch-empty]');
    this.activeProduct = 'all';

    this.tabs.forEach((btn) => {
      btn.addEventListener(
        'click',
        () => {
          this.activeProduct = btn.getAttribute('data-lotline-filter-product') || 'all';
          this.tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === btn)));
          this.applyFilter();
        },
        { signal }
      );
    });

    if (this.searchInput) {
      this.searchInput.addEventListener('input', () => this.applyFilter(), { signal });
    }
  }

  disconnectedCallback() {
    this.ac?.abort();
  }

  applyFilter() {
    const query = (this.searchInput?.value || '').trim().toLowerCase();
    let visible = 0;

    this.rows.forEach((row) => {
      const product = (row.getAttribute('data-product') || '').toLowerCase();
      const haystack = (row.getAttribute('data-search') || '').toLowerCase();
      const matchesProduct = this.activeProduct === 'all' || product === this.activeProduct.toLowerCase();
      const matchesQuery = !query || haystack.includes(query);
      const show = matchesProduct && matchesQuery;
      row.hidden = !show;
      if (show) visible += 1;
    });

    if (this.countEl) {
      this.countEl.textContent = String(visible);
    }
    if (this.emptyEl) {
      this.emptyEl.hidden = visible > 0;
    }
  }
}

if (!customElements.get('lotline-batch-directory')) {
  customElements.define('lotline-batch-directory', LotlineBatchDirectory);
}
