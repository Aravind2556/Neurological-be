const tf = require("@tensorflow/tfjs");
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const PCOD = require("../models/Pcod");

const MONGO_URL = process.env.MONGO_URL || "YOUR_MONGO_URL";
const MODEL_DIR = path.join(__dirname, "model");
const MODEL_FILE = path.join(MODEL_DIR, "model.json");

function ensureDirExists() {
    if (!fs.existsSync(MODEL_DIR)) {
        fs.mkdirSync(MODEL_DIR, { recursive: true });
    }
}

async function trainModel() {
    await mongoose.connect(MONGO_URL);

    const data = await PCOD.find({
        lh: { $ne: null },
        fsh: { $ne: null },
        amh: { $ne: null },
        testosterone: { $ne: null },
        dheas: { $ne: null },
    });

    if (!data || data.length < 10) {
        console.log("Not enough data to train");
        await mongoose.disconnect();
        process.exit(0);
    }

    const inputMax = Array(10).fill(0);
    const outputMax = Array(5).fill(0);

    for (const d of data) {
        const inputs = [d.f1, d.f2, d.f3, d.f4, d.f5, d.f6, d.f7, d.f8, d.clear, d.nir];
        const outputs = [d.lh, d.fsh, d.amh, d.testosterone, d.dheas];

        inputs.forEach((v, i) => {
            if ((v ?? 0) > inputMax[i]) inputMax[i] = v ?? 0;
        });

        outputs.forEach((v, i) => {
            if ((v ?? 0) > outputMax[i]) outputMax[i] = v ?? 0;
        });
    }

    for (let i = 0; i < inputMax.length; i++) if (inputMax[i] === 0) inputMax[i] = 1;
    for (let i = 0; i < outputMax.length; i++) if (outputMax[i] === 0) outputMax[i] = 1;

    const inputs = data.map((d) => [
        d.f1 / inputMax[0],
        d.f2 / inputMax[1],
        d.f3 / inputMax[2],
        d.f4 / inputMax[3],
        d.f5 / inputMax[4],
        d.f6 / inputMax[5],
        d.f7 / inputMax[6],
        d.f8 / inputMax[7],
        d.clear / inputMax[8],
        d.nir / inputMax[9],
    ]);

    const labels = data.map((d) => [
        d.lh / outputMax[0],
        d.fsh / outputMax[1],
        d.amh / outputMax[2],
        d.testosterone / outputMax[3],
        d.dheas / outputMax[4],
    ]);

    const xs = tf.tensor2d(inputs);
    const ys = tf.tensor2d(labels);

    const model = tf.sequential();
    model.add(tf.layers.dense({ units: 32, inputShape: [10], activation: "relu" }));
    model.add(tf.layers.dense({ units: 16, activation: "relu" }));
    model.add(tf.layers.dense({ units: 8, activation: "relu" }));
    model.add(tf.layers.dense({ units: 5 }));

    model.compile({
        optimizer: tf.train.adam(0.001),
        loss: "meanSquaredError",
    });

    console.log("Training started...");

    await model.fit(xs, ys, {
        epochs: 100,
        batchSize: 8,
        shuffle: true,
        validationSplit: 0.2,
    });

    ensureDirExists();

    await model.save(
        tf.io.withSaveHandler(async (artifacts) => {
            const payload = {
                modelTopology: artifacts.modelTopology,
                weightSpecs: artifacts.weightSpecs,
                weightData: Buffer.from(artifacts.weightData).toString("base64"),
                scaler: {
                    inputMax,
                    outputMax,
                },
            };

            fs.writeFileSync(MODEL_FILE, JSON.stringify(payload, null, 2));

            return {
                modelArtifactsInfo: {
                    dateSaved: new Date(),
                    modelTopologyType: "JSON",
                    weightDataBytes: artifacts.weightData.byteLength,
                },
            };
        })
    );

    console.log("✅ Model trained and saved at:", MODEL_FILE);
    await mongoose.disconnect();
    process.exit(0);
}

trainModel().catch(async (err) => {
    console.error(err);
    await mongoose.disconnect();
    process.exit(1);
});