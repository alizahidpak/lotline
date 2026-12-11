class LotlineCatalogShowcase extends HTMLElement {
  connectedCallback() {
    this.ac = new AbortController();
    const { signal } = this.ac;

    this.tabs = Array.from(this.querySelectorAll('[data-lotline-format-tab]'));
    this.cards = Array.from(this.querySelectorAll('[data-lotline-format-card]'));

    this.tabs.forEach((tab) => {
      tab.addEventListener(
        'click',
        () => {
          const format = tab.getAttribute('data-lotline-format-tab') || 'all';
          this.tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
          this.cards.forEach((card) => {
            const cardFormat = card.getAttribute('data-lotline-format-card') || '';
            card.hidden = format !== 'all' && cardFormat !== format;
          });
        },
        { signal }
      );
    });
  }

  disconnectedCallback() {
    this.ac?.abort();
  }
}

if (!customElements.get('lotline-catalog-showcase')) {
  customElements.define('lotline-catalog-showcase', LotlineCatalogShowcase);
}
