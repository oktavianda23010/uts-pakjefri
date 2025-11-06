const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database('./database.db', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
        return;
    }
    console.log('Connected to SQLite database.');
});

// Check tables
db.all(`SELECT name FROM sqlite_master WHERE type='table'`, [], (err, tables) => {
    if (err) {
        console.error('Error getting tables:', err);
        return;
    }

    console.log('\n=== TABLES ===');
    tables.forEach(table => {
        console.log(`- ${table.name}`);
    });

    // Check users table
    console.log('\n=== USERS ===');
    db.all(`SELECT id, username, email, role, email_verified, created_at FROM users`, [], (err, users) => {
        if (err) {
            console.error('Error getting users:', err);
            return;
        }

        if (users.length === 0) {
            console.log('No users found');
        } else {
            users.forEach(user => {
                console.log(`ID: ${user.id}, Username: ${user.username}, Email: ${user.email}, Role: ${user.role}, Verified: ${user.email_verified}, Created: ${user.created_at}`);
            });
        }

        // Check products table
        console.log('\n=== PRODUCTS ===');
        db.all(`SELECT id, name, price, category FROM products LIMIT 5`, [], (err, products) => {
            if (err) {
                console.error('Error getting products:', err);
                return;
            }

            if (products.length === 0) {
                console.log('No products found');
            } else {
                products.forEach(product => {
                    console.log(`ID: ${product.id}, Name: ${product.name}, Price: Rp ${product.price.toLocaleString('id-ID')}, Category: ${product.category}`);
                });
                if (products.length === 5) {
                    db.get(`SELECT COUNT(*) as count FROM products`, [], (err, result) => {
                        if (!err && result) {
                            console.log(`... and ${result.count - 5} more products`);
                        }
                        db.close();
                    });
                } else {
                    db.close();
                }
            }
        });
    });
});