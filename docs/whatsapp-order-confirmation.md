# Aditya Online Centre — WhatsApp order confirmation

For Aditya or Jarvis in the owner's signed-in Meta Business account.

1. Open WhatsApp Manager for the Saathi business number ending in 6216. Go to Message templates. Check whether a matching approved utility template already exists. Do not change the webhook, phone, access token or Firebase settings.
2. For a new template choose Utility, Hindi (hi), name `aoc_order_received_hi`, positional variable format. No header, media, marketing, buttons or footer. Use one body variable. Sample value only: AOC-20261228-X1Y2.
3. Paste this body and submit for review.

> आदित्य ऑनलाइन सेंटर को आपका ऑर्डर मिल गया है।
>
> ऑर्डर आईडी: {{1}}
>
> यह भुगतान की रसीद नहीं है। ऑर्डर की स्थिति यहाँ देखें:
> https://adityaonlinecentre.dpdns.org/?view=track-order

4. Wait for Approved status. Report the approved name, language code and category. Do not activate a marketing template. Meta may charge for templates outside the support window. Confirm pricing with the owner before activation.
5. After approval and cost authorization, on Vercel project aditya-online-centre (the bot project only), add production-only WHATSAPP_ORDER_TEMPLATE=aoc_order_received_hi and WHATSAPP_ORDER_LANGUAGE=hi. Redeploy that project's current production commit. Do not share secrets or change the website project's variables.
6. Test with an owner-controlled number and explicit consent. Verify a single WhatsApp message arrives, verify a second order without consent sends nothing, then report results without phone numbers or customer data. Do not contact real customers for testing.

The website requests one message after successful order creation. The server checks signed-in ownership, order age, phone and duplicate attempts. Active conversations use a standard reply with a safety margin before 24 hours. Without a template, customers can send the prefilled WhatsApp request themselves. A provider acknowledgment does not prove handset delivery.
