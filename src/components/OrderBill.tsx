import React from 'react';
import {createPortal} from 'react-dom';
import type {ServiceOrder} from '../types';
import {BUSINESS_INFO} from '../config/businessInfo';

export function OrderBill({order,en}:{order:ServiceOrder;en:boolean}){
  const paid=order.paymentStatus==='Verified';
  const title=paid?(en?'Payment receipt':'भुगतान रसीद'):(en?'Order bill':'ऑर्डर बिल');
  return <>
    <button type="button" className="paper-btn" onClick={()=>window.print()}>
      {en?'Print or save PDF':'प्रिंट या PDF सेव करें'} · {title}
    </button>
    {createPortal(<article className="print-order">
      <h1>{BUSINESS_INFO.businessName}</h1>
      <p>{en?BUSINESS_INFO.addressEn:BUSINESS_INFO.addressHi}</p>
      <p>{BUSINESS_INFO.phone}</p>
      <hr/>
      <h2>{title} · {order.orderNumber}</h2>
      <p>{en?'Order date':'ऑर्डर की तारीख'} · {new Date(order.createdAt).toLocaleDateString(en?'en-IN':'hi-IN',{timeZone:'Asia/Kolkata'})}</p>
      <p>{order.customerName}</p>
      <p>{en?order.serviceTitleEn:order.serviceTitleHi}</p>
      <h2>{en?'Centre fee':'केंद्र शुल्क'} · ₹{order.priceInr}</h2>
      <p>{order.paymentMode} · {order.paymentStatus} · {order.status}</p>
      <p>{paid?(en?'The centre verified this payment.':'केंद्र ने भुगतान की पुष्टि की है.'):(en?'Payment has not been verified. This bill is not proof of payment.':'भुगतान की पुष्टि नहीं हुई। यह बिल भुगतान का प्रमाण नहीं है।')}</p>
      <p>{en?'Government or third-party charges are separate.':'सरकारी या अन्य प्रदाता का शुल्क अलग है।'}</p>
    </article>,document.body)}
  </>;
}
