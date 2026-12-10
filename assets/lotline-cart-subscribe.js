class LotlineCartSubscribe extends HTMLElement {
  connectedCallback() {
    this.ac = new AbortController();
    const { signal } = this.ac;

    this.addEventListener(
      'click',
      (event) => {
        const btn = event.target instanceof Element ? event.target.closest('[data-lotline-set-plan]') : null;
        if (!btn) return;
        event.preventDefault();
        const planId = btn.getAttribute('data-lotline-set-plan') || '';
        this.applySellingPlan(planId);
      },
      { signal }
    );

    this.addEventListener(
      'change',
      (event) => {
        const target = event.target;
        if (target instanceof HTMLSelectElement && target.matches('[data-lotline-cart-plan-select]')) {
          this.applySellingPlan(target.value);
        }
      },
      { signal }
    );
  }

  disconnectedCallback() {
    this.ac?.abort();
  }

  setBusy(isBusy) {
    this.classList.toggle('is-busy', isBusy);
    this.querySelectorAll('button, select').forEach((el) => {
      if (el instanceof HTMLButtonElement || el instanceof HTMLSelectElement) {
        el.disabled = isBusy;
      }
    });
  }

  async applySellingPlan(sellingPlanId) {
    const lineKey = this.dataset.lineKey;
    const quantity = Number(this.dataset.quantity || '1') || 1;
    if (!lineKey) return;

    const cartComponents = Array.from(document.querySelectorAll('cart-items-component[data-section-id]'));
    const sectionIds = Array.from(
      new Set(cartComponents.map((el) => el.getAttribute('data-section-id')).filter(Boolean))
    );

    this.setBusy(true);

    try {
      const root = window.Shopify?.routes?.root || '/';
      const res = await fetch(`${root}cart/change.js`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          id: lineKey,
          quantity,
          selling_plan: sellingPlanId ? Number(sellingPlanId) : '',
          sections: sectionIds.join(','),
          sections_url: window.location.pathname,
        }),
      });

      if (!res.ok) {
        throw new Error(`Cart change failed (${res.status})`);
      }

      const payload = await res.json();
      this.updateCartSections(payload.sections || {});
      this.updateCartBadges(payload.item_count);
    } catch (err) {
      console.warn('[lotline-cart-subscribe]', err);
      this.setBusy(false);
    }
  }

  updateCartSections(sections) {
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
  }

  updateCartBadges(itemCount) {
    if (typeof itemCount !== 'number') return;
    document.querySelectorAll('.cart-bubble__text-count, [ref="cartItemCount"]').forEach((el) => {
      el.textContent = String(itemCount);
    });
  }
}

if (!customElements.get('lotline-cart-subscribe')) {
  customElements.define('lotline-cart-subscribe', LotlineCartSubscribe);
}
