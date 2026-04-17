const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { Pool } = require('pg');
const path = require('path');

// Serve static files from the 'public' folder


const app = express();
const port = process.env.PORT || 3000;

app.use(express.static('public'));

// Middleware
app.use(cors());
app.use(express.json()); // Using built-in express.json() middleware
app.use(express.urlencoded({ extended: true }));  // For handling form submissions

// Database connection
const pool = new Pool({
    connectionString: 'postgresql://neondb_owner:HfrNetFQ8kD0@ep-polished-mud-a8b6wr33.eastus2.azure.neon.tech/neondb?sslmode=require'
});

let sec_key = '123';  // Secret key for verification

// Test the connection
pool.connect()
  .then(() => console.log('Connected to Neon database!'))
  .catch(err => console.error('Connection error', err.stack));

  const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, 'public', 'uploads')); // Store files in the 'uploads' folder inside 'public'
    },
    filename: function (req, file, cb) {
        cb(null, file.fieldname + '-' + Date.now() + path.extname(file.originalname));
    },
});


const upload = multer({ storage: storage });


// Menu Routes
app.get('/api/menu', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT m.*, c.name as category_name 
            FROM menu_items m 
            JOIN menu_categories c ON m.category_id = c.category_id
            WHERE m.is_available = true
            ORDER BY c.display_order, m.name
        `);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Middleware to check secret key
const checkSecretKey = (req, res, next) => {
    const secretKey = req.body.secret_key || req.headers['secret-key']; // Check in body or headers
    console.log("Secret Key:", secretKey);
    if (secretKey !== sec_key) {
        return res.status(403).json({ error: 'Forbidden: Invalid secret key' });
    }
    next();
};

// POST route for uploading menu item
app.post('/api/menu', upload.single('image'), checkSecretKey, async (req, res) => {
    const { name, description, price, category_id, allergens } = req.body;




    // Convert allergens to an array if it's a string (comma separated)
    let allergensArray = [];
    if (allergens) {
        allergensArray = allergens.split(',').map(allergen => allergen.trim()); // Split and trim spaces
    }

    const image_url = req.file ? `/uploads/${req.file.filename}` : null;

    // console.log('Request body:', req.body);
    // console.log('Image file:', req.file);
    // console.log('Allergens:', allergensArray);


    try {
        const result = await pool.query(
            `INSERT INTO menu_items (name, description, price, category_id, image_url, allergens) 
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
            [name, description, price, category_id, image_url, allergensArray]
        );
        res.json(result.rows[0]);
    } catch (err) {
        console.error('Error while inserting menu item:', err); // Log detailed error
        res.status(500).json({ error: err.message });
    }
});

// Order Routes
app.post('/api/orders', async (req, res) => {
    const { table_id, items,total_amount,  special_requests } = req.body;

        try {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            // Create order
            const orderResult = await client.query(
                `INSERT INTO orders (table_id, special_requests) 
                 VALUES ($1, $2) RETURNING order_id`,
                [table_id ,special_requests]
            );
            const order_id = orderResult.rows[0].order_id;

            // console.log(order_id);

            // Add order items
            for (const item of items) {
                await client.query(
                    `INSERT INTO order_items (order_id, item_id, quantity, unit_price) 
                     VALUES ($1, $2, $3, (SELECT price FROM menu_items WHERE item_id = $2))`,
                    [order_id, item.item_id, item.quantity]
                );
            }

            // Update total amount
            await client.query(
                `UPDATE orders 
                 SET total_amount = (
                     SELECT SUM(quantity * unit_price) 
                     FROM order_items 
                     WHERE order_id = $1
                 )
                 WHERE order_id = $1`,
                [order_id]
            );

            await client.query('COMMIT');
            res.json({ order_id });
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get orders for kitchen display
app.get('/api/kitchen/orders', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT o.*, t.table_number,
                   json_agg(json_build_object(
                       'item_name', m.name,
                       'quantity', oi.quantity,
                       'unit_price', oi.unit_price,  -- Add unit_price here
                       'notes', oi.notes
                   )) as items
            FROM orders o
            JOIN tables t ON o.table_id = t.table_id
            JOIN order_items oi ON o.order_id = oi.order_id
            JOIN menu_items m ON oi.item_id = m.item_id
            WHERE o.status IN ('pending', 'preparing')
            GROUP BY o.order_id, t.table_number
            ORDER BY o.created_at
        `);
        res.json(result.rows);
    } catch (err) {
        console.error('Error occurred while fetching orders:', err); // Improved error logging
        res.status(500).json({ error: err.message });
    }
});




// Update order status
app.post('/api/orders/:orderId/status', async (req, res) => {
    const { orderId } = req.params;
    const { status } = req.body;

    // Ensure that status is one of the valid options
    const validStatuses = ['pending', 'preparing', 'ready', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
    }

    try {
        const result = await pool.query(
            `UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP 
             WHERE order_id = $2 RETURNING *`,
            [status, orderId]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Order not found' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


app.get('/:id', (req, res) => {
    const validIds = ['1','2','3'];
    if (validIds.includes(req.params.id)) {
        res.sendFile(path.join(__dirname, 'public', `${req.params.id}.html`));
    } else {
        res.sendFile(__dirname + '/public'); // Serve the main page
        
    }
});


app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// app.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads')));



// // Export the app for Vercel
// module.exports = app;


// Start server
app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});