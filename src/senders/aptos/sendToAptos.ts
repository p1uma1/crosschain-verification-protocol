import {
    Aptos,
    AptosConfig,
    Network,
    Account,
    Ed25519PrivateKey,
} from "@aptos-labs/ts-sdk";
import dotenv from "dotenv";

dotenv.config();

const aptos = new Aptos(
    new AptosConfig({
        network: Network.TESTNET,
    })
);

const privateKey = new Ed25519PrivateKey(process.env.APTOS_PRIVATE_KEY!);
const sender = Account.fromPrivateKey({ privateKey });

const MODULE_ADDRESS = process.env.APTOS_MODULE_ADDRESS!;

const encoder = new TextEncoder();

function stringToBytes(value: string): Uint8Array {
    return encoder.encode(value);
}

// BCS vector<u8> = length + bytes
function bcsSerializeVector(bytes: Uint8Array): Uint8Array {
    const length = encodeULEB128(bytes.length);
    return concatBytes(length, bytes);
}

// BCS struct RelayerMessage {
//   eth_token_id: vector<u8>,
//   owner: vector<u8>,
//   data_hash: vector<u8>,
//   eth_tx_hash: vector<u8>
// }
function buildRelayerMessageBytes(args: {
    ethTokenId: Uint8Array;
    owner: Uint8Array;
    dataHash: Uint8Array;
    ethTxHash: Uint8Array;
}): Uint8Array {
    return concatBytes(
        bcsSerializeVector(args.ethTokenId),
        bcsSerializeVector(args.owner),
        bcsSerializeVector(args.dataHash),
        bcsSerializeVector(args.ethTxHash)
    );
}

function encodeULEB128(value: number): Uint8Array {
    const bytes: number[] = [];

    do {
        let byte = value & 0x7f;
        value >>= 7;

        if (value !== 0) {
            byte |= 0x80;
        }

        bytes.push(byte);
    } while (value !== 0);

    return new Uint8Array(bytes);
}

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
    const totalLength = arrays.reduce((sum, arr) => sum + arr.length, 0);
    const result = new Uint8Array(totalLength);

    let offset = 0;

    for (const arr of arrays) {
        result.set(arr, offset);
        offset += arr.length;
    }

    return result;
}

export async function sendNftEventToAptos(data: {
    tokenId: string;
    owner: string;
    encryptedData: string;
    dataHash: string;
    ethTxHash: string;
}) {
    const ethTokenIdBytes = stringToBytes(data.tokenId);
    const ownerBytes = stringToBytes(data.owner);
    const dataHashBytes = stringToBytes(data.dataHash);
    const ethTxHashBytes = stringToBytes(data.ethTxHash);

    const messageBytes = buildRelayerMessageBytes({
        ethTokenId: ethTokenIdBytes,
        owner: ownerBytes,
        dataHash: dataHashBytes,
        ethTxHash: ethTxHashBytes,
    });

    const signature = privateKey.sign(messageBytes);
    const signatureBytes = signature.toUint8Array();

    const transaction = await aptos.transaction.build.simple({
        sender: sender.accountAddress,
        data: {
            function: `${MODULE_ADDRESS}::eth_aptos_event_store::record_gem_event`,
            functionArguments: [
                ethTokenIdBytes,
                ownerBytes,
                dataHashBytes,
                ethTxHashBytes,
                signatureBytes,
            ],
        },
    });

    const committedTxn = await aptos.signAndSubmitTransaction({
        signer: sender,
        transaction,
    });

    console.log("Sent to Aptos:", committedTxn.hash);
    console.log("Aptos sender:", sender.accountAddress.toString());

    await aptos.waitForTransaction({
        transactionHash: committedTxn.hash,
    });

    return committedTxn.hash;
}