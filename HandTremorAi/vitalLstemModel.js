const tf = require("@tensorflow/tfjs");
const Vital = require("../models/VitalParameter");

let model;

// ✅ NORMALIZATION (VERY IMPORTANT)
const normalize = (d) => [
    (d.ir || 0) / 5000,
    (d.red || 0) / 5000,
    (d.heartRate || 0) / 200,
    (d.spo2 || 0) / 100
];

// ✅ TRAIN MODEL
const trainLSTM = async () => {
    try {
        const data = await Vital.find().sort({ createdAt: 1 });

        if (data.length < 10) {
            console.log("❌ Not enough data for training");
            return null;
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

            // 🔥 LABEL LOGIC
            const abnormal =
                last.heartRate > 100 ||
                last.heartRate < 50 ||
                last.spo2 < 92;

            labels.push([abnormal ? 1 : 0]);
        }

        const xs = tf.tensor3d(sequences);
        const ys = tf.tensor2d(labels);

        model = tf.sequential();

        model.add(tf.layers.lstm({
            units: 32,
            inputShape: [timeSteps, 4]
        }));

        model.add(tf.layers.dense({ units: 16, activation: "relu" }));
        model.add(tf.layers.dense({ units: 1, activation: "sigmoid" }));

        model.compile({
            optimizer: tf.train.adam(0.001),
            loss: "binaryCrossentropy",
            metrics: ["accuracy"]
        });

        await model.fit(xs, ys, {
            epochs: 25,
            batchSize: 8,
            shuffle: true
        });

        console.log("✅ LSTM Model Trained");

        xs.dispose();
        ys.dispose();

        return model;

    } catch (err) {
        console.log("❌ Training Error:", err);
        return null;
    }
};

// ✅ INIT / RETRAIN
const initModel = async () => {
    if (!model || Math.random() < 0.1) {
        console.log("🔄 Training / Updating model...");
        await trainLSTM();
    }
};

// ✅ PREDICTION
const predictLSTM = async () => {
    try {
        await initModel();

        const latest = await Vital.find()
            .sort({ createdAt: -1 })
            .limit(5);

        if (latest.length < 5 || !model) {
            return { vitalLevel: 0 };
        }

        const sequence = latest.reverse().map(d => normalize(d));

        const input = tf.tensor3d([sequence]);

        const output = model.predict(input);
        const result = await output.data();

        input.dispose();
        output.dispose();

        return {
            vitalLevel: result[0]
        };

    } catch (err) {
        console.log("❌ Prediction Error:", err);
        return { vitalLevel: 0 };
    }
};

module.exports = { predictLSTM };