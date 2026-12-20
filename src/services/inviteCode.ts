/** Davet kodu: kriptografik rastgele baytlardan (Math.random tahmin edilebilir). */
import * as Crypto from 'expo-crypto';

import { generateInviteCode, INVITE_LENGTH } from '@/core/invite';

export function newInviteCode(): string {
  return generateInviteCode(Crypto.getRandomBytes(INVITE_LENGTH));
}
