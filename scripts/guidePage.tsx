import { label as totalLabel } from '../api/_pricing.js';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BUSINESS_INFO as centre } from '../src/config/businessInfo';
import { type Guide, guides, guidePath } from '../src/data/guides';
import { routeUrl } from '../src/utils/routes';
import type { DigitalService, Language } from '../src/types';

type Pair = [string, string];
// Keep article-only text out of the interactive homepage bundle.
export const advice: Record<string, { intro: Pair; example: Pair }> = {
  'bihar-income-certificate': {
    intro: ['Applying for a Bihar income certificate through RTPS? Check the issuing level, income period and proof your school or department requires.',
      'बिहार आरटीपीएस से आय प्रमाणपत्र के लिए आवेदन करने से पहले जारी करने वाला स्तर, आय की अवधि और ज़रूरी प्रमाण जाँचें।'],
    example: ['For a scholarship, read the certificate date in the scheme notice. A valid older certificate can still fall outside that window. Check whether the applicant or a parent must be named before starting a fresh application.',
      'छात्रवृत्ति के लिए योजना की सूचना में प्रमाणपत्र जारी होने की तारीख की शर्त देखें। पुराना प्रमाणपत्र उस अवधि से बाहर हो सकता है। आवेदन से पहले जाँचें कि प्रमाणपत्र विद्यार्थी के नाम से चाहिए या अभिभावक के।'],
  },
  'aadhaar-mobile-update': {
    intro: ['Changing a mobile number linked to Aadhaar? Check UIDAI options, what to take to an authorised centre and how to track the update.',
      'आधार में मोबाइल नंबर बदलने के लिए यूआईडीएआई के विकल्प, अधिकृत केंद्र पर ले जाने वाली चीज़ें और अपडेट की स्थिति जाँचने का तरीका जानें।'],
    example: ['If you lost the old SIM, tell the operator you cannot receive its OTP. Ask which verification method is available before paying. We can help locate an authorised centre. Only UIDAI and its authorised channels can change the record.',
      'पुराना सिम खो गया है तो बताएं कि उस पर ओटीपी नहीं मिल सकता। भुगतान से पहले सत्यापन का तरीका पूछें। हम अधिकृत केंद्र खोजने में मदद कर सकते हैं। रिकॉर्ड में बदलाव यूआईडीएआई के अधिकृत माध्यम से ही होता है।'],
  },
  'scholarship-documents': {
    intro: ['Prepare a scholarship application with separate checks for fresh and renewal forms, bank details and institute verification.',
      'छात्रवृत्ति के नए आवेदन या नवीनीकरण से पहले बैंक विवरण, पढ़ाई के कागज़ और संस्थान सत्यापन की तैयारी करें।'],
    example: ['If you received a scholarship last year, check whether the same scheme requires a renewal. Keep your previous application ID. After submitting, check for a separate institute verification step and note its deadline.',
      'पिछले साल छात्रवृत्ति मिली थी तो उसी योजना में नवीनीकरण का नियम देखें। पुरानी आवेदन आईडी रखें। फॉर्म जमा करने के बाद संस्थान के सत्यापन की स्थिति और अंतिम तारीख भी देखें।'],
  },
  'pan-correction': {
    intro: ['Compare PAN correction and reprint requests. Check the spelling, supporting proof and delivery address before submitting.',
      'पैन कार्ड में सुधार और रीप्रिंट का अंतर समझें। आवेदन से पहले नाम की वर्तनी, प्रमाण और डिलीवरी का पता जाँचें।'],
    example: ['If the card is lost but your recorded details are correct, check the reprint option. If your recorded name is wrong, a reprint will repeat the error. Use correction for the existing PAN and keep the reference number.',
      'कार्ड खो गया है और रिकॉर्ड सही है तो रीप्रिंट विकल्प देखें। रिकॉर्ड में नाम गलत है तो रीप्रिंट से वही गलती फिर छपेगी। मौजूदा पैन में सुधार कराएँ और संदर्भ संख्या रखें।'],
  },
  'first-resume': {
    intro: ['Make a first job résumé with examples from coursework, projects or volunteering and a PDF employers can open on a phone.',
      'पहली नौकरी के लिए पढ़ाई, प्रोजेक्ट या स्वयंसेवा के उदाहरणों से रिज़्यूमे बनाएँ। भेजने से पहले फोन पर PDF जाँचें।'],
    example: ['For a data entry role, replace “Computer knowledge” with a specific task you actually completed, such as “Checked attendance entries in Excel and flagged duplicate roll numbers.” Leave out Aadhaar, PAN and bank details.',
      'डेटा एंट्री की नौकरी में “कंप्यूटर का ज्ञान” की जगह वह काम लिखें जो आपने किया हो। जैसे “Excel में हाज़िरी जाँची और दो बार दर्ज रोल नंबर पहचाने।” आधार, पैन और बैंक विवरण न लिखें।'],
  },
  'bihar-farmer-id': {
    intro: ['Identify the right Bihar farmer registration number and check PM-KISAN status before starting another registration.',
      'बिहार में फार्मर आईडी और कृषि डीबीटी पंजीकरण का अंतर जानें। नया आवेदन करने से पहले पीएम-किसान की स्थिति देखें।'],
    example: ['A request for the 13-digit Bihar agriculture registration number is different from a PM-KISAN status enquiry. Take the notice or a screenshot with personal numbers covered. For a registry request, check the land details with the current jamabandi.',
      'बिहार कृषि विभाग की 13 अंकों की पंजीकरण संख्या माँगी गई है तो पीएम-किसान की स्थिति दिखाना पर्याप्त नहीं होगा। सूचना या निजी नंबर छिपाकर उसका स्क्रीनशॉट लाएँ। फार्मर रजिस्ट्री के लिए ज़मीन का ब्यौरा मौजूदा जमाबंदी से मिलाएँ।'],
  },
  'bihar-bhu-lagan': {
    intro: ['Find the correct jamabandi, check Bihar land rent and keep payment evidence if the online receipt is delayed.',
      'बिहार में भू-लगान भरने से पहले सही जमाबंदी खोजें, बकाया देखें और ऑनलाइन रसीद में देरी होने पर भुगतान का प्रमाण रखें।'],
    example: ['Two raiyats may have the same name in a mauza. Compare the plot number and area as well. If the entry is wrong, record the discrepancy and check the correction process with the circle office before paying.',
      'एक मौज़े में दो रैयतों के नाम एक जैसे हो सकते हैं। खेसरा और रकबा भी मिलाएँ। प्रविष्टि गलत दिखे तो अंतर लिख लें और भुगतान से पहले अंचल कार्यालय से सुधार की प्रक्रिया पूछें।'],
  },
  'pf-withdrawal': {
    intro: ['Review UAN details, KYC and bank information before an EPFO claim. Learn what to check if a previous claim was rejected.',
      'ईपीएफओ में दावा भेजने से पहले यूएएन, केवाईसी और बैंक विवरण मिलाएँ। पुराना दावा खारिज हुआ है तो अगला कदम समझें।'],
    example: ['If the rejection mentions bank details, compare the account shown on the member portal with your active account. Check the correction status before submitting again. Never give an operator your UAN password or OTP.',
      'दावा बैंक विवरण के कारण खारिज हुआ है तो सदस्य पोर्टल पर दिखने वाले खाते को चालू खाते से मिलाएँ। दोबारा दावा भेजने से पहले सुधार की स्थिति देखें। यूएएन पासवर्ड या ओटीपी किसी को न बताएँ।'],
  },
  'disability-certificate-udid': {
    intro: ["Check whether you need a new UDID application or a status check. Prepare for medical assessment and keep your reference safe.","समझें कि नया यूडीआईडी आवेदन करना है या पुराने की स्थिति देखनी है। मेडिकल जाँच की तैयारी करें और पावती सुरक्षित रखें।"],
    example: ["Your application says an assessment is pending. Note the listed hospital, date and instructions. If a date is missing, contact the listed authority with your reference before making another application.","आवेदन में मेडिकल जाँच बाकी दिख रही है। अस्पताल का नाम, तारीख और निर्देश लिख लें। तारीख न दिखे तो दोबारा आवेदन करने से पहले पावती संख्या से संबंधित अस्पताल में पूछें।"],
  },
  'bihar-caste-certificate': {
    intro: ["Read the certificate name, issuing level and format in your admission or job notice before choosing a Bihar RTPS application.","प्रवेश या भर्ती की सूचना में प्रमाण पत्र का नाम, जारी करने का स्तर और फॉर्मेट पढ़कर बिहार आरटीपीएस की सेवा चुनें।"],
    example: ["A recruitment notice asks for an OBC-NCL certificate in a specified format. Compare its annexure with your document. A caste certificate alone may not satisfy the separate NCL requirement.","भर्ती की सूचना में तय प्रारूप का ओबीसी-एनसीएल प्रमाण पत्र माँगा गया है। सूचना का नमूना अपने कागज़ से मिलाएँ। केवल जाति प्रमाण पत्र से एनसीएल की अलग शर्त पूरी नहीं भी हो सकती है।"],
  },
  'bihar-residence-proof': {
    intro: ["Check which address to enter, how to choose supporting evidence and what to do when your address has changed.","निवास प्रमाण पत्र के लिए कौन सा पता भरें, पते का कागज़ कैसे चुनें और पता बदल गया हो तो क्या जाँचें, यह समझें।"],
    example: ["You moved within Gopalganj. Your old voter card shows the previous ward. Check whether the form asks for the new address and which current document it accepts before uploading the card.","आप गोपालगंज में दूसरे वार्ड में रहने लगे हैं। वोटर कार्ड पर पुराना वार्ड है। कार्ड लगाने से पहले देखें कि फॉर्म में नया पता चाहिए या नहीं और कौन सा मौजूदा कागज़ मान्य है।"],
  },
  'bihar-ration-card-family': {
    intro: ["Choose a new household application, a member change or a correction by checking the family members already listed on your Bihar ration card.","बिहार राशन कार्ड में दर्ज सदस्यों को देखकर तय करें कि नया आवेदन, सदस्य में बदलाव या नाम का सुधार चाहिए।"],
    example: ["A child is missing from the list. Check whether the department asks for a birth record or other evidence. Correcting a parent’s spelling will not add a separate entry for the child.","सूची में बच्चे का नाम नहीं है। देखें कि विभाग जन्म प्रमाण पत्र या कोई दूसरा कागज़ माँगता है या नहीं। माता-पिता के नाम की वर्तनी ठीक करने से बच्चे का अलग नाम नहीं जुड़ेगा।"],
  },
  'voter-form-6-or-8': {
    intro: ["Use your electoral roll entry to choose between first registration, shifting residence and correcting voter details.","मतदाता सूची में अपनी प्रविष्टि देखकर पहली बार पंजीकरण, पता बदलने और विवरण सुधारने में से सही विकल्प चुनें।"],
    example: ["You are registered at your old address and have moved to Kateya. Look for shifting of residence in Form 8. Check the new address proof and avoid a duplicate enrolment.","पुराने पते पर नाम दर्ज है और अब आप कटेया आ गए हैं। फॉर्म 8 में निवास स्थान बदलने का विकल्प देखें। नए पते का प्रमाण जाँचें और दोहरा पंजीकरण करने से बचें।"],
  },
  'online-form-photo-pdf': {
    intro: ["Fix a rejected upload by checking file type, pixel dimensions, size in KB and readability on your phone.","फोन से फाइल अपलोड न हो तो उसका फॉर्मेट, पिक्सेल, केबी में साइज और लिखाई की स्पष्टता जाँचें।"],
    example: ["Suppose the notice says JPEG, 20–50 KB and 200 × 230 pixels. A 42 KB photo at 600 × 800 pixels still fails the dimensions test. Crop to the right proportions, resize and check the KB again.","मान लें कि सूचना में JPEG, 20–50 KB और 200 × 230 पिक्सेल लिखा है। 42 KB की फोटो भी 600 × 800 पिक्सेल होने पर रुक सकती है। सही अनुपात में काटें, पिक्सेल बदलें और केबी फिर जाँचें।"],
  },
  'exam-application-checklist': {
    intro: ["Check the recruitment notice, payment status and final application copy before you leave an exam portal.","परीक्षा पोर्टल बंद करने से पहले भर्ती की सूचना, भुगतान की स्थिति और अंतिम आवेदन की कॉपी जाँचें।"],
    example: ["Your bank shows a debit but the portal still shows a draft. Save the transaction reference, check payment history and follow the exam authority’s support instructions before paying again.","बैंक से पैसे कटे पर पोर्टल पर ड्राफ्ट दिख रहा है। लेनदेन संख्या रखें, भुगतान का इतिहास देखें और दोबारा भुगतान से पहले परीक्षा प्राधिकरण के सहायता निर्देश पढ़ें।"],
  },
  'driving-licence-renewal-or-duplicate': {
    intro: ["Choose the Sarathi service for an expiring licence, a lost card or a new address. Check your state and RTO before paying.","लाइसेंस की अवधि खत्म होने, कार्ड खोने या पता बदलने पर सही सारथी सेवा चुनें। भुगतान से पहले राज्य और आरटीओ जाँचें।"],
    example: ["Your licence is still valid but the card is damaged. Check the duplicate option and what to do with the damaged card. A replacement alone does not extend the validity date.","लाइसेंस अभी वैध है लेकिन कार्ड टूट गया है। डुप्लीकेट का विकल्प और खराब कार्ड जमा करने के निर्देश देखें। केवल कार्ड बदलने से वैधता की तारीख आगे नहीं बढ़ती।"],
  },
};

const questions: Record<string, [Pair, Pair][]> = {
  'bihar-income-certificate': [
    [["Can I use last year’s income certificate?","क्या पिछले साल का आय प्रमाण पत्र चलेगा?"],
     ["Compare the issue date and income period with the current notice. If either falls outside the requested period, ask the receiving institution whether you need a fresh certificate.","जारी होने की तारीख और आय की अवधि मौजूदा सूचना से मिलाएँ। कोई शर्त पूरी न हो तो संस्था से पूछें कि नया प्रमाण पत्र चाहिए या नहीं।"]],
    [["What if my household has more than one income source?","परिवार की आय एक से अधिक जगह से हो तो क्या करें?"],
     ["List each source separately for the period the form asks about. Follow the declaration instructions and check which supporting records apply to each source.","फॉर्म में माँगी गई अवधि के लिए आय के हर स्रोत को अलग लिखें। घोषणा के निर्देश पढ़ें और हर स्रोत के लिए ज़रूरी प्रमाण जाँचें।"]],
  ],
  'aadhaar-mobile-update': [
    [["Can I send my OTP to the centre?","क्या मैं ओटीपी सेंटर को भेज दूँ?"],
     ["Keep the OTP private. Enter it yourself only in the official verification step. Stop if someone asks you to forward a message or share your screen.","ओटीपी अपने पास रखें। आधिकारिक सत्यापन में इसे खुद डालें। कोई मैसेज आगे भेजने या स्क्रीन दिखाने को कहे तो रुक जाएँ।"]],
    [["Does changing the number on an order update Aadhaar?","क्या ऑर्डर का नंबर बदलने से आधार भी अपडेट होगा?"],
     ["The contact number on a service order is for that order. Confirm an Aadhaar mobile update through UIDAI using the official acknowledgement.","ऑर्डर का फोन नंबर उसी काम में संपर्क के लिए है। आधार मोबाइल अपडेट की पुष्टि यूआईडीएआई की आधिकारिक पावती से करें।"]],
  ],
  'scholarship-documents': [
    [["Does submitted mean my scholarship is approved?","क्या फॉर्म जमा होने का मतलब छात्रवृत्ति मंज़ूर है?"],
     ["Look at the next verification stage and any message from the institute. Keep a copy of the application and check the scheme portal for the decision.","अगला सत्यापन चरण और संस्थान का संदेश देखें। आवेदन की कॉपी रखें और निर्णय के लिए योजना का पोर्टल जाँचें।"]],
    [["The portal asks for a correction. Should I register again?","पोर्टल पर सुधार माँगा है। क्या दोबारा पंजीकरण करूँ?"],
     ["Open the existing application and read the reason and deadline. Correct only the requested fields, resubmit if required and save the updated acknowledgement.","पुराना आवेदन खोलकर कारण और अंतिम तारीख पढ़ें। माँगे गए विवरण ठीक करें, ज़रूरत हो तो फिर जमा करें और नई पावती रखें।"]],
  ],
  'pan-correction': [
    [["Should I apply for a second PAN if the first card is lost?","पैन कार्ड खो गया है तो क्या दूसरा पैन बनवाऊँ?"],
     ["Use your existing PAN for a reprint when the details are correct. If you cannot find the number, use official assistance to recover it before proceeding.","विवरण सही है तो मौजूदा पैन का रीप्रिंट लें। नंबर याद न हो तो आगे बढ़ने से पहले आधिकारिक सहायता से उसका पता लगाएँ।"]],
    [["Which document should I use for a name correction?","नाम सुधार में कौन सा दस्तावेज़ लगाऊँ?"],
     ["Compare your corrected spelling with the provider’s accepted proof list. A spelling correction and a legal name change may require different evidence.","सही नाम की वर्तनी प्रदाता की मान्य प्रमाण सूची से मिलाएँ। वर्तनी सुधार और कानूनी नाम बदलाव में अलग कागज़ लग सकते हैं।"]],
  ],
  'first-resume': [
    [["What can I write if I have never had a paid job?","पहले नौकरी नहीं की है तो क्या लिखूँ?"],
     ["Include a real school project, volunteer role or practical assignment. State what you did, which tool you used and what you produced.","स्कूल का असली प्रोजेक्ट, स्वयंसेवा या अभ्यास का काम लिखें। आपने क्या किया, कौन सा टूल इस्तेमाल किया और क्या बनाया, यह बताएँ।"]],
    [["How can I check my resume on a phone?","फोन पर रिज़्यूमे कैसे जाँचूँ?"],
     ["Open the exported file, select a line of text and check that the phone number and email fit on screen. Send the format the employer requests.","सेव की हुई फाइल खोलें, एक लाइन चुनकर देखें और फोन नंबर व ईमेल पूरा पढ़ें। नौकरी देने वाले ने जो फॉर्मेट माँगा है, वही भेजें।"]],
  ],
  'bihar-farmer-id': [
    [["Which number do I need to check an instalment?","किस्त देखने के लिए कौन सा नंबर चाहिए?"],
     ["Open the beneficiary status option on PM-KISAN and read the identifier it asks for. Use its recovery option if you do not know the registration number.","पीएम-किसान में लाभार्थी की स्थिति खोलकर माँगा गया नंबर देखें। पंजीकरण संख्या याद न हो तो वहाँ उपलब्ध खोज विकल्प इस्तेमाल करें।"]],
    [["What if the land record shows a different spelling?","जमीन के रिकॉर्ड में नाम अलग लिखा है तो क्या करें?"],
     ["Compare the owner, khata and plot with your current jamabandi. Ask the relevant office which record needs correction before submitting a second registration.","मौजूदा जमाबंदी से रैयत, खाता और खेसरा मिलाएँ। दोबारा पंजीकरण से पहले संबंधित कार्यालय से पूछें कि कौन सा रिकॉर्ड ठीक करना है।"]],
  ],
  'bihar-bhu-lagan': [
    [["The bank debited my account but no receipt appeared. Should I pay again?","पैसे कट गए लेकिन रसीद नहीं मिली। फिर भुगतान करूँ?"],
     ["First check payment history and the pending transaction status. Keep the bank reference and date for support while the earlier payment is checked.","पहले भुगतान का इतिहास और लंबित लेनदेन की स्थिति देखें। पुराने भुगतान की जाँच के लिए बैंक संदर्भ संख्या और तारीख रखें।"]],
    [["Which details should I compare on the receipt?","रसीद पर क्या मिलाना चाहिए?"],
     ["Check the district, circle, mauza, jamabandi number, payer details, period and amount. Save the downloaded receipt separately from the bank confirmation.","जिला, अंचल, मौज़ा, जमाबंदी संख्या, भुगतानकर्ता, अवधि और रकम मिलाएँ। डाउनलोड की गई रसीद बैंक की पुष्टि से अलग रखें।"]],
  ],
  'pf-withdrawal': [
    [["I changed jobs. Which account should I check?","नौकरी बदल गई है। कौन सा खाता देखूँ?"],
     ["Review the member IDs and service history linked to your UAN. Check the transfer status before selecting a claim for a previous job.","यूएएन से जुड़ी सदस्य आईडी और नौकरी का इतिहास देखें। पुरानी नौकरी का दावा चुनने से पहले ट्रांसफर की स्थिति जाँचें।"]],
    [["How do I follow up on a rejected claim?","खारिज हुए दावे में आगे क्या करूँ?"],
     ["Save the claim ID and rejection reason. Check the specific record mentioned and confirm that the correction is reflected before trying again.","दावा संख्या और खारिज होने का कारण रखें। जिस रिकॉर्ड का ज़िक्र है, उसे जाँचें। दोबारा आवेदन से पहले देखें कि सुधार दर्ज हो गया है।"]],
  ],
  'disability-certificate-udid': [
    [["Can the centre decide my disability percentage?","क्या सेंटर दिव्यांगता का प्रतिशत तय कर सकता है?"],
     ["Only the designated medical authority can assess and certify a disability. The centre can help fill out the form and explain the next step.","दिव्यांगता का आकलन और प्रमाणन अधिकृत चिकित्सा प्राधिकारी करते हैं। सेंटर फॉर्म भरने और अगला कदम समझने में मदद कर सकता है।"]],
    [["I already have a certificate. Should I start over?","मेरे पास प्रमाण पत्र है। क्या फिर से शुरू करूँ?"],
     ["Check whether a UDID record already exists. Use the portal option that matches your existing certificate or ask the issuing authority if the record is missing.","पहले यूडीआईडी रिकॉर्ड खोजें। पुराने प्रमाण पत्र के अनुसार पोर्टल का विकल्प चुनें। रिकॉर्ड न मिले तो प्रमाण पत्र जारी करने वाले कार्यालय से पूछें।"]],
  ],
  'bihar-caste-certificate': [
    [["Will a family member’s certificate be accepted?","क्या परिवार के सदस्य का प्रमाण पत्र चलेगा?"],
     ["Check whether the selected form accepts a relative’s record as supporting evidence and asks for proof of the relationship. Use the applicant’s own details in the applicant fields.","देखें कि फॉर्म में रिश्तेदार का प्रमाण सहायक दस्तावेज़ के रूप में मान्य है या नहीं और रिश्ते का प्रमाण चाहिए या नहीं। आवेदक के खाने में आवेदक की ही जानकारी भरें।"]],
    [["What if the community name is spelled differently?","जाति के नाम की वर्तनी अलग हो तो क्या करें?"],
     ["Compare the entry with your records and the official list for that application. Ask the issuing office to clarify a mismatch before selecting a similar-looking entry.","रिकॉर्ड और उस आवेदन की आधिकारिक सूची से नाम मिलाएँ। मिलता-जुलता विकल्प चुनने से पहले जारी करने वाले कार्यालय से अंतर स्पष्ट कराएँ।"]],
  ],
  'bihar-residence-proof': [
    [["What counts as address proof?","पते के प्रमाण में कौन सा कागज़ दे सकते हैं?"],
     ["Examples to look for in the form’s list include an Aadhaar card, voter ID or utility bill. Use a document only if it is listed and meets the name, address and date conditions.","फॉर्म की सूची में आधार कार्ड, वोटर कार्ड या बिजली बिल जैसे विकल्प देखें। वही कागज़ दें जो सूची में हो और नाम, पता व तारीख की शर्त पूरी करता हो।"]],
    [["Can I use a bill in a parent’s name?","क्या माता या पिता के नाम का बिल दे सकता हूँ?"],
     ["Check whether the form allows a parent’s document and what proof of relationship it asks for. If the list is unclear, ask the issuing office before uploading.","फॉर्म में देखें कि माता-पिता का कागज़ मान्य है या नहीं और रिश्ते का क्या प्रमाण चाहिए। सूची साफ़ न हो तो अपलोड से पहले कार्यालय से पूछें।"]],
  ],
  'bihar-ration-card-family': [
    [["What if the member is on another ration card?","दूसरे राशन कार्ड पर नाम हो तो क्या करें?"],
     ["Check the existing household entry and ask the department about removal or transfer before requesting an addition. Keep any reference from the previous household.","पुराने परिवार की प्रविष्टि जाँचें। नाम जोड़ने से पहले विभाग से हटाने या स्थानांतरण की प्रक्रिया समझें। पुराने आवेदन की पावती रखें।"]],
    [["Does a centre receipt confirm the change?","क्या सेंटर की रसीद से बदलाव पक्का हो जाता है?"],
     ["A centre receipt records the service order. Use the department’s acknowledgement to check the decision and verify the resulting household record.","सेंटर की रसीद सेवा के ऑर्डर का रिकॉर्ड है। विभाग की पावती से निर्णय देखें और अपडेट होने पर परिवार की सूची मिलाएँ।"]],
  ],
  'voter-form-6-or-8': [
    [["I lost my voter card. Do I need Form 6?","वोटर कार्ड खो गया है। क्या फॉर्म 6 भरना होगा?"],
     ["Search for the existing entry first. If it is active, check the replacement EPIC option under Form 8.","पहले मतदाता सूची में नाम खोजें। नाम दर्ज है तो फॉर्म 8 में नया ईपिक कार्ड पाने का विकल्प देखें।"]],
    [["What if I cannot find my name?","नाम न मिले तो क्या करें?"],
     ["Check spellings and the previous constituency. Ask your local election office or booth level officer to confirm the record before choosing a form.","नाम की वर्तनी और पुराना निर्वाचन क्षेत्र जाँचें। फॉर्म चुनने से पहले स्थानीय निर्वाचन कार्यालय या बीएलओ से रिकॉर्ड की पुष्टि करें।"]],
  ],
  'online-form-photo-pdf': [
    [["Can I rename a JPG file to PDF?","क्या JPG का नाम बदलकर PDF कर सकता हूँ?"],
     ["Changing the extension leaves the contents unchanged. Use a PDF export option, open the result and check the page order.","नाम बदलने से फाइल का फॉर्मेट नहीं बदलता। PDF में सेव करने का विकल्प चुनें, फिर फाइल खोलकर पन्नों का क्रम जाँचें।"]],
    [["The PDF is small enough but the text looks blurred. What now?","PDF का साइज सही है पर लिखाई धुंधली है। अब क्या करें?"],
     ["Go back to the original. Retake unclear pages in even light, hold the phone parallel to the paper and use less compression. Avoid public converters for private records.","असली फाइल से फिर शुरू करें। बराबर रोशनी में फोन कागज़ के समानांतर रखकर धुंधले पन्नों की फोटो लें और कम कंप्रेस करें। निजी कागज़ सार्वजनिक कन्वर्टर पर न डालें।"]],
  ],
  'exam-application-checklist': [
    [["Can I change the exam city after submission?","क्या जमा करने के बाद परीक्षा शहर बदल सकता हूँ?"],
     ["Read the correction notice for the editable fields and dates. A correction window may allow only some changes.","सुधार की सूचना में तारीख और बदले जा सकने वाले विवरण देखें। सुधार का समय मिलने पर भी कुछ ही बदलाव संभव हो सकते हैं।"]],
    [["Is a payment screenshot enough?","क्या भुगतान का स्क्रीनशॉट काफी है?"],
     ["Look for the portal’s final confirmation and submitted application number. A bank screenshot shows a transaction and can help resolve a payment dispute.","पोर्टल की अंतिम पुष्टि और जमा आवेदन संख्या देखें। बैंक स्क्रीनशॉट लेनदेन का रिकॉर्ड है और भुगतान की शिकायत में काम आ सकता है।"]],
  ],
  'driving-licence-renewal-or-duplicate': [
    [["Do I always need a medical certificate?","क्या हर बार मेडिकल प्रमाण पत्र चाहिए?"],
     ["Check the current requirements for your age, licence class and selected service on Sarathi. Use the prescribed form when requested.","सारथी पर उम्र, लाइसेंस वर्ग और चुनी सेवा के नियम देखें। माँगे जाने पर निर्धारित मेडिकल फॉर्म इस्तेमाल करें।"]],
    [["I have never held a licence. Which route should I check?","पहले कभी लाइसेंस नहीं बना। कहाँ से शुरू करूँ?"],
     ["Look at the learner licence instructions for your state and vehicle class. Keep the age and address evidence listed for that application ready.","अपने राज्य और वाहन वर्ग के लिए लर्नर लाइसेंस के निर्देश देखें। उस आवेदन में माँगे गए उम्र और पते के कागज़ तैयार रखें।"]],
  ],
};

const nextReads: Record<string, string[]> = {
  'bihar-income-certificate': ['bihar-caste-certificate', 'bihar-residence-proof', 'scholarship-documents'],
  'aadhaar-mobile-update': ['pan-correction', 'pf-withdrawal', 'bihar-farmer-id'],
  'scholarship-documents': ['bihar-income-certificate', 'bihar-caste-certificate', 'online-form-photo-pdf'],
  'pan-correction': ['aadhaar-mobile-update', 'online-form-photo-pdf', 'exam-application-checklist'],
  'first-resume': ['exam-application-checklist', 'online-form-photo-pdf', 'pf-withdrawal'],
  'bihar-farmer-id': ['bihar-bhu-lagan', 'aadhaar-mobile-update', 'bihar-income-certificate'],
  'bihar-bhu-lagan': ['bihar-farmer-id', 'bihar-residence-proof', 'online-form-photo-pdf'],
  'pf-withdrawal': ['aadhaar-mobile-update', 'pan-correction', 'first-resume'],
  'disability-certificate-udid': ['bihar-residence-proof', 'online-form-photo-pdf', 'scholarship-documents'],
  'bihar-caste-certificate': ['bihar-income-certificate', 'bihar-residence-proof', 'exam-application-checklist'],
  'bihar-residence-proof': ['bihar-ration-card-family', 'voter-form-6-or-8', 'bihar-caste-certificate'],
  'bihar-ration-card-family': ['bihar-residence-proof', 'bihar-income-certificate', 'online-form-photo-pdf'],
  'voter-form-6-or-8': ['bihar-residence-proof', 'online-form-photo-pdf', 'driving-licence-renewal-or-duplicate'],
  'online-form-photo-pdf': ['exam-application-checklist', 'scholarship-documents', 'first-resume'],
  'exam-application-checklist': ['first-resume', 'online-form-photo-pdf', 'bihar-caste-certificate'],
  'driving-licence-renewal-or-duplicate': ['bihar-residence-proof', 'online-form-photo-pdf', 'voter-form-6-or-8'],
};

export function renderGuide(g: Guide, lang: Language, services: DigitalService[]) {
  const en = lang === 'en', i = en ? 0 : 1;
  const home = en ? '/' : '/hi';
  const related = g.services.flatMap(id => services.filter(s => s.id === id && s.isActive));
  const content = advice[g.slug];
  const more = (nextReads[g.slug] || []).flatMap(slug => guides.filter(other => other.slug === slug && other !== g));
  return renderToStaticMarkup(<>
    <header><nav aria-label={en ? 'Navigation' : 'नेविगेशन'}>
      <a className="brand" href={home}><img src="/centre.webp" width="34" height="34" alt=""/>{en ? centre.businessName : centre.businessNameHi}</a>
      <a href={guidePath(g,!en)} lang={en ? 'hi' : 'en'}>{en ? 'हिन्दी' : 'English'}</a>
    </nav></header>
    <main>
      <article>
        <nav className="kicker" aria-label={en ? 'Breadcrumb' : 'आप यहाँ हैं'}>
          <a href={home}>{en ? 'Home' : 'होम'}</a><span aria-hidden="true">/</span>
          <span aria-current="page">{en ? 'Practical guide' : 'आसान गाइड'}</span>
        </nav>
        <h1>{g.title[i]}</h1>
        <p className="intro">{content.intro[i]}</p>
        {related.length > 0 && g.slug !== 'aadhaar-mobile-update' &&
          <p><a className="jump" href="#service-help">{en ? 'See services and fees for this guide' : 'इस गाइड से जुड़ी सेवाएँ और शुल्क देखें'} ↓</a></p>}
        <img className="cover" width="720" height="480" decoding="async" fetchPriority="high"
          srcSet={`/assets/tiles/${g.image}-cover-360.webp 360w, /assets/services/${g.image}-cover.webp 720w`}
          sizes="(max-width: 36rem) calc(100vw - 2.5rem), (max-width: 50rem) 36vw, 17.1rem" src={'/assets/services/'+g.image+'-cover.webp'} alt=""/>
        <h2>{en ? 'Steps to follow' : 'इन चरणों का पालन करें'}</h2>
        <ol>{g.steps.map(step => <li key={step[0]}>{step[i]}</li>)}</ol>
        <aside><h2>{en ? 'A practical example' : 'एक उदाहरण'}</h2><p>{content.example[i]}</p></aside>
        <section aria-labelledby="questions">
          <h2 id="questions">{en ? 'Common questions' : 'अक्सर पूछे जाने वाले सवाल'}</h2>
          {questions[g.slug].map(([question, answer]) =>
            <details key={question[0]}>
              <summary>{question[i]}</summary>
              <p>{answer[i]}</p>
            </details>
          )}
        </section>
        {g.url && <p className="source">
          {en ? 'Check the current instructions on ' : 'ताज़ा निर्देश यहाँ देखें · '}
          <a href={g.url} rel="noreferrer">{new URL(g.url).hostname} ↗</a>
        </p>}
      </article>
      <section id="service-help" tabIndex={-1}>
        <h2>{en ? 'Help in Kateya, Gopalganj' : 'कटेया, गोपालगंज में सहायता'}</h2>
        <p>{en ? centre.addressEn : centre.addressHi}<br/>{en ? centre.workingDaysEn : centre.workingDaysHi}</p>
        <p>{en ? 'Confirm the total for your application before paying.' : 'भुगतान से पहले अपने आवेदन का कुल शुल्क तय करें।'}</p>
        {g.url && <p>{en ? 'Aditya Online Centre is an independent service provider. The relevant authority decides your application.' : 'आदित्य ऑनलाइन सेंटर एक निजी सहायता केंद्र है। आवेदन पर फैसला संबंधित प्राधिकारी करते हैं।'}</p>}
        {g.slug === 'aadhaar-mobile-update' && <p>{en
          ? 'For a mobile number change, use UIDAI. The service below covers address and PAN assistance only.'
          : 'मोबाइल नंबर बदलने के लिए यूआईडीएआई का विकल्प चुनें। नीचे दी गई सेवा केवल पते और पैन की सहायता के लिए है।'}</p>}
        {related.map(s => <p key={s.id}><a className="guide-service" href={routeUrl('service-detail',s.id,'all',lang)}>
          <span>{en ? s.titleEn : s.titleHi}</span><strong>{totalLabel(s,en)} →</strong>
        </a></p>)}
        <a className="cta" href={routeUrl('contact','','all',lang)}>{en ? 'Contact the centre' : 'सेंटर से संपर्क करें'} →</a>
      </section>
      <section><h2>{en ? 'More guides' : 'अन्य गाइड'}</h2>
        <ul>{more
          .map(other => <li key={other.slug}><a href={guidePath(other,en)}>{other.title[i]}</a></li>)}</ul>
      </section>
    </main>
    <footer><nav><a href={routeUrl('services','','all',lang)}>{en?'Services':'सेवाएँ'}</a>
      <a href={home+'#work-samples'}>{en?'Work samples':'काम के नमूने'}</a>
      <a href={home+'#free-tools'}>{en?'Free tools':'मुफ़्त टूल'}</a>
    </nav></footer>
  </>);
}

export const guideStyle = `
*{box-sizing:border-box}
body{margin:0;background:#fff9ed;color:#15233a;font:1.075rem/1.65 system-ui,sans-serif;overflow-wrap:anywhere}
main,nav{max-width:50rem;margin:auto;padding:1.25rem}
nav,.brand{display:flex;align-items:center;gap:.65rem}
nav{justify-content:space-between;flex-wrap:wrap}
header,footer,.cta{background:#142036;color:#fff6e4}
a{color:#9b3910;text-underline-offset:.2em}
nav a{color:inherit}
.brand,.cta{font-weight:750;text-decoration:none}
.brand img{border-radius:.5rem}
h1,h2{line-height:1.25;text-wrap:balance}
h1{font-size:clamp(2rem,5vw,3rem);margin:.45em 0}
h2{font-size:1.45rem}
.intro{font-size:1.15em}
.kicker,li::marker{color:#953908;font-weight:700}
.kicker{padding:0;justify-content:flex-start;gap:.65rem}
.kicker a,.jump{display:inline-flex;align-items:center;min-height:44px}
.guide-service{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5rem;padding:.8rem 1rem;border-radius:.8rem;border:1px solid #b78b64;background:#fff}
.guide-service strong{color:#15233a}
.cover{float:right;width:36%;height:auto;margin:0 0 1rem 1.5rem;border-radius:1rem}
li{margin-bottom:.8rem}
ul,ol{padding-left:1.5rem}
a:focus-visible,summary:focus-visible{outline:3px solid currentColor;outline-offset:4px}
details{border-bottom:1px solid #dfccb2}
summary{min-height:3rem;padding:.85rem 0;font-weight:700;cursor:pointer}
summary::marker{color:#963319}
details p{margin:0 0 1rem}
.source{padding:.9rem;background:#f0ede4;border-radius:.65rem}
aside{clear:both;background:#ffe9ce;padding:1rem 1.4rem;border-left:.3rem solid #f66920}
aside h2,aside p{margin:.35rem 0}
section{border-top:1px solid #dfccb2;margin-top:2rem;padding-top:.5rem}
.cta{display:inline-block;border-radius:2rem;padding:.75rem 1.15rem}
@media(max-width:36rem){.cover{float:none;margin:0;width:100%}nav{font-size:.92rem}}
`;
