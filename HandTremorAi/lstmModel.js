const tf = require("@tensorflow/tfjs");
const mongoose = require("mongoose");
const HandTremor = require("../models/HandTermore");

let model;

// ✅ Train LSTM from DB
const trainLSTM = async () => {

    const data = await HandTremor.find().sort({ createdAt: 1 });

    if (data.length < 10) {
        console.log("❌ Not enough data for LSTM");
        return;
    }

    const sequences = [];
    const labels = [];

    const timeSteps = 5;

    // 🔥 Create sequences
    for (let i = 0; i < data.length - timeSteps; i++) {

        const seq = [];

        for (let j = 0; j < timeSteps; j++) {
            const d = data[i + j];

            seq.push([
                d.intensity,
                d.ax, d.ay, d.az,
                d.gx, d.gy, d.gz,
                d.pressure
            ]);
        }

        sequences.push(seq);

        // label = last value abnormal?
        const last = data[i + timeSteps - 1];

        const abnormal =
            last.intensity > 0.5 ||
            Math.abs(last.ax) > 1 ||
            Math.abs(last.gx) > 1;

        labels.push([abnormal ? 1 : 0]);
    }

    const xs = tf.tensor3d(sequences); // [samples, 5, 8]
    const ys = tf.tensor2d(labels);

    model = tf.sequential();

    model.add(tf.layers.lstm({
        units: 32,
        inputShape: [timeSteps, 8],
        returnSequences: false
    }));

    model.add(tf.layers.dense({ units: 16, activation: "relu" }));
    model.add(tf.layers.dense({ units: 1, activation: "sigmoid" }));

    model.compile({
        optimizer: "adam",
        loss: "binaryCrossentropy",
        metrics: ["accuracy"]
    });

    await model.fit(xs, ys, {
        epochs: 20,
    });

    console.log("✅ LSTM Model Trained");
};

// ✅ Load or train
const initModel = async () => {
    if (!model || Math.random() < 0.1) {
        await trainLSTM(); // retrain sometimes
    }
};

// ✅ Predict using last 5 records
const predictLSTM = async () => {

    await initModel();

    const latest = await HandTremor
        .find()
        .sort({ createdAt: -1 })
        .limit(5);

    if (latest.length < 5) {
        return { tremorLevel: 0 };
    }

    const sequence = latest.reverse().map(d => ([
        d.intensity,
        d.ax, d.ay, d.az,
        d.gx, d.gy, d.gz,
        d.pressure
    ]));

    const input = tf.tensor3d([sequence]);

    const output = model.predict(input);
    const result = await output.data();

    return {
        tremorLevel: result[0]
    };
};

module.exports = { predictLSTM };