import { ethers } from "ethers";
import dotenv from "dotenv";

dotenv.config();

const { ETH_WS_RPC, ETH_PRIVATE_KEY, NFT_CONTRACT } = process.env;

if (!ETH_WS_RPC) {
    throw new Error("Missing ETH_WS_RPC");
}

if (!ETH_PRIVATE_KEY) {
    throw new Error("Missing ETH_PRIVATE_KEY");
}

if (!NFT_CONTRACT) {
    throw new Error("Missing NFT_CONTRACT");
}

const provider = new ethers.WebSocketProvider(ETH_WS_RPC);

const wallet = new ethers.Wallet(
    ETH_PRIVATE_KEY,
    provider
);

const ABI = [
    "function unlock(uint256 tokenId) external",
];

const contract = new ethers.Contract(
    NFT_CONTRACT,
    ABI,
    wallet
);

export async function unlockEthereumGem(data: {
    tokenId: string;
}) {
    console.log("Unlocking Ethereum gem...");

    const unlock = contract.getFunction("unlock");

    const tx = await unlock(
        BigInt(data.tokenId)
    );

    console.log("Ethereum unlock tx sent:", tx.hash);

    const receipt = await tx.wait();

    console.log("Ethereum unlock confirmed:", receipt?.hash);

    return receipt?.hash;
}