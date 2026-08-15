const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = require("../db/db");

// REGISTER USER
const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Check required fields
        if (!name || !email || !password) {
            return res.status(400).json({
                error: "Name, email and password are required"
            });
        }

        // Check if user already exists
        const existingUser = await pool.query(
            "SELECT id FROM users WHERE email = $1",
            [email]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                error: "Email already registered"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Save user
        const result = await pool.query(
            `INSERT INTO users (name, email, password)
             VALUES ($1, $2, $3)
             RETURNING id, name, email, role, created_at`,
            [name, email, hashedPassword]
        );

        res.status(201).json({
            message: "User registered successfully",
            user: result.rows[0]
        });

    } catch (error) {
        console.error("REGISTER ERROR:", error.message);

        res.status(500).json({
            error: "Registration failed"
        });
    }
};


// LOGIN USER
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // #region agent log
        fetch('http://127.0.0.1:7329/ingest/25764c79-19f3-4cba-bef5-4e9f9bb98b9c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'478954'},body:JSON.stringify({sessionId:'478954',location:'authcontroller.js:loginUser:entry',message:'login request received',data:{hasEmail:!!email,hasPassword:!!password,bodyKeys:Object.keys(req.body||{})},timestamp:Date.now(),runId:'pre-fix',hypothesisId:'E'})}).catch(()=>{});
        // #endregion

        // Check required fields
        if (!email || !password) {
            return res.status(400).json({
                error: "Email and password are required"
            });
        }

        // Find user
        const result = await pool.query(
            "SELECT * FROM users WHERE email = $1",
            [email]
        );

        // #region agent log
        fetch('http://127.0.0.1:7329/ingest/25764c79-19f3-4cba-bef5-4e9f9bb98b9c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'478954'},body:JSON.stringify({sessionId:'478954',location:'authcontroller.js:loginUser:afterQuery',message:'user lookup complete',data:{rowCount:result.rows.length},timestamp:Date.now(),runId:'pre-fix',hypothesisId:'A'})}).catch(()=>{});
        // #endregion

        if (result.rows.length === 0) {
            return res.status(401).json({
                error: "Invalid email or password"
            });
        }

        const user = result.rows[0];

        // #region agent log
        fetch('http://127.0.0.1:7329/ingest/25764c79-19f3-4cba-bef5-4e9f9bb98b9c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'478954'},body:JSON.stringify({sessionId:'478954',location:'authcontroller.js:loginUser:beforeCompare',message:'about to compare password',data:{hasStoredPassword:!!user.password,hashPrefix:user.password?String(user.password).slice(0,4):null},timestamp:Date.now(),runId:'pre-fix',hypothesisId:'C'})}).catch(()=>{});
        // #endregion

        // Compare password
        const validPassword = await bcrypt.compare(
            password,
            user.password
        );

        // #region agent log
        fetch('http://127.0.0.1:7329/ingest/25764c79-19f3-4cba-bef5-4e9f9bb98b9c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'478954'},body:JSON.stringify({sessionId:'478954',location:'authcontroller.js:loginUser:afterCompare',message:'password compare done',data:{validPassword},timestamp:Date.now(),runId:'pre-fix',hypothesisId:'C'})}).catch(()=>{});
        // #endregion

        if (!validPassword) {
            return res.status(401).json({
                error: "Invalid email or password"
            });
        }

        // #region agent log
        fetch('http://127.0.0.1:7329/ingest/25764c79-19f3-4cba-bef5-4e9f9bb98b9c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'478954'},body:JSON.stringify({sessionId:'478954',location:'authcontroller.js:loginUser:beforeJwt',message:'about to sign jwt',data:{hasJwtSecret:!!process.env.JWT_SECRET,jwtSecretLength:process.env.JWT_SECRET?process.env.JWT_SECRET.length:0},timestamp:Date.now(),runId:'pre-fix',hypothesisId:'B,D'})}).catch(()=>{});
        // #endregion

        // Create JWT token
        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1h"
            }
        );

        res.json({
            message: "Login successful",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        // #region agent log
        fetch('http://127.0.0.1:7329/ingest/25764c79-19f3-4cba-bef5-4e9f9bb98b9c',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'478954'},body:JSON.stringify({sessionId:'478954',location:'authcontroller.js:loginUser:catch',message:'login exception',data:{errorName:error.name,errorMessage:error.message},timestamp:Date.now(),runId:'pre-fix',hypothesisId:'A,B,C,D'})}).catch(()=>{});
        // #endregion

        console.error("LOGIN ERROR:", error.message);

        res.status(500).json({
            error: "Login failed"
        });
    }
};

module.exports = {
    registerUser,
    loginUser
};