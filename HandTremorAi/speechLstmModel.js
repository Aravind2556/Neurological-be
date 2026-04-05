const tf = require("@tensorflow/tfjs");
const Speech = require("../models/Speech");

let model;

// ✅ NORMALIZATION
const normalize = (d) => [
    (d.speechfrequency || 0) / 20000,
    (d.speechDuration || 0) / 2,
    (d.speechPauseDuration || 0) / 5
];

// ✅ LABEL CONVERT
const labelMap = (status) => {
    return status === "Abnormal" ? 1 : 0;
};

// ✅ TRAIN MODEL
const trainLSTM = async () => {

    const data = await Speech.find().sort({ createdAt: 1 });

    if (data.length < 10) {
        console.log("❌ Not enough data");
        return;
    }

    const sequences = [];
    const labels = [];

    const timeSteps = 5;

    for (let i = 0; i < data.length - timeSteps; i++) {

        const seq = [];

        for (let j = 0; j < timeSteps; j++) {
            const d = data[i + j];
            seq.push(normalize(d));
        }

        sequences.push(seq);

        const last = data[i + timeSteps - 1];

        labels.push([labelMap(last.status)]);
    }

    const xs = tf.tensor3d(sequences);
    const ys = tf.tensor2d(labels);

    model = tf.sequential();

    model.add(tf.layers.lstm({
        units: 32,
        inputShape: [timeSteps, 3]
    }));

    model.add(tf.layers.dense({ units: 16, activation: "relu" }));
    model.add(tf.layers.dense({ units: 1, activation: "sigmoid" }));

    model.compile({
        optimizer: tf.train.adam(0.001),
        loss: "binaryCrossentropy",
        metrics: ["accuracy"]
    });

    await model.fit(xs, ys, {
        epochs: 30,
        batchSize: 8,
        shuffle: true
    });

    console.log("✅ Speech AI Trained (REAL DATA)");

    xs.dispose();
    ys.dispose();
};

// ✅ PREDICT
const predictLSTM = async () => {

    if (!model || Math.random() < 0.1) {
        await trainLSTM();
    }

    const latest = await Speech.find()
        .sort({ createdAt: -1 })
        .limit(5);

    if (latest.length < 5) {
        return { speechLevel: 0 };
    }

    const seq = latest.reverse().map(d => normalize(d));

    const input = tf.tensor3d([seq]);

    const output = model.predict(input);
    const result = await output.data();

    input.dispose();
    output.dispose();

    return {
        speechLevel: result[0]
    };
};

module.exports = { predictLSTM };