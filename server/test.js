// server/index.js
const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());
// Allow only your frontend to access the API
// app.use(cors({
//     origin: "http://localhost:5173", // or whatever your front-end URL is
// }));

// Route to send email
app.post("/send-email", async (req, res) => {
    const { from, to, subject, text, password } = req.body;

    try {
        const transporter = nodemailer.createTransport({
            service: "gmail", // or your SMTP provider
            auth: {
                user: from,
                pass: password,
            },
        });

        await transporter.sendMail({
            from,
            to,
            subject,
            text,
        });

        res.status(200).json({ message: "Email sent successfully" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});
app.get("/api/status", (req, res) => {
    res.send("Server is working!");
});


app.listen(5000, () => {
    console.log("Server is running on port 5000");
});
