import { ethers } from "ethers";
import dotenv from "dotenv";
import { handleEthereumNftEvent } from "../orchestrator";
import { handleEthereumNftTransferEvent } from "../orchestrator";

dotenv.config();

export function startEthereumListener() {
    console.log("Starting Ethereum listener...");

    const provider = new ethers.WebSocketProvider(
        process.env.ETH_WS_RPC as string
    );

    // provider.on("block", (blockNumber) => {
    //     console.log("New block:", blockNumber);
    // });

    const contractAddress = process.env.NFT_CONTRACT as string;

    const abi = [
        "event NFTMinted(address indexed to, uint256 indexed tokenId, bytes encryptedValue, bytes32 indexed valueHash)",
        "function transferGem(address to, uint256 tokenId, bytes calldata rKey)"];

    const contract = new ethers.Contract(contractAddress, abi, provider);

    contract.on(
        "NFTMinted",
        async (owner, tokenId, encryptedData, dataHash, event) => {
            console.log("NFT Created");
            console.log("Token ID:", tokenId.toString());
            console.log("Owner:", owner);
            console.log("Encrypted Data:", encryptedData);
            console.log("Data Hash:", dataHash);
            console.log("Tx Hash:", event.log.transactionHash);

            console.log("Forwarding to orchestrator...");

            handleEthereumNftEvent({
                tokenId: tokenId.toString(),
                owner,
                encryptedData,
                dataHash,
                ethTxHash: event.log.transactionHash,
            }).catch((err) => console.error("Orchestrator error:", err));
        }
    );

    contract.on(
        "GemTransferredAndLocked",
        async (to, tokenId, rKey, event) => {
            console.log("Gem Transferred and Locked");
            console.log("Token ID:", tokenId.toString());
            console.log("rKey:", rKey);
            console.log("Tx Hash:", event.log.transactionHash);

            handleEthereumNftTransferEvent({
                to: to.toString(),
                tokenId: tokenId.toString(),
                rKey,
                ethTxHash: event.log.transactionHash,
            }).catch((err) =>
                console.error("Transfer orchestrator error:", err)
            );
        }
    );
}