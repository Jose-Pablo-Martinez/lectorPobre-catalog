/**
 * @file webhookPayloads.ts
 * @description Generación en runtime de cuerpos y firmas HMAC-SHA256 de prueba (sin secretos reales).
 * @satisfies RNF-04
 */

import { createHmac } from 'node:crypto';

export interface WebhookTestEnvelope {
    body: string;
    validSignature: string;
    invalidSignature: string;
    expiredSignature: string;
}

/**
 * Firma un cuerpo JSON con formato Sanity (`t=<ms>,v1=<hex>`) usando un secreto efímero de prueba.
 */
export function signTestWebhookPayload(
    body: string,
    secret: string,
    timestampMs = Date.now()
): string {
    const signedPayload = `${timestampMs}.${body}`;
    const digest = createHmac('sha256', secret).update(signedPayload).digest('hex');
    return `t=${timestampMs},v1=${digest}`;
}

/**
 * Construye un sobre de webhook con firmas válida, alterada y expirada en tiempo de ejecución.
 */
export function buildWebhookTestEnvelope(
    secret: string,
    docType = 'producto'
): WebhookTestEnvelope {
    const body = JSON.stringify({
        _id: 'test-fixture-product-simple',
        _type: docType,
    });
    const nowMs = Date.now();
    const expiredMs = nowMs - 10 * 60 * 1000;

    return {
        body,
        validSignature: signTestWebhookPayload(body, secret, nowMs),
        invalidSignature: `t=${nowMs},v1=${'0'.repeat(64)}`,
        expiredSignature: signTestWebhookPayload(body, secret, expiredMs),
    };
}
