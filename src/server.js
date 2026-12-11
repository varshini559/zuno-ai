import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import aiRoutes from "./routes/aiRoutes.js";
import documentRoutes from "./routes/documentRoutes.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.use(express.static("public"));

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        status: "success",
        message: "MindVault AI is running!"
    });
});

// AI routes
app.use("/api/ai", aiRoutes);
app.use("/api/documents", documentRoutes);

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`MindVault AI running at http://localhost:${PORT}`);
});