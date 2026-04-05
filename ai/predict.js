const tf = require("@tensorflow/tfjs");
const fs = require("fs");
const path = require("path");

async function loadModel() {
    const filePath = path.join(__dirname, "model", "model.json");
    const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));

    const weightDataBuffer = Buffer.from(raw.weightData, "base64");
    const weightData = weightDataBuffer.buffer.slice(
        weightDataBuffer.byteOffset,
        weightDataBuffer.byteOffset + weightDataBuffer.byteLength
    );

    const handler = tf.io.fromMemory(raw.modelTopology, raw.weightSpecs, weightData);
    const model = await tf.loadLayersModel(handler);

    return { model, scaler: raw.scaler };
}

async function predict(ir, red) {
    const { model, scaler } = await loadModel();

    const irN = ir / scaler.irMax;
    const redN = red / scaler.redMax;

    const input = tf.tensor2d([[irN, redN]]);
    const output = model.predict(input);

    const predictedNormalized = output.dataSync()[0];
    const predictedGlucose = predictedNormalized * scaler.glucoseMax;

    return predictedGlucose;
}

module.exports = predict;