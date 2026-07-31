// app.js
const { createApp, ref, computed, onMounted, watch } = Vue;

createApp({
  setup() {
    const searchQuery = ref('');
    const activeFilter = ref('all');
    const isCartOpen = ref(false);
    const isFavoritesOpen = ref(false); // Modal / Drawer de favoritos
    const cart = ref([]);
    const products = ref(initialProducts);
    

    // 🌟 ESTADO DE FAVORITOS (Persistente en localStorage)
    const favorites = ref([]);

    onMounted(() => {
      const savedFavs = localStorage.getItem('camisetas_favorites');
      if (savedFavs) {
        try { favorites.value = JSON.parse(savedFavs); } catch (e) { favorites.value = []; }
      }
    });

    watch(favorites, (newFavs) => {
      localStorage.setItem('camisetas_favorites', JSON.stringify(newFavs));
    }, { deep: true });

    const toggleFavorite = (productId) => {
      const idx = favorites.value.indexOf(productId);
      if (idx === -1) {
        favorites.value.push(productId);
      } else {
        favorites.value.splice(idx, 1);
      }
    };

    const isFavorite = (productId) => favorites.value.includes(productId);

    const favoriteProducts = computed(() => {
      return products.value.filter(p => favorites.value.includes(p.id));
    });

    // Estados de Modales Auxiliares
    const isSizeGuideOpen = ref(false);
    const isFaqOpen = ref(false);

    // Selección Método de Entrega en Carrito
    const deliveryMethod = ref('retiro');

    // Estado Modal de Producto & Carrusel
    const selectedProduct = ref(null);
    const selectedSize = ref('');
    const currentImageIndex = ref(0);

    // Personalización / Estampado
    const hasCustomization = ref(false);
    const customName = ref('');
    const customNumber = ref('');
    const CUSTOMIZATION_PRICE = 3000;

    // Gestos Táctiles (Swipe)
    const touchStartX = ref(0);
    const touchEndX = ref(0);

 // En app.js dentro del setup()

const filterOptions = [
  { label: 'Todas', value: 'all' },
  { label: ' Entrega Inmediata', value: 'stock' },
  { label: 'Conjunto de Niños', value: 'ninos' },
  { label: ' Camisetas Retro', value: 'retro' },
  { label: ' Básquetball', value: 'basquetball' },
  { label: ' Camisetas Sin Manga', value: 'sin_manga' },
  { label: ' Premium Quality', value: 'premium' },
  { label: ' Réplicas No Premium', value: 'no_premium' },
  { label: ' Buzos Deportivos', value: 'buzos' },
  { label: ' Short Premium', value: 'shorts' },
  { label: ' Polerones', value: 'polerones' }
];

const filteredProducts = computed(() => {
  return products.value.filter(product => {
    const query = searchQuery.value.toLowerCase().trim();
    const matchesSearch = !query || 
      product.name.toLowerCase().includes(query) || 
      product.league.toLowerCase().includes(query);
    
    let matchesFilter = true;
    if (activeFilter.value === 'stock') {
      matchesFilter = product.inStock;
    } else if (activeFilter.value !== 'all') {
      matchesFilter = product.category === activeFilter.value;
    }

    return matchesSearch && matchesFilter;
  });
});
    const scrollToLocation = () => {
      const el = document.getElementById('location');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    };

    const openProductModal = (product) => {
      selectedProduct.value = product;
      currentImageIndex.value = 0;
      selectedSize.value = product.sizes ? product.sizes[0] : 'Única';
      hasCustomization.value = false;
      customName.value = '';
      customNumber.value = '';
    };

    const closeProductModal = () => { selectedProduct.value = null; };

    const currentImage = computed(() => {
      if (!selectedProduct.value) return '';
      const imgs = selectedProduct.value.images && selectedProduct.value.images.length 
        ? selectedProduct.value.images 
        : [selectedProduct.value.image];
      return imgs[currentImageIndex.value] || selectedProduct.value.image;
    });

    const nextImage = () => {
      if (!selectedProduct.value?.images?.length) return;
      currentImageIndex.value = (currentImageIndex.value + 1) % selectedProduct.value.images.length;
    };

    const prevImage = () => {
      if (!selectedProduct.value?.images?.length) return;
      currentImageIndex.value = (currentImageIndex.value - 1 + selectedProduct.value.images.length) % selectedProduct.value.images.length;
    };

    const handleTouchStart = (e) => { touchStartX.value = e.changedTouches[0].screenX; };
    const handleTouchEnd = (e) => {
      touchEndX.value = e.changedTouches[0].screenX;
      const distance = touchEndX.value - touchStartX.value;
      if (Math.abs(distance) > 40) {
        if (distance < 0) nextImage();
        else prevImage();
      }
    };

    const addToCart = (product, size = null) => {
      const sizeToUse = size || (product.sizes ? product.sizes[0] : 'S/T');
      const isCustom = hasCustomization.value && (customName.value.trim() || customNumber.value.trim());
      
      const stampText = isCustom 
        ? `${customName.value.toUpperCase().trim()} #${customNumber.value.trim()}` 
        : null;

      const unitPrice = product.price + (isCustom ? CUSTOMIZATION_PRICE : 0);
      const cartItemId = `${product.id}-${sizeToUse}-${stampText || 'sin-estampado'}`;

      const item = cart.value.find(i => i.cartItemId === cartItemId);
      if (item) {
        item.quantity++;
      } else {
        cart.value.push({ 
          ...product, 
          cartItemId, 
          selectedSize: sizeToUse,
          stampText,
          unitPrice,
          quantity: 1 
        });
      }

      if (selectedProduct.value) closeProductModal();
      if (isFavoritesOpen.value) isFavoritesOpen.value = false;
      isCartOpen.value = true;
    };

    const updateQuantity = (cartItemId, change) => {
      const item = cart.value.find(i => i.cartItemId === cartItemId);
      if (item) {
        item.quantity += change;
        if (item.quantity <= 0) removeFromCart(cartItemId);
      }
    };

    const removeFromCart = (cartItemId) => {
      cart.value = cart.value.filter(i => i.cartItemId !== cartItemId);
    };

    const cartTotalCount = computed(() => cart.value.reduce((sum, item) => sum + item.quantity, 0));
    const cartTotalPrice = computed(() => cart.value.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0));

    const formatPrice = (val) => val.toLocaleString('es-CL');

    const checkoutWhatsApp = () => {
      if (cart.value.length === 0) return;

      let msg = "Hola, me gustaría pedir las siguientes camisetas en Camisetas Concepción:\n\n";
      cart.value.forEach(i => {
        const tipo = i.inStock ? "(Entrega Inmediata)" : "(Bajo Pedido)";
        const estampadoInfo = i.stampText ? ` [Estampado: ${i.stampText}]` : '';
        msg += `• ${i.quantity}x ${i.name} [Talla ${i.selectedSize}]${estampadoInfo} ${tipo} - $${formatPrice(i.unitPrice * i.quantity)}\n`;
      });

      msg += `\n*Método de Entrega:* ${deliveryMethod.value === 'retiro' ? '📍 Retiro Presencial (Collao 971, Concepción)' : '🚚 Envío por Pagar (Starken/Chilexpress)'}`;
      msg += `\n*Total Estimado:* $${formatPrice(cartTotalPrice.value)}\n\n`;
      msg += "Quedo atento para coordinar el pago y la entrega.";

      window.open(`https://wa.me/56936910233?text=${encodeURIComponent(msg)}`, '_blank');
    };

    return {
      searchQuery,
      activeFilter,
      filterOptions,
      products,
      filteredProducts,
      favorites,
      favoriteProducts,
      isFavoritesOpen,
      toggleFavorite,
      isFavorite,
      cart,
      isCartOpen,
      cartTotalCount,
      cartTotalPrice,
      selectedProduct,
      currentImage,
      currentImageIndex,
      selectedSize,
      hasCustomization,
      customName,
      customNumber,
      CUSTOMIZATION_PRICE,
      isSizeGuideOpen,
      isFaqOpen,
      deliveryMethod,
      scrollToLocation,
      openProductModal,
      closeProductModal,
      nextImage,
      prevImage,
      handleTouchStart,
      handleTouchEnd,
      addToCart,
      updateQuantity,
      removeFromCart,
      formatPrice,
      checkoutWhatsApp
    };
  }
}).mount('#app');