import { describe, expect, it } from "vitest";
import {
    decryptAsOwner,
    encryptForOwner,
    generateUserKeyPair,
    reEncryptForNewOwner,
} from "../src/crypto/reEncryption";

describe("NFT data re-encryption test", () => {
    it("encrypts for old owner, re-encrypts for new owner, and blocks old owner from new package", () => {
        const oldOwner = generateUserKeyPair();
        const newOwner = generateUserKeyPair();

        const message = "Secret gemstone NFT data";

        const encryptedForOldOwner = encryptForOwner(
            message,
            oldOwner.publicKey
        );

        const oldOwnerDecrypted = decryptAsOwner(
            encryptedForOldOwner,
            oldOwner.privateKey
        );

        expect(oldOwnerDecrypted).toBe(message);

        const reEncryptedForNewOwner = reEncryptForNewOwner(
            encryptedForOldOwner,
            oldOwner.privateKey,
            newOwner.publicKey
        );

        const newOwnerDecrypted = decryptAsOwner(
            reEncryptedForNewOwner,
            newOwner.privateKey
        );

        expect(newOwnerDecrypted).toBe(message);

        expect(() => {
            decryptAsOwner(reEncryptedForNewOwner, oldOwner.privateKey);
        }).toThrow();
    });

    it("new owner cannot decrypt the original old-owner package", () => {
        const oldOwner = generateUserKeyPair();
        const newOwner = generateUserKeyPair();

        const encryptedForOldOwner = encryptForOwner(
            "Private NFT metadata",
            oldOwner.publicKey
        );

        expect(() => {
            decryptAsOwner(encryptedForOldOwner, newOwner.privateKey);
        }).toThrow();
    });
});