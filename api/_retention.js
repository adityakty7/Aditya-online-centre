// A withdrawal is final for this order. Never infer consent from a staff note.
export const allowReuse='I allow the centre to keep and reuse my supporting documents for future applications until I withdraw permission.';
export const stopReuse='I withdraw document reuse permission. Please remove my saved documents after the application is complete.';
export function hasPermission(events,uid){
  const own=events.filter(e=>e.actorRole==='customer'&&e.actorUid===uid);
  return own.some(e=>e.note===allowReuse)&&!own.some(e=>e.note===stopReuse);
}

export function removalPlan(order,events,files){
  if(!['Delivered','Cancelled'].includes(order.status))throw Error('Open order');
  const retain=hasPermission(events,order.customerId);
  const remove=files.filter(f=>f.orderId===order.orderNumber&&f.customerId===order.customerId&&(
    (f.fileCategory==='customer_document' && (!retain||f.documentTypeId==='doc-additional-supporting'))||
    f.fileCategory==='final_deliverable'
  ));
  return {remove,retain};
}
