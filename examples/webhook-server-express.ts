// Example dependencies: npm install express @types/express
import express from 'express';
import { verifyWebhookSignature, type WebhookUpdateTrackingRequest } from '@geliver/sdk';

const app = express();
const secret = process.env.GELIVER_WEBHOOK_SECRET;
if (!secret) throw new Error('Set GELIVER_WEBHOOK_SECRET to the subscription signing secret');

app.post('/webhooks/geliver', express.raw({ type: 'application/json', inflate: false }), (req, res) => {
  // Verify the signed bytes before decoding JSON.
  if (!Buffer.isBuffer(req.body) || !verifyWebhookSignature(req.body, req.headers, { secret })) {
    return res.sendStatus(401);
  }
  const deliveryId = req.headers['x-geliver-delivery-id'];
  // If processing for deliveryId already succeeded, return 2xx without repeating it.
  // On a transient failure, return 5xx so the same delivery can be retried.
  const evt: WebhookUpdateTrackingRequest = JSON.parse(req.body.toString('utf8'));
  if (evt.event === 'TRACK_UPDATED') {
    console.log('Tracking update:', deliveryId, evt.data.trackingUrl, evt.data.trackingNumber);
  }
  return res.sendStatus(200);
});

app.listen(3000);
