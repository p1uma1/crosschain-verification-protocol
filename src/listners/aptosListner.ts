import {
    Aptos,
    AptosConfig,
    Network,
} from "@aptos-labs/ts-sdk";
import dotenv from "dotenv";
dotenv.config();

const config = new AptosConfig({ network: Network.TESTNET });
const aptos = new Aptos(config);

// ✅ Correct event type matching your contract
const EVENT_TYPE = `${process.env.APTOS_MODULE_ADDRESS}::eth_aptos_event_store::AptosRecordConfirmed`;

let lastSeenVersion = 0n;
let polling = false;

// Map of tokenId → resolve callback waiting for that confirmation
const pendingConfirmations = new Map<string, (aptosTxHash: string) => void>();

/**
 * Register a one-shot waiter for a specific tokenId.
 * Resolves with the Aptos tx hash once AptosRecordConfirmed fires for that token.
 */
export function waitForAptosConfirmation(tokenId: string): Promise<string> {
    return new Promise((resolve) => {
        pendingConfirmations.set(tokenId, resolve);
    });
}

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

            if (diff <= 0n) {
                return;
            }

            const txs = await aptos.getTransactions({
                options: {
                    offset: Number(lastSeenVersion + 1n),
                    limit: Math.min(Number(diff), 100),
                },
            });

            for (const tx of txs) {

                if ("events" in tx && Array.isArray(tx.events)) {

                    for (const event of tx.events) {

                        if (event.type === EVENT_TYPE) {

                            console.log("\n=== APTOS EVENT DETECTED ===");
                            console.log("Version:", tx.version);
                            console.log("Hash:", tx.hash);
                            console.log("Data:", event.data);

                            // event.data contains the fields emitted by your Move contract
                            // Adjust the field name to match your Move struct
                            const tokenId: string = String(
                                event.data?.eth_token_id ?? event.data?.token_id ?? ""
                            );

                            if (tokenId && pendingConfirmations.has(tokenId)) {
                                const resolve = pendingConfirmations.get(tokenId)!;
                                pendingConfirmations.delete(tokenId);
                                console.log(`Resolving pending confirmation for tokenId: ${tokenId}`);
                                resolve(tx.hash);
                            }
                        }
                    }
                }
            }

            // ✅ move cursor only once per poll
            lastSeenVersion = latestVersion;

        } catch (err) {
            console.error(err);
        } finally {
            polling = false;
        }

    }, 5000);
}