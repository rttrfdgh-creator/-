import { doc, getDocFromServer } from 'firebase/firestore';
import { auth, db } from './config';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  const attempt = async () => {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  };

  try {
    return await attempt();
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    const isOffline =
      msg.includes('the client is offline') ||
      msg.includes('unavailable') ||
      msg.includes('could not reach cloud firestore');

    if (isOffline) {
      // Retry once after a short delay in case the network/iframe is warming up
      await new Promise((resolve) => setTimeout(resolve, 1500));
      try {
        return await attempt();
      } catch (retryError) {
        const retryMsg =
          retryError instanceof Error
            ? retryError.message.toLowerCase()
            : String(retryError).toLowerCase();
        if (
          retryMsg.includes('the client is offline') ||
          retryMsg.includes('unavailable') ||
          retryMsg.includes('could not reach cloud firestore')
        ) {
          console.warn('Firestore backend temporarily unreachable; operating in local mode until reconnected.');
          return false;
        }
        return true;
      }
    }
    // Permission denied / not found still confirms the backend responded online.
    return true;
  }
}
