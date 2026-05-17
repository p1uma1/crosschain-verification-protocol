/**
 * Decodes a hex string returned by Aptos back to a plain UTF-8 string.
 * Aptos stores vector<u8> as hex — this reverses that for display.
 *
 * Example:
 *   hexToText("0x5245434f52444544") → "RECORDED"
 *   hexToText("0x32")               → "2"
 */
export function hexToText(hex: string): string {
    if (!hex || hex === "0x") return "";
    return Buffer.from(hex.slice(2), "hex").toString("utf8");
}

/**
 * Decodes all relevant fields of an AptosRecordConfirmed event
 * from hex back to readable plain text.
 */
export function decodeAptosConfirmedEvent(data: {
    eth_token_id: string;
    owner: string;
    data_hash: string;
    eth_tx_hash: string;
    aptos_timestamp: string;
    submitter_address: string;
    status: string;
}) {
    return {
        eth_token_id     : hexToText(data.eth_token_id),
        owner            : hexToText(data.owner),
        data_hash        : hexToText(data.data_hash),
        eth_tx_hash      : hexToText(data.eth_tx_hash),
        status           : hexToText(data.status),           // → "RECORDED"
        aptos_timestamp  : data.aptos_timestamp,             // already readable
        submitter_address: data.submitter_address,           // already readable
    };
}
