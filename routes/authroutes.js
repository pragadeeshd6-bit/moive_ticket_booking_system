const express = require("express");

const {
    registerUser,
    loginUser
} = require("../controllers/authcontroller");

const authenticateToken = require("../middleware/authmiddleware");

const router = express.Router();

router.post("/register", registerUser);

router.post("/login", loginUser);

// Protected profile route
router.get("/profile", authenticateToken, (req, res) => {
    res.json({
        message: "Protected profile accessed successfully",
        user: req.user
    });
});

module.exports = router;