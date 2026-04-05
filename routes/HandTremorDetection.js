const express = require("express");
const router = express.Router();
const handTremor = require("../models/HandTermore");
const { predictLSTM } = require("../HandTremorAi/lstmModel");

// Save sensor feeds -> predict 5 outputs -> store in DB
// router.post("/hand-Tremor", async (req, res) => {
//     try {
//         const { feeds } = req.body;

//         if (!feeds || feeds.length === 0) {
//             return res.json({ success: false, message: "No data" });
//         }

//         const existingEntries = await handTremor.find({}, { entry_id: 1 });
//         const existingIds = new Set(existingEntries.map(e => e.entry_id));

//         const newDataList = [];

//         for (const feed of feeds) {

//             const entry_id = feed.entry_id;
//             if (!entry_id) continue;
//             if (existingIds.has(entry_id)) continue;

//             if (!feed.field1 || !feed.field2 || !feed.field3) continue;

//             const intensity = Number(feed.field1);
//             const pressure = Number(feed.field3);

//             const imu = feed.field2.split(",").map(Number);
//             if (imu.length !== 6) continue;

//             const [ax, ay, az, gx, gy, gz] = imu;

//             // 🔥 AI INPUT
//             const input = [intensity, ax, ay, az, gx, gy, gz, pressure];

//             const { tremorLevel } = await predict(input);

//             // ✅ RULE + AI COMBINED
//             const ruleAbnormal =
//                 intensity > 0.5 ||
//                 Math.abs(ax) > 1 ||
//                 Math.abs(gx) > 1;

//             let status = "Normal";

//             if (ruleAbnormal || tremorLevel > 0.6) {
//                 status = "Abnormal";
//             }

//             // 🔥 SEVERITY LEVEL
//             let severity = "Low";
//             if (tremorLevel > 0.8) severity = "High";
//             else if (tremorLevel > 0.5) severity = "Medium";

//             newDataList.push({
//                 entry_id,
//                 intensity,
//                 ax, ay, az,
//                 gx, gy, gz,
//                 pressure,

//                 // 🔥 OUTPUT SAVE
//                 tremorLevel,
//                 status,
//                 severity
//             });
//         }

//         if (newDataList.length > 0) {
//             await handTremor.insertMany(newDataList, { ordered: false });
//         }

//         res.json({
//             success: true,
//             saved: newDataList.length,
//             data: newDataList
//         });

//     } catch (err) {
//         console.log("Error:", err);
//         res.json({ success: false, message: err.message });
//     }
// });



router.post("/hand-Tremor", async (req, res) => {
    try {
        const { feeds } = req.body;

        if (!feeds || feeds.length === 0) {
            return res.json({ success: false, message: "No data" });
        }

        const existingEntries = await handTremor.find({}, { entry_id: 1 });
        const existingIds = new Set(existingEntries.map(e => e.entry_id));

        const savedDocs = [];

        // ✅ STEP 1: SAVE DATA FIRST
        for (const feed of feeds) {

            const entry_id = feed.entry_id;
            if (!entry_id) continue;
            if (existingIds.has(entry_id)) continue;

            if (!feed.field1 || !feed.field2 || !feed.field3) continue;

            const intensity = Number(feed.field1);
            const pressure = Number(feed.field3);

            const imu = feed.field2.split(",").map(Number);
            if (imu.length !== 6) continue;

            const [ax, ay, az, gx, gy, gz] = imu;

            const doc = await handTremor.create({
                entry_id,
                intensity,
                ax, ay, az,
                gx, gy, gz,
                pressure
            });

            savedDocs.push(doc);
        }

        // ✅ STEP 2: RUN LSTM AFTER SAVE
        const { tremorLevel } = await predictLSTM();


        // ✅ STEP 3: UPDATE LAST RECORD
        const lastDoc = await handTremor.findOne().sort({ createdAt: -1 });

        if (lastDoc) {

            const ruleAbnormal =
                lastDoc.intensity > 0.5 ||
                Math.abs(lastDoc.ax) > 1 ||
                Math.abs(lastDoc.gx) > 1;

            let status = "Normal";

            if (ruleAbnormal || tremorLevel > 0.6) {
                status = "Abnormal";
            }

            let severity = "Low";
            if (tremorLevel > 0.8) severity = "High";
            else if (tremorLevel > 0.5) severity = "Medium";

            lastDoc.tremorLevel = tremorLevel;
            lastDoc.status = status;
            lastDoc.severity = severity;

            await lastDoc.save();
        }

        res.json({
            success: true,
            saved: lastDoc,
            tremorLevel
        });

    } catch (err) {
        console.log("Error:", err);
        res.json({ success: false, message: err.message });
    }
});

module.exports = router;