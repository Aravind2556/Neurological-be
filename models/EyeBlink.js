const mongoose = require("mongoose");

const eyeBlinkSchema = new mongoose.Schema({
    entry_id: {
        type: Number,
        unique: true,
        required: true
    },

    eyeBlink: Number,

    eyeBlinkLevel: Number,
    status: String,
    severity: String,

    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("eyeBlink", eyeBlinkSchema);