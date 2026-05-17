import * as Recrypt from "@ironcorelabs/recrypt-node-binding";

const api = new Recrypt.Api256();

const keys = api.generateKeyPair();
const signingKeys = api.generateEd25519KeyPair();
const plaintext = api.generatePlaintext();
const encryptedValue = api.encrypt(
    plaintext,
    keys.publicKey,
    signingKeys.privateKey
);

console.log("Keys structure:", JSON.stringify(keys, (k, v) => v instanceof Uint8Array || Buffer.isBuffer(v) ? Array.from(v) : v, 2));
console.log("EncryptedValue structure:", JSON.stringify(encryptedValue, (k, v) => v instanceof Uint8Array || Buffer.isBuffer(v) ? Array.from(v) : v, 2));

const decrypted = api.decrypt(encryptedValue, keys.privateKey);
console.log("Decrypted successfully in Node:", Buffer.from(decrypted).toString("utf8") === Buffer.from(plaintext).toString("utf8"));
