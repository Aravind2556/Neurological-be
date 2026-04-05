const router = require("express").Router();

const Eye = require("../models/EyeBlink");
const Hand = require("../models/HandTermore");
const Vital = require("../models/VitalParameter");
const Speech = require("../models/Speech");

router.get("/combined-ai", async (req, res) => {
    try {

        // 🔥 FETCH LATEST DATA
        const eye = await Eye.findOne().sort({ createdAt: -1 });
        const hand = await Hand.findOne().sort({ createdAt: -1 });
        const vital = await Vital.findOne().sort({ createdAt: -1 });
        const speech = await Speech.findOne().sort({ createdAt: -1 });

        if (!eye || !hand || !vital || !speech) {
            return res.json({ success: false, message: "No data" });
        }

        // 🧠 RULE BASED SCORING

        let score = 0;

        // 👁️ Eye Blink
        if (eye.eyeBlink < 5 || eye.eyeBlink > 15) score += 1;

        // ✋ Hand Tremor
        if (Math.abs(hand.ax) > 1 || Math.abs(hand.gx) > 1) score += 1;

        // ❤️ Vital
        if (vital.heartRate > 100 || vital.spo2 < 92) score += 1;

        // 🎤 Speech
        if (speech.speechPauseDuration > 2 || speech.speechDuration < 0.5) score += 1;

        // 🎯 FINAL STATUS
        let status = "Normal";
        let severity = "Low";

        if (score >= 3) {
            status = "High Risk";
            severity = "High";
        } else if (score === 2) {
            status = "Moderate Risk";
            severity = "Medium";
        } else if (score === 1) {
            status = "Mild Risk";
            severity = "Low";
        }

        res.json({
            success: true,
            data: {
                score,
                status,
                severity,

                // optional debug
                eye,
                hand,
                vital,
                speech
            }
        });

    } catch (err) {
        console.log(err);
        res.json({ success: false });
    }
});

module.exports = router;