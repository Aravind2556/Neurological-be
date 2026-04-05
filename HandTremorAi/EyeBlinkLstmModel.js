const tf = require("@tensorflow/tfjs");
const Eye = require("../models/EyeBlink");

let model;

// ✅ NORMALIZE
const normalize = (d) => [
    (d.eyeBlink || 0) / 20
];

// ✅ LABEL
const labelMap = (blink) => {
    if (blink >= 6 && blink <= 10) return 0; // Normal
    return 1; // Abnormal
};

// ✅ TRAIN
const trainLSTM = async () => {

    const data = await Eye.find().sort({ createdAt: 1 });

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
            seq.push(normalize(data[i + j]));
        }

        sequences.push(seq);

        const last = data[i + timeSteps - 1];
        labels.push([labelMap(last.eyeBlink)]);
    }

    const xs = tf.tensor3d(sequences);
    const ys = tf.tensor2d(labels);

    model = tf.sequential();

    model.add(tf.layers.lstm({
        units: 32,
        inputShape: [timeSteps, 1]
    }));

    model.add(tf.layers.dense({ units: 16, activation: "relu" }));
    model.add(tf.layers.dense({ units: 1, activation: "sigmoid" }));

    model.compile({
        optimizer: "adam",
        loss: "binaryCrossentropy"
    });

    await model.fit(xs, ys, { epochs: 20 });

    console.log("✅ EyeBlink AI Trained");

    xs.dispose();
    ys.dispose();
};

// ✅ PREDICT
const predictLSTM = async () => {

    if (!model || Math.random() < 0.1) {
        await trainLSTM();
    }

    const latest = await Eye.find()
        .sort({ createdAt: -1 })
        .limit(5);

    if (latest.length < 5) {
        return { eyeBlinkLevel: 0 };
    }

    const seq = latest.reverse().map(d => normalize(d));

    const input = tf.tensor3d([seq]);

    const out = model.predict(input);
    const res = await out.data();

    input.dispose();
    out.dispose();

    return {
        eyeBlinkLevel: res[0]
    };
};

module.exports = { predictLSTM };