// Sticky Navbar functionality
const navbar = document.getElementById('navbar');

window.addEventListener('scroll', () => {
  if (window.scrollY > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
});

// Mobile menu toggling
const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
const mobileNavOverlay = document.querySelector('.mobile-nav-overlay');
const mobileLinks = document.querySelectorAll('.mobile-nav-links a');

function toggleMenu() {
  const isActive = mobileNavOverlay.classList.contains('active');
  
  if (isActive) {
    mobileNavOverlay.classList.remove('active');
    mobileMenuBtn.classList.remove('active');
    document.body.style.overflow = 'auto'; // allow scrolling
  } else {
    mobileNavOverlay.classList.add('active');
    mobileMenuBtn.classList.add('active');
    document.body.style.overflow = 'hidden'; // prevent scrolling
    // If we open menu, make navbar transparent or maintain color?
    // Let's keep it handled by scrolled class, but maybe ensure visibility.
  }
}

mobileMenuBtn.addEventListener('click', toggleMenu);

// Close menu when a link is clicked
mobileLinks.forEach(link => {
  link.addEventListener('click', () => {
    toggleMenu();
  });
});

// Smooth scrolling for anchor links (fallback for browsers not supporting CSS smooth scroll)
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const targetId = this.getAttribute('href');
        if(targetId === '#') return;
        
        const targetElement = document.querySelector(targetId);
        
        if (targetElement) {
            e.preventDefault();
            const navbarHeight = navbar.offsetHeight;
            const targetPosition = targetElement.getBoundingClientRect().top + window.scrollY - navbarHeight;
            
            window.scrollTo({
                top: targetPosition,
                behavior: 'smooth'
            });
        }
    });
});

// Backend Integration & Shopping Cart Logic
const backendUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' && window.location.port === '5174' 
                   ? 'http://localhost:3000/api' : '/api';
let cart = [];

// Fetch Menu Items
async function fetchMenu() {
  try {
    const response = await fetch(`${backendUrl}/menu`);
    const menuItems = await response.json();
    renderMenu(menuItems);
  } catch (error) {
    console.error('Error fetching menu:', error);
    document.getElementById('menu-grid').innerHTML = '<p>Failed to load menu. Please try again later.</p>';
  }
}

function renderMenu(items) {
  const menuGrid = document.getElementById('menu-grid');
  menuGrid.innerHTML = items.map(item => {
    const outOfStock = !item.is_available;
    return `
    <div class="menu-card ${outOfStock ? 'out-of-stock' : ''}">
      <div class="card-img-wrapper">
        <img src="${item.image}" alt="${item.name}" />
        ${item.tag && !outOfStock ? `<div class="card-tag">${item.tag}</div>` : ''}
        ${outOfStock ? `<div class="out-of-stock-badge">Out of Stock</div>` : ''}
      </div>
      <div class="card-body">
        <h3 class="card-title">${item.name}</h3>
        <p class="card-desc">${item.description}</p>
        <div style="display:flex; justify-content: space-between; align-items:center; margin-top: 1rem;">
          <span style="font-weight:bold; color:var(--co-accent); font-size:1.2rem;">₹${item.price}</span>
          <button class="btn btn-primary" style="padding: 8px 16px; font-size: 0.9rem;" 
            ${outOfStock ? 'disabled' : `onclick="addToCart(${item.id}, '${item.name}', ${item.price})"`}>
            ${outOfStock ? 'Unavailable' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </div>
  `}).join('');
}

// Shopping Cart Functions
window.addToCart = function(id, name, price) {
  const existingItem = cart.find(item => item.id === id);
  if (existingItem) {
    existingItem.qty++;
  } else {
    cart.push({ id, name, price, qty: 1 });
  }
  updateCartUI();
  
  // Quick visual feedback
  const cartBtn = document.getElementById('cart-btn');
  cartBtn.style.transform = 'scale(1.2)';
  setTimeout(() => cartBtn.style.transform = 'scale(1)', 200);
}

window.updateQty = function(id, change) {
  const item = cart.find(item => item.id === id);
  if (item) {
    item.qty += change;
    if (item.qty <= 0) {
      cart = cart.filter(i => i.id !== id);
    }
  }
  updateCartUI();
}

function updateCartUI() {
  const cartCount = document.getElementById('cart-count');
  const cartItems = document.getElementById('cart-items');
  const totalAmount = document.getElementById('total-amount');
  
  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalCost = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  
  cartCount.textContent = totalQty;
  totalAmount.textContent = totalCost;
  
  if (cart.length === 0) {
    cartItems.innerHTML = '<p style="text-align:center; margin-top: 2rem; color: #888;">Your cart is empty.</p>';
  } else {
    cartItems.innerHTML = cart.map(item => `
      <div class="cart-item">
        <div class="cart-item-info">
          <h4>${item.name}</h4>
          <span class="cart-item-price">₹${item.price}</span>
        </div>
        <div class="cart-item-qty">
          <button onclick="updateQty(${item.id}, -1)">-</button>
          <span>${item.qty}</span>
          <button onclick="updateQty(${item.id}, 1)">+</button>
        </div>
      </div>
    `).join('');
  }
}

// Cart Modal Toggles
const cartBtn = document.getElementById('cart-btn');
const cartModal = document.getElementById('cart-modal');
const closeCartBtn = document.getElementById('close-cart');

// Checkout Multi-step flow
const viewItems = document.getElementById('cart-view-items');
const viewDetails = document.getElementById('cart-view-details');
const viewPayment = document.getElementById('cart-view-payment');
const viewSuccess = document.getElementById('cart-view-success');

const btnProceedDetails = document.getElementById('checkout-proceed-btn');
const btnBackCart = document.getElementById('back-to-cart-btn');
const btnProceedPayment = document.getElementById('checkout-payment-btn');
const btnBackDetails = document.getElementById('back-to-details-btn');
const btnFinalOrder = document.getElementById('place-final-order-btn');
const btnSuccessClose = document.getElementById('success-close-btn');

// Show/Hide details based on Order Type
document.getElementById('order-type').addEventListener('change', (e) => {
  const addressGroup = document.getElementById('address-group');
  if(e.target.value === 'delivery') {
    addressGroup.style.display = 'block';
  } else {
    addressGroup.style.display = 'none';
  }
});

function showView(viewElement) {
  [viewItems, viewDetails, viewPayment, viewSuccess].forEach(el => el.style.display = 'none');
  viewElement.style.display = viewElement === viewItems ? 'flex' : 'block';
}

btnProceedDetails.addEventListener('click', () => {
  if(cart.length === 0) return alert("Your cart is empty.");
  showView(viewDetails);
});

btnBackCart.addEventListener('click', () => showView(viewItems));

btnProceedPayment.addEventListener('click', () => {
  const name = document.getElementById('cust-name').value;
  const phone = document.getElementById('cust-phone').value;
  const orderType = document.getElementById('order-type').value;
  const address = document.getElementById('cust-address').value;
  
  if(!name || !phone) return alert("Please provide your name and phone number.");
  if(orderType === 'delivery' && !address) return alert("Please provide delivery address.");
  
  const totalCost = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  document.getElementById('final-pay-amount').textContent = totalCost;
  showView(viewPayment);
});

btnBackDetails.addEventListener('click', () => showView(viewDetails));

btnFinalOrder.addEventListener('click', async () => {
  const totalCost = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const name = document.getElementById('cust-name').value;
  const phone = document.getElementById('cust-phone').value;
  const orderType = document.getElementById('order-type').value;
  const address = document.getElementById('cust-address').value;

  try {
    btnFinalOrder.textContent = 'Processing...';
    btnFinalOrder.disabled = true;
    
    const response = await fetch(`${backendUrl}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        items: cart, 
        totalAmount: totalCost,
        customerName: name,
        phone: phone,
        orderType: orderType,
        address: orderType === 'delivery' ? address : null,
        paymentStatus: 'Paid'
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      document.getElementById('success-order-id').textContent = '#' + data.order.orderId;
      cart = [];
      updateCartUI();
      showView(viewSuccess);
    } else {
      const err = await response.json();
      alert("Error: " + err.error);
    }
  } catch (err) {
    alert("Network error processing payment.");
  } finally {
    btnFinalOrder.textContent = `Pay ₹${totalCost}`;
    btnFinalOrder.disabled = false;
  }
});

cartBtn.addEventListener('click', () => {
  cartModal.classList.add('active');
  showView(viewItems); // Always open directly to items
});

closeCartBtn.addEventListener('click', () => cartModal.classList.remove('active'));

btnSuccessClose.addEventListener('click', () => {
  cartModal.classList.remove('active');
  setTimeout(() => showView(viewItems), 500);
});

// Tracking Logic & Simulated Map
const trackingModal = document.getElementById('tracking-modal');
const closeTrackingBtn = document.getElementById('close-tracking');
const trackInputView = document.getElementById('tracking-input-view');
const trackStatusView = document.getElementById('tracking-status-view');
const submitTrackBtn = document.getElementById('submit-track-btn');
const backToTrackInputBtn = document.getElementById('back-to-track-input');
let trackingMap = null;
let trackingMarker = null;
let trackingRoute = null;

document.querySelectorAll('.open-tracking-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    if(mobileNavOverlay.classList.contains('active')) toggleMenu(); // close mobile menu if open
    trackingModal.classList.add('active');
    trackInputView.style.display = 'block';
    trackStatusView.style.display = 'none';
  });
});

closeTrackingBtn.addEventListener('click', () => {
  trackingModal.classList.remove('active');
});
backToTrackInputBtn.addEventListener('click', () => {
  trackInputView.style.display = 'block';
  trackStatusView.style.display = 'none';
});

submitTrackBtn.addEventListener('click', async () => {
  const orderId = document.getElementById('track-order-id').value.trim().toUpperCase();
  if(!orderId) return;

  const errorEl = document.getElementById('track-error');
  try {
    submitTrackBtn.textContent = 'Searching...';
    submitTrackBtn.disabled = true;
    errorEl.style.display = 'none';

    const res = await fetch(`${backendUrl}/orders/${orderId}`);
    if(res.ok) {
      const order = await res.json();
      renderTrackingStatus(order);
    } else {
      errorEl.style.display = 'block';
    }
  } catch(e) {
    errorEl.textContent = "Network Error";
    errorEl.style.display = 'block';
  } finally {
    submitTrackBtn.textContent = 'Track Order';
    submitTrackBtn.disabled = false;
  }
});

function renderTrackingStatus(order) {
  document.getElementById('display-track-id').textContent = '#' + (order.orderId || order.id);
  
  // Reset steps
  const steps = ['confirmed', 'preparing', 'delivery', 'completed'];
  steps.forEach(s => {
    document.getElementById(`step-${s}`).classList.remove('active', 'completed');
  });

  const status = order.status;
  
  if (status === 'Confirmed' || status === 'Pending') {
    document.getElementById('step-confirmed').classList.add('active');
  } else if (status === 'Preparing') {
    document.getElementById('step-confirmed').classList.add('completed');
    document.getElementById('step-preparing').classList.add('active');
  } else if (status === 'Out for Delivery') {
    document.getElementById('step-confirmed').classList.add('completed');
    document.getElementById('step-preparing').classList.add('completed');
    document.getElementById('step-delivery').classList.add('active');
  } else if (status === 'Completed') {
    steps.forEach(s => document.getElementById(`step-${s}`).classList.add('completed'));
  }

  // Handle Delivery Driver Info
  const driverContainer = document.getElementById('driver-details-container');
  if(status === 'Out for Delivery' && order.deliveryBoyName) {
    driverContainer.style.display = 'block';
    document.getElementById('driver-name-text').textContent = order.deliveryBoyName;
    document.getElementById('driver-phone-text').textContent = order.deliveryBoyPhone;
    document.getElementById('driver-vehicle-text').textContent = order.vehicleId;
    document.getElementById('driver-avatar-img').src = `https://ui-avatars.com/api/?name=${order.deliveryBoyName}&background=random&size=60`;
    
    // Simulate Map Tracker
    setTimeout(() => initSimulatedMap(), 200);
  } else {
    driverContainer.style.display = 'none';
  }

  trackInputView.style.display = 'none';
  trackStatusView.style.display = 'block';
}

function initSimulatedMap() {
  if (trackingMap) {
    trackingMap.remove();
  }
  
  // Restaurant coordinates (simulated)
  const startLoc = [16.2300, 80.5500]; // near Vignan University
  const endLoc = [16.2450, 80.5600];   // destination

  trackingMap = L.map('tracking-map', {zoomControl: false}).setView(startLoc, 14);
  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    maxZoom: 19
  }).addTo(trackingMap);

  const homeIcon = L.icon({
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/25/25694.png',
    iconSize: [24, 24]
  });
  const carIcon = L.icon({
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/3204/3204099.png',
    iconSize: [36, 36],
    iconAnchor: [18, 18]
  });

  L.marker(startLoc, {icon: homeIcon}).addTo(trackingMap).bindPopup("Krishna's Kitchen").openPopup();
  L.marker(endLoc).addTo(trackingMap);

  // Draw simulated route line
  trackingRoute = L.polyline([startLoc, endLoc], {color: 'var(--co-accent)', weight: 4, dashArray: '5, 10'}).addTo(trackingMap);
  trackingMap.fitBounds(trackingRoute.getBounds(), {padding: [20, 20]});

  // Animated marker
  trackingMarker = L.marker(startLoc, {icon: carIcon}).addTo(trackingMap);

  // Animate the driver
  let progress = 0;
  const animationInterval = setInterval(() => {
    progress += 0.05;
    if(progress > 1) progress = 1;
    
    const curLat = startLoc[0] + (endLoc[0] - startLoc[0]) * progress;
    const curLng = startLoc[1] + (endLoc[1] - startLoc[1]) * progress;
    
    trackingMarker.setLatLng([curLat, curLng]);
    trackingMap.panTo([curLat, curLng], {animate: true, duration: 0.5});
    
    if(progress >= 1) clearInterval(animationInterval);
  }, 1000);
}

// Init
fetchMenu();
updateCartUI();
