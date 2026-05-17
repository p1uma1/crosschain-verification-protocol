import { sendNftEventToAptos } from "./senders/aptos/sendToAptos";
import { unlockEthereumGem } from "./senders/ethereum/unlockEthereum";
import { waitForAptosConfirmation } from "./listners/aptosListner";

type EthNftEvent = {
    owner: string;
    tokenId: string;
    encryptedData: string;
    dataHash: string;
    ethTxHash: string;
};

export async function handleEthereumNftEvent(event: EthNftEvent) {
    console.log("\n=== ORCHESTRATOR STARTED ===");

    // ─── Step 1: Log Ethereum event ──────────────────────────────────────────
    console.log("Step 1: Ethereum NFT event received");
    console.log(event);

    // ─── Step 2: Send event to Aptos ─────────────────────────────────────────
    console.log("Step 2: Sending event to Aptos...");

    // Register the waiter BEFORE sending so we never miss a fast confirmation
    const aptosConfirmedPromise = waitForAptosConfirmation(event.tokenId);

    const aptosTxHash = await sendNftEventToAptos({
        tokenId: event.tokenId,
        owner: event.owner,
        encryptedData: event.encryptedData,
        dataHash: event.dataHash,
        ethTxHash: event.ethTxHash,
    });

    console.log("Aptos tx submitted:", aptosTxHash);

    // ─── Step 3: Wait for Aptos listener to detect AptosRecordConfirmed ──────
    console.log("Step 3: Waiting for Aptos on-chain confirmation...");

    const aptosConfirmedTxHash = await aptosConfirmedPromise;

    console.log("Aptos confirmed:", aptosConfirmedTxHash);

    // ─── Step 4: Unlock the Ethereum NFT ─────────────────────────────────────
    console.log("Step 4: Unlocking Ethereum NFT...");

    const ethUnlockTxHash = await unlockEthereumGem({
        tokenId: event.tokenId,
    });

    console.log("Ethereum unlocked:", ethUnlockTxHash);

    console.log("=== ORCHESTRATOR COMPLETED ===\n");

    return {
        aptosTxHash,
        aptosConfirmedTxHash,
        ethUnlockTxHash,
    };
}