const express = require("express");
const router = express.Router();
const Eye = require("../models/EyeBlink");
const { predictLSTM } = require("../HandTremorAi/EyeBlinkLstmModel");

router.post("/eye-ml", async (req, res) => {
    try {
        const { feeds } = req.body;

        if (!feeds || feeds.length === 0) {
            return res.json({ success: false });
        }

        const existing = await Eye.find({}, { entry_id: 1 });
        const ids = new Set(existing.map(e => e.entry_id));

        for (const feed of feeds) {

            const entry_id = feed.entry_id;
            if (!entry_id) continue;

            const blink = Number(feed.field1);
            if (!blink) continue;

            await Eye.updateOne(
                { entry_id },
                { $set: { eyeBlink: blink } },
                { upsert: true }
            );
        }

        // 🤖 AI
        const { eyeBlinkLevel } = await predictLSTM();

        const last = await Eye.findOne().sort({ createdAt: -1 });

        if (last) {

            // 🔥 RULE
            let status = "Normal";

            if (last.eyeBlink >= 2 && last.eyeBlink <= 5) {
                status = "Parkinson Risk";
            } else if (last.eyeBlink >= 15) {
                status = "Stress / Tic";
            }

            // 🤖 AI COMBINE
            if (eyeBlinkLevel > 0.6) {
                status = "Abnormal";
            }

            let severity = "Low";
            if (eyeBlinkLevel > 0.8) severity = "High";
            else if (eyeBlinkLevel > 0.5) severity = "Medium";

            last.eyeBlinkLevel = eyeBlinkLevel;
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