const mongoose = require("mongoose");

const handTremorSchema = new mongoose.Schema({
    entry_id: {
        type: Number,
        unique: true,
        required: true
    },

    // 🔹 INPUT
    intensity: Number,
    ax: Number,
    ay: Number,
    az: Number,
    gx: Number,
    gy: Number,
    gz: Number,
    pressure: Number,

    // 🔥 OUTPUT (ADD THIS)
    tremorLevel: Number,
    status: String,
    severity: String,

    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("HandTremor", handTremorSchema);