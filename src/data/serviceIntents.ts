// Customer wording for search and snippets. Never use this table for checkout,
// official requirements, eligibility, or prices. Keep search phrases off the page.
type Pair = [string, string];
type Intent = { names: Pair; titles: Pair; summaries: Pair; search: string[] };

const intents: Record<string, Intent> = {
  'srv-aadhaar-pan-update': {
    names: ["Aadhaar Demographic & PAN Correction Form Assistance","आधार पता एवं पैन कार्ड सुधार फॉर्म सहायता"],
    titles: ["Aadhaar Address, PAN Correction & Link Status","आधार पता बदलाव, पैन सुधार और लिंक स्टेटस"],
    summaries: [
      "Get help updating your myAadhaar address, correcting your PAN name or birth date, or checking Aadhaar–PAN link status.",
      "आधार में पता बदलने, पैन में नाम या जन्मतिथि सुधारने या आधार और पैन का लिंक स्टेटस जाँचने में मदद लें।",
    ],
    search: ["aadhar pan link status","aadhar address change"],
  },
  'srv-admission-counselling': {
    names: ["Admission and counselling assistance","प्रवेश व काउंसलिंग"],
    titles: ["College Admission & Counselling Help","कॉलेज प्रवेश और काउंसलिंग"],
    summaries: [
      "Check the admission notice, marksheet or scorecard requirements and get help filling out your counselling form.",
      "कॉलेज की सूचना के अनुसार मार्कशीट या स्कोरकार्ड की ज़रूरत जाँचें और काउंसलिंग फॉर्म भरने में मदद लें।",
    ],
    search: ["college counselling form"],
  },
  'srv-application-correction': {
    names: ["Application correction window","आवेदन सुधार"],
    titles: ["Online Application Form Correction","ऑनलाइन आवेदन फॉर्म में सुधार"],
    summaries: [
      "Check whether the correction window is open, which details you can edit and what proof the portal asks for.",
      "जानें कि आवेदन में सुधार की तारीख बाकी है या नहीं, क्या बदल सकते हैं और किस बदलाव के लिए कौन सा सबूत चाहिए।",
    ],
    search: ["form me galti sudhar","form correction"],
  },
  'srv-ayushman-pmjay': {
    names: ["Ayushman Bharat Card (PM-JAY) Check & Download","आयुष्मान भारत कार्ड (पीएम-जय) की जाँच और डाउनलोड"],
    titles: ["Ayushman Card Eligibility & Download","आयुष्मान कार्ड की पात्रता और डाउनलोड"],
    summaries: [
      "Check PM-JAY eligibility and download an available Ayushman Bharat card. Enter the OTP yourself on the official portal.",
      "पीएम-जय में पात्रता जाँचें और उपलब्ध आयुष्मान भारत कार्ड डाउनलोड करें। ओटीपी आधिकारिक पोर्टल पर खुद डालें।",
    ],
    search: ["ayushman card download"],
  },
  'srv-bihar-bhu-lagan': {
    names: ["Online Bhu-Lagan (Zameen Rasid)","ऑनलाइन भू-लगान (ज़मीन की रसीद)"],
    titles: ["Bihar Bhu Lagan Payment & Land Receipt","बिहार भू-लगान और जमीन की रसीद"],
    summaries: [
      "Check outstanding Bihar land rent and get a receipt after payment. Confirm the amount due before paying.",
      "बिहार में जमीन का बकाया लगान जाँचें। भुगतान से पहले रकम की पुष्टि करें और भुगतान के बाद रसीद निकलवाएँ।",
    ],
    search: ["jamin ka rasid","zameen ki rasid","lagan rasid","जमीन की रसीद"],
  },
  'srv-bihar-bhu-naksha': {
    names: ["Bhu-Naksha (Village Land Map Print)","भू-नक्शा (गाँव के भूमि मानचित्र का प्रिंट)"],
    titles: ["Bihar Bhu Naksha & Plot Map Print","बिहार भू-नक्शा और प्लॉट का प्रिंट"],
    summaries: [
      "Find a plot on the Bihar village map using your land details and get help printing the map.",
      "जमीन की जानकारी से गाँव के भू-नक्शे में अपना प्लॉट खोजें और नक्शे का प्रिंट निकलवाएँ।",
    ],
    search: ["jamin ka naksha"],
  },
  'srv-bihar-bscc': {
    names: ["Bihar Student Credit Card (BSCC – ₹4 Lakh Loan)","बिहार स्टूडेंट क्रेडिट कार्ड (BSCC – ₹4 लाख का ऋण)"],
    titles: ["Bihar Student Credit Card Application","बिहार स्टूडेंट क्रेडिट कार्ड आवेदन"],
    summaries: [
      "Get help applying for a BSCC education loan of up to ₹4 lakh. Approval depends on the applicant’s eligibility.",
      "बीएससीसी के तहत ₹4 लाख तक के शिक्षा ऋण का आवेदन भरने में मदद लें। मंज़ूरी पात्रता पर निर्भर है।",
    ],
    search: ["student credit card bihar"],
  },
  'srv-bihar-caste-certificate': {
    names: ["Bihar caste certificate","बिहार जाति प्रमाणपत्र"],
    titles: ["Bihar RTPS Caste Certificate Application","बिहार RTPS जाति प्रमाण पत्र आवेदन"],
    summaries: [
      "Get help with a Bihar caste certificate application. Check the RTPS form and the evidence or declaration required.",
      "बिहार में जाति प्रमाण पत्र बनवाने के लिए आरटीपीएस फॉर्म भरने और ज़रूरी प्रमाण या घोषणा की जाँच में मदद लें।",
    ],
    search: ["jati praman patra","jaati praman patra","jati certificate"],
  },
  'srv-bihar-character': {
    names: ["Bihar Character Certificate (Acharan Praman Patra)","बिहार आचरण प्रमाण पत्र (चरित्र प्रमाण पत्र)"],
    titles: ["Bihar Character Certificate Application","बिहार आचरण प्रमाण पत्र आवेदन"],
    summaries: [
      "Get help applying for a character certificate through Bihar RTPS or the Home Department portal. Check the required details.",
      "बिहार आरटीपीएस या गृह विभाग पोर्टल पर आचरण प्रमाण पत्र के लिए आवेदन करें। फॉर्म और ज़रूरी जानकारी समझें।",
    ],
    search: ["charitra praman patra"],
  },
  'srv-bihar-dbt-kisan': {
    names: ["DBT Agriculture Bihar Registration (13-Digit Kisan ID)","डीबीटी कृषि बिहार पंजीकरण (13 अंकों की किसान आईडी)"],
    titles: ["Bihar DBT Agriculture Farmer Registration","बिहार कृषि DBT किसान पंजीकरण"],
    summaries: [
      "Get help registering for a 13-digit farmer registration number on the Bihar DBT Agriculture portal.",
      "बिहार डीबीटी कृषि पोर्टल पर 13 अंकों के किसान पंजीकरण नंबर के लिए फॉर्म भरने में सहायता लें।",
    ],
    search: ["kisan panjikaran bihar"],
  },
  'srv-bihar-ews-certificate': {
    names: ["Bihar EWS certificate","बिहार EWS प्रमाणपत्र"],
    titles: ["Bihar EWS Certificate Application","बिहार EWS प्रमाण पत्र आवेदन"],
    summaries: [
      "Check whether you need a state or central EWS form and review the income and asset evidence for your application.",
      "ईडब्ल्यूएस प्रमाण पत्र के लिए राज्य या केंद्र का सही फॉर्म चुनें और आय व संपत्ति से जुड़े ज़रूरी कागज़ देखें।",
    ],
    search: ["ews praman patra","ews certificate"],
  },
  'srv-bihar-farmer-id': {
    names: ["Bihar Farmer ID / Kisan Pehchaan Patra (AgriStack)","बिहार किसान पहचान पत्र (एग्रीस्टैक किसान आईडी)"],
    titles: ["Bihar Farmer ID Registration on AgriStack","बिहार किसान आईडी पंजीकरण (AgriStack)"],
    summaries: [
      "Get help with Bihar Farmer Registry enrolment on AgriStack. Check the land details needed for your Farmer ID.",
      "एग्रीस्टैक पर बिहार किसान आईडी बनवाने के लिए जमीन का विवरण जाँचें और किसान रजिस्ट्री में पंजीकरण की मदद लें।",
    ],
    search: ["kisan id kaise banaye","farmer id bihar"],
  },
  'srv-bihar-income-certificate': {
    names: ["Bihar income certificate","बिहार आय प्रमाणपत्र"],
    titles: ["Bihar RTPS Income Certificate Application","बिहार RTPS आय प्रमाण पत्र आवेदन"],
    summaries: [
      "Check the RTPS income declaration and supporting evidence for your Bihar income certificate application.",
      "बिहार में आय प्रमाण पत्र बनवाने के लिए आरटीपीएस आवेदन की आय घोषणा और अपने मामले में लगने वाले कागज़ जाँचें।",
    ],
    search: ["aay praman patra","aay certificate","income certificate bihar"],
  },
  'srv-bihar-jamabandi': {
    names: ["Jamabandi / Khata-Khesra Print","जमाबंदी या खाता-खेसरा का प्रिंट"],
    titles: ["Bihar Jamabandi & Khata Khesra Print","बिहार जमाबंदी और खाता खेसरा प्रिंट"],
    summaries: [
      "Find a Bihar land record by owner or plot details and print the Jamabandi entry with the khata and khesra numbers.",
      "रैयत या प्लॉट की जानकारी से बिहार की जमाबंदी खोजें। खाता और खेसरा नंबर के साथ रिकॉर्ड का प्रिंट निकलवाएँ।",
    ],
    search: ["jamabandi ka nakal"],
  },
  'srv-bihar-kyp-sha': {
    names: ["Kushal Yuva Program (KYP) & Swayam Sahayata Bhatta (SHA)","कुशल युवा कार्यक्रम (KYP) और स्वयं सहायता भत्ता (SHA)"],
    titles: ["Bihar KYP & Self Help Allowance Form","बिहार कुशल युवा कार्यक्रम और स्वयं सहायता भत्ता"],
    summaries: [
      "Check eligibility for the Kushal Yuva Program or Bihar Self Help Allowance and get help with the KYP or SHA form.",
      "कुशल युवा कार्यक्रम या बिहार स्वयं सहायता भत्ते की पात्रता जाँचें और KYP या SHA का फॉर्म भरने में मदद लें।",
    ],
    search: ["kushal yuva program bihar"],
  },
  'srv-bihar-land-lpc': {
    names: ["Land Possession Certificate help","भूमि कब्ज़ा प्रमाणपत्र सहायता"],
    titles: ["Bihar Land Possession Certificate (LPC)","बिहार भूमि कब्ज़ा प्रमाण पत्र (LPC)"],
    summaries: [
      "Get help with your Bihar LPC application. Check if the form asks for a land rent receipt or another supporting record.",
      "बिहार एलपीसी आवेदन में लगान रसीद या जमीन के दूसरे रिकॉर्ड की ज़रूरत जाँचें और फॉर्म भरने में मदद लें।",
    ],
    search: ["lpc online bihar","lpc certificate"],
  },
  'srv-bihar-land-mutation-application': {
    names: ["Bihar mutation application","बिहार दाखिल-खारिज आवेदन"],
    titles: ["Bihar Land Mutation (Dakhil Kharij)","बिहार दाखिल खारिज ऑनलाइन आवेदन"],
    summaries: [
      "Apply for mutation on Bihar Bhumi with help checking the deed or other evidence for your type of land transfer.",
      "बिहार भूमि पर दाखिल खारिज का आवेदन भरने में सहायता लें। जमीन के हस्तांतरण के अनुसार दस्तावेज़ जाँचें।",
    ],
    search: ["dakhil kharij bihar","dakhil kharij","dakhal kharij"],
  },
  'srv-bihar-land-parimarjan': {
    names: ["Parimarjan or register correction","परिमार्जन या रजिस्टर सुधार"],
    titles: ["Bihar Bhumi Parimarjan Record Correction","बिहार भूमि परिमार्जन और रिकॉर्ड सुधार"],
    summaries: [
      "Get help correcting a Bihar land record through Parimarjan. Check which prior entry or registered document is relevant.",
      "परिमार्जन से बिहार के भूमि रिकॉर्ड में गलती सुधारने के लिए पुरानी प्रविष्टि और संबंधित कागज़ों की जाँच कराएँ।",
    ],
    search: ["parimarjan online bihar"],
  },
  'srv-bihar-land-survey': {
    names: ["Bihar Land Survey (DLRS) Form & Vanshavali Typing","बिहार भूमि सर्वेक्षण (DLRS) फ़ॉर्म और वंशावली टाइपिंग"],
    titles: ["Bihar Land Survey Form & Family Tree","बिहार भूमि सर्वे फॉर्म और वंशावली टाइपिंग"],
    summaries: [
      "Prepare your Bihar DLRS land survey form and get the family tree typed from your records.",
      "बिहार भूमि सर्वे का फॉर्म तैयार कराएँ और अपने रिकॉर्ड के अनुसार परिवार की वंशावली टाइप कराएँ।",
    ],
    search: ["jamin survey vanshawali"],
  },
  'srv-bihar-marriage': {
    names: ["Bihar Marriage Certificate","बिहार विवाह प्रमाण पत्र"],
    titles: ["Bihar Marriage Registration & Certificate","बिहार विवाह पंजीकरण और विवाह प्रमाण पत्र"],
    summaries: [
      "Prepare a Bihar marriage registration application and review marriage and witness evidence for the certificate.",
      "बिहार विवाह पंजीकरण के आवेदन में मदद लें। शादी के प्रमाण और गवाहों से जुड़े ज़रूरी कागज़ जाँचें।",
    ],
    search: ["shadi ka certificate","vivah panjikaran"],
  },
  'srv-bihar-ncl-certificate': {
    names: ["Bihar Non-Creamy Layer certificate","बिहार गैर-क्रीमी लेयर प्रमाणपत्र"],
    titles: ["Bihar Non-Creamy Layer Certificate (NCL)","बिहार नॉन क्रीमी लेयर प्रमाण पत्र (NCL)"],
    summaries: [
      "Choose the state or central Non-Creamy Layer form and check the caste evidence required for your NCL application.",
      "नॉन क्रीमी लेयर प्रमाण पत्र के लिए केंद्र या राज्य का फॉर्म चुनें और ज़रूरी जाति संबंधी प्रमाण जाँचें।",
    ],
    search: ["ncl praman patra"],
  },
  'srv-bihar-ration-correction': {
    names: ["Bihar ration card corrections","बिहार राशन कार्ड विवरण सुधार"],
    titles: ["Bihar Ration Card Details Correction","बिहार राशन कार्ड में नाम और विवरण सुधार"],
    summaries: [
      "Get help correcting details on a Bihar ration card. Check the evidence required for the specific change.",
      "बिहार राशन कार्ड में दर्ज गलत जानकारी सुधारने का तरीका जानें। अपने बदलाव के लिए ज़रूरी कागज़ जाँचें।",
    ],
    search: ["ration card sudhar"],
  },
  'srv-bihar-ration-member-update': {
    names: ["Bihar ration card add or remove member","बिहार राशन कार्ड में सदस्य जोड़ें या हटाएँ"],
    titles: ["Add or Remove a Bihar Ration Card Member","बिहार राशन कार्ड में सदस्य जोड़ें या हटाएँ"],
    summaries: [
      "Check if you can add or remove a family member on the Bihar ration portal and what proof the change requires.",
      "बिहार राशन कार्ड में परिवार के सदस्य का नाम जोड़ने या हटाने की सुविधा और ज़रूरी प्रमाण जाँचें।",
    ],
    search: ["ration card me naam jodna"],
  },
  'srv-bihar-ration-new': {
    names: ["Bihar new ration card","बिहार नया राशन कार्ड"],
    titles: ["New Bihar Ration Card Application","बिहार नया राशन कार्ड आवेदन"],
    summaries: [
      "Check eligibility and accepted residence documents before filling out a new Bihar ration card application.",
      "बिहार में नया राशन कार्ड बनवाने के लिए पात्रता और मान्य निवास प्रमाण जाँचें। आवेदन भरने में मदद लें।",
    ],
    search: ["naya rashan card","naya ration card"],
  },
  'srv-bihar-residence-certificate': {
    names: ["Bihar residence certificate","बिहार निवास प्रमाणपत्र"],
    titles: ["Bihar RTPS Residence Certificate","बिहार RTPS आवासीय प्रमाण पत्र आवेदन"],
    summaries: [
      "Get help applying for a Bihar residential certificate. Check the RTPS form and accepted address proof for your case.",
      "बिहार में निवास प्रमाण पत्र बनवाने के लिए आरटीपीएस फॉर्म और पते के मान्य प्रमाण की जानकारी लें।",
    ],
    search: ["niwas praman patra","awasiya praman patra","niwas certificate","nivas praman patra"],
  },
  'srv-central-rti-drafting': {
    names: ["Central RTI request drafting","केंद्रीय RTI आवेदन लिखना"],
    titles: ["Central RTI Application Drafting","केंद्रीय RTI आवेदन लिखवाएँ"],
    summaries: [
      "Draft a Right to Information request to a central authority. State departments use a separate application process.",
      "केंद्र सरकार के विभाग से सूचना माँगने के लिए आरटीआई आवेदन लिखवाएँ। राज्य के विभागों की प्रक्रिया अलग है।",
    ],
    search: ["rti application likhna"],
  },
  'srv-central-rti-first-appeal': {
    names: ["Central RTI first appeal drafting","केंद्रीय RTI प्रथम अपील लिखना"],
    titles: ["Central RTI First Appeal Drafting","केंद्रीय RTI की पहली अपील लिखवाएँ"],
    summaries: [
      "Prepare a first appeal for a central RTI request. Review your original application and any reply you received.",
      "केंद्रीय आरटीआई की पहली अपील का मसौदा तैयार कराएँ। मूल आवेदन और मिले हुए जवाब की जानकारी जाँचें।",
    ],
    search: ["rti pehli appeal"],
  },
  'srv-citizen-form-support': {
    names: ["Citizen Portal Form & Certificate Application Assistance","आरटीपीएस (जाति/आय/निवास) व अन्य ऑनलाइन फॉर्म सहायता"],
    titles: ["Bihar RTPS & Citizen Portal Form Help","बिहार आरटीपीएस और नागरिक सेवा फॉर्म सहायता"],
    summaries: [
      "Find the right citizen service form for an income, caste or residence certificate and get help applying online.",
      "आय, जाति या निवास प्रमाण पत्र के लिए सही नागरिक सेवा फॉर्म चुनें और ऑनलाइन आवेदन में मदद लें।",
    ],
    search: ["rtps online form"],
  },
  'srv-cpgrams-grievance': {
    names: ["CPGRAMS grievance drafting","CPGRAMS सरकारी शिकायत लिखना"],
    titles: ["CPGRAMS Public Grievance Drafting","CPGRAMS पर सरकारी शिकायत लिखवाएँ"],
    summaries: [
      "Prepare a grievance for the CPGRAMS portal. Describe the issue, the resolution you want and the relevant evidence.",
      "सीपीग्राम्स पोर्टल के लिए शिकायत तैयार कराएँ। समस्या, अपेक्षित समाधान और इससे जुड़े ज़रूरी सबूत स्पष्ट लिखें।",
    ],
    search: ["sarkari shikayat online"],
  },
  'srv-digilocker-apaar': {
    names: ["DigiLocker & APAAR ID Setup","डिजिलॉकर और अपार आईडी बनवाएँ"],
    titles: ["DigiLocker Setup & APAAR ID Linking","डिजिलॉकर में अपार आईडी लिंक करें"],
    summaries: [
      "Get help setting up DigiLocker and linking a student’s APAAR ID. Enter verification codes yourself.",
      "डिजिलॉकर खाता बनाने और छात्र की अपार आईडी लिंक करने में मदद लें। सत्यापन कोड खुद डालें।",
    ],
    search: ["apaar id link"],
  },
  'srv-disability-udid': {
    names: ["Disability Certificate & UDID Card","दिव्यांगता प्रमाण पत्र और यूडीआईडी कार्ड"],
    titles: ["Disability Certificate & UDID Card Application","दिव्यांगता प्रमाण पत्र और UDID कार्ड आवेदन"],
    summaries: [
      "Get help with the disability certificate and UDID card application. The medical authority decides eligibility.",
      "दिव्यांगता प्रमाण पत्र और यूडीआईडी कार्ड का आवेदन भरने में मदद लें। पात्रता का निर्णय चिकित्सा प्राधिकारी करते हैं।",
    ],
    search: ["divyang certificate","divyang","divyangta praman patra","viklang certificate","disability certificate","udid","udid card","दिव्यांग प्रमाण पत्र","विकलांगता प्रमाण पत्र","यूडीआईडी कार्ड"],
  },
  'srv-dl-address-change': {
    names: ["Driving licence address change","ड्राइविंग लाइसेंस पता बदलाव"],
    titles: ["Driving Licence Address Change (Sarathi)","ड्राइविंग लाइसेंस में पता बदलें"],
    summaries: [
      "Change the address on a driving licence with Sarathi form assistance. Check which proof of your new address is accepted.",
      "सारथी पर ड्राइविंग लाइसेंस का पता बदलने में मदद लें। नए पते के लिए कौन सा प्रमाण मान्य है, यह जाँचें।",
    ],
    search: ["dl me pata badalna"],
  },
  'srv-dl-duplicate': {
    names: ["Duplicate driving licence","डुप्लिकेट ड्राइविंग लाइसेंस"],
    titles: ["Duplicate Driving Licence Application","डुप्लीकेट ड्राइविंग लाइसेंस आवेदन"],
    summaries: [
      "Lost your driving licence? Check the RTO process for a duplicate DL and whether a loss report is required.",
      "ड्राइविंग लाइसेंस खो गया है? डुप्लीकेट लाइसेंस की प्रक्रिया समझें और जाँचें कि रिपोर्ट या घोषणा की ज़रूरत है या नहीं।",
    ],
    search: ["dl kho gaya"],
  },
  'srv-dl-renewal': {
    names: ["Driving licence renewal","ड्राइविंग लाइसेंस नवीनीकरण"],
    titles: ["Driving Licence Renewal Application","ड्राइविंग लाइसेंस रिन्यूअल आवेदन"],
    summaries: [
      "Check driving licence renewal requirements, including any medical form, and get help preparing your application.",
      "ड्राइविंग लाइसेंस के नवीनीकरण के लिए कागज़ और लागू मेडिकल फॉर्म की जानकारी लें। आवेदन तैयार कराएँ।",
    ],
    search: ["dl renewal online"],
  },
  'srv-document-ready-pack': {
    names: ["Document Ready Pack","फोटो, हस्ताक्षर और PDF तैयार करें"],
    titles: ["Photo, Signature & PDF for Online Forms","ऑनलाइन फॉर्म के लिए फोटो, हस्ताक्षर और PDF"],
    summaries: [
      "Prepare a photo, signature or PDF to match the file size, dimensions and format specified in your application notice.",
      "फॉर्म की सूचना के अनुसार फोटो, हस्ताक्षर या पीडीएफ का आकार और फाइल फॉर्मेट तैयार कराएँ।",
    ],
    search: ["form ke liye photo"],
  },
  'srv-e-shram': {
    names: ["e-Shram Card Registration & Update","ई-श्रम कार्ड पंजीकरण और अपडेट"],
    titles: ["e-Shram Card Registration & Update","ई-श्रम कार्ड पंजीकरण और सुधार"],
    summaries: [
      "Find the official e-Shram portal to register for a card or update your worker details for free.",
      "ई-श्रम कार्ड का निःशुल्क पंजीकरण करने या श्रमिक की जानकारी अपडेट करने के लिए आधिकारिक पोर्टल का रास्ता जानें।",
    ],
    search: ["e shram card update"],
  },
  'srv-epfo-pf': {
    names: ["EPFO / PF Withdrawal, KYC & UAN Activation","ईपीएफओ / पीएफ निकासी, केवाईसी और यूएएन सक्रिय करना"],
    titles: ["EPFO PF Withdrawal, KYC & UAN Activation","ईपीएफओ पीएफ निकासी, केवाईसी और UAN"],
    summaries: [
      "Get help filing a PF withdrawal claim, updating KYC or activating your UAN on the EPFO portal.",
      "ईपीएफओ पोर्टल पर पीएफ निकासी का दावा भरने, केवाईसी अपडेट करने या यूएएन चालू करने में सहायता लें।",
    ],
    search: ["pf ka paisa nikalna","pf withdrawal"],
  },
  'srv-fssai-new': {
    names: ["FSSAI application guidance","FSSAI आवेदन सहायता"],
    titles: ["New FSSAI Registration or Licence","नया FSSAI पंजीकरण या फूड लाइसेंस"],
    summaries: [
      "Check whether your food business needs basic registration, a state licence or a central licence before applying on FoSCoS.",
      "खाद्य कारोबार के लिए फॉस्कॉस पर आवेदन से पहले बेसिक पंजीकरण, राज्य या केंद्रीय लाइसेंस की ज़रूरत जाँचें।",
    ],
    search: ["food licence apply"],
  },
  'srv-fssai-renewal': {
    names: ["FSSAI renewal guidance","FSSAI नवीनीकरण सहायता"],
    titles: ["FSSAI Licence or Registration Renewal","FSSAI लाइसेंस या पंजीकरण का नवीनीकरण"],
    summaries: [
      "Prepare an FSSAI renewal application on FoSCoS and check which business documents need updating.",
      "फॉस्कॉस पर एफएसएसएआई लाइसेंस या पंजीकरण रिन्यू कराने के लिए कारोबार के ज़रूरी कागज़ जाँचें।",
    ],
    search: ["food licence renewal"],
  },
  'srv-google-business-profile': {
    names: ["Google Business Profile (Google Maps) Shop Setup","गूगल बिज़नेस प्रोफ़ाइल (गूगल मैप्स) पर दुकान जोड़ें"],
    titles: ["Google Maps Business Profile Setup","गूगल मैप्स पर दुकान का नाम जोड़ें"],
    summaries: [
      "Set up a Google Business Profile with shop photos and opening hours. Google handles verification separately.",
      "दुकान की फोटो और खुलने के समय के साथ गूगल बिज़नेस प्रोफ़ाइल बनवाएँ। सत्यापन गूगल करता है।",
    ],
    search: ["google map par dukan"],
  },
  'srv-govt-job-form': {
    names: ["Recruitment & Competitive Exam Online Form Assistance","सरकारी नौकरी और प्रतियोगी परीक्षा ऑनलाइन फॉर्म सहायता"],
    titles: ["Government Job & Exam Application Forms","सरकारी नौकरी और परीक्षा के ऑनलाइन फॉर्म"],
    summaries: [
      "Check eligibility, the deadline and documents in a recruitment or exam notice before filling out your online form.",
      "भर्ती या परीक्षा की आधिकारिक सूचना से योग्यता, अंतिम तारीख और कागज़ जाँचें। ऑनलाइन फॉर्म भरने में मदद लें।",
    ],
    search: ["sarkari naukri form"],
  },
  'srv-hindi-english-typing': {
    names: ["Official Application Letter & Bilingual Typing","आधिकारिक आवेदन पत्र और हिंदी/अंग्रेजी टाइपिंग"],
    titles: ["Hindi & English Application Letter Typing","हिंदी और अंग्रेज़ी में आवेदन पत्र टाइपिंग"],
    summaries: [
      "Get a bank, school or block office application typed in Hindi or English. Hindi typing includes Unicode and Kruti Dev.",
      "बैंक, स्कूल या प्रखंड के लिए हिंदी या अंग्रेज़ी में आवेदन टाइप कराएँ। हिंदी में यूनिकोड और कृतिदेव उपलब्ध हैं।",
    ],
    search: ["avedan patra typing"],
  },
  'srv-learner-licence': {
    names: ["Learner licence application","लर्नर लाइसेंस आवेदन"],
    titles: ["Learner Licence Application on Sarathi","सारथी पर लर्नर लाइसेंस आवेदन"],
    summaries: [
      "Prepare a learner licence application for your RTO. Check the age and address documents requested by Sarathi.",
      "लर्नर लाइसेंस के लिए सारथी पर राज्य और आरटीओ चुनें। उम्र और पते के लिए मान्य प्रमाण जाँचें।",
    ],
    search: ["learning licence apply"],
  },
  'srv-marriage-biodata': {
    names: ["Traditional & Modern Marriage Biodata","पारंपरिक और आधुनिक विवाह बायोडाटा"],
    titles: ["Marriage Biodata in Hindi or English","शादी का बायोडाटा हिंदी या अंग्रेज़ी में"],
    summaries: [
      "Create a marriage biodata with education and family details in Hindi or English. Choose a traditional or modern layout.",
      "शादी के लिए हिंदी या अंग्रेज़ी में बायोडाटा बनवाएँ। पढ़ाई और परिवार की जानकारी के साथ अपनी पसंद का डिज़ाइन चुनें।",
    ],
    search: ["shadi ka biodata","shaadi ka biodata"],
  },
  'srv-modern-resume': {
    names: ["Professional Job Resume / CV (ATS-Ready)","प्रोफेशनल जॉब रिज्यूमे / सीवी (ATS-रेडी)"],
    titles: ["Job Resume & CV Writing in Hindi or English","नौकरी के लिए रिज़्यूमे और सीवी बनवाएँ"],
    summaries: [
      "Get a Hindi or English resume tailored to your job application, with education, experience and skills in a clear format.",
      "नौकरी के हिसाब से हिंदी या अंग्रेज़ी में रिज़्यूमे बनवाएँ। पढ़ाई, अनुभव और कौशल की जानकारी साफ़ ढंग से लिखवाएँ।",
    ],
    search: ["naukri ke liye resume","resume banwana hai"],
  },
  'srv-nbpdcl-electricity': {
    names: ["NBPDCL Bihar Electricity Bill, New Connection & Name Change","एनबीपीडीसीएल बिहार बिजली बिल, नया कनेक्शन और नाम परिवर्तन"],
    titles: ["NBPDCL Bill, New Connection & Name Change","NBPDCL बिजली बिल, नया कनेक्शन और नाम सुधार"],
    summaries: [
      "Check a North Bihar electricity bill or get help applying for a new NBPDCL connection or consumer name change.",
      "उत्तर बिहार का बिजली बिल जाँचें या एनबीपीडीसीएल में नए कनेक्शन या उपभोक्ता का नाम बदलने के लिए आवेदन कराएँ।",
    ],
    search: ["bijli bill check"],
  },
  'srv-pan-correction-reprint': {
    names: ["PAN correction or reprint","पैन सुधार या रीप्रिंट"],
    titles: ["PAN Card Correction or Reprint","पैन कार्ड सुधार या रीप्रिंट"],
    summaries: [
      "Correct PAN details or request a reprint through an authorized provider. Check what proof you need for a change.",
      "पैन कार्ड की जानकारी सुधारने या दोबारा कार्ड मँगाने के लिए अधिकृत प्रदाता का विकल्प चुनें। ज़रूरी प्रमाण जाँचें।",
    ],
    search: ["pan card me sudhar","pan card reprint","pan card correction"],
  },
  'srv-pan-new-provider': {
    names: ["New PAN through authorized provider","नया पैन आवेदन"],
    titles: ["New PAN Card Application Help","नया पैन कार्ड ऑनलाइन आवेदन"],
    summaries: [
      "Applying for your first PAN? Check identity, address and birth date proof for the authorized provider’s application.",
      "पहली बार पैन कार्ड बनवा रहे हैं? अधिकृत प्रदाता के आवेदन के लिए पहचान, पता और जन्मतिथि के प्रमाण जाँचें।",
    ],
    search: ["naya pan card","new pan card"],
  },
  'srv-passport-appointment': {
    names: ["New Passport Application / Reissue & Appointment","नया पासपोर्ट, दोबारा जारी कराने का आवेदन और अपॉइंटमेंट"],
    titles: ["Passport Application, Reissue & Appointment","पासपोर्ट आवेदन, रीइश्यू और अपॉइंटमेंट"],
    summaries: [
      "Prepare a new passport or reissue form and get help booking an available appointment for your application.",
      "नए पासपोर्ट या दोबारा जारी करने का फॉर्म भरवाएँ। उपलब्ध समय के अनुसार अपॉइंटमेंट बुक करने में सहायता लें।",
    ],
    search: ["passport banwana hai"],
  },
  'srv-pdf-resize-merge': {
    names: ["PDF Merge, Compression & Photo/Signature Resize Pack","PDF मर्ज, साइज कम करना और फोटो/हस्ताक्षर रीसाइज पैक"],
    titles: ["PDF Merge, Compression & Photo Resize","PDF जोड़ें, साइज घटाएँ और फोटो रीसाइज करें"],
    summaries: [
      "Combine document photos into one PDF, reduce file size or resize a photo and signature to meet upload limits.",
      "कागज़ों की फोटो को एक पीडीएफ में जोड़ें, फाइल का साइज घटाएँ या अपलोड के लिए फोटो और हस्ताक्षर रीसाइज कराएँ।",
    ],
    search: ["pdf ka size kam karna"],
  },
  'srv-pm-kisan': {
    names: ["PM-KISAN New Registration, e-KYC & Status Check","पीएम-किसान नया पंजीकरण, ई-केवाईसी और स्थिति की जाँच"],
    titles: ["PM-KISAN Registration, e-KYC & Status","पीएम किसान पंजीकरण, ई-केवाईसी और स्टेटस"],
    summaries: [
      "Get help with PM-KISAN registration, e-KYC or a status check. Enter the OTP yourself on the official portal.",
      "पीएम किसान में नया पंजीकरण कराने, ई-केवाईसी करने या स्टेटस देखने में मदद लें। ओटीपी आधिकारिक पोर्टल पर खुद डालें।",
    ],
    search: ["pm kisan status"],
  },
  'srv-scholarship-admission': {
    names: ["Bihar Post-Matric Scholarship & College Admission Assistance","बिहार पोस्ट-मैट्रिक छात्रवृत्ति और कॉलेज नामांकन सहायता"],
    titles: ["Bihar Post-Matric Scholarship, NSP & OFSS Forms","बिहार पोस्ट मैट्रिक छात्रवृत्ति और OFSS प्रवेश"],
    summaries: [
      "Get help with Bihar post-matric scholarships, NSP applications, OFSS Class 11 admission or college forms.",
      "बिहार पोस्ट मैट्रिक छात्रवृत्ति, एनएसपी, ओएफएसएस से 11वीं में प्रवेश या कॉलेज के आवेदन में सहायता लें।",
    ],
    search: ["post matric scholarship bihar"],
  },
  'srv-scholarship-correction-status': {
    names: ["Scholarship correction or status","छात्रवृत्ति सुधार या स्थिति"],
    titles: ["Scholarship Status Check & Correction","छात्रवृत्ति का स्टेटस और फॉर्म सुधार"],
    summaries: [
      "Check an existing scholarship application or get help correcting a flagged detail. A status check needs no file upload.",
      "छात्रवृत्ति का स्टेटस बिना फाइल अपलोड किए जाँचें। पोर्टल पर बताई गई गलती सुधारने में मदद लें।",
    ],
    search: ["scholarship ka status","scholarship status"],
  },
  'srv-scholarship-fresh-renewal': {
    names: ["Scholarship fresh or renewal","नई छात्रवृत्ति या नवीनीकरण"],
    titles: ["Fresh Scholarship Application or Renewal","छात्रवृत्ति का नया आवेदन या नवीनीकरण"],
    summaries: [
      "Check scheme eligibility and the student deadline for a fresh scholarship application or renewal before filing.",
      "नई छात्रवृत्ति का फॉर्म भरने या नवीनीकरण से पहले योजना की पात्रता और छात्र के लिए अंतिम तारीख जाँचें।",
    ],
    search: ["scholarship renewal form"],
  },
  'srv-shop-design': {
    names: ["Visiting Card, Shop Flex Banner & Digital Rate Card Design","विज़िटिंग कार्ड, दुकान का फ़्लेक्स बैनर और डिजिटल रेट कार्ड डिज़ाइन"],
    titles: ["Visiting Card, Shop Banner & Rate Card Design","विज़िटिंग कार्ड, दुकान का बैनर और रेट कार्ड डिज़ाइन"],
    summaries: [
      "Get a visiting card, flex banner or digital price list designed with your shop name, logo and contact details.",
      "दुकान के नाम, लोगो और संपर्क विवरण के साथ विज़िटिंग कार्ड, फ्लेक्स बैनर या डिजिटल रेट लिस्ट डिज़ाइन कराएँ।",
    ],
    search: ["dukan ka banner"],
  },
  'srv-travel-ticket': {
    names: ["Train, Bus & Flight Ticket Booking Assistance","ट्रेन, बस और हवाई टिकट बुकिंग में सहायता"],
    titles: ["Train, Bus & Flight Ticket Booking Help","ट्रेन, बस और फ्लाइट टिकट बुकिंग सहायता"],
    summaries: [
      "Get help with train, bus or flight bookings. Confirm the fare and total cost for your route and travel date.",
      "ट्रेन, बस या हवाई यात्रा का टिकट बुक करने में मदद लें। रास्ते और तारीख के अनुसार किराया और कुल खर्च पहले जाँचें।",
    ],
    search: ["train ticket booking"],
  },
  'srv-udyam-msme': {
    names: ["Udyam (MSME) Registration","उद्यम (एमएसएमई) पंजीकरण"],
    titles: ["Udyam Registration for MSMEs","उद्यम पंजीकरण और MSME पोर्टल"],
    summaries: [
      "Find the official Udyam portal to register your micro, small or medium enterprise for free.",
      "सूक्ष्म, लघु या मध्यम उद्योग के लिए निःशुल्क उद्यम पंजीकरण का आधिकारिक पोर्टल और आवेदन का तरीका जानें।",
    ],
    search: ["udyam registration online","msme registration"],
  },
  'srv-vehicle-rc-address-change': {
    names: ["Vehicle RC address change","वाहन RC पता बदलाव"],
    titles: ["Vehicle RC Address Change on Vahan","वाहन की RC में पता बदलें"],
    summaries: [
      "Check the Vahan process for updating the address on your vehicle registration certificate and the proof required.",
      "वाहन के रजिस्ट्रेशन सर्टिफिकेट में पता बदलने के लिए वाहन पोर्टल की प्रक्रिया और नए पते के मान्य प्रमाण जाँचें।",
    ],
    search: ["rc me address change"],
  },
  'srv-vehicle-rc-duplicate': {
    names: ["Duplicate vehicle RC","डुप्लिकेट वाहन RC"],
    titles: ["Duplicate Vehicle RC Application","वाहन की डुप्लीकेट RC का आवेदन"],
    summaries: [
      "Lost a vehicle registration certificate? Check the RTO requirements for a duplicate RC and get help applying on Vahan.",
      "गाड़ी की आरसी खो गई है? डुप्लीकेट आरसी के लिए आरटीओ की शर्तें जाँचें और वाहन पोर्टल पर आवेदन में मदद लें।",
    ],
    search: ["rc kho gaya"],
  },
  'srv-voter-address-form8': {
    names: ["Shift voter address, Form 8","वोटर का पता बदलें"],
    titles: ["Voter ID Address Change (Form 8)","वोटर कार्ड में पता बदलें (फॉर्म 8)"],
    summaries: [
      "Moving home? Get help using ECI Form 8 to shift your voter registration and check proof of the new address.",
      "घर बदलने पर मतदाता सूची में पता बदलने के लिए निर्वाचन आयोग का फॉर्म 8 भरवाएँ। नए पते का प्रमाण जाँचें।",
    ],
    search: ["voter id address change","voter card address change"],
  },
  'srv-voter-correction-form8': {
    names: ["Correct voter details, Form 8","वोटर विवरण सुधारें"],
    titles: ["Voter ID Correction (Form 8)","वोटर कार्ड में सुधार (फॉर्म 8)"],
    summaries: [
      "Correct a name, photo or other voter entry with ECI Form 8. Check the evidence needed for your specific change.",
      "मतदाता सूची में नाम, फोटो या दूसरी गलती सुधारने के लिए फॉर्म 8 भरवाएँ। बदलाव के अनुसार ज़रूरी प्रमाण जाँचें।",
    ],
    search: ["voter card me naam sudhar"],
  },
  'srv-voter-registration-form6': {
    names: ["New voter registration, Form 6","नया वोटर पंजीकरण"],
    titles: ["New Voter Registration (Form 6)","नया वोटर पंजीकरण (फॉर्म 6)"],
    summaries: [
      "Get help registering as a first-time voter with ECI Form 6. Check the age, address and upload requirements.",
      "पहली बार मतदाता बनने के लिए निर्वाचन आयोग का फॉर्म 6 भरवाएँ। उम्र, पता और फाइल अपलोड की शर्तें जाँचें।",
    ],
    search: ["naya voter card"],
  },
};

// If an admin repurposes a listing, prefer the current catalogue over old snippets.
export function serviceIntent(id: string, name: string, language: 0 | 1) {
  const intent = Object.hasOwn(intents, id) ? intents[id] : undefined;
  if (!intent || intent.names[language] !== name) return;
  return { title: intent.titles[language], summary: intent.summaries[language] };
}

export const intentIds = Object.keys(intents);

export function searchPhrases(id: string) {
  if (!Object.hasOwn(intents, id)) return [];
  const { titles, search } = intents[id];
  return [...titles, ...search];
}
