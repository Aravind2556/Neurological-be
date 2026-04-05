const mongoose = require("mongoose");

const vitalParameterSchema = new mongoose.Schema({
    entry_id: {
        type: Number,
        unique: true,
        required: true
    },

    ir: Number,
    red: Number,
    heartRate: Number,
    spo2: Number,

    vitalLevel: Number,
    status: String,
    severity: String,

    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("vitalParameter", vitalParameterSchema);