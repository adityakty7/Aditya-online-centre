// Client requests always run against the local demo project, never production.
import { initializeApp, deleteApp } from 'firebase/app';
import { initializeApp as initAdmin, deleteApp as stopAdmin } from 'firebase-admin/app';
import { getFirestore as adminDb } from 'firebase-admin/firestore';
import {
  getFirestore,
  connectFirestoreEmulator,
  serverTimestamp,
  doc,
  getDoc,
  updateDoc,
  setDoc,
  writeBatch,
  collection,
  getDocs,
  query,
  where,
  deleteDoc,
} from 'firebase/firestore';
import assert from 'node:assert/strict';
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8787');
const projectId = 'demo-centre',
  apps = [];
function client(uid, email, verified = true) {
  const app = initializeApp({ projectId }, uid || 'visitor');
  apps.push(app);
  const db = getFirestore(app);
  connectFirestoreEmulator(
    db,
    '127.0.0.1',
    8787,
    uid ? { mockUserToken: { sub: uid, email, email_verified: verified } } : {},
  );
  return db;
}
const seed = initAdmin({ projectId }),
  fixtures = adminDb(seed);
const assertFails = (p) => assert.rejects(p, { code: 'permission-denied' });
try {
  const user = client('aoc-customer', 'customer@example.com');
  const other = client('other-user', 'other@example.com');
  const guest = client();
  await getDoc(doc(guest, 'settings/checkout_v1'));
  await fixtures.doc('users/aoc-customer').set({ uid: 'aoc-customer' });
  await fixtures.doc('services/srv-test').set({ isActive: true, priceInr: 80 });
  function create(number, price = 80, email = 'customer@example.com') {
    const batch = writeBatch(user);
    batch.set(doc(user, 'orders', number), {
      orderNumber: number,
      customerId: 'aoc-customer',
      customerName: 'QA Customer',
      customerPhone: '9876500123',
      customerEmail: email,
      customerLocation: 'Kateya',
      serviceId: 'srv-test',
      serviceTitleEn: 'Test service',
      serviceTitleHi: 'Test service',
      serviceCategory: 'resume_biodata',
      priceInr: price,
      estimatedCompletion: '2 hours',
      formResponsesSummary: 'QA',
      customerNotes: '',
      status: 'Submitted',
      paymentStatus: 'Unpaid',
      paymentUtr: '',
      adminNote: '',
      missingInfoRequest: '',
      customerInfoReply: '',
      uploadedFileCount: 1,
      hasDeliverable: false,
      paymentMode: 'Pay at Shop Counter',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(user, 'orders', number, 'files', 'file-test'), {
      fileId: 'file-test',
      orderId: number,
      customerId: 'aoc-customer',
      uploadedByRole: 'customer',
      fileCategory: 'customer_document',
      documentTypeId: 'doc-general',
      documentLabelEn: 'Example',
      documentLabelHi: 'Example',
      fileName: 'qa.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 12,
      dataUrl: 'data:application/pdf;base64,JVBERi0xLjQKJQ==',
      createdAt: serverTimestamp(),
    });
    batch.set(doc(user, 'orders', number, 'history', 'history-test'), {
      historyId: 'history-test',
      orderId: number,
      customerId: 'aoc-customer',
      status: 'Submitted',
      note: 'Order received',
      actorUid: 'aoc-customer',
      actorRole: 'customer',
      actorName: 'QA Customer',
      createdAt: serverTimestamp(),
    });
    return batch.commit();
  }
  const number = 'AOC-20261213-QBX1';
  await create(number);
  await assertFails(create('AOC-20261213-QBX4', 80, 'other@example.com'));
  const sampleFile = (
    await getDoc(doc(user, 'orders', number, 'files', 'file-test'))
  ).data();
  await assertFails(
    setDoc(doc(user, 'orders', number, 'files', 'bad-type'), {
      ...sampleFile,
      fileId: 'bad-type',
      mimeType: 'image/png',
      createdAt: serverTimestamp(),
    }),
  );
  await assertFails(
    setDoc(doc(user, 'orders', number, 'files', 'early-receipt'), {
      ...sampleFile,
      fileId: 'early-receipt',
      fileCategory: 'payment_receipt',
      createdAt: serverTimestamp(),
    }),
  );
  const cancelled = 'AOC-20261213-QBX3';
  await create(cancelled);
  await updateDoc(doc(user, 'orders', cancelled), {
    status: 'Cancelled',
    updatedAt: serverTimestamp(),
  });
  await assertFails(
    updateDoc(doc(user, 'orders', cancelled), {
      status: 'Submitted',
      updatedAt: serverTimestamp(),
    }),
  );
  await assertFails(
    updateDoc(doc(user, 'orders', number), {
      customerId: 'other-user',
      updatedAt: serverTimestamp(),
    }),
  );
  await getDoc(doc(user, 'orders', number, 'files', 'file-test'));
  await assertFails(getDoc(doc(other, 'orders', number, 'files', 'file-test')));
  await assertFails(getDoc(doc(guest, 'orders', number)));
  await assertFails(create('AOC-20261213-QBX2', 1));
  assert.equal((await fixtures.doc('orders/AOC-20261213-QBX2').get()).exists, false);
  const ownerEmail = 'adityakty77@gmail.com';
  const admin = client('owner-qa', ownerEmail);
  const unverified = client('pending-qa', ownerEmail, false);
  assert.equal(
    (await getDoc(doc(user, 'orders', number))).data().customerId,
    'aoc-customer',
  );
  for (const db of [other, guest, unverified]) {
    for (const path of ['', '/files/file-test', '/history/history-test'])
      await assertFails(getDoc(doc(db, 'orders/' + number + path)));
    await assertFails(getDocs(collection(db, 'orders', number, 'files')));
    await assertFails(deleteDoc(doc(db, 'orders', number, 'files', 'file-test')));
  }
  await assertFails(
    updateDoc(doc(user, 'orders', number), {
      paymentStatus: 'Verified',
      updatedAt: serverTimestamp(),
    }),
  );
  await getDoc(doc(admin, 'orders', number, 'files', 'file-test'));
  const payment = writeBatch(user);
  payment.update(doc(user, 'orders', number), {
    status: 'Payment Verification',
    paymentStatus: 'Pending Verification',
    paymentUtr: '123456789012',
    updatedAt: serverTimestamp(),
  });
  payment.set(doc(user, 'orders', number, 'files', 'receipt-test'), {
    fileId: 'receipt-test',
    orderId: number,
    customerId: 'aoc-customer',
    uploadedByRole: 'customer',
    fileCategory: 'payment_receipt',
    fileName: 'receipt.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 12,
    dataUrl: 'data:application/pdf;base64,JVBERi0xLjQKJQ==',
    createdAt: serverTimestamp(),
  });
  payment.set(doc(user, 'orders', number, 'history', 'history-payment'), {
    historyId: 'history-payment',
    orderId: number,
    customerId: 'aoc-customer',
    status: 'Payment Verification',
    note: 'QA reference',
    actorUid: 'aoc-customer',
    actorRole: 'customer',
    actorName: 'QA Customer',
    createdAt: serverTimestamp(),
  });
  await payment.commit();
  assert.equal(
    (await getDoc(doc(admin, 'orders', number))).data().paymentStatus,
    'Pending Verification',
  );
  await getDoc(doc(admin, 'orders', number, 'files', 'receipt-test'));
  await assertFails(
    updateDoc(doc(user, 'orders', number), {
      paymentUtr: '998877665544',
      updatedAt: serverTimestamp(),
    }),
  );
  const history = (
    await getDoc(doc(user, 'orders', number, 'history', 'history-test'))
  ).data();
  await assertFails(
    setDoc(doc(user, 'orders', number, 'history', 'extra'), {
      ...history,
      historyId: 'extra',
      status: 'Delivered',
      createdAt: serverTimestamp(),
    }),
  );
  for (const child of ['files', 'history']) {
    const list = (db, uid) =>
      getDocs(
        query(collection(db, 'orders', number, child), where('customerId', '==', uid)),
      );
    assert((await list(user, 'aoc-customer')).size >= 1);
    await assertFails(list(other, 'other-user'));
    await getDocs(collection(admin, 'orders', number, child));
  }
  await fixtures.doc('orders/pending-test').set({ customerId: 'pending-qa' });
  await assertFails(getDoc(doc(unverified, 'orders/pending-test')));
  await fixtures.doc('orders/pending-test').delete();
  for (const path of [
    'whatsappSessions/demo',
    'whatsappCustomers/demo',
    'whatsappOrders/demo',
    'orders/' + number + '/waPrivate/demo',
    'billLinks/demo',
    'onlineInvoices/demo',
  ]) {
    for (const db of [user, guest, admin]) {
      await assertFails(getDoc(doc(db, path)));
      await assertFails(setDoc(doc(db, path), { test: true }));
    }
  }
  console.log(
    'PASS: verified reads, parent-scoped lists, history, pending UTR and server-only records',
  );
  const staff = client('catalogue-qa', 'catalogue@example.com');
  await fixtures.doc('admins/catalogue-qa').set({ uid: 'catalogue-qa' });
  await assertFails(getDoc(doc(staff, 'orders', number)));
  await assertFails(getDoc(doc(staff, 'orders', number, 'files', 'file-test')));
  await assertFails(
    updateDoc(doc(admin, 'orders', number), {
      paymentStatus: 'Verified',
      updatedAt: serverTimestamp(),
    }),
  );
  await assertFails(
    updateDoc(doc(admin, 'orders', number), {
      priceInr: 1,
      updatedAt: serverTimestamp(),
    }),
  );
  await updateDoc(doc(admin, 'orders', number), {
    adminNote: 'testing',
    updatedAt: serverTimestamp(),
  });
  // Simulate the trusted server settlement. Actual settlement checks run in admin.test.mjs.
  await fixtures.doc('orders/' + number).update({ paymentStatus: 'Verified' });
  const delivery = writeBatch(admin);
  delivery.update(doc(admin, 'orders', number), {
    status: 'Completed',
    paymentStatus: 'Verified',
    hasDeliverable: true,
    updatedAt: serverTimestamp(),
  });
  const finalUrl = 'data:application/pdf;base64,JVBERi0xLjQKJQ==';
  delivery.set(doc(admin, 'orders', number, 'files', 'final-test'), {
    fileId: 'final-test',
    orderId: number,
    customerId: 'aoc-customer',
    uploadedByRole: 'admin',
    fileCategory: 'final_deliverable',
    fileName: 'finished.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 12,
    dataUrl: finalUrl,
    createdAt: serverTimestamp(),
  });
  delivery.set(doc(admin, 'orders', number, 'history', 'history-final'), {
    historyId: 'history-final',
    orderId: number,
    customerId: 'aoc-customer',
    status: 'Completed',
    note: 'QA delivered',
    actorUid: 'owner-qa',
    actorRole: 'admin',
    actorName: 'QA Admin',
    createdAt: serverTimestamp(),
  });
  await delivery.commit();
  const deliverable = await getDoc(doc(user, 'orders', number, 'files', 'final-test'));
  assert.equal(deliverable.data().dataUrl, finalUrl);
  assert.equal(
    (await getDoc(doc(user, 'orders', number))).data().paymentStatus,
    'Verified',
  );
  await assertFails(getDoc(doc(other, 'orders', number, 'files', 'final-test')));
  await updateDoc(doc(admin, 'orders', number), {
    status: 'Delivered',
    updatedAt: serverTimestamp(),
  });
  await assertFails(
    updateDoc(doc(admin, 'orders', number), {
      status: 'Awaiting Payment',
      updatedAt: serverTimestamp(),
    }),
  );
  await assertFails(
    updateDoc(doc(user, 'orders', number), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    }),
  );
  console.log(
    'PASS: local orders, uploads, receipts, guest and cross-account isolation, staff permissions, payment and closed orders',
  );
} finally {
  await Promise.all(apps.map(deleteApp));
  await stopAdmin(seed);
}
