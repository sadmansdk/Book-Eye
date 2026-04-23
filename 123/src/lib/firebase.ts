import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { getFirestore, collection, addDoc, serverTimestamp, query, orderBy, getDocs } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export const googleProvider = new GoogleAuthProvider();

export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Error signing in with Google", error);
    throw error;
  }
};

export const saveLead = async (leadData: {
  name: string;
  email: string;
  country: string;
  language: string;
  profession: string;
  wantsNewsletter: boolean;
}) => {
  try {
    await addDoc(collection(db, 'leads'), {
      ...leadData,
      createdAt: serverTimestamp(),
    });
    console.log("Lead saved successfully");
  } catch (error) {
    console.error("Error saving lead:", error);
    throw error;
  }
};

export const getLeads = async () => {
  try {
    const leadsRef = collection(db, 'leads');
    const q = query(leadsRef, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error("Error fetching leads:", error);
    throw error;
  }
};
