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
                latestVersion: latestVersion.toString(),
                diff: diff.toString(),
            });

            if (diff <= 0n) {
                polling = false;
                console.log("returning");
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

                            console.log("\n=== EVENT DETECTED ===");
                            console.log("Version:", tx.version);
                            console.log("Hash:", tx.hash);
                            console.log(event.data);
                        }
                    }
                }
            }

            // ✅ move cursor only once
            lastSeenVersion = latestVersion;

        } catch (err) {
            console.error(err);
        } finally {
            polling = false;
        }

    }, 5000);
}