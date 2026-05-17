import crypto, { KeyObject } from "crypto";

export type UserKeyPair = {
    publicKey: KeyObject;
    privateKey: KeyObject;
};

export type WrappedKey = {
    ephemeralPublicKey: KeyObject;
    iv: Buffer;
    tag: Buffer;
    encryptedKey: Buffer;
};

export type EncryptedPackage = {
    iv: Buffer;
    tag: Buffer;
    ciphertext: Buffer;
    wrappedKey: WrappedKey;
};

export function generateUserKeyPair(): UserKeyPair {
    return crypto.generateKeyPairSync("x25519");
}

function deriveSharedKey(privateKey: KeyObject, publicKey: KeyObject): Buffer {
    const sharedSecret = crypto.diffieHellman({
        privateKey,
        publicKey,
    });

    return crypto.createHash("sha256").update(sharedSecret).digest();
}

function aesEncrypt(key: Buffer, plaintext: Buffer) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

    const ciphertext = Buffer.concat([
        cipher.update(plaintext),
        cipher.final(),
    ]);

    const tag = cipher.getAuthTag();

    return { iv, ciphertext, tag };
}

function aesDecrypt(
    key: Buffer,
    ciphertext: Buffer,
    iv: Buffer,
    tag: Buffer
): Buffer {
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);

    return Buffer.concat([
        decipher.update(ciphertext),
        decipher.final(),
    ]);
}

function wrapMessageKey(
    messageKey: Buffer,
    recipientPublicKey: KeyObject
): WrappedKey {
    const ephemeral = crypto.generateKeyPairSync("x25519");

    const wrappingKey = deriveSharedKey(
        ephemeral.privateKey,
        recipientPublicKey
    );

    const encrypted = aesEncrypt(wrappingKey, messageKey);

    return {
        ephemeralPublicKey: ephemeral.publicKey,
        iv: encrypted.iv,
        tag: encrypted.tag,
        encryptedKey: encrypted.ciphertext,
    };
}

function unwrapMessageKey(
    wrappedKey: WrappedKey,
    recipientPrivateKey: KeyObject
): Buffer {
    const wrappingKey = deriveSharedKey(
        recipientPrivateKey,
        wrappedKey.ephemeralPublicKey
    );

    return aesDecrypt(
        wrappingKey,
        wrappedKey.encryptedKey,
        wrappedKey.iv,
        wrappedKey.tag
    );
}

export function encryptForOwner(
    message: string,
    ownerPublicKey: KeyObject
): EncryptedPackage {
    const messageKey = crypto.randomBytes(32);

    const encryptedMessage = aesEncrypt(
        messageKey,
        Buffer.from(message, "utf8")
    );

    const wrappedKey = wrapMessageKey(messageKey, ownerPublicKey);

    return {
        iv: encryptedMessage.iv,
        tag: encryptedMessage.tag,
        ciphertext: encryptedMessage.ciphertext,
        wrappedKey,
    };
}

export function decryptAsOwner(
    encryptedPackage: EncryptedPackage,
    ownerPrivateKey: KeyObject
): string {
    const messageKey = unwrapMessageKey(
        encryptedPackage.wrappedKey,
        ownerPrivateKey
    );

    const plaintext = aesDecrypt(
        messageKey,
        encryptedPackage.ciphertext,
        encryptedPackage.iv,
        encryptedPackage.tag
    );

    return plaintext.toString("utf8");
}

export function reEncryptForNewOwner(
    encryptedPackage: EncryptedPackage,
    oldOwnerPrivateKey: KeyObject,
    newOwnerPublicKey: KeyObject
): EncryptedPackage {
    const messageKey = unwrapMessageKey(
        encryptedPackage.wrappedKey,
        oldOwnerPrivateKey
    );

    const newWrappedKey = wrapMessageKey(messageKey, newOwnerPublicKey);

    return {
        ...encryptedPackage,
        wrappedKey: newWrappedKey,
    };
}