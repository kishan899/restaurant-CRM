import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import User from '../models/user.model.js';

const firebaseEnvKeys = ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY'];

const getFirebaseMessaging = () => {
  const missingKeys = firebaseEnvKeys.filter((key) => !process.env[key]);
  if (missingKeys.length) {
    console.warn('[push-debug] Firebase Admin is not configured.', { missingKeys });
    return null;
  }

  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env;
  const config = {
    projectId: FIREBASE_PROJECT_ID,
    clientEmail: FIREBASE_CLIENT_EMAIL,
    privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
  };

  const existingApp = getApps().find((app) => app.name === 'dinedesk-push');
  const app = existingApp || initializeApp({ credential: cert(config), projectId: config.projectId }, 'dinedesk-push');
  return getMessaging(app);
};

const getOwner = async (ownerId) => User.findById(ownerId).select('+fcmTokens');

export const getPushStatus = async (ownerId) => {
  const [owner] = await Promise.all([getOwner(ownerId)]);
  const missingKeys = firebaseEnvKeys.filter((key) => !process.env[key]);
  const appUrl = process.env.OWNER_APP_URL || '';
  let validAppUrl = false;
  try {
    validAppUrl = new URL(appUrl).protocol === 'https:';
  } catch { /* Report the missing/invalid public URL without returning its value. */ }

  return {
    configured: missingKeys.length === 0,
    missingKeys,
    tokenCount: owner?.fcmTokens?.length || 0,
    appUrlValid: validAppUrl,
    projectId: process.env.FIREBASE_PROJECT_ID || null,
  };
};

const sendToOwner = async (owner, { title, body, data = {}, tag }) => {
  const messaging = getFirebaseMessaging();
  if (!messaging) return { success: false, reason: 'firebase-admin-not-configured' };

  const tokens = owner?.fcmTokens || [];
  if (!tokens.length) {
    console.warn('[push-debug] No registered device tokens for owner.', { ownerId: owner?._id?.toString() });
    return { success: false, reason: 'no-registered-tokens' };
  }

  const configuredUrl = process.env.OWNER_APP_URL || '';
  let appUrl = '';
  try {
    const parsed = new URL(configuredUrl);
    if (parsed.protocol === 'https:') appUrl = parsed.origin;
  } catch { /* Push can still be sent, but without a notification click link. */ }

  const link = appUrl ? `${appUrl}/dashboard/orders` : '';
  const stringData = Object.fromEntries(Object.entries({ ...data, ...(link ? { link } : {}) }).map(([key, value]) => [key, String(value)]));
  const response = await messaging.sendEachForMulticast({
    tokens,
    notification: { title, body },
    data: stringData,
    webpush: {
      notification: {
        icon: appUrl ? `${appUrl}/DineDesk.png` : '/DineDesk.png',
        badge: appUrl ? `${appUrl}/DineDesk.png` : '/DineDesk.png',
        tag,
        requireInteraction: true,
      },
      ...(link ? { fcmOptions: { link } } : {}),
    },
  });

  const failures = response.responses
    .map((result) => result.success ? null : result.error?.code || 'unknown-error')
    .filter(Boolean);
  console.info('[push-debug] FCM multicast completed.', {
    ownerId: owner._id.toString(),
    attempted: tokens.length,
    successCount: response.successCount,
    failureCount: response.failureCount,
    failureCodes: failures,
    clickLinkConfigured: Boolean(link),
  });

  const invalidIndexes = response.responses
    .map((result, index) => ({ result, token: tokens[index] }))
    .filter(({ result }) => !result.success && [
      'messaging/registration-token-not-registered',
      'messaging/invalid-registration-token',
    ].includes(result.error?.code));

  if (invalidIndexes.length) {
    await User.updateOne({ _id: owner._id }, { $pull: { fcmTokens: { $in: invalidIndexes.map(({ token }) => token) } } });
    console.warn('[push-debug] Removed invalid FCM tokens.', { removedCount: invalidIndexes.length });
  }

  return {
    success: response.successCount > 0,
    successCount: response.successCount,
    failureCount: response.failureCount,
    failureCodes: failures,
  };
};

export const sendNewOrderPush = async (restaurantId, order) => {
  const owner = await User.findOne({ restaurant: restaurantId, role: 'owner' }).select('+fcmTokens');
  if (!owner) {
    console.warn('[push-debug] No owner found for restaurant.', { restaurantId: restaurantId.toString() });
    return { success: false, reason: 'owner-not-found' };
  }

  return sendToOwner(owner, {
    title: `New order ${order.orderNumber}`,
    body: `${order.customerName || 'A guest'} placed an order for ₹${Number(order.subtotal).toFixed(0)}.`,
    data: { type: 'new-order', orderId: order._id.toString(), orderNumber: order.orderNumber },
    tag: `new-order-${order._id}`,
  });
};

export const sendTestPush = async (ownerId) => {
  const owner = await getOwner(ownerId);
  if (!owner) return { success: false, reason: 'owner-not-found' };
  return sendToOwner(owner, {
    title: 'DineDesk push test',
    body: 'Push delivery is working on this device.',
    data: { type: 'push-test' },
    tag: `push-test-${Date.now()}`,
  });
};
