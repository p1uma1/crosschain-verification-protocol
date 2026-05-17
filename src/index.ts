import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { startEthereumListener } from "./listners/ethereumListener";
import { startAptosListener } from "./listners/aptosListner";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
    res.send("Backend running");
});

// Start both listeners — Aptos must start first so the waiter map is ready
startAptosListener().then(() => {
    startEthereumListener();
});

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});