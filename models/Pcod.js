const mongoose = require("mongoose");

const pcodSchema = new mongoose.Schema({
    entry_id: {
        type: Number,
        unique: true
    },

    // Input values
    f1: Number,
    f2: Number,
    f3: Number,
    f4: Number,
    f5: Number,
    f6: Number,
    f7: Number,
    f8: Number,
    clear: Number,
    nir: Number,

    // Output values
    lh: Number,
    fsh: Number,
    amh: Number,
    testosterone: Number,
    dheas: Number,

    status: {
        type: String,
        default: "Normal"
    },

    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("PCOD", pcodSchema);