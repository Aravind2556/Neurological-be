const express = require("express");
const router = express.Router();
const Speech = require("../models/Speech");
const { predictLSTM } = require("../HandTremorAi/speechLstmModel");

router.post("/speech-ai", async (req, res) => {
    try {
        const { feeds } = req.body;

        if (!feeds || feeds.length === 0) {
            return res.json({ success: false });
        }

        const existing = await Speech.find({}, { entry_id: 1 });
        const ids = new Set(existing.map(e => e.entry_id));

        for (const feed of feeds) {

            const entry_id = feed.entry_id;
            if (!entry_id || ids.has(entry_id)) continue;

            const raw = Number(feed.field1);
            const duration = Number(feed.field2);
            const pause = Number(feed.field3);

            if (!raw || !duration || !pause) continue;

            await Speech.create({
                entry_id,
                speechfrequency: raw,
                speechDuration: duration,
                speechPauseDuration: pause
            });
        }

        // 🔥 PREDICT
        const { speechLevel } = await predictLSTM();

        const last = await Speech.findOne().sort({ createdAt: -1 });

        if (last) {

            const abnormal =
                last.speechPauseDuration > 20 ||
                last.speechDuration < 0.5;

            let status = "Normal";

            if (abnormal || speechLevel > 0.6) {
                status = "Risk";
            }

            let severity = "Low";
            if (speechLevel > 0.8) severity = "High";
            else if (speechLevel > 0.5) severity = "Medium";

            last.speechLevel = speechLevel;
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