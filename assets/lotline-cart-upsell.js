class LotlineCartUpsell extends HTMLElement {
  connectedCallback() {
    this.ac = new AbortController();
    const { signal } = this.ac;

    this.addEventListener(
      'click',
      (event) => {
        const btn = event.target instanceof Element ? event.target.closest('[data-lotline-upsell-add]') : null;
        if (!btn) return;
        event.preventDefault();
        const variantId = btn.getAttribute('data-lotline-upsell-add');
        if (variantId) this.addUpsell(variantId, btn);
      },
      { signal }
    );
  }

  disconnectedCallback() {
    this.ac?.abort();
  }

  async addUpsell(variantId, btn) {
    if (!(btn instanceof HTMLButtonElement)) return;
    const originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = btn.dataset.addingLabel || 'Adding...';

    const cartComponents = Array.from(document.querySelectorAll('cart-items-component[data-section-id]'));
    const sectionIds = Array.from(
      new Set(cartComponents.map((el) => el.getAttribute('data-section-id')).filter(Boolean))
    );
    if (!sectionIds.length) sectionIds.push('cart-drawer-section');

    try {
      const root = window.Shopify?.routes?.root || '/';
      const res = await fetch(`${root}cart/add.js`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          items: [{ id: Number(variantId), quantity: 1 }],
          sections: sectionIds.join(','),
          sections_url: window.location.pathname,
        }),
      });

      if (!res.ok) throw new Error(`Cart add failed (${res.status})`);
      const payload = await res.json();
      const sections = payload.sections || {};
      const parser = new DOMParser();

      Object.entries(sections).forEach(([sectionId, html]) => {
        if (!html) return;
        const incomingDoc = parser.parseFromString(html, 'text/html');
        if (sectionId === 'cart-drawer-section') {
          const currentInner = document.querySelector('#cart-drawer [data-hydration-key="cart-drawer-inner"]');
          const nextInner = incomingDoc.querySelector('[data-hydration-key="cart-drawer-inner"]');
          if (currentInner && nextInner) {
            currentInner.replaceWith(nextInner);
            return;
          }
        }
        const currentSection = document.getElementById(`shopify-section-${sectionId}`);
        const nextSection = incomingDoc.getElementById(`shopify-section-${sectionId}`) || incomingDoc.body.firstElementChild;
        if (currentSection && nextSection) {
          currentSection.innerHTML = nextSection.innerHTML;
        }
      });

      const cartRes = await fetch(`${root}cart.js`, { headers: { Accept: 'application/json' } });
      if (cartRes.ok) {
        const cartData = await cartRes.json();
        document.querySelectorAll('.cart-bubble__text-count, [ref="cartItemCount"]').forEach((el) => {
          el.textContent = String(cartData.item_count);
        });
      }
    } catch (err) {
      console.warn('[lotline-cart-upsell]', err);
      btn.disabled = false;
      btn.textContent = originalText;
    }
  }
}

if (!customElements.get('lotline-cart-upsell')) {
  customElements.define('lotline-cart-upsell', LotlineCartUpsell);
}
