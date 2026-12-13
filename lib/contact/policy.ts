export const CONTACT_MESSAGE_LIMIT = 3000;

const blockedDomain = /(?:^|\.)(?:example\.(?:com|org|net|jp|co\.jp)|example|invalid|test|localhost|mailinator\.com|yopmail\.com|guerrillamail\.com|10minutemail\.com|tempmail\.com|temp-mail\.org|throwawaymail\.com|dispostable\.com)$/i;

export function allowedContactEmail(email: string) {
  return !blockedDomain.test(email.slice(email.lastIndexOf("@") + 1));
}
