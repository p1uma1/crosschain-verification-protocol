import { sendNftEventToAptos } from "./senders/aptos/sendToAptos";
import { unlockEthereumGem } from "./senders/ethereum/unlockEthereum";

type EthNftEvent = {
    tokenId: string;
    owner: string;
    encryptedData: string;
    dataHash: string;
    ethTxHash: string;
};

export async function handleEthereumNftEvent(event: EthNftEvent) {
    console.log("\n=== ORCHESTRATOR STARTED ===");

    console.log("Step 1: Ethereum NFT event received");
    console.log(event);

    console.log("Step 2: Sending event to Aptos");

    const aptosTxHash = await sendNftEventToAptos({
        tokenId: event.tokenId,
        owner: event.owner,
        encryptedData: event.encryptedData,
        dataHash: event.dataHash,
        ethTxHash: event.ethTxHash,
    });

    console.log("Aptos confirmed:", aptosTxHash);

    console.log("Step 3: Waiting for Cardano confirmation");


    console.log("Step 4: Unlocking Ethereum contract");

    const ethUnlockTxHash = await unlockEthereumGem({
        tokenId: event.tokenId,
    });

    console.log("Ethereum unlocked:", ethUnlockTxHash);

    console.log("=== ORCHESTRATOR COMPLETED ===\n");

    return {
        aptosTxHash,
        cardanoTxHash,
        ethUnlockTxHash,
    };
}