import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { initializeApp, deleteApp } from 'firebase/app';
import {
  connectFirestoreEmulator,
  getFirestore,
  doc,
  getDocFromServer,
  getDocsFromServer,
  setDoc,
  collection,
  serverTimestamp,
} from 'firebase/firestore';
import {
  generateOrderNumber,
  generateContactMessageId,
  generateServiceId,
  isValidEntityId,
  isSafeDataUrl,
  validateCustomerOrderInput,
  orderFieldErrors,
  validateContactMessageInput,
  validateDigitalServiceInput,
  createDuplicateService,
  filterAndSortServices,
  calculateServiceMetrics,
  deriveCustomerSummaries,
  validateUploadedFile,
  validateUpiUtr,
  isDuplicateSubmission,
  canCustomerCancelOrder,
  canCustomerSubmitUtr,
  isTerminalOrderStatus,
  calculateOrderMetrics,
  generateDocumentTypeId,
  canAddDocumentLibraryItem,
  cleanDocumentLabel,
  parseServiceDocumentRequirements,
  getServiceDocumentRequirements,
  syncLegacyRequiredDocsFromRequirements,
  reorderDocumentRequirements,
  validateFileForDocumentRequirement,
  validateServiceDocumentChecklistUploads,
  generateCategoryKey,
  isValidCategoryKey,
  validateCategoryInput,
  resolveVisualTheme,
  toggleVisualTheme,
  BEFORE_AFTER_SHOWCASE_TABS,
  MOBILE_DOCK_SHORTCUTS,
  calculateBundleEstimate,
  HERO_CINEMATIC_MEDIA,
  clampComparisonSlider,
  buildServiceWhatsAppUrl,
  INITIAL_EXAM_RADAR_ITEMS,
  calculateExamDaysLeft,
  filterExamRadarItems,
  fitJpegToSize,
  getExamRadarAvailability,
  getOfficialExamUrl,
  EXAM_PHOTO_PRESETS,
  estimateDataUrlSizeKb,
  calculateExactAgeAndEligibility,
  LIVE_DRAFT_TEMPLATES,
  generateLiveDraftPreviewContent,
  buildDynamicUpiUri,
  generateQrMatrix,
  buildOrderWhatsAppDispatchUrl,
  createSampleVoiceNoteWavDataUrl,
  SHOP_TIME_SLOTS,
  generateShopVisitTokenNumber,
  validateShopVisitTokenInput,
  buildShopTokenWhatsAppUrl,
  DEFAULT_STAFF_PIN,
  verifyStaffAdminPin,
  formatFriendlyAuthError,
} from './rules.ts';
import {
  BRAND_IDENTITY,
  BUSINESS_INFO,
  getActiveSocialLinks,
} from '../config/businessInfo.ts';
import { INITIAL_SERVICES, INITIAL_DOCUMENT_LIBRARY } from '../data/initialCatalog.ts';
import {
  BUILTIN_3D_MEDIA_LIBRARY,
  resolveDefaultPresetIdForService,
  getDefaultServiceAppearanceConfig,
  getServiceAppearanceConfig,
  serializeServiceAppearanceConfig,
  validateServiceImageUploadFile,
  clampImageScale,
  clampFocalPoint,
  applyAppearanceToSingleService,
} from './serviceVisuals.ts';

test('generateOrderNumber creates valid formatted AOC order numbers', () => {
  const date = new Date('2026-10-19T10:00:00Z');
  const orderNum = generateOrderNumber(date, 'K9M2');
  assert.equal(orderNum, 'AOC-20261019-K9M2');
  assert.equal(isValidEntityId(orderNum), true);
});

test('BUSINESS_INFO centralized configuration matches verified owner details and hides unconfigured links', () => {
  assert.equal(BUSINESS_INFO.businessName, 'Aditya Online Centre');
  assert.equal(BUSINESS_INFO.serviceAreaEn, 'Kateya, Gopalganj, Bihar, India');
  assert.equal(
    BUSINESS_INFO.addressEn,
    'Ward No. 08, Near G.A. High School / Nagar Panchayat, Kateya, Gopalganj (PIN 841437)'
  );
  assert.equal(BUSINESS_INFO.phone, '6206800799');
  assert.equal(BUSINESS_INFO.whatsappNumber, '6206800799');
  assert.equal(BUSINESS_INFO.whatsappUrl, 'https://wa.me/916206800799');
  assert.equal(BUSINESS_INFO.email, 'adityakty77@gmail.com');
  assert.equal(BUSINESS_INFO.mailtoUrl, 'mailto:adityakty77@gmail.com');
  assert.equal(BUSINESS_INFO.workingDaysEn, 'Monday to Saturday (8:00 AM – 8:00 PM)');
  assert.equal(BUSINESS_INFO.workingHoursEn, '8:00 AM – 8:00 PM');
  assert.equal(
    BUSINESS_INFO.googleMapsUrl.includes('G.A.+High+School+Ward+No+08+Kateya+Gopalganj'),
    true
  );

  const activeSocials = getActiveSocialLinks();
  assert.equal(activeSocials.length, 2);
  assert.deepEqual(
    activeSocials.map((s) => s.key),
    ['facebook', 'instagram']
  );
  assert.equal(activeSocials[0].url, 'https://www.facebook.com/Adityakty77');
  assert.equal(
    activeSocials[1].url,
    'https://www.instagram.com/aditya_kty45?exln=bzNpNjE3aGN2NXNn'
  );
});

test('buildServiceWhatsAppUrl provides a valid WhatsApp deep link', () => {
  const resumeUrl = buildServiceWhatsAppUrl('Professional Job Resume / CV');
  assert.equal(
    resumeUrl,
    'https://wa.me/916206800799?text=Hello%20Aditya%2C%20I%20want%20to%20apply%20for%20Professional%20Job%20Resume%20%2F%20CV'
  );
  assert.equal(INITIAL_SERVICES.length, 8);
});

test('validateContactMessageInput validates required and optional fields accurately', () => {
  const validFull = validateContactMessageInput({
    name: 'Ramesh Kumar',
    phone: '9876543210',
    email: 'ramesh@example.com',
    subject: 'Resume Inquiry',
    message: 'I need a professional ATS resume in Kateya.',
    orderId: 'AOC-20261018-D101',
    preferredLanguage: 'en',
  });
  assert.equal(validFull.valid, true);

  const validMinimal = validateContactMessageInput({
    name: 'सोनू कुमार',
    phone: '6206800799',
    email: '',
    subject: 'बायोडाटा',
    message: 'मुझे शादी का बायोडाटा बनवाना है।',
    orderId: '',
    preferredLanguage: 'hi',
  });
  assert.equal(validMinimal.valid, true);

  const badPhone = validateContactMessageInput({
    name: 'Ramesh Kumar',
    phone: '12345',
    subject: 'Resume Inquiry',
    message: 'I need a resume.',
    preferredLanguage: 'en',
  });
  assert.equal(badPhone.valid, false);

  const badEmail = validateContactMessageInput({
    name: 'Ramesh Kumar',
    phone: '9876543210',
    email: 'not-an-email',
    subject: 'Resume Inquiry',
    message: 'I need a resume.',
    preferredLanguage: 'en',
  });
  assert.equal(badEmail.valid, false);

  const badOrderId = validateContactMessageInput({
    name: 'Ramesh Kumar',
    phone: '9876543210',
    subject: 'Resume Inquiry',
    message: 'I need a resume.',
    orderId: 'DROP TABLE orders;',
    preferredLanguage: 'en',
  });
  assert.equal(badOrderId.valid, false);
});

test('validateCustomerOrderInput enforces required fields and phone format', () => {
  const missingName = validateCustomerOrderInput({
    customerName: 'A',
    customerPhone: '9876543210',
    customerLocation: 'Kateya',
    requiredCustomFields: [],
    customFieldValues: {},
  });
  assert.equal(missingName.valid, false);

  const invalidPhone = validateCustomerOrderInput({
    customerName: 'Ramesh Kumar',
    customerPhone: '12345',
    customerLocation: 'Kateya',
    requiredCustomFields: [],
    customFieldValues: {},
  });
  assert.equal(invalidPhone.valid, false);

  const missingCustom = validateCustomerOrderInput({
    customerName: 'Ramesh Kumar',
    customerPhone: '9876543210',
    customerLocation: 'Kateya Ward 4',
    requiredCustomFields: [{ id: 'education', label: 'Qualification', required: true }],
    customFieldValues: { education: '   ' },
  });
  assert.equal(missingCustom.valid, false);

  const validInput = validateCustomerOrderInput({
    customerName: 'Ramesh Kumar',
    customerPhone: '9876543210',
    customerLocation: 'Kateya Ward 4',
    requiredCustomFields: [{ id: 'education', label: 'Qualification', required: true }],
    customFieldValues: { education: 'B.A. Honours' },
  });
  assert.equal(validInput.valid, true);
});

test('validateUploadedFile & isSafeDataUrl enforce MIME allowlist, size boundary, and XSS prevention', () => {
  const validPdf = validateUploadedFile({
    name: 'marksheet.pdf',
    type: 'application/pdf',
    size: 120000,
  });
  assert.equal(validPdf.valid, true);

  const badType = validateUploadedFile({
    name: 'script.exe',
    type: 'application/x-msdownload',
    size: 1024,
  });
  assert.equal(badType.valid, false);

  const oversize = validateUploadedFile({
    name: 'scan.png',
    type: 'image/png',
    size: 900000,
  });
  assert.equal(oversize.valid, false);

  // Data URL XSS & scheme validation
  assert.equal(
    isSafeDataUrl('data:application/pdf;base64,JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyA+Pg=='),
    true
  );
  assert.equal(isSafeDataUrl('javascript:alert(document.cookie)'), false);
  assert.equal(isSafeDataUrl('data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg=='), false);
});

test('validateUpiUtr and canCustomerSubmitUtr prevent invalid references and backward state manipulation', () => {
  assert.equal(validateUpiUtr('429381920384').valid, true);
  assert.equal(validateUpiUtr('123').valid, false);
  assert.equal(validateUpiUtr('DROP TABLE;').valid, false);

  assert.equal(canCustomerSubmitUtr('Awaiting Payment', 'Unpaid'), true);
  assert.equal(canCustomerSubmitUtr('Submitted', 'Unpaid'), true);
  assert.equal(canCustomerSubmitUtr('Completed', 'Verified'), false);
  assert.equal(canCustomerSubmitUtr('Completed', 'Unpaid'), false);
  assert.equal(canCustomerSubmitUtr('Delivered', 'Verified'), false);
  assert.equal(canCustomerSubmitUtr('Cancelled', 'Unpaid'), false);
});

test('isDuplicateSubmission blocks identical order payload within time window', () => {
  const sig = 'service-1|9876543210|Ramesh';
  assert.equal(isDuplicateSubmission(sig, 1000, sig, 15000, 60000), true);
  assert.equal(isDuplicateSubmission(sig, 1000, sig, 75000, 60000), false);
  assert.equal(isDuplicateSubmission(sig, 1000, 'service-2|9876543210|Ramesh', 15000, 60000), false);
});

test('order cancellation and terminal state helpers follow workflow rules', () => {
  assert.equal(canCustomerCancelOrder('Submitted'), true);
  assert.equal(canCustomerCancelOrder('Awaiting Payment'), true);
  assert.equal(canCustomerCancelOrder('In Progress'), false);
  assert.equal(canCustomerCancelOrder('Delivered'), false);
  assert.equal(isTerminalOrderStatus('Delivered'), true);
  assert.equal(isTerminalOrderStatus('Cancelled'), true);
  assert.equal(isTerminalOrderStatus('Completed'), false);
});

test('calculateOrderMetrics aggregates counts and verified revenue accurately', () => {
  const metrics = calculateOrderMetrics([
    { status: 'Submitted', paymentStatus: 'Unpaid', priceInr: 80 },
    { status: 'Payment Verification', paymentStatus: 'Pending Verification', priceInr: 120 },
    { status: 'In Progress', paymentStatus: 'Verified', priceInr: 150 },
    { status: 'Delivered', paymentStatus: 'Verified', priceInr: 100 },
    { status: 'Cancelled', paymentStatus: 'Verified', priceInr: 200 },
  ]);
  assert.equal(metrics.total, 5);
  assert.equal(metrics.pendingAction, 2);
  assert.equal(metrics.activeInProgress, 1);
  assert.equal(metrics.completedDelivered, 1);
  assert.equal(metrics.verifiedRevenueInr, 250);
  assert.equal(metrics.pendingVerificationCount, 1);
});

test('Service Management CRUD helpers: generateServiceId, validateDigitalServiceInput, createDuplicateService, filterAndSortServices, calculateServiceMetrics, and deriveCustomerSummaries', () => {
  // 1. Unique Service ID generation
  const srvId = generateServiceId('Bihar Land Mutation Form', ['srv-bihar-land-mutation-form']);
  assert.equal(srvId, 'srv-bihar-land-mutation-form-2');
  assert.equal(isValidEntityId(srvId), true);

  // 2. Service validation
  const validCheck = validateDigitalServiceInput({
    id: 'srv-pan-correction',
    category: 'govt_job_assistance',
    titleEn: 'PAN Card Correction Assistance',
    titleHi: 'पैन कार्ड सुधार सहायता',
    descEn: 'Update name, DOB, or father name on PAN card with document verification.',
    descHi: 'पैन कार्ड में नाम, जन्म तिथि या पिता का नाम सुधारने की ऑनलाइन सहायता।',
    priceInr: 100,
    minPriceInr: 80,
    maxPriceInr: 150,
    instructionsEn: 'Please upload clear Aadhaar PDF.',
    instructionsHi: 'कृपया स्पष्ट आधार पीडीएफ अपलोड करें।',
    estimatedTimeEn: '24 Hours',
    estimatedTimeHi: '24 घंटे',
    requiredDocs: 'Aadhaar Card, Existing PAN Copy',
    customFieldsJson: JSON.stringify([
      {
        id: 'pan_number',
        labelEn: 'Existing 10-character PAN',
        labelHi: 'मौजूदा 10-अंकीय पैन नंबर',
        type: 'text',
        required: true,
      },
    ]),
  });
  assert.equal(validCheck.valid, true);

  // Invalid min > max price range
  const invalidPriceRange = validateDigitalServiceInput({
    id: 'srv-bad-range',
    category: 'govt_job_assistance',
    titleEn: 'PAN Card Correction',
    titleHi: 'पैन कार्ड सुधार',
    descEn: 'Update PAN card details.',
    descHi: 'पैन कार्ड विवरण अपडेट करें।',
    priceInr: 100,
    minPriceInr: 200,
    maxPriceInr: 120,
    estimatedTimeEn: '24 Hours',
    estimatedTimeHi: '24 घंटे',
    requiredDocs: 'Aadhaar Card',
    customFieldsJson: '[]',
  });
  assert.equal(invalidPriceRange.valid, false);

  // 3. Duplicate service creates distinct ID, defaults to inactive, and appends (Copy)
  const original = INITIAL_SERVICES[0];
  const duplicated = createDuplicateService(
    original,
    INITIAL_SERVICES.map((s) => s.id),
    '2026-10-19T12:00:00Z'
  );
  assert.notEqual(duplicated.id, original.id);
  assert.equal(duplicated.isActive, false);
  assert.equal(duplicated.featured, false);
  assert.match(duplicated.titleEn, /\(Copy\)$/);

  // 4. Filter and Sort services
  const catalogWithCopy = [...INITIAL_SERVICES, duplicated];
  const metrics = calculateServiceMetrics(catalogWithCopy);
  assert.equal(metrics.totalServices, 9);
  assert.equal(metrics.activeServices, 8);
  assert.equal(metrics.inactiveServices, 1);

  const inactiveOnly = filterAndSortServices(catalogWithCopy, {
    searchQuery: '',
    category: 'all',
    statusFilter: 'inactive',
    sortBy: 'name',
    sortDir: 'asc',
  });
  assert.equal(inactiveOnly.length, 1);
  assert.equal(inactiveOnly[0].id, duplicated.id);

  const sortedByPriceDesc = filterAndSortServices(INITIAL_SERVICES, {
    searchQuery: '',
    category: 'all',
    statusFilter: 'all',
    sortBy: 'price',
    sortDir: 'desc',
  });
  assert.equal(sortedByPriceDesc[0].priceInr >= sortedByPriceDesc[sortedByPriceDesc.length - 1].priceInr, true);

  // 5. Derive Customer Summaries from orders
  const summaries = deriveCustomerSummaries([
    {
      customerId: 'cust-1',
      customerName: 'Ramesh Kumar',
      customerPhone: '9876543210',
      customerEmail: 'ramesh@example.com',
      customerLocation: 'Kateya Ward 4',
      status: 'Delivered',
      paymentStatus: 'Verified',
      priceInr: 80,
      createdAt: '2026-10-18T10:00:00Z',
    },
    {
      customerId: 'cust-1',
      customerName: 'Ramesh Kumar',
      customerPhone: '9876543210',
      customerEmail: 'ramesh@example.com',
      customerLocation: 'Kateya Ward 4',
      status: 'In Progress',
      paymentStatus: 'Verified',
      priceInr: 30,
      createdAt: '2026-10-19T10:00:00Z',
    },
  ]);
  assert.equal(summaries.length, 1);
  assert.equal(summaries[0].totalOrders, 2);
  assert.equal(summaries[0].activeOrders, 1);
  assert.equal(summaries[0].verifiedSpentInr, 110);
});

test('Static Security Rules Audit: firestore.rules enforces all 8 pillars, customer isolation, contact_messages, and extended DigitalService validation', () => {
  const rulesText = fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8');
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /data\.orderNumber == orderId/);
  assert.match(rulesText, /incoming\(\)\.paymentStatus == 'Unpaid'/);
  assert.match(rulesText, /incoming\(\)\.paymentUtr == ''/);
  assert.match(rulesText, /incoming\(\)\.adminNote == ''/);
  assert.match(rulesText, /before\.paymentStatus != 'Verified'/);
  assert.match(rulesText, /data\.dataUrl\.matches\('\^data:\(application\/pdf\|image\/jpeg/);
  assert.match(rulesText, /match \/contact_messages\/\{messageId\}/);
  assert.match(rulesText, /isValidContactMessage\(incoming\(\), messageId\)/);
  assert.match(rulesText, /minPriceInr/);
  assert.match(rulesText, /instructionsEn/);
});

test('Local Firestore emulator: guest restrictions and write-only contact form', {
  skip: !process.env.FIRESTORE_EMULATOR_HOST && 'Run npm run test:security with the pinned emulator',
}, async () => {
  assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8787');
  const app = initializeApp({ projectId: 'demo-centre' }, 'security-audit-runner');
  const db = getFirestore(app);
  connectFirestoreEmulator(db, '127.0.0.1', 8787);
  try {
    // 1. Direct unauthorized read of a customer profile (PII)
    await assert.rejects(
      async () => {
        await getDocFromServer(doc(db, 'users', 'dummy-victim-001'));
      },
      { code: "permission-denied" }
    );

    // 2. Direct unauthorized list scraping of all orders
    await assert.rejects(
      async () => {
        await getDocsFromServer(collection(db, 'orders'));
      },
      { code: "permission-denied" }
    );

    // 3. Direct unauthorized read of a private order document
    await assert.rejects(
      async () => {
        await getDocFromServer(doc(db, 'orders', 'AOC-20261018-D101'));
      },
      { code: "permission-denied" }
    );

    // 4. Direct unauthorized read of a private customer uploaded file
    await assert.rejects(
      async () => {
        await getDocFromServer(doc(db, 'orders', 'AOC-20261018-D101', 'files', 'file-demo-1'));
      },
      { code: "permission-denied" }
    );

    // 5. Direct unauthorized privilege escalation attempt to /admins
    await assert.rejects(
      async () => {
        await setDoc(doc(db, 'admins', 'dummy-attacker-001'), {
          uid: 'dummy-attacker-001',
          email: 'attacker@example.com',
          grantedAt: new Date(),
        });
      },
      { code: "permission-denied" }
    );

    // 6. Direct unauthorized write to /settings/payment_config
    await assert.rejects(
      async () => {
        await setDoc(doc(db, 'settings', 'payment_config'), {
          upiId: 'attacker@upi',
        });
      },
      { code: "permission-denied" }
    );

    // 6b. Direct unauthorized write to /services/{serviceId}
    await assert.rejects(
      async () => {
        await setDoc(doc(db, 'services', 'srv-hacked'), {
          id: 'srv-hacked',
          category: 'govt_forms',
          titleEn: 'Hacked Service',
          titleHi: 'हैक्ड सेवा',
          descEn: 'Unauthorized service creation attempt.',
          descHi: 'अनाधिकृत प्रयास',
          priceInr: 1,
          estimatedTimeEn: '1m',
          estimatedTimeHi: '1m',
          requiredDocs: 'None',
          customFieldsJson: '[]',
          isActive: true,
          featured: true,
          updatedAt: serverTimestamp(),
        });
      },
      { code: "permission-denied" }
    );

    // 7. Direct read of non-allowlisted settings document (/settings/other_secret)
    await assert.rejects(
      async () => {
        await getDocFromServer(doc(db, 'settings', 'other_secret'));
      },
      { code: "permission-denied" }
    );

    // 8. Public read of /settings/payment_config is permitted
    const publicSettingsSnap = await getDocFromServer(doc(db, 'settings', 'payment_config'));
    assert.equal(typeof publicSettingsSnap.exists(), 'boolean');

    // 9. Valid Contact Message creation succeeds on the local emulator
    const testMsgId = generateContactMessageId(new Date(), 'AUDIT1');
    await setDoc(doc(db, 'contact_messages', testMsgId), {
      id: testMsgId,
      name: 'Audit Test Visitor',
      phone: '9876543210',
      email: 'visitor@example.com',
      subject: 'Audit Test Inquiry',
      message: 'Testing local Firestore ContactMessage rule validation.',
      orderId: 'AOC-20261018-D101',
      preferredLanguage: 'en',
      status: 'New',
      createdAt: serverTimestamp(),
    });

    // 10. Unauthorized read (get) of the submitted contact message is strictly denied
    await assert.rejects(
      async () => {
        await getDocFromServer(doc(db, 'contact_messages', testMsgId));
      },
      { code: "permission-denied" }
    );

    // 11. Unauthorized list scraping of /contact_messages is strictly denied
    await assert.rejects(
      async () => {
        await getDocsFromServer(collection(db, 'contact_messages'));
      },
      { code: "permission-denied" }
    );

    // 12. Spoofed / invalid contact message creation (e.g. status: 'Replied' or shadow key) is denied
    const spoofMsgId = generateContactMessageId(new Date(), 'SPOOF1');
    await assert.rejects(
      async () => {
        await setDoc(doc(db, 'contact_messages', spoofMsgId), {
          id: spoofMsgId,
          name: 'Attacker',
          phone: '9876543210',
          email: '',
          subject: 'Spoof Status',
          message: 'Trying to create a message with Replied status.',
          orderId: '',
          preferredLanguage: 'en',
          status: 'Replied',
          createdAt: serverTimestamp(),
        });
      },
      { code: "permission-denied" }
    );
  } finally {
    await deleteApp(app);
  }
});

test('Document Library & Checklist Builder: predefined library, duplicate prevention, legacy fallback, reordering, and per-document validation', () => {
  // 1. Predefined library contains required core documents with stable IDs
  assert.equal(INITIAL_DOCUMENT_LIBRARY.length >= 18, true);
  const expectedLabels = [
    'Aadhaar Card',
    'PAN Card',
    'Passport-size Photo',
    'Signature',
    '10th Marksheet',
    '12th Marksheet',
    'Graduation Certificate',
    'Bank Passbook',
    'Bank Statement',
    'Address Proof',
    'Date of Birth Proof',
    'Caste Certificate',
    'Income Certificate',
    'Residence Certificate',
    'Disability Certificate',
    'Voter ID',
    'Driving Licence',
    'Passport',
  ];
  for (const label of expectedLabels) {
    const found = INITIAL_DOCUMENT_LIBRARY.find((d) => d.labelEn === label);
    assert.ok(found, `Missing predefined document in library: ${label}`);
    assert.equal(isValidEntityId(found.id), true);
  }

  // 2. Duplicate prevention when adding custom documents
  const dupCheck = canAddDocumentLibraryItem(INITIAL_DOCUMENT_LIBRARY, 'aadhaar card');
  assert.equal(dupCheck.valid, false);
  assert.match(dupCheck.errorEn || '', /already exists/i);

  const customCheck = canAddDocumentLibraryItem(INITIAL_DOCUMENT_LIBRARY, 'Character Certificate');
  assert.equal(customCheck.valid, true);
  assert.equal(customCheck.slugId, 'doc-character-certificate');
  assert.equal(generateDocumentTypeId('Domicile / Niwas Proof'), 'doc-domicile-niwas-proof');

  // 3. Parsing structured documentRequirementsJson on initial services
  const resumeService = INITIAL_SERVICES.find((s) => s.id === 'srv-modern-resume')!;
  const parsedResumeReqs = parseServiceDocumentRequirements(
    resumeService.documentRequirementsJson,
    resumeService.requiredDocsEn,
    resumeService.requiredDocsHi,
    INITIAL_DOCUMENT_LIBRARY
  );
  assert.equal(parsedResumeReqs.length >= 3, true);
  assert.equal(parsedResumeReqs[0].docId, 'doc-10th-marksheet');
  assert.equal(parsedResumeReqs[0].required, false);
  const legacyResume = {
    ...resumeService,
    documentRequirementsJson: JSON.stringify([{ ...parsedResumeReqs[0], required: true }]),
  };
  assert.equal(getServiceDocumentRequirements(legacyResume)[0].required, false);
  assert.equal(
    getServiceDocumentRequirements({ ...legacyResume, id: 'srv-govt-job-form' })[0].required,
    true
  );

  // 4. Legacy fallback when documentRequirementsJson is absent
  const fallbackReqs = parseServiceDocumentRequirements(
    undefined,
    ['Aadhaar Card', 'PAN Card (Optional)'],
    ['आधार कार्ड', 'पैन कार्ड (वैकल्पिक)'],
    INITIAL_DOCUMENT_LIBRARY
  );
  assert.equal(fallbackReqs.length, 2);
  assert.equal(fallbackReqs[0].docId, 'doc-aadhaar-card');
  assert.equal(fallbackReqs[0].required, true);
  assert.equal(fallbackReqs[1].docId, 'doc-pan-card');
  assert.equal(fallbackReqs[1].required, false);

  // 5. Reordering requirements and syncing legacy pipe strings
  const reordered = reorderDocumentRequirements(fallbackReqs, 1, 'up');
  assert.equal(reordered[0].docId, 'doc-pan-card');
  assert.equal(reordered[1].docId, 'doc-aadhaar-card');

  const synced = syncLegacyRequiredDocsFromRequirements(reordered);
  assert.equal(synced.requiredDocsEn[0], 'PAN Card (Optional)');
  assert.equal(synced.requiredDocsEn[1], 'Aadhaar Card');
  assert.match(synced.requiredDocsPipe, /\|\|/);

  // 5b. Deduplication of labels like "passport photo (optional) (Optional)"
  assert.equal(
    cleanDocumentLabel('passport photo (optional) (Optional)'),
    'passport photo'
  );
  assert.equal(
    cleanDocumentLabel('Passport-size Photo (Optional)||पासपोर्ट साइज फोटो (वैकल्पिक)'),
    'Passport-size Photo'
  );
  const resynced = syncLegacyRequiredDocsFromRequirements([
    {
      labelEn: 'passport photo (optional) (Optional)',
      labelHi: 'पासपोर्ट साइज फोटो (वैकल्पिक) (वैकल्पिक)',
      required: false,
    },
  ]);
  assert.equal(resynced.requiredDocsEn[0], 'passport photo (Optional)');
  assert.equal(resynced.requiredDocsHi[0], 'पासपोर्ट साइज फोटो (वैकल्पिक)');

  const structuredFromService = getServiceDocumentRequirements(
    resumeService,
    INITIAL_DOCUMENT_LIBRARY
  );
  assert.equal(structuredFromService.length >= 3, true);
  for (const docReq of structuredFromService) {
    assert.doesNotMatch(docReq.labelEn, /\(optional\)/i);
    assert.doesNotMatch(docReq.labelHi, /वैकल्पिक/);
  }

  // 6. Per-document format and size validation
  const photoReq = parsedResumeReqs.find((r) => r.docId === 'doc-passport-photo')!;
  // Photo allows jpg/png/pdf, but rejects word docx
  const docxForPhoto = validateFileForDocumentRequirement(
    {
      name: 'photo.docx',
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      size: 100 * 1024,
    },
    photoReq
  );
  assert.equal(docxForPhoto.valid, false);
  assert.match(docxForPhoto.errorEn || '', /format is allowed/i);

  const oversizedPhoto = validateFileForDocumentRequirement(
    { name: 'photo.jpg', type: 'image/jpeg', size: 420 * 1024 },
    photoReq
  );
  assert.equal(oversizedPhoto.valid, false);
  assert.match(oversizedPhoto.errorEn || '', /exceeds the 300 KB limit/i);

  const validPhoto = validateFileForDocumentRequirement(
    { name: 'photo.jpg', type: 'image/jpeg', size: 120 * 1024 },
    photoReq
  );
  assert.equal(validPhoto.valid, true);

  // 7. Customer order checklist completeness validation
  const incompleteChecklist = validateServiceDocumentChecklistUploads(fallbackReqs, {});
  assert.equal(incompleteChecklist.valid, false);
  assert.deepEqual(incompleteChecklist.missingDocsEn, ['Aadhaar Card']);
  assert.equal(incompleteChecklist.uploadedRequiredCount, 0);
  assert.equal(incompleteChecklist.totalRequiredCount, 1);

  const completeChecklist = validateServiceDocumentChecklistUploads(fallbackReqs, {
    'doc-aadhaar-card': [{ name: 'aadhaar.pdf' }],
  });
  assert.equal(completeChecklist.valid, true);
  assert.equal(completeChecklist.uploadedRequiredCount, 1);
  assert.equal(completeChecklist.totalRequiredCount, 1);
  assert.equal(completeChecklist.totalUploadedFiles, 1);
});

test('Category Management: key validation, slug generation, duplicate prevention, and service integration', () => {
  // 1. Category key validation
  assert.equal(isValidCategoryKey('csc_banking'), true);
  assert.equal(isValidCategoryKey('pan-voter-card'), true);
  assert.equal(isValidCategoryKey('x'), false); // too short
  assert.equal(isValidCategoryKey('invalid category!'), false); // contains spaces/special chars

  // 2. Slug generation
  const slug1 = generateCategoryKey('PAN & Voter Card Services');
  assert.equal(slug1, 'pan_voter_card_services');

  const existingKeys = ['pan_voter_card_services', 'csc_banking'];
  const slug2 = generateCategoryKey('PAN & Voter Card Services', existingKeys);
  assert.equal(slug2, 'pan_voter_card_services_2');

  // 3. Category validation input
  const invalidKeyCheck = validateCategoryInput({
    key: 'bad key with spaces',
    labelEn: 'Bad Category',
    labelHi: 'गलत श्रेणी',
    summaryEn: 'Valid summary for test',
    summaryHi: 'जांच के लिए वैध सारांश',
  });
  assert.equal(invalidKeyCheck.valid, false);
  assert.match(invalidKeyCheck.errorEn || '', /Category Key/i);

  const duplicateCheck = validateCategoryInput(
    {
      key: 'csc_banking',
      labelEn: 'Duplicate CSC Banking',
      labelHi: 'सीएससी बैंकिंग',
      summaryEn: 'Valid summary for test',
      summaryHi: 'जांच के लिए वैध सारांश',
    },
    ['csc_banking']
  );
  assert.equal(duplicateCheck.valid, false);
  assert.match(duplicateCheck.errorEn || '', /already exists/i);

  const validCategoryCheck = validateCategoryInput(
    {
      key: 'pancard_services',
      labelEn: 'PAN Card Services',
      labelHi: 'पैन कार्ड सेवाएं',
      summaryEn: 'New PAN, correction, and Aadhaar linking',
      summaryHi: 'नया पैन कार्ड, सुधार और आधार लिंकिंग',
    },
    ['csc_banking']
  );
  assert.equal(validCategoryCheck.valid, true);

  // 4. Digital service validation accepts custom category
  const serviceWithCustomCat = validateDigitalServiceInput({
    id: 'srv-test-new-cat',
    category: 'pancard_services',
    titleEn: 'Instant e-PAN Card Application',
    titleHi: 'इंस्टेंट ई-पैन कार्ड आवेदन',
    descEn: 'Apply for instant UTIITSL / NSDL digital PAN card with Aadhaar e-KYC.',
    descHi: 'आधार ई-केवाईसी के माध्यम से नया डिजिटल पैन कार्ड तुरंत बनाएं।',
    priceInr: 100,
    estimatedTimeEn: '1 to 2 Hours',
    estimatedTimeHi: '1 से 2 घंटे',
    requiredDocs: 'Aadhaar Card',
    customFieldsJson: '[]',
  });
  assert.equal(serviceWithCustomCat.valid, true);

  // 5. firestore.rules static audit includes categories collection rule
  const rulesContent = fs.readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8');
  assert.match(rulesContent, /match \/categories\/\{categoryId\}/);
  assert.match(rulesContent, /isValidCategory\(incoming\(\), categoryId\)/);
});

test('Visual Enhancements: Cyber Obsidian 3D default theme with Royal Blue toggle, Before/After tabs, Mobile Dock shortcuts, and Bundle Estimator', () => {
  // 1. Default theme is Cyber Obsidian 3D ('obsidian'), with Royal Blue ('royal') toggle
  assert.equal(resolveVisualTheme(undefined), 'obsidian');
  assert.equal(resolveVisualTheme(null), 'obsidian');
  assert.equal(resolveVisualTheme('invalid'), 'obsidian');
  assert.equal(resolveVisualTheme('obsidian'), 'obsidian');
  assert.equal(resolveVisualTheme('royal'), 'royal');
  assert.equal(toggleVisualTheme('obsidian'), 'royal');
  assert.equal(toggleVisualTheme('royal'), 'obsidian');

  // 2. Before & After interactive slider showcases both Job Resume and Marriage Biodata tabs
  assert.equal(BEFORE_AFTER_SHOWCASE_TABS.length, 2);
  assert.deepEqual(
    BEFORE_AFTER_SHOWCASE_TABS.map((t) => t.key),
    ['resume', 'biodata']
  );
  assert.equal(BEFORE_AFTER_SHOWCASE_TABS[0].serviceId, 'srv-modern-resume');
  assert.equal(BEFORE_AFTER_SHOWCASE_TABS[1].serviceId, 'srv-marriage-biodata');

  // 3. Mobile Floating Glass Bottom Dock has Home, Services, Track Order, Account, and WhatsApp
  assert.deepEqual(
    MOBILE_DOCK_SHORTCUTS.map((s) => s.id),
    ['home', 'services', 'track-order', 'account', 'whatsapp']
  );

  // 4. Multi-Service Bundle Fee & Deduplicated Document Checklist Estimator
  const emptyEstimate = calculateBundleEstimate([], INITIAL_SERVICES);
  assert.equal(emptyEstimate.serviceCount, 0);
  assert.equal(emptyEstimate.totalFeeInr, 0);
  assert.equal(emptyEstimate.uniqueRequiredDocsEn.length, 0);

  const bundleEstimate = calculateBundleEstimate(
    ['srv-modern-resume', 'srv-marriage-biodata', 'srv-hindi-english-typing'],
    INITIAL_SERVICES
  );
  assert.equal(bundleEstimate.serviceCount, 3);
  assert.equal(bundleEstimate.totalFeeInr, 99 + 99 + 49);
  assert.equal(bundleEstimate.uniqueRequiredDocsEn.length, 1);
  assert.equal(bundleEstimate.estimatedTurnaroundEn, 'Same Day (2 to 6 Hours)');

  // 5. Genuine local hero video assets (MP4, WebM, and static SVG poster) exist and are non-empty
  const mp4Url = new URL(`../../public${HERO_CINEMATIC_MEDIA.mp4Src}`, import.meta.url);
  const webmUrl = new URL(`../../public${HERO_CINEMATIC_MEDIA.webmSrc}`, import.meta.url);
  const posterUrl = new URL(`../../public${HERO_CINEMATIC_MEDIA.posterSrc}`, import.meta.url);
  assert.equal(fs.existsSync(mp4Url), true, 'Missing public/hero-ember-loop.mp4');
  assert.equal(fs.existsSync(webmUrl), true, 'Missing public/hero-ember-loop.webm');
  assert.equal(fs.existsSync(posterUrl), true, 'Missing public/hero-ember-poster.svg');
  assert.equal(fs.statSync(mp4Url).size > 1000, true);
  assert.equal(fs.statSync(webmUrl).size > 1000, true);
  assert.equal(fs.statSync(posterUrl).size > 200, true);

  // 6. Comparison slider clamping
  assert.equal(clampComparisonSlider(0), 5);
  assert.equal(clampComparisonSlider(100), 95);
  assert.equal(clampComparisonSlider(50), 50);
  assert.equal(clampComparisonSlider('invalid', 62), 62);
});

test('6 Functional Upgrades: Exam Radar, Student Utility Lab, Live Draft Preview, Dynamic UPI QR, Shop Token & Staff PIN', () => {
  // 1. Live Bihar Exam, Scholarship & Job Form Radar
  assert.equal(INITIAL_EXAM_RADAR_ITEMS.length >= 4, true);
  const daysCheck = calculateExamDaysLeft('2026-11-30', new Date('2026-10-30T12:00:00Z'));
  assert.equal(daysCheck.daysLeft, 32);
  assert.equal(daysCheck.status, 'active');
  assert.match(daysCheck.badgeEn, /32 DAYS LEFT/);

  const scholarshipItems = filterExamRadarItems(INITIAL_EXAM_RADAR_ITEMS, 'scholarship');
  assert.equal(scholarshipItems.length >= 1, true);
  assert.equal(scholarshipItems[0].linkedServiceId, 'srv-scholarship-admission');

  // 2. Self-Service Student Utility Lab (Photo Presets & Exact Age Calculator)
  assert.equal(EXAM_PHOTO_PRESETS.length >= 5, true);
  const sampleWav = createSampleVoiceNoteWavDataUrl();
  assert.equal(sampleWav.startsWith('data:audio/wav;base64,'), true);
  assert.equal(estimateDataUrlSizeKb(sampleWav) > 0, true);

  const ageCheck = calculateExactAgeAndEligibility('2004-05-10', '2026-08-01');
  assert.equal(ageCheck.valid, true);
  assert.equal(ageCheck.years, 22);
  assert.equal(ageCheck.months, 2);
  assert.equal(ageCheck.days, 22);
  assert.equal(ageCheck.categories.length, 4);
  assert.equal(ageCheck.categories[0].eligible, true);

  // 3. AI Live Draft Previewer for Application Letters & Marriage Biodata
  assert.equal(LIVE_DRAFT_TEMPLATES.length, 4);
  const bankDraft = generateLiveDraftPreviewContent(
    'bank-unfreeze',
    {
      applicantName: 'Ramesh Kumar',
      guardianOrTo: 'State Bank of India, Kateya Branch',
      addressOrVillage: 'Ward No. 08, Kateya, Gopalganj',
      subjectOrEducation: 'A/c 30981234567 — e-KYC Re-activation',
      extraDetails: 'Aadhaar & PAN enclosed',
    },
    'en'
  );
  assert.match(bankDraft.bodyParagraphs.join('\n'), /Ramesh Kumar/);
  assert.equal(bankDraft.applicantSignatureName, 'Ramesh Kumar');

  const biodataDraft = generateLiveDraftPreviewContent(
    'marriage-biodata',
    {
      applicantName: 'Ankit Kumar Verma',
      guardianOrTo: 'Father: Rajendra Verma',
      addressOrVillage: 'Kateya Bazar, Gopalganj',
      subjectOrEducation: 'B.Tech Civil Engineer',
      extraDetails: 'Kashyap Gotra, 5 ft 9 in',
    },
    'hi'
  );
  assert.equal(Array.isArray(biodataDraft.structuredRows), true);
  assert.equal(biodataDraft.applicantSignatureName, 'Ankit Kumar Verma');

  // 4. Dynamic UPI QR & WhatsApp Order Dispatch
  const upiUri = buildDynamicUpiUri({
    upiId: '6206800799@ybl',
    payeeName: 'Aditya Online Center',
    amountInr: 80,
    orderNumber: 'AOC-20261018-D101',
  });
  assert.equal(upiUri.startsWith('upi://pay?'), true);
  assert.match(upiUri, /am=80\.00/);
  assert.match(upiUri, /AOC-20261018-D101/);

  const qrMatrix = generateQrMatrix(upiUri);
  assert.ok(qrMatrix.length >= 21);
  assert.ok(qrMatrix.every((row) => row.length === qrMatrix.length));
  assert.equal(buildDynamicUpiUri({ orderNumber: 'AOC-1', amountInr: 80 }), '');
  assert.equal(buildDynamicUpiUri({ upiId: 'center@bank', orderNumber: 'AOC-1', amountInr: 0 }), '');

  const waDispatch = buildOrderWhatsAppDispatchUrl({
    orderNumber: 'AOC-20261018-D101',
    customerName: 'Ramesh Kumar',
    customerPhone: '9876543210',
    serviceTitle: 'Professional Job Resume / CV',
    amountInr: 80,
    paymentMode: 'Dynamic UPI QR / Instant Transfer',
  });
  assert.equal(waDispatch.startsWith('https://wa.me/916206800799?text='), true);
  assert.match(decodeURIComponent(waDispatch), /AOC-20261018-D101/);
  assert.doesNotMatch(decodeURIComponent(waDispatch), /Ramesh|9876543210|Resume|Dynamic UPI/);

  // 5. Shop Visit Token / Appointment Booker
  assert.equal(SHOP_TIME_SLOTS.length, 3);
  const tokenNum = generateShopVisitTokenNumber(104);
  assert.equal(tokenNum, '#KTY-104');

  const tokenValid = validateShopVisitTokenInput({
    customerName: 'Ramesh Kumar',
    customerPhone: '9876543210',
    visitDate: '2026-10-25',
    timeSlot: 'morning',
    serviceTitle: 'Bihar Post-Matric Scholarship',
  });
  assert.equal(tokenValid.valid, true);

  const tokenWaUrl = buildShopTokenWhatsAppUrl({
    tokenNumber: '#KTY-104',
    customerName: 'Ramesh Kumar',
    customerPhone: '9876543210',
    visitDate: '2026-10-25',
    timeSlotLabel: 'Morning Slot (8:00 AM – 12:00 PM)',
    serviceTitle: 'Bihar Post-Matric Scholarship',
  });
  assert.match(decodeURIComponent(tokenWaUrl), /#KTY-104/);

  // 6. Staff / Admin PIN Hardcoded Secret Removal Verification
  assert.equal(DEFAULT_STAFF_PIN, '');
  assert.equal(verifyStaffAdminPin('841437'), false);
  assert.equal(verifyStaffAdminPin('000000'), false);
  assert.equal(verifyStaffAdminPin('992817', '992817'), true);
});

test('Google sign-in errors offer a retry or support without mobile or demo login', () => {
  const errors = [
    [new Error('Firebase: Error (auth/unauthorized-domain).'), /contact the centre/, /संपर्क/],
    [{ code: 'auth/popup-blocked' }, /Allow pop-ups/, /पॉप-अप/],
    [{ code: 'auth/popup-closed-by-user' }, /window closed/, /बंद/],
    [{ code: 'auth/cancelled-popup-request' }, /try again/, /फिर कोशिश/],
    [new Error('internal details'), /connection/, /इंटरनेट/],
  ] as const;
  for (const [error, en, hi] of errors) {
    const { messageEn, messageHi } = formatFriendlyAuthError(error);
    assert.match(messageEn, en);
    assert.match(messageHi, hi);
    assert.doesNotMatch(messageEn + messageHi, /mobile|phone|demo|मोबाइल|डेमो|internal details/i);
  }
});

test('Official Brand Identity, Uploaded Transparent PNG Logo, Simplified Square Favicon & HTML Metadata', () => {
  assert.equal(BRAND_IDENTITY.brandName, 'ADITYA ONLINE CENTRE');
  assert.equal(BRAND_IDENTITY.taglineEn, 'Your Digital World, Simplified.');
  assert.equal(
    BRAND_IDENTITY.logoUrl,
    '/centre.webp'
  );
  assert.equal(BRAND_IDENTITY.colors.charcoalBlack, '#101014');
  assert.equal(BRAND_IDENTITY.colors.neonEmberOrange, '#FF5C35');
  assert.equal(BRAND_IDENTITY.colors.amberGold, '#FFB547');
  assert.equal(BRAND_IDENTITY.colors.warmCream, '#F7F3EA');

  // Verify uploaded official transparent PNG exists in /public/assets/aistudio/
  const logoDiskPath = new URL(
    '../../public/assets/aistudio/Aditya_Online_Center_Logo_Transparent_59adeda5.png',
    import.meta.url
  );
  assert.equal(fs.existsSync(logoDiskPath), true);

  // Verify simplified square A-symbol favicon SVG exists in /public/favicon.svg
  const faviconDiskPath = new URL('../../public/favicon.svg', import.meta.url);
  assert.equal(fs.existsSync(faviconDiskPath), true);
  const faviconSvg = fs.readFileSync(faviconDiskPath, 'utf8');
  assert.match(faviconSvg, /#FF5C35/);
  assert.match(faviconSvg, /#FFB547/);

  // Verify index.html links both /favicon.svg, official logo, and exact Google Search Console verification tag
  const indexHtml = fs.readFileSync(
    new URL('../../index.html', import.meta.url),
    'utf8'
  );
  assert.equal(
    indexHtml.includes(
      '<meta name="google-site-verification" content="qGWdO49t719aj_IYQf4hNbrI4xXo5s93VVHLJu46P78" />'
    ),
    true
  );
  assert.match(indexHtml, /Aditya Online Centre — Your Digital World, Simplified\./);
  assert.match(indexHtml, /href="\/favicon\.svg"/);
  assert.match(
    indexHtml,
    /pwa-192x192\.png/
  );

  // Verify sitemap.html, sitemap.xml, and robots.txt exist in /public/
  const sitemapHtmlPath = new URL('../../public/sitemap.html', import.meta.url);
  assert.equal(fs.existsSync(sitemapHtmlPath), true);
  const sitemapHtml = fs.readFileSync(sitemapHtmlPath, 'utf8');
  assert.match(sitemapHtml, /HTML Sitemap — Aditya Online Centre/);
  assert.match(sitemapHtml, /services\/modern-resume/);

  const sitemapXmlPath = new URL('../../public/sitemap.xml', import.meta.url);
  assert.equal(fs.existsSync(sitemapXmlPath), true);
  const sitemapXml = fs.readFileSync(sitemapXmlPath, 'utf8');
  assert.match(sitemapXml, /https:\/\/aditya-online-centre-jk87\.vercel\.app\/hi\/services/);

  // Verify Awwwards DESIGN.md art direction & motion system
  const designMdPath = new URL('../../DESIGN.md', import.meta.url);
  assert.equal(fs.existsSync(designMdPath), true);
  const designMd = fs.readFileSync(designMdPath, 'utf8');
  assert.match(designMd, /Winning Concept Card/);
  assert.match(designMd, /Stamp & Settle/);

  const cssContent = fs.readFileSync(new URL('../index.css', import.meta.url), 'utf8');
  assert.match(cssContent, /\.awwwards-cta-stamp/);
  assert.match(cssContent, /text-wrap:\s*balance/);
});

test('Service Appearance & 3D Images System: 12 3D presets, per-service visual isolation, upload validation, framing & Storage rules', () => {
  // 1. 12 distinct 3D Media Library presets covering all services & document types
  assert.equal(BUILTIN_3D_MEDIA_LIBRARY.length, 12);
  const presetKeys = BUILTIN_3D_MEDIA_LIBRARY.map((p) => p.svgPresetKey);
  assert.equal(presetKeys.includes('aadhaar_3d'), true);
  assert.equal(presetKeys.includes('pan_3d'), true);
  assert.equal(presetKeys.includes('passport_3d'), true);
  assert.equal(presetKeys.includes('railway_3d'), true);
  assert.equal(presetKeys.includes('exam_form_3d'), true);
  assert.equal(presetKeys.includes('scholarship_3d'), true);
  assert.equal(presetKeys.includes('certificate_3d'), true);
  assert.equal(presetKeys.includes('bill_pay_3d'), true);
  assert.equal(presetKeys.includes('resume_3d'), true);
  assert.equal(presetKeys.includes('biodata_3d'), true);
  assert.equal(presetKeys.includes('pdf_3d'), true);
  assert.equal(presetKeys.includes('typing_3d'), true);

  // 2. Every built-in service resolves to a tailored default 3D preset
  for (const srv of INITIAL_SERVICES) {
    const presetId = resolveDefaultPresetIdForService(srv);
    assert.equal(
      BUILTIN_3D_MEDIA_LIBRARY.some((p) => p.id === presetId),
      true,
      `Service ${srv.id} did not resolve to a valid 3D preset`
    );
    const defConf = getDefaultServiceAppearanceConfig(srv);
    assert.equal(defConf.visualMode, 'default_3d');
    assert.equal(defConf.enable3DAnimation, true);
    assert.equal(defConf.imageFit, 'contain');
    assert.equal(defConf.imageScale, 1);
    assert.equal(defConf.focalPointX, 50);
    assert.equal(defConf.focalPointY, 50);
  }

  // 3. Upload file validation (PNG, JPG, WebP up to 5 MB; rejects invalid types & oversize files)
  assert.equal(
    validateServiceImageUploadFile({
      name: 'pan_card_3d.png',
      type: 'image/png',
      size: 420 * 1024,
    }).valid,
    true
  );
  assert.equal(
    validateServiceImageUploadFile({
      name: 'aadhaar_visual.webp',
      type: 'image/webp',
      size: 180 * 1024,
    }).valid,
    true
  );
  assert.equal(
    validateServiceImageUploadFile({
      name: 'malicious.exe',
      type: 'application/x-msdownload',
      size: 1024,
    }).valid,
    false
  );
  assert.equal(
    validateServiceImageUploadFile({
      name: 'huge.png',
      type: 'image/png',
      size: 8 * 1024 * 1024,
    }).valid,
    false
  );

  // 4. Framing & scale clamping
  assert.equal(clampImageScale(0.2), 0.6);
  assert.equal(clampImageScale(2.5), 1.6);
  assert.equal(clampImageScale(1.25), 1.25);
  assert.equal(clampFocalPoint(-20), 0);
  assert.equal(clampFocalPoint(140), 100);
  assert.equal(clampFocalPoint(65), 65);

  // 5. Independent per-service visual isolation: changing one service image NEVER alters another service's image
  const targetService = INITIAL_SERVICES[1]; // srv-marriage-biodata
  const customConfForTarget = {
    ...getDefaultServiceAppearanceConfig(targetService),
    visualMode: 'custom_upload' as const,
    customImageUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    customImageName: 'custom-biodata-3d.png',
    imageFit: 'contain' as const,
    imageScale: 1.15,
    focalPointX: 45,
    focalPointY: 55,
    enable3DAnimation: false,
    animationStyle: 'static' as const,
  };

  const updatedCatalog = applyAppearanceToSingleService(
    INITIAL_SERVICES,
    targetService.id,
    customConfForTarget
  );

  const updatedTargetSrv = updatedCatalog.find((s) => s.id === targetService.id)!;
  const untouchedResumeSrv = updatedCatalog.find((s) => s.id === 'srv-modern-resume')!;

  const parsedTargetConf = getServiceAppearanceConfig(updatedTargetSrv);
  const parsedResumeConf = getServiceAppearanceConfig(untouchedResumeSrv);

  assert.equal(parsedTargetConf.visualMode, 'custom_upload');
  assert.equal(parsedTargetConf.customImageName, 'custom-biodata-3d.png');
  assert.equal(parsedTargetConf.imageScale, 1.15);
  assert.equal(parsedTargetConf.enable3DAnimation, false);

  // Confirm other services remain completely untouched
  assert.equal(parsedResumeConf.visualMode, 'default_3d');
  assert.equal(parsedResumeConf.customImageUrl, '');
  assert.equal(parsedResumeConf.enable3DAnimation, true);

  // 6. Verify storage.rules and firestore.rules include isolated service_media and appearanceConfigJson
  const storageRulesPath = new URL('../../storage.rules', import.meta.url);
  assert.equal(fs.existsSync(storageRulesPath), true);
  const storageRulesContent = fs.readFileSync(storageRulesPath, 'utf8');
  assert.match(storageRulesContent, /match \/service_media\/\{serviceId\}\/\{fileName\}/);

  const firestoreRulesPath = new URL('../../firestore.rules', import.meta.url);
  const firestoreRulesContent = fs.readFileSync(firestoreRulesPath, 'utf8');
  assert.match(firestoreRulesContent, /appearanceConfigJson/);
});

test('Exam Radar requires a verified source and stops booking at the end of the deadline day in India', () => {
  const item = {
    ...INITIAL_EXAM_RADAR_ITEMS[0],
    startDate: '2026-11-01',
    lastDate: '2026-11-25',
  };
  const beforeDeadline = new Date('2026-11-25T18:29:59.999Z');
  assert.equal(getExamRadarAvailability(item, beforeDeadline).status, 'unverified');
  assert.equal(getExamRadarAvailability(item, beforeDeadline).canBook, false);
  assert.equal(getOfficialExamUrl('https://ssc.gov.in.example.com/notice'), undefined);
  const verified = {
    ...item,
    officialNoticeUrl: 'https://pmsonline.bihar.gov.in/',
    verifiedOn: '2026-11-19',
  };
  assert.equal(getExamRadarAvailability(verified, beforeDeadline).canBook, true);
  const closed = getExamRadarAvailability(verified, new Date('2026-11-25T18:30:00Z'));
  assert.equal(closed.canBook, false);
  assert.equal(closed.status, 'expired');
  assert.equal(calculateExamDaysLeft('2026-02-30', beforeDeadline).status, 'unverified');
  assert.equal(
    getExamRadarAvailability(verified, new Date('2026-10-31T18:29:59.999Z')).canBook,
    false
  );
});

test('JPEG size targeting adjusts quality in both directions and reports unattainable ranges accurately', () => {
  const encode = (quality: number) =>
    `data:image/jpeg;base64,${Buffer.alloc(Math.round(quality * 1000)).toString('base64')}`;
  const smaller = fitJpegToSize(encode, 0.9, 200, 400);
  const larger = fitJpegToSize(encode, 0.3, 600, 800);
  assert.ok(smaller.bytes >= 200 && smaller.bytes <= 400);
  assert.ok(larger.bytes >= 600 && larger.bytes <= 800);
  assert.equal(fitJpegToSize(encode, 0.9, 1100, 1300).bytes, 1000);
  assert.equal(fitJpegToSize(encode, 0.9, 10, 20).bytes, 50);
});

import {readRoute,routeUrl,metadata} from './routes';
import {rankMatch} from './serviceSearch';
import {allowReuse,stopReuse,hasPermission,filesFor,fieldsFor,needsVerification} from './orderOptions';
import {removalPlan} from '../../api/_retention.js';

test('Public links round-trip, invalid routes never select a default service',()=>{
  const link=routeUrl('service-detail','srv-pan-new-provider');
  assert.equal(readRoute('',link).serviceId,'srv-pan-new-provider');
  assert.equal(readRoute('?view=service-detail').serviceId,'');
  assert.equal(readRoute('?view=__proto__').view,'home');
  assert.equal(readRoute('?view=order-confirmation').view,'track-order');
  assert.equal(readRoute('?view=services&category=pan').category,'pan');
});

test('Hindi private links keep language, service and noindex through the shell redirect', () => {
  for (const key of ['admin', 'dashboard', 'order-form', 'order-confirmation', 'track-order'] as const) {
    const url = new URL(routeUrl(key, 'srv-modern-resume', 'all', 'hi'), 'https://example.org');
    assert.equal(url.pathname, '/hi');
    const route = readRoute(url.search, '/hi/app-shell');
    assert.deepEqual(route, readRoute(url.search, '/hi'));
    assert.equal(route.lang, 'hi');
    assert.equal(route.view, key === 'order-confirmation' ? 'track-order' : key);
    if (key === 'order-form') assert.equal(route.serviceId, 'srv-modern-resume');
    const data = metadata(route.view, 'hi', null);
    assert.equal(data.tags.robots, 'noindex,nofollow');
    assert.deepEqual(data.links, {});
    assert.equal(data.graph.length, 0);
  }
});

test('Local spelling, Devanagari and exact service searches outrank description matches',()=>{
  for(const [q,id] of [['आय प्रमाण पत्र','srv-bihar-income-certificate'],['niwas','srv-bihar-residence-certificate'],['aadhar','srv-aadhaar-pan-update'],['पैन','srv-pan-new-provider'],['website','website']]){
    assert.ok(rankMatch(q,id,[])>rankMatch(q,'other',[],[q]));
  }
  assert.equal(rankMatch('pan','other',['Panchayat']),0);
  assert.equal(rankMatch('ration','other',['Registration']),0);
});

test('Public sitemap links are unique, escaped and never include checkout or profiles',()=>{
  const xml=fs.readFileSync(new URL('../../public/sitemap.xml',import.meta.url),'utf8');
  const links=Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g),m=>m[1]);
  assert.equal(new Set(links).size,links.length);
  assert.ok(links.some(url=>url.includes('/services/pan-new-provider')));
  assert.doesNotMatch(xml,/view=(dashboard|order-form|admin|track-order)/);
});

test('Minimal data for status, corrections and education',()=>{
  const documents=['doc-bank-passbook','doc-aadhaar-card','doc-10th-marksheet','doc-fee-receipt'].map(docId=>({docId,required:true,labelEn:docId,labelHi:docId}));
  const docs=getServiceDocumentRequirements({id:'srv-scholarship-admission',documentRequirementsJson:JSON.stringify(documents)});
  assert.equal(docs.length,2);
  assert.equal(docs.some(d=>d.required),false);
  assert.deepEqual(filesFor('status',docs),[]);
  assert.deepEqual(filesFor('reprint',docs),[]);
  assert.deepEqual(filesFor('admission',docs).map(d=>d.docId),['doc-10th-marksheet']);
  assert.deepEqual(fieldsFor('srv-aadhaar-pan-update','status',[]),[]);
  assert.equal(fieldsFor('srv-pan-correction-reprint','correction',[])[0].type,'select');
});

test('Only verified paid work can progress through the admin workflow',()=>{
  for(const status of ['In Progress','Completed','Delivered'] as const){
    assert.ok(needsVerification(status,80,'Pending Verification'));
    assert.ok(needsVerification(status,80,'Unpaid'));
    assert.ok(!needsVerification(status,80,'Verified'));
    assert.ok(!needsVerification(status,0,'Unpaid'));
  }
  assert.ok(!needsVerification('Under Review',80,'Unpaid'));
});

test('Document reuse is opt-in, scoped to the owner and permanently revoked for the given order',()=>{
  const grant={actorUid:'one',actorRole:'customer',note:allowReuse};
  const revoke={...grant,note:stopReuse};
  assert.ok(!hasPermission([],'one'));
  assert.ok(!hasPermission([grant],'two'));
  assert.ok(!hasPermission([{...grant,actorRole:'admin'}],'one'));
  assert.ok(hasPermission([grant],'one'));
  assert.ok(!hasPermission([revoke,grant],'one'));
});

test('Manual cleanup protects open orders, consented documents, receipts and other users',()=>{
  const order={orderNumber:'O',customerId:'A',status:'Delivered'};
  const files=['customer_document','payment_receipt','final_deliverable'].map(fileCategory=>({fileCategory,customerId:'A',orderId:'O'}));
  files.push({...files[0],customerId:'B'});
  assert.throws(()=>removalPlan({...order,status:'In Progress'},[],files));
  const grant={actorUid:'A',actorRole:'customer',note:allowReuse};
  assert.deepEqual(removalPlan(order,[grant],files).remove,[files[2]]);
  assert.deepEqual(removalPlan(order,[],files).remove,[files[0],files[2]]);
  assert.deepEqual(removalPlan(order,[grant,{...grant,note:stopReuse}],files).remove,[files[0],files[2]]);
});

test('Separate customers sharing one family phone and keep no-upload services empty',()=>{
  const order={customerName:'Family',customerPhone:'9000000000',customerEmail:'',customerLocation:'',status:'Completed',paymentStatus:'Verified',priceInr:80,createdAt:'2026-08-01'}
  const result=deriveCustomerSummaries([{...order,customerId:'one'},{...order,customerId:'two',priceInr:90}])
  assert.equal(result.length,2)
  assert.deepEqual(result.map(x=>x.verifiedSpentInr).sort(),[80,90])
  assert.deepEqual(getServiceDocumentRequirements({requiredDocs:'No files needed||कोई दस्तावेज़ नहीं',documentRequirementsJson:'[]'}),[])
})

test('Bilingual public routing preserves legacy order and service URLs',()=>{
  assert.equal(readRoute('?view=service-detail&service=srv-modern-resume').serviceId,'srv-modern-resume');
  const url=routeUrl('service-detail','srv-modern-resume','all','hi');
  assert.equal(url,'/hi/services/modern-resume');
  assert.deepEqual(readRoute('',url),{view:'service-detail',lang:'hi',category:'all',serviceId:'srv-modern-resume'});
  assert.equal(routeUrl('services','','pan','hi'),'/hi/services?category=pan');
  assert.equal(routeUrl('order-form','srv-modern-resume'),'/?view=order-form&service=srv-modern-resume');
  assert.equal(routeUrl('service-detail','new-service'),'/?view=service-detail&service=new-service');
  for(const key of ['admin','dashboard','order-form','order-confirmation','track-order','service-detail'] as const){
    const data=metadata(key,'en',null);
    assert.match(data.tags.robots,/noindex/);
    assert.equal(data.links.canonical,undefined);
    assert.equal(data.graph.length,0);
  }
});

test('Age calculator rejects impossible dates and handles short months without negative days', () => {
  for (const invalid of ['2025-02-29', '2001-02-30', '2003-04-31', '2001-00-18', '']) {
    assert.equal(calculateExactAgeAndEligibility(invalid, '2026-03-01').valid, false);
    assert.equal(calculateExactAgeAndEligibility('2000-01-01', invalid).valid, false);
  }
  const age = calculateExactAgeAndEligibility('2001-01-31', '2026-03-01');
  assert.equal(age.summaryEn, '25 Years, 1 Month, 1 Day');
  assert.equal(age.summaryHi, '25 वर्ष, 1 माह, 1 दिन');
  assert.equal(calculateExactAgeAndEligibility('2024-01-31', '2024-03-01').totalDays, 30);
  assert.equal(calculateExactAgeAndEligibility('2024-01-31', '2024-03-01').days, 1);
  assert.equal(calculateExactAgeAndEligibility('2008-02-29', '2026-02-28').categories[0].eligible, false);
  assert.equal(calculateExactAgeAndEligibility('2008-02-29', '2026-03-01').categories[0].eligible, true);
  assert.equal(calculateExactAgeAndEligibility('1989-05-05', '2026-05-05').categories[0].eligible, true);
  assert.equal(calculateExactAgeAndEligibility('1989-05-05', '2026-05-06').categories[0].eligible, false);
});

test('order form reports all missing answers in order, skipping optional answers', () => {
  const input = {
    customerName: ' ', customerPhone: '12345678901', customerLocation: '',
    requiredCustomFields: [
      {id:'purpose',label:'Purpose',required:true},
      {id:'other',label:'Other',required:false},
    ],
    customFieldValues: {purpose:'   '},
  };
  assert.deepEqual([...orderFieldErrors(input).keys()], [
    'order-customer-name','order-customer-phone','order-customer-location','custom-field-purpose',
  ]);
  for (const customerPhone of ['9876543210','+91 98765-43210','09876543210']) {
    assert.equal(orderFieldErrors({...input,customerPhone,customerName:'राज कुमार',
      customerLocation:'कटेया',customFieldValues:{purpose:'छात्रवृत्ति'}}).size,0);
  }
});

import {attention,guidance,matchesOrder,ownRecords} from './orderCare';
test('Personal portal only receives the verified customer records',()=>{
  const rows=[{customerId:'one'},{customerId:'two'}];
  assert.deepEqual(ownRecords(rows),[]);
  assert.deepEqual(ownRecords(rows,'two'),[rows[1]]);
});
test('Customer next steps respect payment verification, missing details and closure',()=>{
  const order={status:'Submitted',paymentStatus:'Unpaid',priceInr:50} as const;
  assert.equal(attention(order),'fee');
  assert.equal(attention({...order,priceInr:0}),'');
  assert.match(guidance(order,true,true),/discounted/);
  const reviewing={...order,paymentStatus:'Pending Verification'} as const;
  assert.equal(attention(reviewing),'');
  assert.match(guidance(reviewing,false),/दोबारा/);
  assert.equal(attention({...reviewing,status:'Needs Customer Information'}),'reply');
  assert.equal(attention({...order,paymentStatus:'Rejected'}),'review');
  assert.equal(attention({...order,status:'Cancelled'}),'');
  assert.match(guidance({...order,paymentStatus:'Verified'},true),/verified/);
});
test('Service and reference search in both languages',()=>{
  const o={orderNumber:'AOC-42',serviceTitleHi:'निवास प्रमाण पत्र',serviceTitleEn:'Residence'};
  for(const q of [' aoc-42 ','निवास','RESI']) assert.ok(matchesOrder(o,q));
  assert.equal(matchesOrder(o,'PAN'),false);
});

import {selectedRecord,showPayment,paymentNote} from './orderCare';
test('Tracking and attachment selection agree across case, spaces and account changes',()=>{
  const row={customerId:'customer',orderNumber:'AOC-123-A',id:'doc1'};
  const other={customerId:'other',orderNumber:'AOC-123-B',id:'doc2'};
  const rows=[other,row];
  assert.equal(selectedRecord(rows,'  aoc-123-a ','customer'),row);
  assert.equal(selectedRecord(rows,'','customer'),row);
  assert.equal(selectedRecord(rows,'doc2','customer'),undefined);
  assert.equal(selectedRecord(rows,'doc2','staff',true),other);
  assert.equal(selectedRecord(rows,'AOC-123-A'),undefined);
  assert.equal(selectedRecord(rows,'AOC-1','customer'),undefined);
});
test('Payment and cancellation lock when paid or awaiting verification',()=>{
  for(const status of ['Submitted','Under Review','Awaiting Payment','Payment Verification']){
    for(const payment of ['Verified','Pending Verification']){
      assert.equal(canCustomerCancelOrder(status,payment),false);
      assert.equal(canCustomerSubmitUtr(status,payment),false);
    }
  }
  assert.ok(canCustomerSubmitUtr('Awaiting Payment','Rejected'));
  assert.equal(canCustomerSubmitUtr('Submitted','unknown'),false);
});
test('QR only appears when an online payment is due',()=>{
  const order={status:'Submitted',paymentStatus:'Unpaid',priceInr:150} as const;
  assert.equal(showPayment(order),true);
  for(const status of ['Cancelled','Completed','Delivered','Needs Customer Information','Payment Verification'] as const){
    assert.equal(showPayment({...order,status}),false);
  }
  for(const paymentStatus of ['Pending Verification','Verified','Rejected'] as const)
    assert.equal(showPayment({...order,paymentStatus}),false);
  assert.equal(showPayment({...order,priceInr:0}),false);
  assert.equal(showPayment({...order,paymentMode:'Pay at Shop Counter'}),false);
  assert.match(paymentNote({...order,paymentStatus:'Pending Verification'},true),/Do not pay again/);
  assert.match(paymentNote({...order,status:'Cancelled'},false),/भुगतान न करें/);
});

test('Fee review orders wait for the centre before payment',()=>{
  const item={status:'Submitted',paymentStatus:'Unpaid',priceInr:70,paymentMode:'Fee review'} as const;
  assert.equal(showPayment(item),false);
  assert.match(paymentNote(item,true),/Do not pay/);
  assert.equal(attention(item),'');
  assert.equal(showPayment({...item,status:'Awaiting Payment'}),true);
  assert.equal(showPayment({...item,status:'Awaiting Payment',priceInr:0}),false);
});
