const tf = require("@tensorflow/tfjs");
const mongoose = require("mongoose");
const HandTremor = require("../models/HandTermore");

let model;

const trainFromDB = async () => {
    const data = await HandTremor.find();

    if (data.length < 20) {
        console.log("❌ Not enough data to train");
        return;
    }

    console.log(`📊 Training with ${data.length} records`);

    // ✅ INPUT
    const xsData = data.map(d => [
        d.intensity,
        d.ax, d.ay, d.az,
        d.gx, d.gy, d.gz,
        d.pressure
    ]);

    // ✅ LABEL (auto create)
    const ysData = data.map(d => {
        const abnormal =
            d.intensity > 0.5 ||
            Math.abs(d.ax) > 1 ||
            Math.abs(d.gx) > 1;

        return [abnormal ? 1 : 0];
    });

    const xs = tf.tensor2d(xsData);
    const ys = tf.tensor2d(ysData);

    model = tf.sequential();

    model.add(tf.layers.dense({ units: 32, inputShape: [8], activation: "relu" }));
    model.add(tf.layers.dense({ units: 16, activation: "relu" }));
    model.add(tf.layers.dense({ units: 1, activation: "sigmoid" }));

    model.compile({
        optimizer: "adam",
        loss: "binaryCrossentropy",
        metrics: ["accuracy"]
    });

    await model.fit(xs, ys, {
        epochs: 30
    });

    console.log("✅ Model Retrained from DB");

    return model;
};

module.exports = { trainFromDB };