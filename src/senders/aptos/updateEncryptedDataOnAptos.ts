import {
    Account,
    Aptos,
    AptosConfig,
    Ed25519PrivateKey,
    Network,
} from "@aptos-labs/ts-sdk";
import dotenv from "dotenv";

dotenv.config();

const config = new AptosConfig({ network: Network.TESTNET });
const aptos = new Aptos(config);

const MODULE_ADDRESS = process.env.APTOS_MODULE_ADDRESS!;
const MODULE_NAME = "gem_storage";

const relayerPrivateKey = new Ed25519PrivateKey(
    process.env.APTOS_RELAYER_PRIVATE_KEY!
);

const relayer = Account.fromPrivateKey({
    privateKey: relayerPrivateKey,
});

export async function updateEncryptedDataOnAptos(data: {
    tokenId: string;
    encryptedData: string;
    ethTxHash: string;
}) {
    const tx = await aptos.transaction.build.simple({
        sender: relayer.accountAddress,
        data: {
            function: `${MODULE_ADDRESS}::${MODULE_NAME}::update_encrypted_data`,
            functionArguments: [
                data.tokenId,
                data.encryptedData,
                data.ethTxHash,
            ],
        },
    });

    const committedTx = await aptos.signAndSubmitTransaction({
        signer: relayer,
        transaction: tx,
    });

    await aptos.waitForTransaction({
        transactionHash: committedTx.hash,
    });

    return committedTx.hash;
}