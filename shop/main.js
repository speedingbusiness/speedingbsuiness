// Default Product Data (used if DB is empty)
const defaultProducts = [
    {
        id: 1,
        title: "Quantum Headphones",
        price: 299.99,
        image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=800",
        category: "audio"
    },
    {
        id: 2,
        title: "Aura Smart Watch",
        price: 199.50,
        image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&q=80&w=800",
        category: "wearables"
    },
    {
        id: 3,
        title: "Zenith Laptop",
        price: 1299.00,
        image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&q=80&w=800",
        category: "computers"
    },
    {
        id: 4,
        title: "Echo Portable Speaker",
        price: 89.99,
        image: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&q=80&w=800",
        category: "audio"
    },
    {
        id: 5,
        title: "Vision VR Headset",
        price: 450.00,
        image: "https://images.unsplash.com/photo-1622979135225-d2ba269cf1ac?auto=format&fit=crop&q=80&w=800",
        category: "wearables"
    },
    {
        id: 6,
        title: "Orbit Mechanical Keyboard",
        price: 140.00,
        image: "https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&q=80&w=800",
        category: "computers"
    }
];

const defaultCategories = [
    { id: 'audio', name: 'Audio' },
    { id: 'wearables', name: 'Wearables' },
    { id: 'computers', name: 'Computers' }
];

let products = [];
let categories = [];

let cart = [];
let currentCategory = 'all';

// DOM Elements
const productGrid = document.getElementById('product-grid');
const categoryList = document.getElementById('category-list');
const cartIcon = document.getElementById('cart-icon');
const cartOverlay = document.getElementById('cart-overlay');
const closeCartBtn = document.getElementById('close-cart');
const cartItemsContainer = document.getElementById('cart-items');
const cartCountElement = document.getElementById('cart-count');
const totalPriceElement = document.getElementById('total-price');

// Render Products
function renderProducts(filterCategory = currentCategory) {
    currentCategory = filterCategory;
    if (!productGrid) return; // safety
    productGrid.innerHTML = '';
    
    // If on homepage, limit to 4 featured products. If on shop page, use filter.
    const isHomePage = window.location.pathname.endsWith('index.html') || window.location.pathname === '/';
    
    let displayProducts = products;
    if (filterCategory !== 'all') {
        displayProducts = displayProducts.filter(p => {
            if (p.categories && Array.isArray(p.categories)) {
                return p.categories.includes(filterCategory);
            }
            return p.category === filterCategory;
        });
    }
    
    if (isHomePage) {
        displayProducts = displayProducts.slice(0, 4); // Show only top 4 on home
    }

    if (displayProducts.length === 0) {
        productGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-muted);">No products found in this category.</p>';
        return;
    }
    
    displayProducts.forEach(product => {
        const productEl = document.createElement('div');
        productEl.classList.add('product-card');
        
        // Setup Media Array (primary image + additional media)
        const mediaArray = [product.image];
        if (product.media && Array.isArray(product.media)) {
            mediaArray.push(...product.media);
        }

        let galleryHTML = '';
        if (mediaArray.length > 1) {
            galleryHTML = `
                <button class="gallery-arrow left" onclick="cycleImage(event, this, -1, '${encodeURIComponent(JSON.stringify(mediaArray))}')"><i class="fa-solid fa-chevron-left"></i></button>
                <button class="gallery-arrow right" onclick="cycleImage(event, this, 1, '${encodeURIComponent(JSON.stringify(mediaArray))}')"><i class="fa-solid fa-chevron-right"></i></button>
            `;
        }

        productEl.innerHTML = `
            <div class="product-image-wrapper" onclick="openProductModal(${product.id})">
                <img src="${product.image}" alt="${product.title}" class="product-image card-img" loading="lazy" data-current-index="0">
                ${galleryHTML}
                
                <div class="product-hover-overlay" onclick="event.stopPropagation()">
                    <button class="hover-btn hover-add" onclick="addToCartHover(event, ${product.id})">Add to Cart</button>
                    <button class="hover-btn hover-buy" onclick="buyNow(event, ${product.id})">Buy Now</button>
                </div>
            </div>
            <div class="product-info">
                <h3 class="product-title">${product.title}</h3>
                <div class="product-price">$${product.price.toFixed(2)}</div>
            </div>
        `;
        
        productGrid.appendChild(productEl);
    });
}

// Global hook for the hover add to cart so it doesn't trigger modal popup
window.addToCartHover = function(event, id) {
    event.stopPropagation();
    addToCart(id);
    const btn = event.target;
    const oldText = btn.innerText;
    btn.innerText = 'Added!';
    setTimeout(() => btn.innerText = oldText, 1000);
}

// Global hook for Buy Now (Single Item Checkout)
window.buyNow = function(event, id) {
    event.stopPropagation();
    const product = products.find(p => p.id === id);
    if (!product) return;
    
    // Format text
    const textList = `Order Details:\n- 1x ${product.title} ($${product.price.toFixed(2)})\nTotal: $${product.price.toFixed(2)}`;
    
    // Open checkout flow
    openCheckoutModal(textList);
}

// Side Cart Checkout (Whole Cart)
document.getElementById('checkout-btn').addEventListener('click', () => {
    if (cart.length === 0) {
        alert('Cart is empty!');
        return;
    }
    
    let textList = "Order Details:\n";
    let total = 0;
    
    cart.forEach(item => {
        const product = products.find(p => p.id === item.id);
        if (product) {
            const itemTotal = product.price * item.quantity;
            textList += `- ${item.quantity}x ${product.title} ($${itemTotal.toFixed(2)})\n`;
            total += itemTotal;
        }
    });
    
    textList += `\nTotal: $${total.toFixed(2)}`;
    
    // Close cart panel
    document.getElementById('cart-overlay').classList.remove('active');
    
    openCheckoutModal(textList);
});

// Checkout Flow Logic
let currentClipboardText = '';

window.openCheckoutModal = function(textList) {
    currentClipboardText = textList;
    
    let modalOverlay = document.getElementById('checkout-modal-overlay');
    if (!modalOverlay) {
        modalOverlay = document.createElement('div');
        modalOverlay.id = 'checkout-modal-overlay';
        modalOverlay.classList.add('checkout-modal-overlay');
        document.body.appendChild(modalOverlay);
        
        modalOverlay.addEventListener('click', (e) => {
            if(e.target === modalOverlay) closeCheckoutModal();
        });
    }

    modalOverlay.innerHTML = `
        <div class="checkout-modal">
            <button class="modal-close-btn" onclick="closeCheckoutModal()"><i class="fa-solid fa-xmark"></i></button>
            
            <div id="checkout-step-1" class="checkout-step active">
                <h2 style="margin-bottom: 1rem;">Choose Checkout Method</h2>
                <div class="clipboard-status" id="clipboard-status-msg">
                    <i class="fa-solid fa-clock-rotate-left"></i> Loading...
                </div>
                
                <button class="social-btn btn-whatsapp" onclick="checkoutWhatsApp()">
                    <i class="fa-brands fa-whatsapp"></i> Checkout via WhatsApp
                </button>
                <button class="social-btn btn-instagram" onclick="checkoutInstagramStep()">
                    <i class="fa-brands fa-instagram"></i> Checkout via Instagram
                </button>
            </div>

            <div id="checkout-step-insta" class="checkout-step">
                <h2 style="margin-bottom: 1rem;">Instagram Checkout</h2>
                <p style="color:var(--text-muted); margin-bottom: 1.5rem;">
                    1. Click the button below to visit our Instagram profile.<br>
                    2. Send us a direct message.<br>
                    3. <strong>Paste your clipboard</strong> to send us your order details!
                </p>
                <button class="cta-btn" style="width:100%;" onclick="checkoutInstagramFinal()">
                    <i class="fa-brands fa-instagram"></i> Go to Instagram Profile
                </button>
                <button style="background:transparent; border:none; color:var(--text-muted); margin-top:1rem; cursor:pointer;" onclick="checkoutBackToStart()">Back</button>
            </div>
        </div>
    `;

    void modalOverlay.offsetWidth;
    modalOverlay.classList.add('active');
    
    // Attempt copy
    copyToClipboard(currentClipboardText);
}

window.closeCheckoutModal = function() {
    const el = document.getElementById('checkout-modal-overlay');
    if(el) el.classList.remove('active');
}

window.copyToClipboard = function(text) {
    navigator.clipboard.writeText(text).then(() => {
        const msgList = document.getElementById('clipboard-status-msg');
        if(msgList) {
            msgList.innerHTML = `<i class="fa-solid fa-check"></i> Order list copied to clipboard!`;
            msgList.style.color = '#25D366';
        }
    }).catch(err => {
        const msgList = document.getElementById('clipboard-status-msg');
        if(msgList) {
            msgList.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> Could not auto-copy. Please manually copy later.`;
            msgList.style.color = '#ef4444';
        }
    });
}

// WhatsApp Branch
// NOTE: Provide a real number later
const WHATSAPP_NUM = '1234567890'; 
window.checkoutWhatsApp = function() {
    // URL Encode the "remove this..." prefix
    const msg = encodeURIComponent("remove this and paste the list copied to ur clipboard");
    const url = `https://wa.me/${WHATSAPP_NUM}?text=${msg}`;
    window.open(url, '_blank');
}

// Instagram Branch
// NOTE: Provide real profile later
const INSTAGRAM_URL = 'https://instagram.com/yourprofile';
window.checkoutInstagramStep = function() {
    document.getElementById('checkout-step-1').classList.remove('active');
    document.getElementById('checkout-step-insta').classList.add('active');
}

window.checkoutInstagramFinal = function() {
    window.open(INSTAGRAM_URL, '_blank');
}

window.checkoutBackToStart = function() {
    document.getElementById('checkout-step-insta').classList.remove('active');
    document.getElementById('checkout-step-1').classList.add('active');
}

// Global hook for Image Cycling
window.cycleImage = function(event, btnElement, direction, mediaArrayString) {
    event.stopPropagation();
    const mediaArray = JSON.parse(decodeURIComponent(mediaArrayString));
    const wrapper = btnElement.closest('.product-image-wrapper');
    const imgEl = wrapper.querySelector('.card-img');
    
    let currentIndex = parseInt(imgEl.dataset.currentIndex || '0');
    currentIndex += direction;
    
    if (currentIndex >= mediaArray.length) currentIndex = 0;
    if (currentIndex < 0) currentIndex = mediaArray.length - 1;
    
    imgEl.dataset.currentIndex = currentIndex;
    imgEl.src = mediaArray[currentIndex];
}

// Global hook for opening Modal
window.openProductModal = function(id) {
    const product = products.find(p => p.id === id);
    if (!product) return;

    // Check if modal container exists, if not create it
    let modalOverlay = document.getElementById('product-modal-overlay');
    if (!modalOverlay) {
        modalOverlay = document.createElement('div');
        modalOverlay.id = 'product-modal-overlay';
        modalOverlay.classList.add('product-modal-overlay');
        document.body.appendChild(modalOverlay);
        
        modalOverlay.addEventListener('click', (e) => {
            if(e.target === modalOverlay) closeProductModal();
        });
    }

    const mediaArray = [product.image];
    if (product.media && Array.isArray(product.media)) {
        mediaArray.push(...product.media);
    }

    let galleryHTML = '';
    if (mediaArray.length > 1) {
        galleryHTML = `
            <button class="gallery-arrow left" onclick="cycleImage(event, this, -1, '${encodeURIComponent(JSON.stringify(mediaArray))}')"><i class="fa-solid fa-chevron-left"></i></button>
            <button class="gallery-arrow right" onclick="cycleImage(event, this, 1, '${encodeURIComponent(JSON.stringify(mediaArray))}')"><i class="fa-solid fa-chevron-right"></i></button>
        `;
    }

    modalOverlay.innerHTML = `
        <div class="product-modal">
            <button class="modal-close-btn" onclick="closeProductModal()"><i class="fa-solid fa-xmark"></i></button>
            <div class="modal-image-section">
                <div class="product-image-wrapper" style="cursor:default;">
                    <img src="${product.image}" class="modal-main-img card-img" data-current-index="0">
                    ${galleryHTML}
                </div>
            </div>
            <div class="modal-info-section">
                <h2 class="modal-title">${product.title}</h2>
                <div class="modal-price">$${product.price.toFixed(2)}</div>
                <div class="modal-desc">${product.description || 'No description available for this premium product.'}</div>
                <div class="modal-actions">
                    <button class="hover-btn hover-add" style="padding:1rem;" onclick="addToCartHover(event, ${product.id})">Add to Cart</button>
                    <button class="hover-btn hover-buy" style="padding:1rem;" onclick="buyNow(event, ${product.id})">Buy Now</button>
                </div>
            </div>
        </div>
    `;

    // Force reflow then add active for animation
    void modalOverlay.offsetWidth;
    modalOverlay.classList.add('active');
}

window.closeProductModal = function() {
    const modalOverlay = document.getElementById('product-modal-overlay');
    if (modalOverlay) {
        modalOverlay.classList.remove('active');
    }
}

// Render Categories (Only on Shop page)
function renderCategories() {
    if (!categoryList) return;
    
    // Keep 'All Products'
    categoryList.innerHTML = '<li><button class="category-btn active" data-category="all">All Products</button></li>';
    
    categories.forEach(cat => {
        const li = document.createElement('li');
        li.innerHTML = `<button class="category-btn" data-category="${cat.id}">${cat.name}</button>`;
        categoryList.appendChild(li);
    });

    // Category button clicks
    document.querySelectorAll('.category-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Remove active from all
            document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
            // Add to clicked
            e.target.classList.add('active');
            
            const selectedCat = e.target.dataset.category;
            renderProducts(selectedCat);
        });
    });
}

// Cart Logic
function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    
    updateCartUI();
    renderProducts(currentCategory);
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    updateCartUI();
    renderProducts(currentCategory);
}

function changeQuantity(productId, delta) {
    const item = cart.find(item => item.id === productId);
    if (item) {
        item.quantity += delta;
        if (item.quantity <= 0) {
            removeFromCart(productId);
        } else {
            updateCartUI();
            renderProducts(currentCategory);
        }
    }
}

function updateCartUI() {
    if (!cartIcon) return; // Exit if cart elements don't exist

    // Update count
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCountElement.innerText = totalItems;
    
    // Update Items
    cartItemsContainer.innerHTML = '';
    
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p class="empty-cart-msg">Your cart is empty.</p>';
    } else {
        cart.forEach(item => {
            const itemEl = document.createElement('div');
            itemEl.classList.add('cart-item');
            
            itemEl.innerHTML = `
                <img src="${item.image}" alt="${item.title}" class="cart-item-img">
                <div class="cart-item-details">
                    <div class="cart-item-title">${item.title}</div>
                    <div class="cart-item-price">$${(item.price * item.quantity).toFixed(2)}</div>
                </div>
                <div class="cart-item-controls">
                    <button class="qty-btn minus" data-id="${item.id}">-</button>
                    <span class="qty">${item.quantity}</span>
                    <button class="qty-btn plus" data-id="${item.id}">+</button>
                    <button class="remove-btn" data-id="${item.id}"><i class="fa-solid fa-trash"></i></button>
                </div>
            `;
            
            cartItemsContainer.appendChild(itemEl);
        });
        
        // Add events for cart controls
        document.querySelectorAll('.qty-btn.minus').forEach(btn => {
            btn.addEventListener('click', (e) => changeQuantity(parseInt(e.target.dataset.id), -1));
        });
        document.querySelectorAll('.qty-btn.plus').forEach(btn => {
            btn.addEventListener('click', (e) => changeQuantity(parseInt(e.target.dataset.id), 1));
        });
        document.querySelectorAll('.remove-btn').forEach(btn => {
            // Need closest since there's an icon inside
            btn.addEventListener('click', (e) => {
                const targetBtn = e.target.closest('.remove-btn');
                if(targetBtn){
                    removeFromCart(parseInt(targetBtn.dataset.id));
                }
            });
        });
    }
    
    // Update Total
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    totalPriceElement.innerText = `$${total.toFixed(2)}`;
}

// Event Listeners for Cart Modal Toggle
if (cartIcon) {
    cartIcon.addEventListener('click', () => {
        cartOverlay.classList.add('active');
    });

    closeCartBtn.addEventListener('click', () => {
        cartOverlay.classList.remove('active');
    });

    cartOverlay.addEventListener('click', (e) => {
        if (e.target === cartOverlay) {
            cartOverlay.classList.remove('active');
        }
    });
}

// Initialize App Data
async function init() {
    // Fetch data using the DB API
    products = await DB.getProducts();
    if (products.length === 0) {
        products = defaultProducts;
        await DB.setProducts(products);
    }

    categories = await DB.getCategories();
    if (categories.length === 0) {
        categories = defaultCategories;
        await DB.setCategories(categories);
    }

    renderCategories();
    renderProducts('all');
    updateCartUI();
}

document.addEventListener('DOMContentLoaded', init);
