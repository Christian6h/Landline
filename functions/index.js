const functions = require('firebase-functions');
const { RtcTokenBuilder, RtcRole } = require('agora-access-token');

const APP_ID = '0cd7765660df4d88b7ba9ee3bb917c7e';
const APP_CERTIFICATE = 'ac13985b0b06498f9b685d03d6ef16ff';

exports.getAgoraToken = functions.https.onCall((data, context) => {
  // Only allow logged-in Landline users to get a token
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'The user must be authenticated.');
  }

  const channelName = data.channelName;
  const uid = 0; 
  const role = RtcRole.PUBLISHER;
  const expirationTimeInSeconds = 3600; // 1 hour
  const currentTimestamp = Math.floor(Date.now() / 1000);
  const privilegeExpiredTs = currentTimestamp + expirationTimeInSeconds;

  const token = RtcTokenBuilder.buildTokenWithUid(
    APP_ID,
    APP_CERTIFICATE,
    channelName,
    uid,
    role,
    privilegeExpiredTs
  );

  return { token };
});