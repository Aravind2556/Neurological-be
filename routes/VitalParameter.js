const express = require("express");
const router = express.Router();
const Vital = require("../models/VitalParameter");
const { predictLSTM } = require("../HandTremorAi/vitalLstemModel");

router.post("/health-ml", async (req, res) => {
    try {
        const { feeds } = req.body;

        if (!feeds || feeds.length === 0) {
            return res.json({ success: false });
        }

        const existing = await Vital.find({}, { entry_id: 1 });
        const ids = new Set(existing.map(e => e.entry_id));

        const saved = [];

        // ✅ SAVE DATA
        for (const feed of feeds) {

            const entry_id = feed.entry_id;
            if (!entry_id || ids.has(entry_id)) continue;
            if (!feed.field1) continue;

            const values = feed.field1.split(",").map(Number);
            if (values.length !== 4) continue;

            const [ir, red, heartRate, spo2] = values;

            const doc = await Vital.create({
                entry_id,
                ir,
                red,
                heartRate,
                spo2
            });

            saved.push(doc);
        }

        // ✅ LSTM PREDICT
        const { vitalLevel } = await predictLSTM();

        const last = await Vital.findOne().sort({ createdAt: -1 });

        if (last) {

            // 🔥 RULE BASED
            const abnormal =
                last.heartRate > 100 ||
                last.spo2 < 92;

            let status = "Normal";

            if (abnormal || vitalLevel > 0.6) {
                status = "Risk";
            }

            let severity = "Low";
            if (vitalLevel > 0.8) severity = "High";
            else if (vitalLevel > 0.5) severity = "Medium";

            last.vitalLevel = vitalLevel;
            last.status = status;
            last.severity = severity;

            await last.save();
        }

        res.json({
            success: true,
            data: last
        });

    } catch (err) {
        console.log(err);
        res.json({ success: false });
    }
});

module.exports = router;