    const nodemailer = require("nodemailer");
    const express = require("express");
    const cors = require("cors");
    const pool = require("./db");
    const jwt = require("jsonwebtoken");
    require("dotenv").config();

    const reportRoutes = require("./routes/reportRoutes"); // 👈 import ko require me badal dia

    const app = express();
    app.use(cors());
    app.use(express.json());

    const SECRET = process.env.JWT_SECRET || "mySecretKey"; // .env file me rakho


    // Routes
    app.use("/reports", reportRoutes);

    // 🟢 Login endpoint with JWT
    app.post("/login", async (req, res) => {
        const { email, password } = req.body;
        try {
            const result = await pool.query(
                "SELECT * FROM users WHERE email = $1 AND password = $2",
                [email, password]
            );

            if (result.rows.length > 0) {
                const user = result.rows[0];

                // JWT generate with 7 days expiry including role
                const token = jwt.sign(
                    { id: user.id, email: user.email, role: user.role },
                    SECRET,
                    { expiresIn: "7d" }
                );

                res.status(200).json({ 
                    message: "Login successful", 
                    token,
                    user: { id: user.id, email: user.email, name: user.name, role: user.role }
                });
            } else {
                res.status(401).json({ message: "Invalid email or password" });
            }
        } catch (err) {
            console.error(err);
            res.status(500).json({ message: "Server error" });
        }
    });

    // 🟢 Middleware for protected routes
    function auth(req, res, next) {
        const token = req.headers["authorization"]?.split(" ")[1];
        if (!token) return res.status(401).json({ message: "No token provided" });

        try {
            const decoded = jwt.verify(token, SECRET);
            req.user = decoded;
            next();
        } catch {
            return res.status(403).json({ message: "Invalid or expired token" });
        }
    }

    // 🟢 Middleware for role-based authorization
    function requireRole(allowedRoles) {
        return (req, res, next) => {
            if (!req.user) {
                return res.status(401).json({ message: "User not authenticated" });
            }
            
            if (!allowedRoles.includes(req.user.role)) {
                return res.status(403).json({ message: "Insufficient permissions" });
            }
            
            next();
        };
    }

    // 🟢 Get all users (only for superadmin)
    app.get("/users", auth, requireRole(['superadmin']), async (req, res) => {
        try {
            const result = await pool.query("SELECT id, name, email, role FROM users ORDER BY id");
            res.json(result.rows);
        } catch (err) {
            console.error(err);
            res.status(500).send("Error fetching users");
        }
    });

    // 🟢 Create new user (only for superadmin)
    app.post("/users", auth, requireRole(['superadmin']), async (req, res) => {
        const { name, email, password, role } = req.body;

        // Validate input
        if (!name || !email || !password || !role) {
            return res.status(400).json({ message: "All fields are required" });
        }

        // Validate role
        const allowedRoles = ['admin', 'editor', 'viewer'];
        if (!allowedRoles.includes(role)) {
            return res.status(400).json({ message: "Invalid role. Allowed roles: admin, editor, viewer" });
        }

        try {
            // Check if user already exists
            const existingUser = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
            if (existingUser.rows.length > 0) {
                return res.status(409).json({ message: "User with this email already exists" });
            }

            // Insert new user
            const result = await pool.query(
                "INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role",
                [name, email, password, role]
            );

            res.status(201).json({
                message: "User created successfully",
                user: result.rows[0]
            });
        } catch (err) {
            console.error(err);
            res.status(500).json({ message: "Error creating user" });
        }
    });

    // 🟢 Update user role (only for superadmin)
    app.put("/users/:id", auth, requireRole(['superadmin']), async (req, res) => {
        const { id } = req.params;
        const { name, email, role } = req.body;

        if (!name || !email || !role) {
            return res.status(400).json({ message: "Name, email, and role are required" });
        }

        const allowedRoles = ['admin', 'editor', 'viewer'];
        if (!allowedRoles.includes(role)) {
            return res.status(400).json({ message: "Invalid role. Allowed roles: admin, editor, viewer" });
        }

        try {
            const result = await pool.query(
                "UPDATE users SET name = $1, email = $2, role = $3 WHERE id = $4 RETURNING id, name, email, role",
                [name, email, role, id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({ message: "User not found" });
            }

            res.json({
                message: "User updated successfully",
                user: result.rows[0]
            });
        } catch (err) {
            console.error(err);
            res.status(500).json({ message: "Error updating user" });
        }
    });

    // 🟢 Delete user (only for superadmin)
    app.delete("/users/:id", auth, requireRole(['superadmin']), async (req, res) => {
        const { id } = req.params;

        try {
            // Prevent deletion of superadmin users
            const userCheck = await pool.query("SELECT role FROM users WHERE id = $1", [id]);
            if (userCheck.rows.length === 0) {
                return res.status(404).json({ message: "User not found" });
            }

            if (userCheck.rows[0].role === 'superadmin') {
                return res.status(403).json({ message: "Cannot delete superadmin users" });
            }

            const result = await pool.query("DELETE FROM users WHERE id = $1 RETURNING id", [id]);
            
            if (result.rows.length === 0) {
                return res.status(404).json({ message: "User not found" });
            }

            res.json({ message: "User deleted successfully" });
        } catch (err) {
            console.error(err);
            res.status(500).json({ message: "Error deleting user" });
        }
    });

    // 🟢 Test endpoint to check sample data
    app.get("/test-data", async (req, res) => {
        try {
            const firms = await pool.query("SELECT COUNT(*) as firm_count FROM partner_firms");
            const clients = await pool.query("SELECT COUNT(*) as client_count FROM clients");
            res.json({
                partner_firms: firms.rows[0].firm_count,
                clients: clients.rows[0].client_count,
                message: "Sample data status"
            });
        } catch (err) {
            console.error(err);
            res.status(500).json({ message: "Error checking data" });
        }
    });

    // 🟢 Get partner firms (for permission assignment)
    app.get("/partner-firms", auth, requireRole(['superadmin']), async (req, res) => {
        try {
            const result = await pool.query("SELECT id, name, type FROM partner_firms ORDER BY name");
            console.log('Partner firms query result:', result.rows);
            res.json(result.rows);
        } catch (err) {
            console.error(err);
            res.status(500).json({ message: "Error fetching partner firms" });
        }
    });

app.post("/add-partner-firms", async (req, res) => {
    try {
        const { name, type, contact_info, address } = req.body;

        if (!name || !type) {
            return res.status(400).json({ error: "Name and type are required" });
        }

        const query = `
      INSERT INTO partner_firms (name, type, contact_info, address, created_at)
      VALUES ($1, $2, $3, $4, NOW())
      RETURNING *;
    `;

        const values = [name, type, contact_info, address];
        const result = await pool.query(query, values);

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Server error" });
    }
});

app.post("/add-clients", async (req, res) => {
    try {
        const { partner_firm_id, name, email, phone, client_type, status } = req.body;

        if (!partner_firm_id || !name) {
            return res.status(400).json({ error: "partner_firm_id and name are required" });
        }

        const query = `
      INSERT INTO clients (partner_firm_id, name, email, phone, client_type, status, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, NOW())
      RETURNING *;
    `;

        const values = [partner_firm_id, name, email, phone, client_type, status];
        const result = await pool.query(query, values);

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Server error" });
    }
});

// firm with clients for home screen
app.get("/firms-with-clients", async (req, res) => {
    try {
        const result = await pool.query(`
      SELECT 
        f.id as firm_id,
        f.name as firm_name,
        f.type as firm_type,
        c.id as client_id,
        c.name as client_name,
        c.email,
        c.phone,
        c.client_type,
        c.status
      FROM partner_firms f
      LEFT JOIN clients c 
      ON f.id = c.partner_firm_id
      ORDER BY f.name;
    `);

        // Group firms with clients
        const firms = {};
        result.rows.forEach(row => {
            if (!firms[row.firm_id]) {
                firms[row.firm_id] = {
                    id: row.firm_id,
                    name: row.firm_name,
                    type: row.firm_type,
                    clients: []
                };
            }
            if (row.client_id) {
                firms[row.firm_id].clients.push({
                    id: row.client_id,
                    name: row.client_name,
                    email: row.email,
                    phone: row.phone,
                    client_type: row.client_type,
                    status: row.status
                });
            }
        });

        res.json(Object.values(firms));
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Error fetching firms with clients" });
    }
});

// DELETE firm + its clients
app.delete("/delete-firms/:id", auth, requireRole(['superadmin']), async (req, res) => {
    const { id } = req.params;
    try {
        // First delete clients for this firm
        await pool.query("DELETE FROM clients WHERE partner_firm_id = $1", [id]);
        // Then delete the firm
        const result = await pool.query("DELETE FROM partner_firms WHERE id = $1 RETURNING *", [id]);

        if (result.rowCount === 0) {
            return res.status(404).json({ message: "Firm not found" });
        }

        res.json({ message: "Firm and its clients deleted successfully", firm: result.rows[0] });
    } catch (err) {
        console.error("Error deleting firm:", err);
        res.status(500).json({ message: "Server error" });
    }
});

// DELETE client only
app.delete("/delete-clients/:id", auth, requireRole(['superadmin']), async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query("DELETE FROM clients WHERE id = $1 RETURNING *", [id]);

        if (result.rowCount === 0) {
            return res.status(404).json({ message: "Client not found" });
        }

        res.json({ message: "Client deleted successfully", client: result.rows[0] });
    } catch (err) {
        console.error("Error deleting client:", err);
        res.status(500).json({ message: "Server error" });
    }
});



    // 🟢 Get clients by firm (for permission assignment)
    app.get("/partner-firms/:firmId/clients", auth, requireRole(['superadmin']), async (req, res) => {
        const { firmId } = req.params;
        try {
            const result = await pool.query(
                "SELECT id, name, email, client_type FROM clients WHERE partner_firm_id = $1 ORDER BY name",
                [firmId]
            );
            res.json(result.rows);
        } catch (err) {
            console.error(err);
            res.status(500).json({ message: "Error fetching clients" });
        }
    });

    // 🟢 Set user permissions
    app.post("/users/:userId/permissions", auth, requireRole(['superadmin']), async (req, res) => {
        const { userId } = req.params;
        const { firmPermissions, clientPermissions, fieldPermissions } = req.body;

        try {
            // Start transaction
            await pool.query('BEGIN');

            // Clear existing permissions
            await pool.query('DELETE FROM user_firm_permissions WHERE user_id = $1', [userId]);
            await pool.query('DELETE FROM user_client_permissions WHERE user_id = $1', [userId]);
            await pool.query('DELETE FROM user_field_permissions WHERE user_id = $1', [userId]);

            // Insert firm permissions
            if (firmPermissions && firmPermissions.length > 0) {
                for (const perm of firmPermissions) {
                    await pool.query(
                        'INSERT INTO user_firm_permissions (user_id, partner_firm_id, can_view, can_edit, can_delete) VALUES ($1, $2, $3, $4, $5)',
                        [userId, perm.firmId, perm.canView, perm.canEdit, perm.canDelete]
                    );
                }
            }

            // Insert client permissions
            if (clientPermissions && clientPermissions.length > 0) {
                for (const perm of clientPermissions) {
                    await pool.query(
                        'INSERT INTO user_client_permissions (user_id, client_id, can_view, can_edit, can_delete) VALUES ($1, $2, $3, $4, $5)',
                        [userId, perm.clientId, perm.canView, perm.canEdit, perm.canDelete]
                    );
                }
            }

            // Insert field permissions
            if (fieldPermissions && fieldPermissions.length > 0) {
                for (const perm of fieldPermissions) {
                    await pool.query(
                        'INSERT INTO user_field_permissions (user_id, field_name, permission_level) VALUES ($1, $2, $3)',
                        [userId, perm.fieldName, perm.permissionLevel]
                    );
                }
            }

            await pool.query('COMMIT');
            res.json({ message: "Permissions updated successfully" });
        } catch (err) {
            await pool.query('ROLLBACK');
            console.error(err);
            res.status(500).json({ message: "Error updating permissions" });
        }
    });

    // 🟢 Get user permissions (for superadmin)
    app.get("/users/:userId/permissions", auth, requireRole(['superadmin']), async (req, res) => {
        const { userId } = req.params;
        try {
            const [firmPerms, clientPerms, fieldPerms] = await Promise.all([
                pool.query(`
                    SELECT ufp.*, pf.name as firm_name 
                    FROM user_firm_permissions ufp 
                    JOIN partner_firms pf ON ufp.partner_firm_id = pf.id 
                    WHERE ufp.user_id = $1
                `, [userId]),
                pool.query(`
                    SELECT ucp.*, c.name as client_name 
                    FROM user_client_permissions ucp 
                    JOIN clients c ON ucp.client_id = c.id 
                    WHERE ucp.user_id = $1
                `, [userId]),
                pool.query('SELECT * FROM user_field_permissions WHERE user_id = $1', [userId])
            ]);

            res.json({
                firmPermissions: firmPerms.rows,
                clientPermissions: clientPerms.rows,
                fieldPermissions: fieldPerms.rows
            });
        } catch (err) {
            console.error(err);
            res.status(500).json({ message: "Error fetching permissions" });
        }
    });

    // 🟢 Get current user's permissions (for logged-in users)
// 🟢 Get current user's permissions (for logged-in users)
app.get("/my-permissions", auth, async (req, res) => {
    const userId = req.user.id;
    const userRole = req.user.role;

    try {
        // If user is superadmin, return empty permissions (means no restrictions)
        if (userRole === 'superadmin') {
            return res.json({
                firmPermissions: [],
                clientPermissions: [],
                fieldPermissions: [],
                isSuperadmin: true
            });
        }

        const [firmPerms, clientPerms, fieldPerms] = await Promise.all([
            pool.query(`
                SELECT ufp.partner_firm_id, ufp.can_view, ufp.can_edit, ufp.can_delete, pf.name as firm_name 
                FROM user_firm_permissions ufp 
                JOIN partner_firms pf ON ufp.partner_firm_id = pf.id 
                WHERE ufp.user_id = $1 AND ufp.can_view = true
            `, [userId]),
            pool.query(`
                SELECT ucp.client_id, ucp.can_view, ucp.can_edit, ucp.can_delete, c.name as client_name, c.partner_firm_id
                FROM user_client_permissions ucp 
                JOIN clients c ON ucp.client_id = c.id 
                WHERE ucp.user_id = $1 AND ucp.can_view = true
            `, [userId]),
            pool.query('SELECT field_name, permission_level FROM user_field_permissions WHERE user_id = $1', [userId])
        ]);

        // Check if user actually has any restrictions
        const hasRestrictions = firmPerms.rows.length > 0 || 
                               clientPerms.rows.length > 0 || 
                               fieldPerms.rows.length > 0;

        res.json({
            firmPermissions: firmPerms.rows,
            clientPermissions: clientPerms.rows,
            fieldPermissions: fieldPerms.rows,
            hasRestrictions: hasRestrictions
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Error fetching user permissions" });
    }
});

    // 🟢 Email sending route
    app.post("/send-email", async (req, res) => {
        try {
            const { from, to, subject, text, password } = req.body;

            const transporter = nodemailer.createTransport({
                service: "gmail",
                auth: {
                    user: from,
                    pass: password, // Gmail app password
                },
            });

            await transporter.sendMail({ from, to, subject, text });

            res.json({ message: "Email sent successfully!" });
        } catch (err) {
            console.error("Send Error:", err);
            res.status(500).json({ error: "Failed to send email" });
        }
    });

    // 🟢 Create permission tables if they don't exist
    // async function createPermissionTables() {
    //     try {
    //         // Partner Firms table
    //         await pool.query(`
    //             CREATE TABLE IF NOT EXISTS partner_firms (
    //                 id SERIAL PRIMARY KEY,
    //                 name VARCHAR(255) NOT NULL,
    //                 type VARCHAR(100),
    //                 contact_info TEXT,
    //                 address TEXT,
    //                 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    //             )
    //         `);

    //         // Clients table
    //         await pool.query(`
    //             CREATE TABLE IF NOT EXISTS clients (
    //                 id SERIAL PRIMARY KEY,
    //                 partner_firm_id INTEGER REFERENCES partner_firms(id),
    //                 name VARCHAR(255) NOT NULL,
    //                 email VARCHAR(255),
    //                 phone VARCHAR(50),
    //                 client_type VARCHAR(50),
    //                 status VARCHAR(50) DEFAULT 'active',
    //                 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    //             )
    //         `);

    //         // User permissions for partner firms
    //         await pool.query(`
    //             CREATE TABLE IF NOT EXISTS user_firm_permissions (
    //                 id SERIAL PRIMARY KEY,
    //                 user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    //                 partner_firm_id INTEGER REFERENCES partner_firms(id) ON DELETE CASCADE,
    //                 can_view BOOLEAN DEFAULT true,
    //                 can_edit BOOLEAN DEFAULT false,
    //                 can_delete BOOLEAN DEFAULT false,
    //                 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    //                 UNIQUE(user_id, partner_firm_id)
    //             )
    //         `);

    //         // User permissions for clients
    //         await pool.query(`
    //             CREATE TABLE IF NOT EXISTS user_client_permissions (
    //                 id SERIAL PRIMARY KEY,
    //                 user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    //                 client_id INTEGER REFERENCES clients(id) ON DELETE CASCADE,
    //                 can_view BOOLEAN DEFAULT true,
    //                 can_edit BOOLEAN DEFAULT false,
    //                 can_delete BOOLEAN DEFAULT false,
    //                 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    //                 UNIQUE(user_id, client_id)
    //             )
    //         `);

    //         // Field-level permissions
    //         await pool.query(`
    //             CREATE TABLE IF NOT EXISTS user_field_permissions (
    //                 id SERIAL PRIMARY KEY,
    //                 user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    //                 field_name VARCHAR(100) NOT NULL,
    //                 permission_level VARCHAR(20) NOT NULL CHECK (permission_level IN ('none', 'read', 'write', 'full')),
    //                 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    //                 UNIQUE(user_id, field_name)
    //             )
    //         `);

    //         console.log("✅ Permission tables created successfully");
            
    //         // Add sample data if tables are empty
    //         await addSampleData();
    //     } catch (err) {
    //         console.error("❌ Error creating permission tables:", err);
    //     }
    // }

    // Add sample data function
    // async function addSampleData() {
    //     try {
    //         // Clear existing data and add fresh UI data
    //         await pool.query("DELETE FROM user_field_permissions");
    //         await pool.query("DELETE FROM user_client_permissions");
    //         await pool.query("DELETE FROM user_firm_permissions");
    //         await pool.query("DELETE FROM clients");
    //         await pool.query("DELETE FROM partner_firms");
    //         console.log("✅ Cleared existing data");

    //         // Add real partner firms from UI
    //         const firmResult = await pool.query(`
    //             INSERT INTO partner_firms (name, type, contact_info, address) VALUES 
    //             ('Financial Services Plus', 'Financial', 'contact@financialservicesplus.com, +92-300-1111111', 'Karachi'),
    //             ('ERJ Services', 'Consulting', 'info@erjservices.com, +92-321-2222222', 'Lahore'),
    //             ('Score Factor', 'Analytics', 'hello@scorefactor.com, +92-333-3333333', 'Islamabad'),
    //             ('Maximum Tax', 'Tax Advisory', 'contact@maximumtax.com, +92-302-4444444', 'Lahore'),
    //             ('Mabry Tax', 'Tax Services', 'info@mabrytax.com, +92-345-5555555', 'Karachi'),
    //             ('Arrington Solutions', 'Business Solutions', 'team@arringtonsolutions.com, +92-300-6666666', 'Islamabad'),
    //             ('Royal Financial Solutions', 'Financial', 'contact@royalfinancial.com, +92-321-7777777', 'Karachi'),
    //             ('Premier Business Solutions', 'Business Services', 'hello@premierbusiness.com, +92-333-8888888', 'Lahore')
    //             RETURNING id, name
    //         `);
    //         console.log("✅ Real partner firms added from UI");

    //         // Get firm IDs for client insertion
    //         const firmIds = {};
    //         firmResult.rows.forEach(row => {
    //             firmIds[row.name] = row.id;
    //         });

    //         // Add real clients from UI using actual firm IDs
    //         await pool.query(`
    //             INSERT INTO clients (partner_firm_id, name, email, phone, client_type, status) VALUES 
    //             ($1, 'Client A', 'clienta@financialservicesplus.com', '+92-300-1111001', 'Corporate', 'active'),
    //             ($1, 'Client B', 'clientb@financialservicesplus.com', '+92-300-1111002', 'Individual', 'active'),
    //             ($2, 'Client C', 'clientc@erjservices.com', '+92-321-2222001', 'Corporate', 'active'),
    //             ($2, 'Client D', 'clientd@erjservices.com', '+92-321-2222002', 'Freelancer', 'active'),
    //             ($3, 'Client E', 'cliente@scorefactor.com', '+92-333-3333001', 'Startup', 'active'),
    //             ($3, 'Client F', 'clientf@scorefactor.com', '+92-333-3333002', 'Corporate', 'active'),
    //             ($4, 'Client G', 'clientg@maximumtax.com', '+92-302-4444001', 'Individual', 'active'),
    //             ($4, 'Client H', 'clienth@maximumtax.com', '+92-302-4444002', 'Corporate', 'active'),
    //             ($5, 'Client I', 'clienti@mabrytax.com', '+92-345-5555001', 'Corporate', 'active'),
    //             ($5, 'Client J', 'clientj@mabrytax.com', '+92-345-5555002', 'Individual', 'active'),
    //             ($6, 'Client K', 'clientk@arringtonsolutions.com', '+92-300-6666001', 'Startup', 'active'),
    //             ($6, 'Client L', 'clientl@arringtonsolutions.com', '+92-300-6666002', 'Corporate', 'active'),
    //             ($7, 'Client M', 'clientm@royalfinancial.com', '+92-321-7777001', 'Corporate', 'active'),
    //             ($7, 'Client N', 'clientn@royalfinancial.com', '+92-321-7777002', 'Individual', 'active'),
    //             ($8, 'Client O', 'cliento@premierbusiness.com', '+92-333-8888001', 'Freelancer', 'active'),
    //             ($8, 'Client P', 'clientp@premierbusiness.com', '+92-333-8888002', 'Corporate', 'active')
    //         `, [
    //             firmIds['Financial Services Plus'],
    //             firmIds['ERJ Services'], 
    //             firmIds['Score Factor'],
    //             firmIds['Maximum Tax'],
    //             firmIds['Mabry Tax'],
    //             firmIds['Arrington Solutions'],
    //             firmIds['Royal Financial Solutions'],
    //             firmIds['Premier Business Solutions']
    //         ]);
    //         console.log("✅ Real clients added from UI");
    //     } catch (err) {
    //         console.error("❌ Error adding sample data:", err);
    //     }
    // }

    // Initialize tables on server start
    // createPermissionTables();

    app.listen(8000, () => {
        console.log("Server started on http://localhost:8000");
    });
