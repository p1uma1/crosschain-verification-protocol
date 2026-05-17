import { Aptos, AptosConfig, Network } from "@aptos-labs/ts-sdk";
import dotenv from "dotenv";

dotenv.config();

const config = new AptosConfig({ network: Network.TESTNET });
const aptos = new Aptos(config);

const MODULE_ADDRESS = process.env.APTOS_MODULE_ADDRESS!;
const MODULE_NAME = "gem_storage";

export async function getEncryptedDataFromAptos(tokenId: string): Promise<string> {
    const result = await aptos.view({
        payload: {
            function: `${MODULE_ADDRESS}::${MODULE_NAME}::get_encrypted_data`,
            functionArguments: [tokenId],
        },
    });

    return result[0] as string;
}