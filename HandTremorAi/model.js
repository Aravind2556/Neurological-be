// // HandTremorAi/model.js

// const tf = require("@tensorflow/tfjs");

// let model;

// // ✅ Initialize + Train model (once)
// const initModel = async () => {
//     if (model) return;

//     console.log("⏳ Training model...");

//     // 🔥 INPUT (8 values)
//     const xs = tf.tensor2d([
//         [0.2, 0.1, 0.2, 0.1, 0.1, 0.2, 0.1, 2000],
//         [0.8, 1.2, 0.9, 1.1, 1.0, 0.8, 1.2, 2500],
//         [0.3, 0.2, 0.1, 0.2, 0.1, 0.2, 0.1, 2100],
//         [0.9, 1.3, 1.1, 1.2, 1.1, 1.0, 1.3, 2600],
//     ]);

//     // 🔥 OUTPUT (0 = Normal, 1 = Tremor)
//     const ys = tf.tensor2d([
//         [0],
//         [1],
//         [0],
//         [1],
//     ]);

//     model = tf.sequential();

//     model.add(tf.layers.dense({ units: 16, inputShape: [8], activation: "relu" }));
//     model.add(tf.layers.dense({ units: 8, activation: "relu" }));
//     model.add(tf.layers.dense({ units: 1, activation: "sigmoid" }));

//     model.compile({
//         optimizer: "adam",
//         loss: "binaryCrossentropy",
//         metrics: ["accuracy"],
//     });

//     await model.fit(xs, ys, {
//         epochs: 50,
//     });

//     console.log("✅ Model Ready");
// };

// // ✅ Prediction function
// const predict = async (input) => {
//     await initModel();

//     const tensor = tf.tensor2d([input]);
//     const output = model.predict(tensor);
//     const result = await output.data();

//     return {
//         tremorLevel: result[0],
//     };
// };

// module.exports = { predict };









const tf = require("@tensorflow/tfjs");
const { trainFromDB } = require("./trainFromDB");

let model;
let lastTrainTime = 0;

// 🔄 Auto retrain every 1 minute
const getModel = async () => {
    const now = Date.now();

    if (!model || now - lastTrainTime > 60000) {
        console.log("🔄 Updating model from DB...");
        model = await trainFromDB();
        lastTrainTime = now;
    }

    return model;
};

const predict = async (input) => {
    const model = await getModel();

    const tensor = tf.tensor2d([input]);
    const output = model.predict(tensor);
    const result = await output.data();

    return {
        tremorLevel: result[0]
    };
};

module.exports = { predict };