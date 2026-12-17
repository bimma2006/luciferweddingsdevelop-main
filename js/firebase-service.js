(function () {
  let app;
  let auth;
  let db;

  function initialize(config) {
    if (!window.firebase || !config || !config.projectId) {
      throw new Error('Firebase SDK or project configuration is unavailable.');
    }

    app = window.firebase.apps.length
      ? window.firebase.app()
      : window.firebase.initializeApp(config);
    auth = window.firebase.auth(app);
    db = window.firebase.firestore(app);
  }

  async function ensureSignedIn() {
    if (!auth || !db) throw new Error('Firebase has not been initialized.');
    if (auth.currentUser) return;
    await new Promise(function (resolve, reject) {
      let unsubscribe;
      unsubscribe = auth.onAuthStateChanged(async function (user) {
        unsubscribe();
        if (user) {
          resolve();
          return;
        }
        try {
          await auth.signInAnonymously();
          resolve();
        } catch (error) {
          reject(error);
        }
      }, function (error) {
        if (unsubscribe) unsubscribe();
        reject(error);
      });
    });
  }

  async function sendLiveChatQuestion(name, phone, message) {
    await ensureSignedIn();
    return db.collection('live_chats').add({
      name,
      phone,
      message,
      status: 'pending',
      reply: '',
      createdAt: window.firebase.firestore.FieldValue.serverTimestamp(),
      answeredAt: null
    });
  }

  async function loadPublicQuestions() {
    if (!db) throw new Error('Firebase has not been initialized.');
    const snapshot = await db.collection('public_qa')
      .where('published', '==', true)
      .get();
    return snapshot.docs.map(function (doc) {
      return Object.assign({ id: doc.id }, doc.data());
    }).sort(function (a, b) {
      const aTime = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0;
      const bTime = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0;
      return bTime - aTime;
    });
  }

  async function incrementPageViews() {
    if (!db) throw new Error('Firebase has not been initialized.');
    const ref = db.collection('site_stats').doc('analytics');
    await db.runTransaction(async function (transaction) {
      const snapshot = await transaction.get(ref);
      if (snapshot.exists) {
        transaction.update(ref, {
          totalViews: window.firebase.firestore.FieldValue.increment(1)
        });
      } else {
        transaction.set(ref, { totalViews: 1 });
      }
    });
    const snapshot = await ref.get();
    return snapshot.data().totalViews;
  }

  window.luciferFirebase = {
    initialize,
    sendLiveChatQuestion,
    loadPublicQuestions,
    incrementPageViews
  };
}());
