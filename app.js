(() => {
  'use strict';

  const productDetails = {
    signature: { name: 'Le Signature', price: 32, chocolate: 'dark', height: 14, shape: 'signature' },
    sculptural: { name: 'Le Sculpteur', price: 38, chocolate: 'milk', height: 16, shape: 'sculptural' },
    soliflore: { name: 'Le Soliflore', price: 25, chocolate: 'white', height: 11, shape: 'soliflore' },
    amphore: { name: 'L’Amphore', price: 36, chocolate: 'dark', height: 16, shape: 'amphore' },
    ondine: { name: 'L’Ondine', price: 34, chocolate: 'milk', height: 15, shape: 'ondine' },
    orbite: { name: 'L’Orbite', price: 39, chocolate: 'white', height: 17, shape: 'orbite' },
    cannelle: { name: 'Le Cannelé', price: 35, chocolate: 'dark', height: 15, shape: 'cannelle' },
    tulipe: { name: 'La Tulipe', price: 33, chocolate: 'milk', height: 14, shape: 'tulipe' },
    galet: { name: 'Le Galet', price: 29, chocolate: 'white', height: 12, shape: 'galet' },
  };
  const chocolateDetails = {
    dark: { name: 'Chocolat noir', color: '#563020' },
    milk: { name: 'Chocolat au lait', color: '#a76c43' },
    white: { name: 'Chocolat blanc', color: '#e0c99d' },
  };
  const shapes = {
    signature: [[0, .34], [.035, .42], [.15, .48], [.32, .47], [.49, .39], [.64, .28], [.76, .25], [.9, .27], [.95, .31], [1, .31]],
    sculptural: [[0, .33], [.04, .42], [.18, .45], [.3, .40], [.43, .32], [.57, .38], [.69, .31], [.81, .22], [.93, .26], [.97, .31], [1, .31]],
    soliflore: [[0, .34], [.04, .4], [.18, .41], [.34, .34], [.53, .25], [.69, .19], [.81, .2], [.91, .23], [.95, .28], [1, .28]],
    amphore: [[0, .32], [.04, .41], [.18, .44], [.36, .40], [.55, .30], [.73, .22], [.88, .25], [.96, .31], [1, .33]],
    ondine: [[0, .34], [.05, .43], [.18, .47], [.32, .43], [.48, .32], [.62, .29], [.78, .35], [.91, .30], [.97, .29], [1, .3]],
    orbite: [[0, .32], [.05, .38], [.18, .43], [.36, .45], [.55, .42], [.72, .34], [.88, .25], [.96, .24], [1, .27]],
    cannelle: [[0, .33], [.04, .42], [.18, .45], [.34, .43], [.52, .35], [.68, .26], [.84, .23], [.94, .27], [1, .29]],
    tulipe: [[0, .32], [.04, .41], [.19, .43], [.35, .37], [.54, .26], [.7, .24], [.83, .3], [.91, .38], [.97, .4], [1, .4]],
    galet: [[0, .34], [.06, .42], [.2, .46], [.42, .45], [.62, .37], [.79, .29], [.91, .27], [.97, .3], [1, .31]],
  };
  const shapeCosts = { signature: 2, sculptural: 3, soliflore: 0, amphore: 3, ondine: 2, orbite: 4, cannelle: 3, tulipe: 2, galet: 1 };
  const motifCosts = { none: 0, ripple: 2.5, petal: 3.5, dots: 2 };
  const storageKey = 'maison-moulee-cart-v1';

  const state = { shape: 'signature', height: 14, chocolate: 'dark', message: '', motif: 'none', cart: readCart() };
  const customCanvas = document.querySelector('#custom-canvas');
  const threeViews = new WeakMap();
  const pendingThreeViews = new WeakSet();
  const visibleThreeCanvases = new WeakSet();
  let threeModulePromise;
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
    return Math.max(25, Math.min(50, Math.round(25 + (state.height - 10) * 1.25 + shapeCosts[state.shape] + motifCosts[state.motif] + Math.min(words * 1.75, 7.5))));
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
    document.querySelectorAll('.shape-option').forEach(button => {
      button.classList.toggle('active', button.dataset.shape === shape);
      button.setAttribute('aria-pressed', String(button.dataset.shape === shape));
    });
    updateConfiguration();
  }

  function setChocolate(chocolate) {
    if (!(chocolate in chocolateDetails)) return;
    state.chocolate = chocolate;
    document.querySelectorAll('.chocolate-option').forEach(button => {
      button.classList.toggle('active', button.dataset.chocolate === chocolate);
      button.setAttribute('aria-pressed', String(button.dataset.chocolate === chocolate));
    });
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
    const progress = ((state.height - 10) / 10) * 100;
    range.style.background = `linear-gradient(90deg, var(--orange) ${progress}%, #e8dfd4 ${progress}%)`;
    customCanvas.dataset.shape = state.shape;
    customCanvas.dataset.chocolate = state.chocolate;
    customCanvas.dataset.motif = state.motif;
    customCanvas.dataset.message = state.message;
    customCanvas.dataset.height = String(state.height);
    drawCanvas(customCanvas);
  }

  function makeEngravingTexture(THREE, message, motif) {
    const surface = document.createElement('canvas');
    surface.width = 1024;
    surface.height = 512;
    const context = surface.getContext('2d');
    if (!context) throw new Error('Impossible de préparer la gravure du vase.');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, surface.width, surface.height);
    context.strokeStyle = 'rgba(255, 226, 184, .65)';
    context.fillStyle = 'rgba(255, 226, 184, .84)';
    context.lineWidth = 2;
    if (motif === 'dots') {
      for (let x = 70; x < surface.width; x += 38) {
        for (let y = 90; y < 430; y += 38) {
          context.beginPath();
          context.arc(x, y, 4, 0, Math.PI * 2);
          context.fill();
        }
      }
    } else if (motif === 'petal') {
      for (let x = 130; x < surface.width; x += 220) {
        context.save();
        context.translate(x, 245);
        for (let petal = 0; petal < 6; petal++) {
          context.rotate(Math.PI / 3);
          context.beginPath();
          context.ellipse(0, 29, 8, 29, 0, 0, Math.PI * 2);
          context.stroke();
        }
        context.restore();
      }
    } else if (motif === 'ripple') {
      for (let y = 190; y <= 340; y += 36) {
        context.beginPath();
        context.moveTo(0, y);
        for (let x = 0; x <= surface.width; x += 8) {
          context.lineTo(x, y + Math.sin(x / 40) * 7);
        }
        context.stroke();
      }
    }
    if (message) {
      context.font = 'italic 39px Georgia, serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(message, surface.width / 2, 255, 720);
    }
    const texture = new THREE.CanvasTexture(surface);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }

  function makeVaseGeometry(THREE, shapeName) {
    const shape = shapes[shapeName] || shapes.signature;
    const sampleCount = 64;
    const radiusAt = t => {
      let index = 0;
      while (index < shape.length - 2 && t > shape[index + 1][0]) index++;
      const start = shape[index];
      const end = shape[index + 1];
      const amount = (t - start[0]) / (end[0] - start[0]);
      return start[1] + (end[1] - start[1]) * amount;
    };
    const profile = [new THREE.Vector2(0, 0), new THREE.Vector2(radiusAt(0) * 0.88, 0)];
    for (let row = 1; row <= sampleCount; row++) {
      const t = row / sampleCount;
      profile.push(new THREE.Vector2(radiusAt(t), t * 2.2));
    }
    profile.push(new THREE.Vector2(radiusAt(1) - 0.065, 2.2));
    for (let row = sampleCount - 1; row >= 2; row--) {
      const t = row / sampleCount;
      profile.push(new THREE.Vector2(Math.max(0.06, radiusAt(t) - 0.065), t * 2.2));
    }
    profile.push(new THREE.Vector2(radiusAt(0) * 0.7, 0.08), new THREE.Vector2(0, 0.08));
    const geometry = new THREE.LatheGeometry(profile, 96);
    if (shapeName === 'sculptural' || shapeName === 'cannelle' || shapeName === 'ondine') {
      const positions = geometry.attributes.position;
      for (let index = 0; index < positions.count; index++) {
        const x = positions.getX(index);
        const y = positions.getY(index);
        const z = positions.getZ(index);
        const angle = Math.atan2(z, x);
        const height = Math.sin(Math.PI * Math.min(1, y / 2.2));
        const wave = shapeName === 'cannelle'
          ? 0.035 * Math.cos(angle * 9)
          : shapeName === 'ondine'
            ? 0.055 * Math.sin(angle * 2 + 0.4)
            : 0.075 * Math.sin(angle * 2 + 0.4);
        const radius = Math.max(0.72, 1 + wave * height);
        positions.setXYZ(index, x * radius, y, z * radius);
      }
      positions.needsUpdate = true;
      geometry.computeVertexNormals();
    }
    return geometry;
  }

  function updateThreeView(canvas, THREE) {
    const view = threeViews.get(canvas);
    if (!view || !canvas.isConnected) return;
    const box = canvas.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) return;
    const chocolate = chocolateDetails[canvas.dataset.chocolate] || chocolateDetails.dark;
    const shape = canvas.dataset.shape || 'signature';
    const configuration = [shape, canvas.dataset.chocolate, canvas.dataset.message, canvas.dataset.motif].join('|');
    if (view.configuration !== configuration) {
      const geometry = makeVaseGeometry(THREE, shape);
      const texture = makeEngravingTexture(THREE, canvas.dataset.message || '', canvas.dataset.motif || 'none');
      view.vase.geometry.dispose();
      view.vase.material.map?.dispose();
      view.vase.geometry = geometry;
      view.vase.material.map = texture;
      view.vase.material.color.set(chocolate.color);
      view.vase.material.needsUpdate = true;
      view.configuration = configuration;
    }
    view.vase.scale.setScalar((Number(canvas.dataset.height) || 14) / 14);
    view.vase.rotation.y = Number(canvas.dataset.rotation) || 0;
    view.camera.position.z = 5.3 / Math.max(0.76, Math.min(1.3, Number(canvas.dataset.zoom) || 1));
    view.renderer.setSize(Math.round(box.width), Math.round(box.height), false);
    view.camera.aspect = box.width / box.height;
    view.camera.updateProjectionMatrix();
    view.renderer.render(view.scene, view.camera);
  }

  function ensureThreeView(canvas) {
    if (!canvas || !canvas.isConnected || threeViews.has(canvas) || pendingThreeViews.has(canvas)) return;
    pendingThreeViews.add(canvas);
    threeModulePromise ||= import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
    threeModulePromise.then(THREE => {
      pendingThreeViews.delete(canvas);
      if (!canvas.isConnected || !visibleThreeCanvases.has(canvas)) return;
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
      camera.position.set(0, 1.15, 5.3);
      camera.lookAt(0, 1.05, 0);
      scene.add(new THREE.HemisphereLight(0xffeed9, 0x51321f, 2.1));
      const keyLight = new THREE.DirectionalLight(0xffe6c6, 3.2);
      keyLight.position.set(-3, 5, 4);
      scene.add(keyLight);
      const fillLight = new THREE.DirectionalLight(0xffc98e, 1.2);
      fillLight.position.set(3, 2, -3);
      scene.add(fillLight);
      const ground = new THREE.Mesh(
        new THREE.CircleGeometry(0.85, 48),
        new THREE.MeshBasicMaterial({ color: 0x513a29, transparent: true, opacity: 0.12, depthWrite: false }),
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.025;
      scene.add(ground);
      const vase = new THREE.Mesh(
        makeVaseGeometry(THREE, canvas.dataset.shape || 'signature'),
        new THREE.MeshPhysicalMaterial({
          color: 0x563020,
          roughness: 0.3,
          metalness: 0,
          transparent: true,
          clearcoat: 0.22,
          clearcoatRoughness: 0.27,
        }),
      );
      vase.position.y = 0;
      scene.add(vase);
      threeViews.set(canvas, { THREE, renderer, scene, camera, vase, configuration: '' });
      updateThreeView(canvas, THREE);
    }).catch(error => {
      pendingThreeViews.delete(canvas);
      threeModulePromise = undefined;
      console.error('Le modèle 3D n’a pas pu être chargé.', error);
      canvas.setAttribute('aria-label', 'Aperçu 3D indisponible. Vérifiez votre connexion internet.');
      if (canvas.id === 'custom-canvas') showToast('Le configurateur 3D nécessite une connexion internet. Réessayez dans un instant.');
    });
  }

  function drawCanvas(canvas) {
    if (!canvas || !canvas.isConnected) return;
    if (!visibleThreeCanvases.has(canvas)) return;
    const view = threeViews.get(canvas);
    if (view) updateThreeView(canvas, view.THREE);
    else ensureThreeView(canvas);
  }

  const canvases = new Set(document.querySelectorAll('.vase-canvas'));
  const observer = new ResizeObserver(entries => entries.forEach(entry => drawCanvas(entry.target)));
  const visibilityObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    const canvas = entry.target;
    if (entry.isIntersecting) {
      visibleThreeCanvases.add(canvas);
      drawCanvas(canvas);
      return;
    }
    releaseThreeView(canvas);
  }), { rootMargin: '100px' });
  canvases.forEach(canvas => observer.observe(canvas));
  canvases.forEach(canvas => visibilityObserver.observe(canvas));

  function releaseThreeView(canvas, replaceCanvas = true) {
    visibleThreeCanvases.delete(canvas);
    pendingThreeViews.delete(canvas);
    const view = threeViews.get(canvas);
    if (view) {
      view.vase.geometry.dispose();
      view.vase.material.map?.dispose();
      view.vase.material.dispose();
      view.renderer.dispose();
      view.renderer.forceContextLoss();
      threeViews.delete(canvas);
    }
    if (view && replaceCanvas && canvas.isConnected && canvas !== customCanvas) {
      const replacement = canvas.cloneNode(false);
      canvas.replaceWith(replacement);
      observer.unobserve(canvas);
      visibilityObserver.unobserve(canvas);
      canvases.delete(canvas);
      canvases.add(replacement);
      observer.observe(replacement);
      visibilityObserver.observe(replacement);
    } else if (!replaceCanvas) {
      observer.unobserve(canvas);
      visibilityObserver.unobserve(canvas);
      canvases.delete(canvas);
    }
  }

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
    items.querySelectorAll('.vase-canvas').forEach(canvas => releaseThreeView(canvas, false));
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
      canvas.dataset.height = String(item.height);
      thumb.append(canvas);
      observer.observe(canvas);
      visibilityObserver.observe(canvas);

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
    canvas.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        const direction = event.key === 'ArrowLeft' ? -1 : 1;
        canvas.dataset.rotation = String((Number(canvas.dataset.rotation) || 0) + direction * .16);
        drawCanvas(canvas);
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        canvas.dataset.zoom = String(Math.min(1.3, (Number(canvas.dataset.zoom) || 1) + .08));
        drawCanvas(canvas);
      } else if (event.key === '-') {
        event.preventDefault();
        canvas.dataset.zoom = String(Math.max(.76, (Number(canvas.dataset.zoom) || 1) - .08));
        drawCanvas(canvas);
      }
    });
  }

  document.querySelector('#zoom-in').addEventListener('click', () => {
    customCanvas.dataset.zoom = String(Math.min(1.3, (Number(customCanvas.dataset.zoom) || 1) + .1));
    drawCanvas(customCanvas);
  });
  document.querySelector('#zoom-out').addEventListener('click', () => {
    customCanvas.dataset.zoom = String(Math.max(.76, (Number(customCanvas.dataset.zoom) || 1) - .1));
    drawCanvas(customCanvas);
  });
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
  document.querySelector('#generate-vase').addEventListener('click', () => {
    updateConfiguration();
    showToast('Votre vase personnalisé est prêt à être admiré.');
  });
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
