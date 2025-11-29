// index.js
const express = require("express");
const app = express();
const PORT = 8000;

// Basic Route
app.get("/", (req, res) => {
    res.send("🎉 Server is running!");
});

// Test API Route
app.get("/api/status", (req, res) => {
    res.json({ message: "✅ API is working!" });
});

// Start Server
app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});
