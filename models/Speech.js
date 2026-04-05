const mongoose = require("mongoose");

const speechSchema = new mongoose.Schema({
    entry_id: {
        type: Number,
        unique: true,
        required: true
    },

    // 🔹 INPUT
    speechfrequency: Number,
    speechDuration: Number,
    speechPauseDuration: Number,

    // 🔥 LABEL (VERY IMPORTANT FOR AI)
    status: {
        type: String,
        enum: ["Normal", "Abnormal"],
        default: "Normal"
    },

    // 🤖 AI OUTPUT
    speechLevel: Number,   // 0 → 1
    severity: String,      // Low / Medium / High

    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("speech", speechSchema);