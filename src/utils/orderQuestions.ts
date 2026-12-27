import type { ServiceCustomField } from '../types';

export function intakeFields(fields: ServiceCustomField[]) {
  return fields.map(field => /^(Family reference if available|Licence reference if available|Application or roll reference, if issued|OTR or prior application reference, if issued|Target portal or form if applicable|Registration or licence category if known)$/i.test(field.labelEn.trim())
    ? {...field,required:false} : field);
}

// Display copy only. Keep catalogue keys and the staff summary unchanged.
const questions = new Map<string, [string,string]>([
  ["Institution and course", ["Which school or college and course?","किस स्कूल या कॉलेज में कौन सा कोर्स?"]],
  ["Session and deadline", ["Which school year and last date to apply?","कौन सा सत्र है और आवेदन की आखिरी तारीख क्या है?"]],
  ["Application or roll reference, if issued", ["Application or roll number, if you have one","आवेदन या रोल नंबर मिला हो तो लिखें"]],
  ["Preferred choices", ["Which choices do you prefer, in order?","अपनी पसंद पहले से आखिरी तक लिखें"]],
  ["Portal or notification", ["Which website or notice is this for?","किस वेबसाइट या सूचना की बात है?"]],
  ["Application reference", ["What is your application number?","आपका आवेदन नंबर क्या है?"]],
  ["Field to correct and closing date", ["What needs changing and by what date?","क्या बदलना है और आखिरी तारीख क्या है?"]],
  ["District and block", ["Your district and block","आपका जिला और प्रखंड (ब्लॉक)"]],
  ["Declared community and purpose", ["Your caste and why you need the certificate","आपकी जाति क्या है और प्रमाण पत्र किस काम के लिए चाहिए?"]],
  ["Family reference if available", ["Family certificate details, if available","परिवार में किसी का जाति प्रमाण पत्र है तो उसका विवरण लिखें"]],
  ["District, block and purpose", ["District, block and reason for applying","जिला, ब्लॉक और आवेदन का कारण लिखें"]],
  ["State or central use", ["Is it for state or central government use?","राज्य सरकार के लिए चाहिए या केंद्र के लिए?"]],
  ["Applicant-declared income or assets summary", ["Briefly describe your income or property","अपनी आय या संपत्ति के बारे में थोड़ा बताएं"]],
  ["Household income sources and purpose", ["How does your family earn and why do you need the certificate?","परिवार की कमाई कहाँ से होती है और प्रमाण पत्र क्यों चाहिए?"]],
  ["District, circle and mauza", ["District, circle and village on the land record","जमीन के कागज़ पर लिखा जिला, अंचल और मौजा (गाँव)"]],
  ["Jamabandi or plot reference", ["Jamabandi or plot number on your land record","जमीन के कागज़ पर लिखा जमाबंदी या प्लॉट नंबर"]],
  ["Purpose or existing reference", ["Why are you applying? Include an earlier reference if available.","किस काम के लिए चाहिए? पुराना आवेदन नंबर हो तो लिखें।"]],
  ["Property reference", ["Which property is this for? Give its reference.","किस संपत्ति का काम है? उसका विवरण लिखें।"]],
  ["Transfer type and details", ["How was the property transferred? Give details.","संपत्ति कैसे मिली? जैसे खरीद या विरासत, थोड़ा बताएं।"]],
  ["Which entry and correction?", ["What is wrong and what should it say?","क्या गलत लिखा है और उसकी जगह क्या होना चाहिए?"]],
  ["District, block and declared category", ["District, block and your category","जिला, ब्लॉक और अपना वर्ग लिखें"]],
  ["Prior certificate available?", ["Do you have an earlier certificate?","पहले से प्रमाण पत्र है? हाँ या नहीं लिखें"]],
  ["District and ration-card reference", ["District and ration card reference","जिला और राशन कार्ड की जानकारी"]],
  ["Entry to correct", ["What needs to change?","क्या बदलना है?"]],
  ["Corrected details", ["What should it say instead?","उसकी जगह क्या लिखना है?"]],
  ["Add or remove member?", ["Do you want to add or remove a family member?","परिवार में किसी का नाम जोड़ना है या हटाना है?"]],
  ["Reason or event", ["Why is this change needed?","बदलाव किस वजह से करना है?"]],
  ["District and household size", ["District and number of people in your household","जिला और घर में कुल कितने लोग हैं?"]],
  ["Eligibility route", ["Why do you qualify for this service?","आप किस आधार पर आवेदन कर रहे हैं?"]],
  ["Household summary", ["Briefly describe your household","अपने परिवार के बारे में थोड़ा बताएं"]],
  ["District, block and ward or panchayat", ["District, block and ward or panchayat","जिला, ब्लॉक और वार्ड या पंचायत"]],
  ["Residential address and intended use", ["Where do you live and why do you need this certificate?","आप कहाँ रहते हैं और प्रमाण पत्र क्यों चाहिए?"]],
  ["Central department", ["Which central government department?","केंद्र सरकार का कौन सा विभाग?"]],
  ["Information sought and date range", ["What information do you need and for which dates?","क्या जानकारी चाहिए और कब से कब तक की?"]],
  ["Central department and prior reference", ["Central government department and earlier request number","केंद्र का विभाग और पुराने आवेदन का नंबर"]],
  ["Reply or non-response and appeal reasons", ["What reply did you get, if any? Why appeal?","जवाब मिला या नहीं? क्या जवाब आया और अपील क्यों करनी है?"]],
  ["Type of Online Form Assistance Needed", ["Which form do you need help with?","कौन सा फॉर्म भरना है?"]],
  ["Block / Circle (Anchal) & Panchayat / Ward", ["Your block or circle and panchayat or ward","अपना ब्लॉक या अंचल और पंचायत या वार्ड लिखें"]],
  ["Concerned department", ["Which department is this about?","किस विभाग से जुड़ा काम है?"]],
  ["Issue and desired resolution", ["What happened and what would you like done?","क्या परेशानी है और आप क्या समाधान चाहते हैं?"]],
  ["State and RTO", ["Your state and transport office (RTO)","आपका राज्य और परिवहन कार्यालय (RTO)"]],
  ["Licence reference and expiry", ["Licence reference and expiry date","लाइसेंस की जानकारी और उसकी आखिरी तारीख"]],
  ["New address", ["Your new address","आपका नया पता"]],
  ["Licence reference if available", ["Licence details, if available","लाइसेंस की जानकारी हो तो लिखें"]],
  ["Reason for duplicate", ["Why do you need another copy?","दूसरी कॉपी क्यों चाहिए?"]],
  ["Vehicle category", ["Which type of vehicle, e.g. bike or car?","कौन सी गाड़ी है? जैसे बाइक या कार"]],
  ["Target portal or form if applicable", ["Which website or form is this for, if any?","किस वेबसाइट या फॉर्म के लिए चाहिए, अगर लागू हो?"]],
  ["Required file type, size or dimensions", ["What file type, size or photo dimensions do you need?","किस तरह की फ़ाइल और कितना साइज चाहिए? जैसे PDF, 200 KB"]],
  ["Edits wanted", ["What should we change?","क्या बदलाव करना है?"]],
  ["Business type, premises and state", ["What business do you run, where and in which state?","क्या काम करते हैं, किस जगह और किस राज्य में?"]],
  ["Kind and scale of business", ["What do you sell or make and how large is the business?","क्या बेचते या बनाते हैं और काम कितना बड़ा है?"]],
  ["Registration or licence category if known", ["Which registration or licence do you need, if known?","पता हो तो बताएं कौन सा रजिस्ट्रेशन या लाइसेंस चाहिए"]],
  ["Existing licence or registration reference", ["Existing licence or registration details","पहले से मिले लाइसेंस या रजिस्ट्रेशन की जानकारी"]],
  ["State and business category", ["State and type of business","राज्य और कारोबार का प्रकार"]],
  ["Expiry and changes, if any", ["When does it expire? Any changes needed?","यह कब तक मान्य है? कोई बदलाव भी चाहिए?"]],
  ["Recruitment / Exam Name & Post", ["Which exam or job and which post?","कौन सी परीक्षा या भर्ती और कौन सा पद?"]],
  ["Applicant Category", ["Your category","आपका वर्ग"]],
  ["Notification URL or name", ["Link or name of the notice","सूचना का लिंक या नाम"]],
  ["Qualification and year", ["Highest class or degree passed and year","सबसे ऊँची कक्षा या डिग्री और पास करने का साल"]],
  ["Closing date", ["Last date to apply","आवेदन की आखिरी तारीख"]],
  ["Addressed To (Recipient Office / Officer)", ["Who should the letter go to? Name the office or officer.","पत्र किसे भेजना है? दफ्तर या अधिकारी का नाम लिखें।"]],
  ["Subject & Key Matter of Letter", ["What is the letter about? Include the main points.","पत्र किस बारे में है? ज़रूरी बातें लिखें।"]],
  ["Vehicle class", ["Which type of vehicle?","किस तरह की गाड़ी?"]],
  ["Age band and application route", ["Your age group and how you plan to apply","आपकी उम्र किस वर्ग में है और कैसे आवेदन करना है?"]],
  ["Biodata Language", ["Which language should we use for your biodata?","बायोडाटा किस भाषा में चाहिए?"]],
  ["Father / Mother Name & Family Occupation", ["Parents’ names and what your family does for work","माता-पिता का नाम और परिवार का काम"]],
  ["Target Job Role / Industry", ["Which job or field is your résumé for?","किस नौकरी या काम के लिए रिज्यूमे चाहिए?"]],
  ["Highest Qualification & Passing Year", ["Highest class or degree passed and year","कहाँ तक पढ़े हैं और किस साल पास हुए?"]],
  ["Document Language", ["Which language should we use?","किस भाषा में चाहिए?"]],
  ["Correction or reprint?", ["Do you need a correction or another copy?","सुधार चाहिए या नई कॉपी?"]],
  ["Does a PAN already exist?", ["Do you already have a PAN card?","क्या आपके पास पहले से पैन कार्ड है?"]],
  ["Correction requested", ["What needs correcting?","क्या सुधार करवाना है?"]],
  ["Applicant type and age band", ["Who is applying and what is their age group?","किसके लिए आवेदन है और उनकी उम्र किस वर्ग में है?"]],
  ["Preferred authorized provider", ["Which approved provider would you prefer?","किस अधिकृत एजेंसी से काम करवाना चाहते हैं?"]],
  ["Target File Size / Portal Requirement", ["What size or website limit do you need, e.g. under 100 KB?","फ़ाइल कितनी छोटी चाहिए? जैसे 100 KB से कम"]],
  ["Scholarship Portal or College / University Name", ["Scholarship website or college name","छात्रवृत्ति की वेबसाइट या कॉलेज का नाम"]],
  ["Course / Class & Academic Session", ["Class or course and school year","कक्षा या कोर्स और सत्र लिखें"]],
  ["Scheme and academic year", ["Which scholarship and which school year?","कौन सी छात्रवृत्ति और किस सत्र के लिए?"]],
  ["Pending step or correction", ["Where are you stuck or what needs changing?","कहाँ दिक्कत आ रही है या क्या बदलना है?"]],
  ["Application type (fresh or renewal)", ["First application or renewal?","पहली बार आवेदन है या पुराना फिर से चालू करना है?"]],
  ["OTR or prior application reference, if issued", ["One-time registration (OTR) or earlier application reference, if issued","पहले रजिस्ट्रेशन (OTR) या आवेदन का नंबर मिला हो तो लिखें"]],
  ["Institution, course and year", ["School or college, course and year","स्कूल या कॉलेज, कोर्स और साल"]],
  ["Registration number and state", ["Vehicle registration number and state","गाड़ी का नंबर और राज्य"]],
  ["RTO and ownership route", ["Transport office (RTO) and ownership details","परिवहन कार्यालय (RTO) और मालिक की जानकारी"]],
  ["RTO and owner route", ["Transport office (RTO) and ownership details","परिवहन कार्यालय (RTO) और मालिक की जानकारी"]],
  ["EPIC reference", ["Voter ID (EPIC) reference","वोटर कार्ड (EPIC) की जानकारी"]],
  ["Old constituency or address", ["Previous voting area or address","पुराना विधानसभा क्षेत्र या पता"]],
  ["New ordinary residence", ["Where do you live now?","अब आप कहाँ रहते हैं?"]],
  ["Correction type", ["What needs to change?","क्या सुधार करवाना है?"]],
  ["Current and corrected entry", ["What does it say now and what should it say?","अभी क्या लिखा है और सही क्या होना चाहिए?"]],
  ["Applicant name as per proof", ["Full name as written on the document","जिसका आवेदन है उसका पूरा नाम, जैसा कागज़ में है"]],
  ["Current ordinary residence", ["Where do you usually live?","आप आम तौर पर कहाँ रहते हैं?"]],
  ["Already enrolled?", ["Are you already on the voter list?","क्या वोटर लिस्ट में पहले से नाम है?"]],
]);

export function question(field: ServiceCustomField, en: boolean) {
  return questions.get(field.labelEn)?.[en ? 0 : 1] || (en ? field.labelEn : field.labelHi || field.labelEn);
}

export function questionHint(field: ServiceCustomField, en: boolean) {
  if (field.required && /if (available|issued|known|applicable)/i.test(field.labelEn))
    return en ? 'If this does not apply, write “Not applicable”.' : 'अगर यह लागू नहीं होता तो “लागू नहीं” लिखें।';
  if (field.labelEn === 'District and block')
    return en ? 'Example: Gopalganj, Kateya' : 'जैसे गोपालगंज, कटेया';
  if (field.labelEn === 'Declared community and purpose')
    return en ? 'Write your caste, then the reason, such as a scholarship or admission.' : 'पहले जाति लिखें, फिर कारण, जैसे छात्रवृत्ति या दाखिला।';
}
