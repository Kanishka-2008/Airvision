const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

// Test route
app.get("/", (req, res) => {
    res.send("AirVision Backend is Running 🚀");
});

// AQI API
app.get("/api/aqi", (req, res) => {
    res.json({
        city: "Coimbatore",
        aqi: 82,
        status: "Moderate",
        temperature: 31,
        humidity: 68
    });
});

// AI Prediction API
app.post("/api/predict", (req, res) => {
    res.json({
        predictedAQI: 95,
        risk: "Moderate",
        recommendation: "Avoid outdoor exercise during peak traffic."
    });
});

// Chat API
app.post("/api/chat", (req, res) => {
    const { message } = req.body;

    res.json({
        reply: `You asked: "${message}". This is a sample AI response.`
    });
});

const PORT = 5000;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});