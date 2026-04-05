const tf = require("@tensorflow/tfjs");
const fs = require("fs");
const path = require("path");

let model = null;
let scaler = null;

async function loadModel() {
    if (model && scaler) return { model, scaler };

    const filePath = path.join(__dirname, "model", "model.json");

    if (!fs.existsSync(filePath)) {
        console.log("❌ Model file not found:", filePath);
        return null;
    }

    const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));

    const weightDataBuffer = Buffer.from(raw.weightData, "base64");
    const weightData = weightDataBuffer.buffer.slice(
        weightDataBuffer.byteOffset,
        weightDataBuffer.byteOffset + weightDataBuffer.byteLength
    );

    const handler = tf.io.fromMemory(
        raw.modelTopology,
        raw.weightSpecs,
        weightData
    );

    model = await tf.loadLayersModel(handler);
    scaler = raw.scaler;

    return { model, scaler };
}

async function predict(values) {
    if (!Array.isArray(values) || values.length !== 10) {
        return {
            LH: 0,
            FSH: 0,
            AMH: 0,
            Testosterone: 0,
            DHEAS: 0,
        };
    }

    const loaded = await loadModel();

    // fallback if model.json not available
    if (!loaded) {
        const avg = values.reduce((a, b) => a + b, 0) / values.length;

        return {
            LH: Number((avg / 100).toFixed(2)),
            FSH: Number((avg / 120).toFixed(2)),
            AMH: Number((avg / 140).toFixed(2)),
            Testosterone: Number((avg / 2).toFixed(2)),
            DHEAS: Number((avg * 2).toFixed(2)),
        };
    }

    const { model, scaler } = loaded;

    const inputN = values.map((v, i) => v / scaler.inputMax[i]);
    const input = tf.tensor2d([inputN]);

    const output = model.predict(input);
    const result = output.dataSync();

    const denorm = Array.from(result).map((v, i) => v * scaler.outputMax[i]);

    return {
        LH: Number(denorm[0].toFixed(2)),
        FSH: Number(denorm[1].toFixed(2)),
        AMH: Number(denorm[2].toFixed(2)),
        Testosterone: Number(denorm[3].toFixed(2)),
        DHEAS: Number(denorm[4].toFixed(2)),
    };
}

module.exports = { predict };