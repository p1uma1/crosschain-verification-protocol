import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { startEthereumListener } from "./listners/ethereumListener";
import { sendNftEventToAptos } from "./senders/aptos/sendToAptos";
import { startAptosListener } from "./listners/aptosListner";
import { unlockEthereumGem } from "./senders/ethereum/unlockEthereum";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
    res.send("Backend running");
});

startEthereumListener();
// startAptosListener();

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function run() {
    await delay(10000);
    sendNftEventToAptos({
        tokenId: "2",
        owner: "0x141",
        encryptedData: "0x1417",
        dataHash: "0x12",
        ethTxHash: "0x1",
    });
}

// run();
unlockEthereumGem({
    tokenId: "2"
})


const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});