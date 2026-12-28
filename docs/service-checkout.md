# Website orders

The 62 listings comprise 38 fixed fees, 19 individual quotes, 3 option-based requests and 2 free guidance requests. Studio enquiries are separate. Online orders ask the centre for assistance. They do not file applications with an authority.

For Fee review, open the order and check the selected option in the answers. The stored catalogue amount is provisional. Set the final total and choose Awaiting Payment together. Until then the website hides UPI and invoices. Free guidance for Udyam and e-Shram should remain free. The customer performs registration directly.

The release in scripts/publish-services.mjs creates missing entries only, after the production build checks. The marker catalogueReleases/online62-v1 records newly created IDs. No change to existing prices, rules, orders or permissions. Reverting code does not remove database records. To retire a service, disable it in the admin panel and review pending orders first.

## Preparation notes

src/data/preparation.ts lists what to have ready. Upload requirements are separate, in the service catalogue. For UDID check the [2024 amendment, rule 17 and Form IV](https://cdnbbsr.s3waas.gov.in/s3e58aea67b01fa747687f038dfde066f6/uploads/2024/10/20241023621746570.pdf) and [DEPwD](https://depwd.gov.in/unique-disability-id-udid/). An earlier medical report is not a mandatory centre upload.

References reviewed for preparation include [Form 6](https://voters.eci.gov.in/guidelines/Form-6_en.pdf), [Form 8](https://voters.eci.gov.in/guidelines/Form-8_en.pdf), [Bihar Agriculture](https://dbtagriculture.bihar.gov.in/), [Bihar Bhumi](https://biharbhumi.bihar.gov.in/Biharbhumi/), [APAAR](https://apaar.education.gov.in/faqs), [central RTI](https://rtionline.gov.in/faq.php), [e-Shram](https://eshram.gov.in/faqs), [EPFO](https://www.epfindia.gov.in/site_en/FAQ.php) and [PAN](https://tinpan.proteantech.in/services/pan/documents-required.html).

These are preparation hints. In particular ServicePlus, ration, PM-KISAN, Passport Seva, Parivahan, UIDAI and Udyam pages were not fully available during review. Recheck the specific form and jurisdiction before requesting additional files. Never collect portal credentials or OTPs.
