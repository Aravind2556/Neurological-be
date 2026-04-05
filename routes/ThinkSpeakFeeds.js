const express = require("express");
const router = express.Router();
const PCOD = require("../models/Pcod");
const { predict } = require("../ai/model");

// Save sensor feeds -> predict 5 outputs -> store in DB
router.post("/feed-values", async (req, res) => {
    try {
        const { feeds } = req.body;

        if (!feeds || feeds.length === 0) {
            return res.json({ success: false, message: "No data" });
        }

        const existingEntries = await PCOD.find({}, { entry_id: 1 });
        const existingIds = new Set(existingEntries.map((e) => e.entry_id));

        const newDataList = [];

        for (const feed of feeds) {
            const entry_id = feed.entry_id;

            if (existingIds.has(entry_id)) continue;
            if (!feed.field1) continue;

            const values = feed.field1.split(",").map((v) => Number(v.trim()));

            // Need exactly 10 input values
            if (values.length < 10) continue;
            if (values.some((v) => Number.isNaN(v))) continue;

            const [f1, f2, f3, f4, f5, f6, f7, f8, clear, nir] = values;

            // Predict 5 hormone values
            const prediction = await predict(values);

            // Safety check
            if (!prediction || Object.values(prediction).some((v) => Number.isNaN(Number(v)))) {
                continue;
            }

            const { LH, FSH, AMH, Testosterone, DHEAS } = prediction;

            // Simple rule-based PCOD status
            let status = "Normal";
            if (
                LH / FSH > 2 ||
                Testosterone > 70 ||
                AMH > 4 ||
                DHEAS > 350
            ) {
                status = "PCOD Risk";
            }

            newDataList.push({
                entry_id,
                f1, f2, f3, f4, f5, f6, f7, f8, clear, nir,
                lh: LH,
                fsh: FSH,
                amh: AMH,
                testosterone: Testosterone,
                dheas: DHEAS,
                status
            });
        }

        if (newDataList.length > 0) {
            await PCOD.insertMany(newDataList);
        }

        res.json({
            success: true,
            message: `${newDataList.length} records saved`,
            savedCount: newDataList.length
        });
    } catch (err) {
        console.log("Error:", err);
        res.json({ success: false, message: err.message });
    }
});

module.exports = router;