import {
    Aptos,
    AptosConfig,
    Network,
} from "@aptos-labs/ts-sdk";
import dotenv from "dotenv";
import { decodeAptosConfirmedEvent } from "../utils/hexUtils";

dotenv.config();

const config = new AptosConfig({ network: Network.TESTNET });
const aptos = new Aptos(config);

// Correct event type matching the contract
const EVENT_TYPE = `${process.env.APTOS_MODULE_ADDRESS}::eth_aptos_event_store::AptosRecordConfirmed`;

let lastSeenVersion = 0n;
let polling = false;

export async function startAptosListener() {
    console.log("Starting Aptos listener...");

    const ledger = await aptos.getLedgerInfo();
    lastSeenVersion = BigInt(ledger.ledger_version);

    setInterval(async () => {

        if (polling) return;
        polling = true;

        try {
            const ledger = await aptos.getLedgerInfo();
            const latestVersion = BigInt(ledger.ledger_version);

            const diff = latestVersion - lastSeenVersion;
            console.log({
                lastSeenVersion: lastSeenVersion.toString(),
                latestVersion  : latestVersion.toString(),
                diff           : diff.toString(),
            });

            if (diff <= 0n) {
                polling = false;
                console.log("No new transactions, returning...");
                return;
            }

            const txs = await aptos.getTransactions({
                options: {
                    offset: Number(lastSeenVersion + 1n),
                    limit : Math.min(Number(diff), 100),
                },
            });

            for (const tx of txs) {
                if ("events" in tx && Array.isArray(tx.events)) {
                    for (const event of tx.events) {
                        if (event.type === EVENT_TYPE) {

                            // Decode hex fields back to plain text
                            const decoded = decodeAptosConfirmedEvent(event.data);

                            console.log("\n=== APTOS RECORD CONFIRMED ===");
                            console.log("Version          :", tx.version);
                            console.log("Tx Hash          :", tx.hash);
                            console.log("Status           :", decoded.status);           // → RECORDED
                            console.log("Token ID         :", decoded.eth_token_id);
                            console.log("Owner            :", decoded.owner);
                            console.log("Data Hash        :", decoded.data_hash);
                            console.log("Eth Tx Hash      :", decoded.eth_tx_hash);
                            console.log("Aptos Timestamp  :", decoded.aptos_timestamp);
                            console.log("Submitter        :", decoded.submitter_address);
                            console.log("==============================\n");
                        }
                    }
                }
            }

            // Move cursor forward
            lastSeenVersion = latestVersion;

        } catch (err) {
            console.error("Aptos listener error:", err);
        } finally {
            polling = false;
        }

    }, 5000);
}
