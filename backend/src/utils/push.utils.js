import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import User from '../models/user.model.js';

const getFirebaseMessaging = () => {
  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env;
  if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) return null;

  const config = {
    projectId: FIREBASE_PROJECT_ID,
    clientEmail: FIREBASE_CLIENT_EMAIL,
    privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
  };
  const existingApp = getApps().find((app) => app.name === 'dinedesk-push');
  const app = existingApp || initializeApp({ credential: cert(config), projectId: config.projectId }, 'dinedesk-push');
  return getMessaging(app);
};

export const sendNewOrderPush = async (restaurantId, order) => {
  const messaging = getFirebaseMessaging();
  if (!messaging) return;

  const owner = await User.findOne({ restaurant: restaurantId, role: 'owner' }).select('+fcmTokens');
  const tokens = owner?.fcmTokens || [];
  if (!tokens.length) return;

  const configuredUrl = process.env.OWNER_APP_URL || '';
  let appUrl = '';
  try {
    const parsed = new URL(configuredUrl);
    if (parsed.protocol === 'https:') appUrl = parsed.origin;
  } catch { /* Push can still be sent without a notification click link. */ }

  const link = appUrl ? `${appUrl}/dashboard/orders` : '';
  const data = {
    type: 'new-order',
    orderId: order._id.toString(),
    orderNumber: order.orderNumber,
    ...(link ? { link } : {}),
  };

  const response = await messaging.sendEachForMulticast({
    tokens,
    notification: {
      title: `New order ${order.orderNumber}`,
      body: `${order.customerName || 'A guest'} placed an order for ₹${Number(order.subtotal).toFixed(0)}.`,
    },
    data,
    webpush: {
      notification: {
        icon: appUrl ? `${appUrl}/DineDesk.png` : '/DineDesk.png',
        badge: appUrl ? `${appUrl}/DineDesk.png` : '/DineDesk.png',
        tag: `new-order-${order._id}`,
        requireInteraction: true,
      },
      ...(link ? { fcmOptions: { link } } : {}),
    },
  });

  const invalidTokens = response.responses
    .map((result, index) => ({ result, token: tokens[index] }))
    .filter(({ result }) => !result.success && [
      'messaging/registration-token-not-registered',
      'messaging/invalid-registration-token',
    ].includes(result.error?.code))
    .map(({ token }) => token);

  if (invalidTokens.length) {
    await User.updateOne({ _id: owner._id }, { $pull: { fcmTokens: { $in: invalidTokens } } });
  }
};
