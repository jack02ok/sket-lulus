import { addDoc } from 'firebase/firestore';
import { auth, getUserCollection } from './firebase';

export async function addActivityLog(
  action: string,
  category: 'print' | 'student',
  title: string,
  details?: string
) {
  try {
    const user = auth.currentUser;
    if (!user) {
      console.warn('Logging skipped: No active user session');
      return;
    }

    const payload = {
      action,
      category,
      title,
      details: details || '',
      actor: {
        uid: user.uid,
        email: user.email || '',
        name: user.displayName || user.email || 'Admin',
      },
      timestamp: new Date().toISOString(),
    };

    const logsCollection = getUserCollection('logs');
    await addDoc(logsCollection, payload);
  } catch (err) {
    console.error('Failed to log activity:', err);
  }
}
