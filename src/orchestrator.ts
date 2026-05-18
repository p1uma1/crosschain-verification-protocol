import { sendNftEventToAptos } from "./senders/aptos/sendToAptos";
import { unlockEthereumGem } from "./senders/ethereum/unlockEthereum";
import { Aptos, AptosConfig, Network } from "@aptos-labs/ts-sdk";
import { reEncryptAptosDataForTransfer } from "./senders/aptos/reencryptAptosData";

import dotenv from "dotenv";
dotenv.config();

const aptos = new Aptos(new AptosConfig({ network: Network.TESTNET }));
const EVENT_TYPE = `${process.env.APTOS_MODULE_ADDRESS}::eth_aptos_event_store::AptosRecordConfirmed`;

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

    const aptosTxHash = await sendNftEventToAptos({
        tokenId: event.tokenId,
        owner: event.owner,
        encryptedData: event.encryptedData,
        dataHash: event.dataHash,
        ethTxHash: event.ethTxHash,
    });

    console.log("Aptos tx submitted:", aptosTxHash);

    // ─── Step 3: Verify AptosRecordConfirmed event in the submitted tx ────────
    console.log("Step 3: Verifying Aptos on-chain confirmation...");

    const aptosTx = await aptos.getTransactionByHash({ transactionHash: aptosTxHash });

    const events = (aptosTx as any).events ?? [];
    const confirmed = events.some((e: any) => e.type === EVENT_TYPE);

    if (!confirmed) {
        throw new Error(`AptosRecordConfirmed event not found in tx ${aptosTxHash}`);
    }

    const aptosConfirmedTxHash = aptosTxHash;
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


export async function handleEthereumNftTransferEvent(data: {
    to: string;
    tokenId: string;
    rKey: string;
    ethTxHash: string;
}) {
    console.log("Handling transfer re-encryption event...");
    console.log(data);

    await reEncryptAptosDataForTransfer({
        tokenId: data.tokenId,
        rKey: data.rKey,
        ethTxHash: data.ethTxHash,
    });
}