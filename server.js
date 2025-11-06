const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

const app = express();
const PORT = 3000;
const JWT_SECRET = 'your-secret-key'; // In production, use environment variable

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files (HTML, CSS, JS)
app.use(express.static(path.join(__dirname)));

// Database setup
const db = new sqlite3.Database('./database.db', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to SQLite database.');
        setTimeout(initializeDatabase, 100); // Delay initialization
    }
});

// Initialize database tables
function initializeDatabase() {
    // Users table
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'customer',
        email_verified BOOLEAN DEFAULT 0,
        verification_token TEXT,
        reset_token TEXT,
        reset_token_expires DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Products table
    db.run(`CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        price INTEGER NOT NULL,
        image TEXT NOT NULL,
        description TEXT,
        category TEXT DEFAULT 'Camera',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Insert default admin user
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    db.run(`INSERT OR IGNORE INTO users (username, email, password, role) VALUES (?, ?, ?, ?)`, ['admin', 'admin@techstore.com', hashedPassword, 'admin']);

    // Insert sample products
    insertSampleProducts();
}

// Insert sample products
function insertSampleProducts() {
    const products = [{
            name: 'LEICA SL2-S + VARIO-ELMARIT-SL 24-70 f/2.8 ASPH. LENS KIT',
            price: 139820000,
            image: 'Leica_SingleBundle_SL2-S_24-70_HiRes_CMYK_590x.webp',
            description: 'Compact full-frame camera with fixed 28mm lens and 47.3MP sensor',
            category: 'Camera'
        },
        {
            name: 'LEICA Multifunctional Handgrip HG-SCL7',
            price: 21935000,
            image: '16058_Leica_SL3_handgrip_HG-SCL7_front_18557_wriststrap_handgrip_720x.webp',
            description: 'Mirrorless full-frame camera with 47MP sensor and 4K video capabilities',
            category: 'Camera'
        },
        {
            name: 'LEICA SUMMICRON-SL 50mm f/2 ASPH',
            price: 40255000,
            image: '11193_Summicron-SL_50_f2_angular_LoRes_RGB_590x.webp',
            description: 'APS-C mirrorless camera with retro design and excellent image stabilization',
            category: 'Camera'
        },
        {
            name: 'LEICA SOFORT 2, Red',
            price: 7925000,
            image: 'Leica_Sofort2_front_red_sRGB_12b79234-fac9-43b3-974d-d82ddb856a52_590x.webp',
            description: 'Premium compact camera with 17MP sensor and bright f/1.7 lens',
            category: 'Camera'
        },
        {
            name: 'LEICA Q3 43, Black Paint Finish',
            price: 131350000,
            image: '19084_Leica_Q3-43_front_LoRes_164e2979-6a5c-42a6-9e42-3babfba77d5a_590x.webp',
            description: 'Waterproof compact camera with 16MP APS-C sensor and 23mm lens',
            category: 'Camera'
        },
        {
            name: 'Leica M11 Monochrom',
            price: 191330000,
            image: '20208_Leica_M11_Monochrom_front_590x.webp',
            description: 'Full-frame rangefinder camera with 60MP monochrome sensor and triple resolution technology',
            category: 'Camera'
        },
        {
            name: 'Leica M11',
            price: 189350000,
            image: '20220_Leica_M11-D_black_hero_strap_11728_Summilux-M_50_f1_4_black_LoRes_RGB_590x.webp',
            description: 'Full-frame rangefinder camera with 60MP sensor and triple resolution technology',
            category: 'Camera'
        },
        {
            name: 'Leica SL3',
            price: 144100000,
            image: '10607_Leica_SL3_frontal_cap_LoRes_590x.jpg',
            description: 'Advanced mirrorless full-frame camera with cutting-edge technology and superior image quality',
            category: 'Camera'
        }
    ];

    products.forEach(product => {
        db.run(`INSERT OR IGNORE INTO products (name, price, image, description, category) VALUES (?, ?, ?, ?, ?)`, [product.name, product.price, product.image, product.description, product.category]);
    });
}

// Middleware to verify JWT token
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid token' });
        }
        req.user = user;
        next();
    });
}

// Email transporter (configure with your email service)
const transporter = nodemailer.createTransporter({
    service: 'gmail', // or your email service
    auth: {
        user: process.env.EMAIL_USER || 'your-email@gmail.com',
        pass: process.env.EMAIL_PASS || 'your-app-password'
    }
});

// Password validation function
function validatePassword(password) {
    const minLength = 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    if (password.length < minLength) {
        return 'Password harus minimal 8 karakter';
    }
    if (!hasUpperCase) {
        return 'Password harus mengandung huruf besar';
    }
    if (!hasLowerCase) {
        return 'Password harus mengandung huruf kecil';
    }
    if (!hasNumbers) {
        return 'Password harus mengandung angka';
    }
    if (!hasSpecialChar) {
        return 'Password harus mengandung karakter khusus';
    }
    return null;
}

// Routes

// Register
app.post('/api/register', async(req, res) => {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
        return res.status(400).json({ error: 'Semua field harus diisi' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ error: 'Format email tidak valid' });
    }

    // Validate password strength
    const passwordError = validatePassword(password);
    if (passwordError) {
        return res.status(400).json({ error: passwordError });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const verificationToken = crypto.randomBytes(32).toString('hex');

        db.run(`INSERT INTO users (username, email, password, role, verification_token) VALUES (?, ?, ?, ?, ?)`, [username, email, hashedPassword, 'customer', verificationToken],
            function(err) {
                if (err) {
                    if (err.message.includes('UNIQUE constraint failed')) {
                        if (err.message.includes('username')) {
                            return res.status(400).json({ error: 'Username sudah digunakan' });
                        } else {
                            return res.status(400).json({ error: 'Email sudah terdaftar' });
                        }
                    }
                    return res.status(500).json({ error: 'Database error' });
                }

                // Send verification email
                const verificationUrl = `http://localhost:3000/verify-email?token=${verificationToken}`;
                const mailOptions = {
                    from: process.env.EMAIL_USER || 'your-email@gmail.com',
                    to: email,
                    subject: 'Verifikasi Email - TechStore Indonesia',
                    html: `
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                            <h2>Selamat datang di TechStore Indonesia!</h2>
                            <p>Terima kasih telah mendaftar. Untuk menyelesaikan proses registrasi, silakan verifikasi email Anda dengan mengklik tombol di bawah:</p>
                            <a href="${verificationUrl}" style="background-color: #667eea; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 20px 0;">Verifikasi Email</a>
                            <p>Jika tombol tidak berfungsi, salin dan tempel link berikut ke browser Anda:</p>
                            <p>${verificationUrl}</p>
                            <p>Link ini akan kedaluwarsa dalam 24 jam.</p>
                            <p>Salam,<br>Tim TechStore Indonesia</p>
                        </div>
                    `
                };

                transporter.sendMail(mailOptions, (error, info) => {
                    if (error) {
                        console.error('Email error:', error);
                        // Still return success but log the error
                    } else {
                        console.log('Verification email sent:', info.response);
                    }
                });

                res.status(201).json({
                    message: 'Registrasi berhasil! Silakan periksa email Anda untuk verifikasi.',
                    requiresVerification: true
                });
                console.log('Registration successful for user:', username);
            });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Login
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Username dan password harus diisi' });
    }

    db.get(`SELECT * FROM users WHERE username = ?`, [username], async(err, user) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }

        if (!user) {
            return res.status(401).json({ error: 'Username atau password salah' });
        }

        // Check if email is verified
        if (!user.email_verified) {
            return res.status(401).json({ error: 'Email belum diverifikasi. Silakan periksa email Anda.' });
        }

        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            return res.status(401).json({ error: 'Username atau password salah' });
        }

        const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET);
        res.json({ message: 'Login berhasil', token, id: user.id, role: user.role });
    });
});

// Get products
app.get('/api/products', (req, res) => {
    db.all(`SELECT * FROM products ORDER BY created_at DESC`, [], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }
        res.json(rows);
    });
});

// Add product (Admin only)
app.post('/api/products', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }

    const { name, price, image, description, category } = req.body;

    if (!name || !price || !image) {
        return res.status(400).json({ error: 'Name, price, and image are required' });
    }

    db.run(`INSERT INTO products (name, price, image, description, category) VALUES (?, ?, ?, ?, ?)`, [name, price, image, description || '', category || 'Camera'],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            res.status(201).json({ message: 'Product added successfully', id: this.lastID });
        });
});

// Update product (Admin only)
app.put('/api/products/:id', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }

    const { name, price, image, description, category } = req.body;
    const { id } = req.params;

    db.run(`UPDATE products SET name = ?, price = ?, image = ?, description = ?, category = ? WHERE id = ?`, [name, price, image, description, category, id],
        function(err) {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            if (this.changes === 0) {
                return res.status(404).json({ error: 'Product not found' });
            }
            res.json({ message: 'Product updated successfully' });
        });
});

// Delete product (Admin only)
app.delete('/api/products/:id', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }

    const { id } = req.params;

    db.run(`DELETE FROM products WHERE id = ?`, [id], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json({ message: 'Product deleted successfully' });
    });
});

// Verify token
app.get('/api/verify', authenticateToken, (req, res) => {
    res.json({ user: req.user });
});

// Email verification
app.get('/verify-email', (req, res) => {
    const { token } = req.query;

    if (!token) {
        return res.status(400).send(`
            <div style="font-family: Arial, sans-serif; text-align: center; padding: 50px;">
                <h2>Token verifikasi tidak valid</h2>
                <p>Silakan coba lagi atau hubungi dukungan.</p>
                <a href="/home.html" style="color: #667eea;">Kembali ke Beranda</a>
            </div>
        `);
    }

    db.get(`SELECT * FROM users WHERE verification_token = ?`, [token], (err, user) => {
        if (err) {
            return res.status(500).send(`
                <div style="font-family: Arial, sans-serif; text-align: center; padding: 50px;">
                    <h2>Terjadi kesalahan server</h2>
                    <p>Silakan coba lagi nanti.</p>
                    <a href="/home.html" style="color: #667eea;">Kembali ke Beranda</a>
                </div>
            `);
        }

        if (!user) {
            return res.status(400).send(`
                <div style="font-family: Arial, sans-serif; text-align: center; padding: 50px;">
                    <h2>Token verifikasi tidak valid atau sudah kedaluwarsa</h2>
                    <p>Silakan daftar ulang atau hubungi dukungan.</p>
                    <a href="/home.html" style="color: #667eea;">Kembali ke Beranda</a>
                </div>
            `);
        }

        db.run(`UPDATE users SET email_verified = 1, verification_token = NULL WHERE id = ?`, [user.id], function(err) {
            if (err) {
                return res.status(500).send(`
                    <div style="font-family: Arial, sans-serif; text-align: center; padding: 50px;">
                        <h2>Terjadi kesalahan saat memverifikasi email</h2>
                        <p>Silakan coba lagi nanti.</p>
                        <a href="/home.html" style="color: #667eea;">Kembali ke Beranda</a>
                    </div>
                `);
            }

            res.send(`
                <div style="font-family: Arial, sans-serif; text-align: center; padding: 50px;">
                    <h2 style="color: #28a745;">Email berhasil diverifikasi!</h2>
                    <p>Selamat datang di TechStore Indonesia. Anda sekarang dapat login ke akun Anda.</p>
                    <a href="/home.html" style="background-color: #667eea; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block; margin-top: 20px;">Login Sekarang</a>
                </div>
            `);
        });
    });
});

// Forgot password
app.post('/api/forgot-password', (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({ error: 'Email harus diisi' });
    }

    db.get(`SELECT * FROM users WHERE email = ?`, [email], (err, user) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }

        if (!user) {
            // Don't reveal if email exists or not for security
            return res.json({ message: 'Jika email terdaftar, Anda akan menerima instruksi reset password.' });
        }

        const resetToken = crypto.randomBytes(32).toString('hex');
        const resetTokenExpires = new Date(Date.now() + 3600000); // 1 hour

        db.run(`UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?`, [resetToken, resetTokenExpires.toISOString(), user.id], function(err) {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }

            const resetUrl = `http://localhost:3000/reset-password?token=${resetToken}`;
            const mailOptions = {
                from: process.env.EMAIL_USER || 'your-email@gmail.com',
                to: email,
                subject: 'Reset Password - TechStore Indonesia',
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2>Reset Password TechStore Indonesia</h2>
                        <p>Anda menerima email ini karena ada permintaan reset password untuk akun Anda.</p>
                        <p>Klik tombol di bawah untuk reset password Anda:</p>
                        <a href="${resetUrl}" style="background-color: #667eea; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 20px 0;">Reset Password</a>
                        <p>Jika tombol tidak berfungsi, salin dan tempel link berikut ke browser Anda:</p>
                        <p>${resetUrl}</p>
                        <p>Link ini akan kedaluwarsa dalam 1 jam.</p>
                        <p>Jika Anda tidak meminta reset password, abaikan email ini.</p>
                        <p>Salam,<br>Tim TechStore Indonesia</p>
                    </div>
                `
            };

            transporter.sendMail(mailOptions, (error, info) => {
                if (error) {
                    console.error('Email error:', error);
                    return res.status(500).json({ error: 'Gagal mengirim email reset password' });
                }
                console.log('Reset password email sent:', info.response);
                res.json({ message: 'Instruksi reset password telah dikirim ke email Anda.' });
            });
        });
    });
});

// Reset password page
app.get('/reset-password', (req, res) => {
    const { token } = req.query;

    if (!token) {
        return res.status(400).send(`
            <div style="font-family: Arial, sans-serif; text-align: center; padding: 50px;">
                <h2>Token reset password tidak valid</h2>
                <p>Silakan coba lagi atau hubungi dukungan.</p>
                <a href="/home.html" style="color: #667eea;">Kembali ke Beranda</a>
            </div>
        `);
    }

    res.send(`
        <!DOCTYPE html>
        <html lang="id">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Reset Password - TechStore Indonesia</title>
            <style>
                body { font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 0; }
                .container { max-width: 400px; margin: 50px auto; background: white; padding: 40px; border-radius: 8px; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
                h2 { text-align: center; color: #333; }
                .form-group { margin-bottom: 20px; }
                label { display: block; margin-bottom: 5px; color: #555; }
                input[type="password"] { width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box; }
                button { width: 100%; padding: 12px; background-color: #667eea; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 16px; }
                button:hover { background-color: #5a67d8; }
                .error { color: #e53e3e; margin-top: 10px; }
                .success { color: #38a169; margin-top: 10px; }
            </style>
        </head>
        <body>
            <div class="container">
                <h2>Reset Password</h2>
                <form id="resetForm">
                    <input type="hidden" id="token" value="${token}">
                    <div class="form-group">
                        <label for="password">Password Baru:</label>
                        <input type="password" id="password" required>
                    </div>
                    <div class="form-group">
                        <label for="confirmPassword">Konfirmasi Password Baru:</label>
                        <input type="password" id="confirmPassword" required>
                    </div>
                    <button type="submit">Reset Password</button>
                    <div id="message"></div>
                </form>
            </div>
            <script>
                document.getElementById('resetForm').addEventListener('submit', async (e) => {
                    e.preventDefault();
                    const token = document.getElementById('token').value;
                    const password = document.getElementById('password').value;
                    const confirmPassword = document.getElementById('confirmPassword').value;
                    const messageDiv = document.getElementById('message');

                    if (password !== confirmPassword) {
                        messageDiv.className = 'error';
                        messageDiv.textContent = 'Password tidak cocok';
                        return;
                    }

                    if (password.length < 8) {
                        messageDiv.className = 'error';
                        messageDiv.textContent = 'Password minimal 8 karakter';
                        return;
                    }

                    try {
                        const response = await fetch('/api/reset-password', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ token, password })
                        });

                        const data = await response.json();

                        if (response.ok) {
                            messageDiv.className = 'success';
                            messageDiv.textContent = 'Password berhasil direset! Mengarahkan ke halaman login...';
                            setTimeout(() => window.location.href = '/home.html', 2000);
                        } else {
                            messageDiv.className = 'error';
                            messageDiv.textContent = data.error || 'Terjadi kesalahan';
                        }
                    } catch (error) {
                        messageDiv.className = 'error';
                        messageDiv.textContent = 'Terjadi kesalahan jaringan';
                    }
                });
            </script>
        </body>
        </html>
    `);
});

// Reset password
app.post('/api/reset-password', async(req, res) => {
    const { token, password } = req.body;

    if (!token || !password) {
        return res.status(400).json({ error: 'Token dan password harus diisi' });
    }

    if (password.length < 8) {
        return res.status(400).json({ error: 'Password minimal 8 karakter' });
    }

    db.get(`SELECT * FROM users WHERE reset_token = ? AND reset_token_expires > datetime('now')`, [token], async(err, user) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }

        if (!user) {
            return res.status(400).json({ error: 'Token tidak valid atau sudah kedaluwarsa' });
        }

        try {
            const hashedPassword = await bcrypt.hash(password, 10);

            db.run(`UPDATE users SET password = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?`, [hashedPassword, user.id], function(err) {
                if (err) {
                    return res.status(500).json({ error: 'Database error' });
                }
                res.json({ message: 'Password berhasil direset' });
            });
        } catch (error) {
            res.status(500).json({ error: 'Server error' });
        }
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});