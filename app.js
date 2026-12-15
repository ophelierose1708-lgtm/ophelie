(() => {
  'use strict';

  const productDetails = {
    signature: { name: 'Le Signature', price: 32, chocolate: 'dark', height: 14, shape: 'signature' },
    sculptural: { name: 'Le Sculpteur', price: 38, chocolate: 'milk', height: 16, shape: 'sculptural' },
    soliflore: { name: 'Le Soliflore', price: 25, chocolate: 'white', height: 11, shape: 'soliflore' },
  };
  const chocolateDetails = {
    dark: { name: 'Chocolat noir', color: '#563020', shade: '#291711', highlight: '#b57b53' },
    milk: { name: 'Chocolat au lait', color: '#a76c43', shade: '#59331f', highlight: '#e2af76' },
    white: { name: 'Chocolat blanc', color: '#e0c99d', shade: '#98734c', highlight: '#fff0cc' },
  };
  const shapes = {
    signature: [[0, .34], [.035, .42], [.15, .48], [.32, .47], [.49, .39], [.64, .28], [.76, .25], [.9, .27], [.95, .31], [1, .31]],
    sculptural: [[0, .33], [.04, .42], [.18, .45], [.3, .40], [.43, .32], [.57, .38], [.69, .31], [.81, .22], [.93, .26], [.97, .31], [1, .31]],
    soliflore: [[0, .34], [.04, .4], [.18, .41], [.34, .34], [.53, .25], [.69, .19], [.81, .2], [.91, .23], [.95, .28], [1, .28]],
  };
  const motifCosts = { none: 0, ripple: 2.5, petal: 3.5, dots: 2 };
  const storageKey = 'maison-moulee-cart-v1';

  const state = { shape: 'signature', height: 14, chocolate: 'dark', message: '', motif: 'none', rotation: -.22, zoom: 1, cart: readCart() };
  const customCanvas = document.querySelector('#custom-canvas');
  const customMessage = document.querySelector('#preview-message');
  const range = document.querySelector('#height-range');
  const heightValue = document.querySelector('#height-value');
  const priceValue = document.querySelector('#custom-price');
  const messageInput = document.querySelector('#message-input');
  const charCount = document.querySelector('#char-count');
  const toast = document.querySelector('#toast');
  let toastTimer;

  function readCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (!Array.isArray(saved)) return [];
      return saved.filter(item => item && typeof item.id === 'string' && typeof item.name === 'string' &&
        Number.isFinite(item.price) && item.price >= 0 && Number.isInteger(item.quantity) && item.quantity > 0 &&
        (item.chocolate in chocolateDetails) && (item.shape in shapes));
    } catch (error) {
      console.warn('Le panier enregistré n’a pas pu être lu.', error);
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state.cart));
    } catch (error) {
      console.warn('Le panier ne peut pas être enregistré sur cet appareil.', error);
      showToast('Votre panier ne peut pas être sauvegardé sur cet appareil.');
    }
  }

  function euro(amount) {
    return `${Math.round(amount)} €`;
  }

  function currentPrice() {
    const words = state.message.trim() ? state.message.trim().split(/\s+/).length : 0;
    const shapeExtra = state.shape === 'sculptural' ? 2 : 0;
    return Math.max(25, Math.min(50, Math.round(25 + (state.height - 10) * 1.2 + shapeExtra + motifCosts[state.motif] + Math.min(words * 1.75, 7.5))));
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 2600);
  }

  function setShape(shape) {
    if (!(shape in shapes)) return;
    state.shape = shape;
    document.querySelector('#shape-select').value = shape;
    document.querySelectorAll('.shape-option').forEach(button => button.classList.toggle('active', button.dataset.shape === shape));
    updateConfiguration();
  }

  function setChocolate(chocolate) {
    if (!(chocolate in chocolateDetails)) return;
    state.chocolate = chocolate;
    document.querySelectorAll('.chocolate-option').forEach(button => button.classList.toggle('active', button.dataset.chocolate === chocolate));
    updateConfiguration();
  }

  function updateConfiguration() {
    state.height = Math.min(20, Math.max(10, Number(range.value) || 14));
    range.value = String(state.height);
    state.message = messageInput.value.slice(0, 36);
    state.motif = document.querySelector('.motif-option.active')?.dataset.motif || 'none';
    heightValue.textContent = `${state.height} cm`;
    charCount.textContent = `${state.message.length}/36`;
    priceValue.textContent = euro(currentPrice());
    customMessage.textContent = state.message;
    const progress = ((state.height - 10) / 10) * 100;
    range.style.background = `linear-gradient(90deg, var(--orange) ${progress}%, #e8dfd4 ${progress}%)`;
    customCanvas.dataset.shape = state.shape;
    customCanvas.dataset.chocolate = state.chocolate;
    customCanvas.dataset.motif = state.motif;
    customCanvas.dataset.message = state.message;
    customCanvas.dataset.height = String(state.height);
    drawCanvas(customCanvas);
  }

  function drawCanvas(canvas) {
    if (!canvas || !canvas.isConnected) return;
    const box = canvas.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.6);
    const width = Math.round(box.width * ratio);
    const height = Math.round(box.height * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, box.width, box.height);
    const shape = shapes[canvas.dataset.shape] || shapes.signature;
    const chocolate = chocolateDetails[canvas.dataset.chocolate] || chocolateDetails.dark;
    const rotation = Number(canvas.dataset.rotation) || 0;
    const zoom = Number(canvas.dataset.zoom) || 1;
    const isCustom = canvas.id === 'custom-canvas';
    const cx = box.width * .5;
    const top = box.height * (isCustom ? .15 : .1);
    const availableHeight = box.height * (isCustom ? .68 : .73);
    const scale = Math.min(box.width * .34, availableHeight * .74) * zoom;
    const vesselHeight = availableHeight * (Number(canvas.dataset.height) ? Number(canvas.dataset.height) / 16 : 1);
    const baseY = top + vesselHeight;
    const sampleCount = 34;
    const segments = 72;
    const rings = [];
    const angleShift = rotation;
    const radiusAt = (t) => {
      let i = 0;
      while (i < shape.length - 2 && t > shape[i + 1][0]) i++;
      const start = shape[i];
      const end = shape[i + 1];
      const f = (t - start[0]) / (end[0] - start[0]);
      return start[1] + (end[1] - start[1]) * f;
    };

    for (let row = 0; row <= sampleCount; row++) {
      const t = row / sampleCount;
      const radius = radiusAt(t);
      const ring = [];
      for (let column = 0; column <= segments; column++) {
        const theta = (column / segments) * Math.PI * 2 + angleShift;
        const sculpture = canvas.dataset.shape === 'sculptural' ? .09 * Math.sin(theta * 2 + .4) * Math.sin(t * Math.PI) : 0;
        const ripple = canvas.dataset.motif === 'ripple' ? .018 * Math.sin(t * 43 + theta * 2) : 0;
        const radial = (radius + sculpture + ripple) * (1 + .014 * Math.sin(theta * 5 + t * 9));
        ring.push({
          x: cx + Math.cos(theta) * radial * scale,
          y: baseY - t * vesselHeight - Math.sin(theta) * radial * scale * .095,
          z: Math.sin(theta) * radial,
          theta,
          t,
          radial,
        });
      }
      rings.push(ring);
    }

    ctx.save();
    ctx.fillStyle = 'rgba(63, 39, 23, .13)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 5, scale * .52, Math.max(4, scale * .075), 0, 0, Math.PI * 2);
    ctx.fill();

    const faces = [];
    for (let row = 0; row < sampleCount; row++) {
      for (let column = 0; column < segments; column++) {
        const a = rings[row][column];
        const b = rings[row][column + 1];
        const c = rings[row + 1][column + 1];
        const d = rings[row + 1][column];
        faces.push({ points: [a, b, c, d], depth: (a.z + b.z + c.z + d.z) / 4, theta: (a.theta + b.theta + c.theta + d.theta) / 4, t: (a.t + d.t) / 2 });
      }
    }
    faces.sort((a, b) => a.depth - b.depth);
    for (const face of faces) {
      const { points, theta, t } = face;
      const light = Math.max(0, Math.cos(theta) * -.5 + Math.sin(theta) * .85);
      const diffuse = Math.max(.22, Math.min(1, .39 + light * .56 + Math.max(0, t - .8) * .05));
      const shade = diffuse < .5 ? chocolate.shade : chocolate.color;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
      ctx.closePath();
      ctx.fillStyle = shade;
      ctx.globalAlpha = diffuse < .5 ? .96 : Math.min(.98, .55 + diffuse * .42);
      ctx.fill();
      ctx.globalAlpha = .1;
      ctx.strokeStyle = chocolate.highlight;
      ctx.lineWidth = .55;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    const rim = rings[sampleCount];
    ctx.beginPath();
    for (let i = 0; i <= segments; i++) {
      const point = rim[i];
      if (i === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    }
    ctx.closePath();
    ctx.fillStyle = chocolate.highlight;
    ctx.globalAlpha = .65;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - vesselHeight - scale * .028, scale * shape[shape.length - 1][1], scale * .032, 0, 0, Math.PI * 2);
    ctx.fillStyle = chocolate.shade;
    ctx.globalAlpha = .8;
    ctx.fill();
    ctx.globalAlpha = 1;

    const frontX = cx + Math.sin(rotation) * scale * .035;
    const midY = baseY - vesselHeight * .45;
    if (canvas.dataset.motif === 'dots') {
      ctx.fillStyle = chocolate.highlight;
      ctx.globalAlpha = .68;
      for (let row = 0; row < 5; row++) {
        for (let col = -2; col <= 2; col++) {
          ctx.beginPath();
          ctx.arc(frontX + col * scale * .07, midY + (row - 2) * vesselHeight * .045, Math.max(1.1, scale * .009), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    } else if (canvas.dataset.motif === 'petal') {
      ctx.save();
      ctx.translate(frontX, midY);
      ctx.strokeStyle = chocolate.highlight;
      ctx.globalAlpha = .68;
      ctx.lineWidth = 1;
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.ellipse(0, scale * .045, scale * .018, scale * .045, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, scale * .012, 0, Math.PI * 2);
      ctx.fillStyle = chocolate.highlight;
      ctx.fill();
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    if (canvas.dataset.message) {
      const size = Math.max(8, Math.min(12, scale * .075));
      ctx.save();
      ctx.font = `italic ${size}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = chocolate.highlight;
      ctx.globalAlpha = .85;
      ctx.fillText(canvas.dataset.message, frontX, midY + vesselHeight * .1, scale * .56);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    if (canvas.dataset.motif === 'ripple') {
      ctx.beginPath();
      for (let row = 0; row < 5; row++) {
        const y = baseY - vesselHeight * (.32 + row * .065);
        const reach = scale * radiusAt(.32 + row * .065) * .68;
        ctx.moveTo(cx - reach, y);
        ctx.bezierCurveTo(cx - reach * .45, y - 4, cx + reach * .45, y + 4, cx + reach, y);
      }
      ctx.strokeStyle = chocolate.highlight;
      ctx.globalAlpha = .4;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  const canvases = new Set(document.querySelectorAll('.vase-canvas'));
  const observer = new ResizeObserver(entries => entries.forEach(entry => drawCanvas(entry.target)));
  canvases.forEach(canvas => observer.observe(canvas));

  function addToCart(item) {
    const existing = state.cart.find(cartItem => cartItem.id === item.id);
    if (existing) existing.quantity += 1;
    else state.cart.push({ ...item, quantity: 1 });
    saveCart();
    renderCart();
    showToast(`${item.name} ajouté à votre panier.`);
  }

  function renderCart() {
    const items = document.querySelector('#cart-items');
    const count = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    document.querySelector('#cart-count').textContent = String(count);
    document.querySelector('#cart-heading-count').textContent = `(${count})`;
    document.querySelector('#cart-empty').hidden = count !== 0;
    document.querySelector('#cart-bottom').hidden = count === 0;
    items.replaceChildren();
    state.cart.forEach(item => {
      const row = document.createElement('article');
      row.className = 'cart-item';
      const thumb = document.createElement('div');
      thumb.className = 'cart-thumb';
      const canvas = document.createElement('canvas');
      canvas.className = 'vase-canvas';
      canvas.dataset.shape = item.shape;
      canvas.dataset.chocolate = item.chocolate;
      canvas.dataset.motif = item.motif || 'none';
      canvas.dataset.message = item.message || '';
      thumb.append(canvas);
      observer.observe(canvas);

      const info = document.createElement('div');
      info.className = 'cart-item-info';
      const title = document.createElement('h3');
      title.textContent = item.name;
      const description = document.createElement('p');
      description.textContent = `${chocolateDetails[item.chocolate].name} · ${item.height} cm${item.motif && item.motif !== 'none' ? ` · ${motifName(item.motif)}` : ''}`;
      info.append(title, description);
      if (item.message) {
        const engraving = document.createElement('p');
        engraving.className = 'cart-message';
        engraving.textContent = `« ${item.message} »`;
        info.append(engraving);
      }
      const quantity = document.createElement('div');
      quantity.className = 'quantity-control';
      const minus = document.createElement('button');
      minus.type = 'button';
      minus.textContent = '−';
      minus.setAttribute('aria-label', `Retirer un ${item.name}`);
      minus.addEventListener('click', () => changeQuantity(item.id, -1));
      const amount = document.createElement('span');
      amount.textContent = String(item.quantity);
      const plus = document.createElement('button');
      plus.type = 'button';
      plus.textContent = '+';
      plus.setAttribute('aria-label', `Ajouter un ${item.name}`);
      plus.addEventListener('click', () => changeQuantity(item.id, 1));
      quantity.append(minus, amount, plus);
      info.append(quantity);

      const side = document.createElement('div');
      side.className = 'cart-item-side';
      const itemPrice = document.createElement('b');
      itemPrice.textContent = euro(item.price * item.quantity);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove-item';
      remove.textContent = 'Supprimer';
      remove.setAttribute('aria-label', `Supprimer ${item.name} du panier`);
      remove.addEventListener('click', () => {
        state.cart = state.cart.filter(cartItem => cartItem.id !== item.id);
        saveCart();
        renderCart();
      });
      side.append(itemPrice, remove);
      row.append(thumb, info, side);
      items.append(row);
    });
    document.querySelector('#cart-subtotal').textContent = euro(subtotal);
    const remaining = Math.max(0, 65 - subtotal);
    document.querySelector('#shipping-message').textContent = remaining ? `Plus que ${euro(remaining)} pour la livraison offerte` : 'La livraison est offerte pour votre commande !';
    document.querySelector('#checkout-message').textContent = '';
  }

  function motifName(motif) {
    return ({ ripple: 'Ondes', petal: 'Pétales', dots: 'Pointillé' })[motif] || 'Uni';
  }

  function changeQuantity(id, amount) {
    const item = state.cart.find(cartItem => cartItem.id === id);
    if (!item) return;
    item.quantity += amount;
    if (item.quantity <= 0) state.cart = state.cart.filter(cartItem => cartItem.id !== id);
    saveCart();
    renderCart();
  }

  function openCart() {
    document.body.classList.add('cart-open');
    document.querySelector('#cart-drawer').setAttribute('aria-hidden', 'false');
    document.querySelector('#close-cart').focus();
  }

  function closeCart() {
    document.body.classList.remove('cart-open');
    document.querySelector('#cart-drawer').setAttribute('aria-hidden', 'true');
    document.querySelector('#open-cart').focus();
  }

  function attachRotation(canvas) {
    let pointerX = 0;
    let pointerY = 0;
    let activePointer = null;
    canvas.addEventListener('pointerdown', event => {
      activePointer = event.pointerId;
      pointerX = event.clientX;
      pointerY = event.clientY;
      canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = 'grabbing';
      document.querySelector('#drag-hint').style.opacity = '0';
    });
    canvas.addEventListener('pointermove', event => {
      if (event.pointerId !== activePointer) return;
      const dx = event.clientX - pointerX;
      const dy = event.clientY - pointerY;
      pointerX = event.clientX;
      pointerY = event.clientY;
      canvas.dataset.rotation = String((Number(canvas.dataset.rotation) || 0) + dx * .012);
      canvas.dataset.zoom = String(Math.max(.76, Math.min(1.3, (Number(canvas.dataset.zoom) || 1) - dy * .004)));
      drawCanvas(canvas);
    });
    const release = event => {
      if (activePointer !== event.pointerId) return;
      activePointer = null;
      canvas.style.cursor = 'grab';
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('wheel', event => {
      event.preventDefault();
      canvas.dataset.zoom = String(Math.max(.76, Math.min(1.3, (Number(canvas.dataset.zoom) || 1) - event.deltaY * .001)));
      drawCanvas(canvas);
    }, { passive: false });
  }

  attachRotation(customCanvas);
  document.querySelectorAll('.shape-option').forEach(button => button.addEventListener('click', () => setShape(button.dataset.shape)));
  document.querySelector('#shape-select').addEventListener('change', event => setShape(event.target.value));
  document.querySelectorAll('.chocolate-option').forEach(button => button.addEventListener('click', () => setChocolate(button.dataset.chocolate)));
  document.querySelectorAll('.motif-option').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('.motif-option').forEach(option => {
      option.classList.toggle('active', option === button);
      option.setAttribute('aria-pressed', String(option === button));
    });
    updateConfiguration();
  }));
  range.addEventListener('input', updateConfiguration);
  messageInput.addEventListener('input', updateConfiguration);
  document.querySelector('#add-custom').addEventListener('click', () => {
    const name = productDetails[state.shape].name;
    const engraving = state.message.trim();
    addToCart({
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: engraving ? `${name} personnalisé` : `${name} sur mesure`,
      price: currentPrice(),
      chocolate: state.chocolate,
      height: state.height,
      shape: state.shape,
      message: engraving,
      motif: state.motif,
    });
    openCart();
  });
  document.querySelectorAll('.stock-add').forEach(button => button.addEventListener('click', () => {
    const product = productDetails[button.dataset.product];
    addToCart({ ...product, id: button.dataset.product, message: '', motif: 'none' });
    openCart();
  }));
  document.querySelector('#open-cart').addEventListener('click', openCart);
  document.querySelector('#close-cart').addEventListener('click', closeCart);
  document.querySelector('#cart-backdrop').addEventListener('click', closeCart);
  document.querySelector('#continue-shopping').addEventListener('click', closeCart);
  document.querySelector('#empty-cart-shop').addEventListener('click', () => {
    closeCart();
    document.querySelector('#boutique').scrollIntoView({ behavior: 'smooth' });
  });
  document.querySelector('#checkout-button').addEventListener('click', () => {
    document.querySelector('#checkout-message').textContent = 'Votre panier est prêt. Le paiement sécurisé sera bientôt disponible ; contactez-nous à bonjour@maisonmoulee.fr pour finaliser votre commande.';
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.body.classList.contains('cart-open')) closeCart();
  });

  document.querySelector('#search-input').addEventListener('input', event => {
    const query = event.target.value.trim().toLocaleLowerCase('fr');
    let visible = 0;
    document.querySelectorAll('.product-card').forEach(card => {
      const matches = !query || `${card.dataset.name} ${card.textContent}`.toLocaleLowerCase('fr').includes(query);
      card.hidden = !matches;
      if (matches) visible++;
    });
    document.querySelector('#empty-search').hidden = visible > 0;
  });

  const menuToggle = document.querySelector('.menu-toggle');
  menuToggle.addEventListener('click', () => {
    const isOpen = document.querySelector('.main-nav').classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Fermer le menu' : 'Ouvrir le menu');
  });
  document.querySelectorAll('.main-nav a').forEach(link => link.addEventListener('click', () => {
    document.querySelector('.main-nav').classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Ouvrir le menu');
  }));
  window.addEventListener('resize', () => canvases.forEach(drawCanvas));

  renderCart();
  updateConfiguration();
})();
