export interface SocialLinkItem {
  key: 'facebook' | 'instagram' | 'twitter' | 'youtube' | 'telegram' | 'linkedin';
  labelEn: string;
  labelHi: string;
  url: string;
}

export const BRAND_IDENTITY = {
  brandName: 'ADITYA ONLINE CENTRE',
  displayNameEn: 'Aditya Online Centre',
  displayNameHi: 'आदित्य ऑनलाइन सेंटर',
  taglineEn: 'Your Digital World, Simplified.',
  taglineHi: 'आपकी डिजिटल दुनिया, अब और सरल।',
  logoUrl: '/centre.webp',
  faviconSvgUrl: '/favicon.svg',
  colors: {
    charcoalBlack: '#101014',
    neonEmberOrange: '#FF5C35',
    amberGold: '#FFB547',
    metallicSilver: '#D4D8E2',
    warmCream: '#F7F3EA',
  },
} as const;

export interface BusinessInfoConfig {
  businessName: string;
  businessNameUpper: string;
  businessNameHi: string;
  taglineEn: string;
  taglineHi: string;
  logoUrl: string;
  faviconSvgUrl: string;
  serviceAreaEn: string;
  serviceAreaHi: string;
  phone: string; // Empty string if not provided yet
  whatsappNumber: string;
  whatsappDisplay: string;
  whatsappUrl: string;
  email: string;
  mailtoUrl: string;
  addressEn: string;
  addressHi: string;
  workingDaysEn: string;
  workingDaysHi: string;
  workingHoursEn: string;
  workingHoursHi: string;
  googleMapsUrl: string;
  socialLinks: SocialLinkItem[];
  ownerNameEn: string;
  ownerNameHi: string;
  ownerPhotoUrl: string; // Empty string until the owner provides a real photo
}

export const BUSINESS_INFO: BusinessInfoConfig = {
  businessName: 'Aditya Online Centre',
  businessNameUpper: BRAND_IDENTITY.brandName,
  businessNameHi: 'आदित्य ऑनलाइन सेंटर',
  taglineEn: BRAND_IDENTITY.taglineEn,
  taglineHi: BRAND_IDENTITY.taglineHi,
  logoUrl: BRAND_IDENTITY.logoUrl,
  faviconSvgUrl: BRAND_IDENTITY.faviconSvgUrl,
  serviceAreaEn: 'Kateya, Gopalganj, Bihar, India',
  serviceAreaHi: 'कटेया, गोपालगंज, बिहार, भारत',
  phone: '6206800799',
  whatsappNumber: '6206800799',
  whatsappDisplay: '+91 62068 00799',
  whatsappUrl: 'https://wa.me/916206800799',
  email: 'adityakty77@gmail.com',
  mailtoUrl: 'mailto:adityakty77@gmail.com',
  addressEn:
    'Ward No. 08, Near G.A. High School / Nagar Panchayat, Kateya, Gopalganj (PIN 841437)',
  addressHi:
    'वार्ड नं. 08, जी.ए. हाई स्कूल / नगर पंचायत के पास, कटेया, गोपालगंज (पिन 841437)',
  workingDaysEn: 'Monday to Saturday (8:00 AM – 8:00 PM)',
  workingDaysHi: 'सोमवार से शनिवार (सुबह 8:00 – रात 8:00 बजे)',
  workingHoursEn: '8:00 AM – 8:00 PM',
  workingHoursHi: 'सुबह 8:00 बजे – रात 8:00 बजे',
  googleMapsUrl:
    'https://www.google.com/maps/dir/?api=1&destination=G.A.+High+School+Ward+No+08+Kateya+Gopalganj+Bihar+841437',
  ownerNameEn: 'Aditya Kumar',
  ownerNameHi: 'आदित्य कुमार',
  ownerPhotoUrl: '/assets/owner/aditya-kumar-blazer.jpg',
  socialLinks: [
    {
      key: 'facebook',
      labelEn: 'Facebook',
      labelHi: 'फेसबुक (Facebook)',
      url: 'https://www.facebook.com/Adityakty77',
    },
    {
      key: 'instagram',
      labelEn: 'Instagram',
      labelHi: 'इंस्टाग्राम (Instagram)',
      url: 'https://www.instagram.com/aditya_kty45?exln=bzNpNjE3aGN2NXNn',
    },
    {
      key: 'twitter',
      labelEn: 'X / Twitter',
      labelHi: 'एक्स / ट्विटर',
      url: '', // Not provided
    },
    {
      key: 'youtube',
      labelEn: 'YouTube',
      labelHi: 'यूट्यूब',
      url: '', // Not provided
    },
    {
      key: 'telegram',
      labelEn: 'Telegram',
      labelHi: 'टेलीग्राम',
      url: '', // Not provided
    },
    {
      key: 'linkedin',
      labelEn: 'LinkedIn',
      labelHi: 'लिंक्डइन',
      url: '', // Not provided
    },
  ],
};

export function getActiveSocialLinks(): SocialLinkItem[] {
  return BUSINESS_INFO.socialLinks.filter((item) => item.url.trim().length > 0);
}

// Shared by the service pages and the local business listing.
export const centreLocation = {
  town: 'Kateya', district: 'Gopalganj', region: 'Bihar', postalCode: '841437',
  country: 'IN',
} as const;
