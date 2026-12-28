// Client requests always run against the local demo project, never production.
import { initializeApp, deleteApp } from 'firebase/app';
import {
  initializeApp as initAdmin,
  deleteApp as stopAdmin,
} from 'firebase-admin/app';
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
  runTransaction,
  collection,
  getDocs,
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
  function create(number, price = 80, serviceId = 'srv-test', paymentMode = 'Pay at Shop Counter') {
    const batch = writeBatch(user);
    batch.set(doc(user, 'orders', number), {
      orderNumber: number,
      customerId: 'aoc-customer',
      customerName: 'QA Customer',
      customerPhone: '9876500123',
      customerEmail: 'customer@example.com',
      customerLocation: 'Kateya',
      serviceId,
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
      paymentMode,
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
  assert.equal(
    (await fixtures.doc('orders/AOC-20261213-QBX2').get()).exists,
    false,
  );
  const ownerEmail = 'adityakty77@gmail.com';
  const admin = client('owner-qa', ownerEmail);
  const {publishServices}=await import('./publish-services.mjs');
  const {rates,needsQuote}=await import('../api/_pricing.js');
  const {readFileSync}=await import('node:fs');
  const original=JSON.parse(readFileSync('scripts/public-catalogue.json'));
  for(const row of original) await fixtures.doc('services/'+row.id).set(row);
  const created=await publishServices(fixtures);
  assert.equal(created,62-original.length);
  assert.equal(await publishServices(fixtures),'already applied');
  for(const [i,id] of Object.keys(rates).entries()){
    const row=(await getDoc(doc(user,'services',id))).data();
    assert.equal(row.isActive,true,id);
    const key='AOC-20261213-T'+String(i).padStart(3,'0');
    const mode=rates[id].portal?'Free guidance':needsQuote(id)?'Fee review':'UPI QR Instant Scan';
    await create(key,row.priceInr,id,mode);
    const saved=(await getDoc(doc(admin,'orders',key))).data();
    assert.equal(saved.serviceId,id);
    assert.equal(saved.paymentMode,mode);
    if(mode==='Fee review'){
      await updateDoc(doc(admin,'orders',key),{status:'Awaiting Payment',priceInr:145,updatedAt:serverTimestamp()});
      assert.equal((await getDoc(doc(user,'orders',key))).data().priceInr,145);
    }
  }
  console.log('PASS: all 62 customer orders and admin fee review');
  const unverified = client('pending-qa', ownerEmail, false);
  assert.equal(
    (await getDoc(doc(user, 'orders', number))).data().customerId,
    'aoc-customer',
  );
  for (const db of [other, guest, unverified]) {
    for (const path of ['', '/files/file-test', '/history/history-test'])
      await assertFails(getDoc(doc(db, 'orders/' + number + path)));
    await assertFails(getDocs(collection(db, 'orders', number, 'files')));
    await assertFails(
      deleteDoc(doc(db, 'orders', number, 'files', 'file-test')),
    );
  }
  await assertFails(
    updateDoc(doc(user, 'orders', number), {
      paymentStatus: 'Verified',
      updatedAt: serverTimestamp(),
    }),
  );
  await getDoc(doc(admin, 'orders', number, 'files', 'file-test'));
  await runTransaction(user, async (payment) => {
    const orderRef = doc(user, 'orders', number);
    const current = (await payment.get(orderRef)).data();
    assert.equal(current.customerId, 'aoc-customer');
    assert.equal(current.paymentStatus, 'Unpaid');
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
  });
  assert.equal(
    (await getDoc(doc(admin, 'orders', number))).data().paymentStatus,
    'Pending Verification',
  );
  await getDoc(doc(admin, 'orders', number, 'files', 'receipt-test'));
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
  const deliverable = await getDoc(
    doc(user, 'orders', number, 'files', 'final-test'),
  );
  assert.equal(deliverable.data().dataUrl, finalUrl);
  assert.equal(
    (await getDoc(doc(user, 'orders', number))).data().paymentStatus,
    'Verified',
  );
  await assertFails(
    getDoc(doc(other, 'orders', number, 'files', 'final-test')),
  );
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
