// Cart functionality
let cart = [];
let currentUser = null;

function formatRupiah(amount) {
    return 'Rp ' + amount.toLocaleString('id-ID');
}

function addToCart(name, price, image) {
    const existingItem = cart.find(item => item.name === name);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ name, price, image, quantity: 1 });
    }
    updateCartDisplay();
    updateCartCount();
    updateCartSubtotal();
    showCheckoutButton();
    animateCartAddition();
}

function removeFromCart(name) {
    cart = cart.filter(item => item.name !== name);
    updateCartDisplay();
    updateCartCount();
    updateCartSubtotal();
    showCheckoutButton();
}

function increaseQuantity(name) {
    const item = cart.find(item => item.name === name);
    if (item) {
        item.quantity += 1;
        updateCartDisplay();
        updateCartCount();
        updateCartSubtotal();
    }
}

function decreaseQuantity(name) {
    const item = cart.find(item => item.name === name);
    if (item && item.quantity > 1) {
        item.quantity -= 1;
        updateCartDisplay();
        updateCartCount();
        updateCartSubtotal();
    } else if (item && item.quantity === 1) {
        removeFromCart(name);
    }
}

function updateCartSubtotal() {
    const subtotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    document.getElementById('cart-subtotal').textContent = formatRupiah(subtotal);
    updateCartTotalItems();
}

function updateCartTotalItems() {
    const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
    const itemText = totalItems === 1 ? '1 item' : `${totalItems} items`;
    document.getElementById('cart-total-items').textContent = itemText;
}

function animateCartAddition() {
    const cartButton = document.querySelector('.cart-button');
    cartButton.style.animation = 'cartBounce 0.6s ease';
    setTimeout(() => {
        cartButton.style.animation = '';
    }, 600);
}

function updateCartCount() {
    const count = cart.reduce((total, item) => total + item.quantity, 0);
    document.getElementById('cart-count').textContent = count;
}

function updateCartDisplay() {
    const cartItems = document.getElementById('cart-items');
    cartItems.innerHTML = '';

    if (cart.length === 0) {
        cartItems.innerHTML = `
            <li class="empty-cart">
                <div class="empty-cart-icon">🛒</div>
                <p>Your cart is empty</p>
                <small>Add some premium Leica cameras to get started</small>
            </li>
        `;
        document.getElementById('cart-subtotal').textContent = 'Rp 0';
        document.getElementById('cart-total-items').textContent = '0 items';
        return;
    }

    cart.forEach(item => {
        const li = document.createElement('li');
        li.innerHTML = `
            <div class="cart-item-info">
                <div class="cart-item-icon">
                    <img src="${item.image}" alt="${item.name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px;">
                </div>
                <div class="cart-item-details">
                    <div class="cart-item-name">${item.name}</div>
                    <div class="cart-item-price">${formatRupiah(item.price * item.quantity)}</div>
                </div>
                <div class="cart-item-controls">
                    <button class="quantity-btn" onclick="decreaseQuantity('${item.name}')">-</button>
                    <span class="quantity">${item.quantity}</span>
                    <button class="quantity-btn" onclick="increaseQuantity('${item.name}')">+</button>
                </div>
            </div>
            <button class="remove-btn" onclick="removeFromCart('${item.name}')">×</button>
        `;
        cartItems.appendChild(li);
    });
}

function showCheckoutButton() {
    const checkoutBtn = document.getElementById('checkout-btn');
    if (cart.length > 0) {
        checkoutBtn.style.display = 'block';
    } else {
        checkoutBtn.style.display = 'none';
    }
}

function openCheckout() {
    const modal = document.getElementById('checkout-modal');
    modal.style.display = 'block';

    const checkoutItems = document.getElementById('checkout-items');
    checkoutItems.innerHTML = '';

    cart.forEach(item => {
        const div = document.createElement('div');
        div.style.cssText = 'display: flex; justify-content: space-between; align-items: center; padding: 1rem; background: rgba(255, 255, 255, 0.05); border-radius: 8px; margin-bottom: 0.5rem;';
        div.innerHTML = `
            <div style="display: flex; align-items: center; gap: 1rem;">
                <img src="${item.image}" alt="${item.name}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 8px;">
                <div>
                    <div style="color: #e0e0e0; font-weight: 600;">${item.name}</div>
                    <div style="color: #b0b0b0; font-size: 0.9rem;">Quantity: ${item.quantity}</div>
                </div>
            </div>
            <div style="color: #667eea; font-weight: 700;">${formatRupiah(item.price * item.quantity)}</div>
        `;
        checkoutItems.appendChild(div);
    });

    const subtotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
    const tax = subtotal * 0.1; // 10% tax
    const total = subtotal + tax;

    document.getElementById('subtotal').textContent = formatRupiah(subtotal);
    document.getElementById('tax').textContent = formatRupiah(tax);
    document.getElementById('total').textContent = formatRupiah(total);
}

function closeCheckout() {
    document.getElementById('checkout-modal').style.display = 'none';
}

// Event listeners
document.getElementById('checkout-btn').addEventListener('click', openCheckout);

document.getElementById('checkout-form').addEventListener('submit', function(e) {
    e.preventDefault();

    const selectedPaymentMethod = document.querySelector('input[name="payment-method"]:checked').value;
    const customerName = document.getElementById('customer-name').value;
    const customerEmail = document.getElementById('customer-email').value;
    const customerPhone = document.getElementById('customer-phone').value;
    const customerAddress = document.getElementById('customer-address').value;

    // Validate file upload for transfer methods
    if (selectedPaymentMethod !== 'card') {
        const proofInput = document.getElementById(`${selectedPaymentMethod}-proof`);
        if (!proofInput.files || proofInput.files.length === 0) {
            alert('Silakan upload bukti transaksi sebelum melanjutkan.');
            return;
        }

        const file = proofInput.files[0];
        const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg'];
        if (!allowedTypes.includes(file.type)) {
            alert('Format file tidak didukung. Harap upload gambar dengan format PNG, JPG, atau JPEG.');
            return;
        }

        const maxSize = 5 * 1024 * 1024; // 5MB
        if (file.size > maxSize) {
            alert('Ukuran file terlalu besar. Maksimal 5MB.');
            return;
        }
    }

    let paymentMessage = '';

    switch (selectedPaymentMethod) {
        case 'dana':
            paymentMessage = `Silakan lakukan pembayaran melalui DANA QRIS dengan scan QR code atau transfer ke nomor 081330763608`;
            break;
        case 'bca':
            paymentMessage = `Silakan transfer ke rekening BCA 4260612790 a.n. TechStore Indonesia`;
            break;
        case 'seabank':
            paymentMessage = `Silakan transfer ke rekening SeaBank 901824612926 a.n. TechStore Indonesia`;
            break;
    }

    alert(`Terima kasih ${customerName}!\n\nPesanan Anda telah dikonfirmasi.\n\n${paymentMessage}\n\nTotal pembayaran: ${document.getElementById('total').textContent}\n\nBukti transaksi telah diupload dan akan diverifikasi.\n\nKami akan mengirim konfirmasi melalui email ${customerEmail} setelah pembayaran diterima.`);

    cart = [];
    updateCartDisplay();
    updateCartCount();
    showCheckoutButton();
    closeCheckout();
});

// Payment method selection handler
document.addEventListener('DOMContentLoaded', function() {
    const paymentMethods = document.querySelectorAll('input[name="payment-method"]');

    paymentMethods.forEach(method => {
        method.addEventListener('change', function() {
            // Hide all payment sections
            document.getElementById('dana-section').style.display = 'none';
            document.getElementById('bca-section').style.display = 'none';
            document.getElementById('seabank-section').style.display = 'none';

            // Show selected payment section
            const selectedMethod = this.value;
            document.getElementById(`${selectedMethod}-section`).style.display = 'block';
        });
    });
});

// Cart dropdown toggle
document.querySelector('.cart').addEventListener('click', function() {
    const dropdown = document.querySelector('.cart-dropdown');
    dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
});

// Close dropdown when clicking outside
document.addEventListener('click', function(e) {
    const cart = document.querySelector('.cart');
    const dropdown = document.querySelector('.cart-dropdown');
    if (!cart.contains(e.target)) {
        dropdown.style.display = 'none';
    }
});



// Slider functionality
let currentSlide = 0;
const slides = document.querySelectorAll('.slide');
const dots = document.querySelectorAll('.dot');

function showSlide(index) {
    slides.forEach(slide => slide.classList.remove('active'));
    dots.forEach(dot => dot.classList.remove('active'));

    slides[index].classList.add('active');
    dots[index].classList.add('active');
    currentSlide = index;
}

function nextSlide() {
    currentSlide = (currentSlide + 1) % slides.length;
    showSlide(currentSlide);
}

function prevSlide() {
    currentSlide = (currentSlide - 1 + slides.length) % slides.length;
    showSlide(currentSlide);
}

function goToSlide(index) {
    showSlide(index);
}

// Auto slide
let slideInterval = setInterval(nextSlide, 5000);

// Pause on hover
const slider = document.querySelector('.hero-slider');
if (slider) {
    slider.addEventListener('mouseenter', () => clearInterval(slideInterval));
    slider.addEventListener('mouseleave', () => slideInterval = setInterval(nextSlide, 5000));
}

// Event listeners for controls
document.addEventListener('DOMContentLoaded', function() {
    const prevBtn = document.querySelector('.prev-btn');
    const nextBtn = document.querySelector('.next-btn');

    if (prevBtn) prevBtn.addEventListener('click', prevSlide);
    if (nextBtn) nextBtn.addEventListener('click', nextSlide);

    dots.forEach((dot, index) => {
        dot.addEventListener('click', () => goToSlide(index));
    });

    // Initialize first slide
    if (slides.length > 0) {
        showSlide(0);
    }
});

// Navbar scroll effect
window.addEventListener('scroll', function() {
    const header = document.querySelector('header');
    if (window.scrollY > 100) {
        header.classList.add('scrolled');
    } else {
        header.classList.remove('scrolled');
    }
});

// Login functionality
document.addEventListener('DOMContentLoaded', function() {
    const loginBtn = document.getElementById('login-btn');
    if (loginBtn) {
        loginBtn.addEventListener('click', openLoginModal);
    }

    // Check if user is already logged in on all pages
    const token = localStorage.getItem('token');
    if (token) {
        // Verify token and update UI
        fetch('http://localhost:3000/api/verify', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                },
                mode: 'cors'
            })
            .then(response => {
                if (response.status === 403) {
                    // Token is invalid, remove it
                    localStorage.removeItem('token');
                    // Only reload if we're not on the home page to avoid redirect loops
                    if (window.location.pathname !== '/home.html' && window.location.pathname !== '/') {
                        window.location.href = 'home.html';
                    }
                    return;
                }
                if (!response.ok) {
                    // Other errors (network, server issues), don't remove token, just log
                    console.error('Error verifying token (non-403):', response.status);
                    return;
                }
                return response.json();
            })
            .then(data => {
                if (data && data.user) {
                    currentUser = data.user;
                    updateLoginButton();
                }
            })
            .catch(error => {
                console.error('Network error verifying token:', error);
                // Don't remove token on network errors
            });
    }
});

function openLoginModal() {
    document.getElementById('login-modal').style.display = 'flex';
}

function closeLoginModal() {
    document.getElementById('login-modal').style.display = 'none';
}

function showRegister() {
    document.getElementById('login-form-container').style.display = 'none';
    document.getElementById('register-form-container').style.display = 'block';
}

function showLogin() {
    document.getElementById('register-form-container').style.display = 'none';
    document.getElementById('login-form-container').style.display = 'block';
}

function updateLoginButton() {
    const loginBtn = document.getElementById('login-btn');
    const profileBtn = document.getElementById('profile-btn');
    const adminBtn = document.getElementById('admin-btn');

    if (currentUser) {
        if (currentUser.role === 'admin') {
            loginBtn.textContent = 'Logout';
            loginBtn.onclick = logout;
            if (profileBtn) profileBtn.style.display = 'none';
            if (adminBtn) adminBtn.style.display = 'inline-block';
        } else {
            loginBtn.textContent = `Hi, ${currentUser.username}`;
            loginBtn.onclick = logout;
            if (profileBtn) {
                profileBtn.style.display = 'inline-block';
                profileBtn.onclick = () => window.location.href = 'profile.html';
            }
            if (adminBtn) adminBtn.style.display = 'none';
        }
    } else {
        loginBtn.textContent = 'Login';
        loginBtn.onclick = openLoginModal;
        if (profileBtn) profileBtn.style.display = 'none';
        if (adminBtn) adminBtn.style.display = 'none';
    }
}

function logout() {
    localStorage.removeItem('token');
    currentUser = null;
    updateLoginButton();
    window.location.reload();
}

// Login form handler
document.getElementById('login-form').addEventListener('submit', function(e) {
    e.preventDefault();

    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;

    fetch('http://localhost:3000/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            mode: 'cors',
            body: JSON.stringify({ username, password })
        })
        .then(response => {
            console.log('Login response status:', response.status);
            if (!response.ok) {
                return response.text().then(text => {
                    console.log('Login error response text:', text);
                    throw new Error(`HTTP error! status: ${response.status}, body: ${text}`);
                });
            }
            return response.text().then(text => {
                console.log('Login success response text:', text);
                try {
                    return JSON.parse(text);
                } catch (e) {
                    throw new Error('Invalid JSON response: ' + text);
                }
            });
        })
        .then(data => {
            console.log('Login parsed data:', data);
            if (data.token) {
                localStorage.setItem('token', data.token);
                currentUser = { id: data.id, username, role: data.role };
                updateLoginButton();
                closeLoginModal();
                alert('Login successful!');
            } else {
                alert(data.error || 'Login failed');
            }
        })
        .catch(error => {
            console.error('Login error:', error);
            alert('Login failed: ' + error.message);
        });
});

// Register form handler
document.getElementById('register-form').addEventListener('submit', function(e) {
    e.preventDefault();

    const username = document.getElementById('register-username').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;

    console.log('Attempting registration with:', { username, email, password: '***' });

    fetch('http://localhost:3000/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            mode: 'cors',
            body: JSON.stringify({ username, email, password })
        })
        .then(response => {
            console.log('Response status:', response.status);
            console.log('Response headers:', response.headers);
            if (!response.ok) {
                return response.text().then(text => {
                    console.log('Error response text:', text);
                    throw new Error(`HTTP error! status: ${response.status}, body: ${text}`);
                });
            }
            return response.text().then(text => {
                console.log('Success response text:', text);
                try {
                    return JSON.parse(text);
                } catch (e) {
                    throw new Error('Invalid JSON response: ' + text);
                }
            });
        })
        .then(data => {
            console.log('Parsed data:', data);
            if (data.token) {
                localStorage.setItem('token', data.token);
                currentUser = { id: data.id, username, role: data.role };
                updateLoginButton();
                closeLoginModal();
                alert('Registration successful!');
            } else {
                alert(data.error || 'Registration failed');
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('Registration failed: ' + error.message);
        });
});