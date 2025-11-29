const express = require("express");
const pool = require("../db");

const router = express.Router();

// ✅ POST endpoint to insert client report
router.post("/", async (req, res) => {
    try {
        const {
            partnerFirm,
            clientName,
            type,
            bankAccounts,
            querySheet,
            reports,
            querySheetLink,
            hours,
            emailFormat,
        } = req.body;

        // ✅ Validation - required fields
        if (!partnerFirm || !clientName || !type) {
            return res.status(400).json({
                error: "partnerFirm, clientName, and type are required fields.",
            });
        }

        // ✅ Insert into DB
        const result = await pool.query(
            `INSERT INTO work_reports
            (partner_firm, client_name, type, bank_accounts, query_sheet, reports, query_sheet_link, hours, email_format)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
            RETURNING *`,
            [
                partnerFirm,
                clientName,
                type,
                bankAccounts || null,
                querySheet || null,
                reports || null,
                querySheetLink || null,
                hours || null,
                emailFormat || null,
            ]
        );

        res.status(201).json({
            message: "Client report created successfully ✅",
            data: result.rows[0],
        });
    } catch (error) {
        console.error("❌ Error inserting client report:", error);
        res.status(500).json({
            error: "Internal Server Error",
            details: error.message,
        });
    }
});

module.exports = router;
