export const firebaseConfig = {
  apiKey: "AIzaSyC61DtOvGujPKYPK5pLGVsilO9jBvscEiE",
  authDomain: "mobile-king-account.firebaseapp.com",
  databaseURL: "https://mobile-king-account-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "mobile-king-account",
  storageBucket: "mobile-king-account.firebasestorage.app",
  messagingSenderId: "348688278633",
  appId: "1:348688278633:web:1d583991df35605d47eef8"
};
export async function initFirebase(){
  const [{ initializeApp }, { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut },
         { getDatabase, ref, set, update, onValue, remove }]
       = await Promise.all([
          import('https://www.gstatic.com/firebasejs/10.13.1/firebase-app.js'),
          import('https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js'),
          import('https://www.gstatic.com/firebasejs/10.13.1/firebase-database.js')
        ]);
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const rtdb = getDatabase(app);
  return { auth, rtdb, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut, ref, set, update, onValue, remove };
}