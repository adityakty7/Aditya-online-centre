import React from 'react';

type Props = React.ComponentPropsWithoutRef<'dialog'> & { dismiss: () => void };

// Native modal semantics include inert siblings, focus containment and Escape.
export function ModalSurface({dismiss,children,...props}:Props) {
  const ref=React.useRef<HTMLDialogElement>(null);
  React.useLayoutEffect(()=>{
    const dialog=ref.current;
    if(!dialog)return;
    const origin=document.activeElement;
    dialog.showModal();
    return ()=>{
      dialog.close();
      if(origin instanceof HTMLElement && origin.isConnected)origin.focus({preventScroll:true});
    };
  },[]);
  return <dialog {...props} ref={ref} data-aoc-modal=""
    onCancel={event=>{event.preventDefault();dismiss()}}>
    {children}
  </dialog>;
}
