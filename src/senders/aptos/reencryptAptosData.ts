import * as Recrypt from "@ironcorelabs/recrypt-node-binding";
import { updateEncryptedDataOnAptos } from "./updateEncryptedDataOnAptos";
import { getEncryptedDataFromAptos } from "./getEncryptedDataFromAptos";

const api = new Recrypt.Api256();

function hexToJson<T>(hex: string): T {
    const cleanHex = hex.startsWith("0x") ? hex.slice(2) : hex;
    const json = Buffer.from(cleanHex, "hex").toString("utf8");
    return JSON.parse(json);
}

function jsonToHex(data: unknown): string {
    return "0x" + Buffer.from(JSON.stringify(data), "utf8").toString("hex");
}

export async function reEncryptAptosDataForTransfer(data: {
    tokenId: string;
    rKey: string;
    ethTxHash: string;
}) {
    console.log("Fetching encrypted data from Aptos...");

    const encryptedDataHex = await getEncryptedDataFromAptos(data.tokenId);

    const encryptedValue = hexToJson<any>(encryptedDataHex);
    const transformKey = hexToJson<any>(data.rKey);

    console.log("Transforming encrypted data...");

    const transformedEncryptedValue = api.transform(
        encryptedValue,
        transformKey,
        transformKey.publicSigningKey
    );

    const transformedEncryptedHex = jsonToHex(transformedEncryptedValue);

    console.log("Updating Aptos encrypted data...");

    const aptosTxHash = await updateEncryptedDataOnAptos({
        tokenId: data.tokenId,
        encryptedData: transformedEncryptedHex,
        ethTxHash: data.ethTxHash,
    });

    console.log("Aptos updated:", aptosTxHash);

    return aptosTxHash;
}