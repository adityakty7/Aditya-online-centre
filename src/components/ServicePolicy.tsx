import React from 'react';
import {BUSINESS_INFO} from '../config/businessInfo';

export function ServicePolicy({en,orderId}:{en:boolean; orderId?:string}){
  return <aside className="service-policy">
    <strong>{en?'First reply in 30–60 minutes during working hours':'काम के समय में पहला जवाब 30–60 मिनट में'}</strong>
    <p>{en?'Mon–Sat, 8 am–8 pm IST. Completion time depends on documents and the portal.':'सोम–शनि, सुबह 8 से रात 8 बजे। काम पूरा होने का समय दस्तावेज़ और पोर्टल पर निर्भर है।'}</p>
    <p>{en?'Pay the centre fee against your order ID. Work starts after payment verification. Government or provider fees, if any, are separate.':'ऑर्डर आईडी मिलने पर केंद्र शुल्क जमा करें। भुगतान की पुष्टि के बाद काम शुरू होगा। सरकारी या अन्य प्रदाता का शुल्क अलग है।'}</p>
    <details><summary>{en?'5-hour outage refund policy':'5 घंटे पोर्टल बंद रहने पर रिफंड'}</summary>
      <p>{en?'If a required portal stays down for 5 continuous hours after payment verification and prevents submission, choose to wait or get the full centre fee back. Contact the centre with your order ID. Staff verify the outage and return the fee manually. Third-party payments follow the provider’s refund rules.':'भुगतान की पुष्टि के बाद ज़रूरी पोर्टल लगातार 5 घंटे बंद रहने से आवेदन जमा न हो पाए तो इंतज़ार करें या केंद्र का पूरा शुल्क वापस लें। ऑर्डर आईडी के साथ संपर्क करें। केंद्र जाँच करके खुद रिफंड करेगा। अन्य प्रदाता को दिए शुल्क पर उनके नियम लागू होंगे।'}</p>
      <a target="_blank" rel="noopener noreferrer" href={BUSINESS_INFO.whatsappUrl+'?text='+encodeURIComponent((en?'Please check my order for a portal outage refund. ':'कृपया पोर्टल बंद रहने की वजह से रिफंड की जाँच करें। ')+(orderId||''))}>{en?'Request a refund check on WhatsApp':'WhatsApp पर रिफंड की जाँच का अनुरोध करें'}</a>
    </details>
  </aside>;
}
