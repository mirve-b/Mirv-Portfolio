/* KAEL BOT: the agent's button, a black rounded square carrying KAEL's mark (assets/IMAGES/kael_logo.png
   from the KAEL app, embedded so it is there from the first frame). KAELCAT.svg(size) returns the icon markup;
   KAELCAT.mount() puts the bot in the bottom-right corner. */
(() => {
  const MARK = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGMAAABsCAYAAAB+bQxAAAAACXBIWXMAAAsTAAALEwEAmpwYAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAMoSURBVHgB7dw9ThtBGMbxd9brntyAnABzgsANQhGTdLEIaQNScJQKXEWCIvQRsmmhAG7gnCB7hOUGbqCIvfNmBskJsgjY41n7AZ5f4S9AMvuXd2d3YMzJ0b5KJEVSvHzX+JrLMxFz2zmdRAgGYwBhDCCMAYQxgDAGEMYAwhhAGAMIYwBhDCCMAYQxgDAGEMYAwhhAGAMIYwBhjKmYnkTEGFNRxniqGAMIYwBhDCCMAYQxgDAGEMYAwhhAGAMIYwBhDCCMAYQxgDAGEMYAwhhTMQsSEWMEOmt/dyE0WgwVvWSMQH3bfy0RGTE5YwQyxnySiIxljCCn7YNdVa1JRGmaZqnQ2PxxYiCDXbW6JTEZk601tnszi3HW/rYoj9RvSWqJJEt9O9iKedD+SzXzd9FjnLT3a27/t2JEl6yRmqhZ9L9A38qjZeRmtCMl+ulvosao2PSX3/A6fOv/bugeRVJ0/X3kA3gJH+GnTuViuBIRR1NzppWkM3zMGPOVrzc+nw+fMMZ8tW4/YYz5yesbzc7tFxhjTtwIanX0NcaYA3cG37prLUfGmL18ffPL3l1fYIzZyu/aPQ0xxsyYnhSydt9Ss4wxEz6ErtY/NrP7vosxyud2TYPlh0J4jFEiNxvYrSbXy+Ougs3JpVKYnrW29XazeTjJTzFGfJ1qcrW9trE38f+IM0YU7gBtiuPC6OE0C/MzRrhcjL0wReU8Ta/cHPbkn4RRM4jh19fQrhsp9ArRS3mk/N813TwoJKtWr/MYG39UaTH8SMK98dabzZ2u0FhKiaFqjusbO++FJlLGeUa+/oEhQpQRoyUUJHaM3ujsFY0vagx30H7w+gv9X9QYqpoLBeOFQiCMAYQxgDAGEMYAwhhAGAMIYwBhDCCMASRuDJUXQsHixjDySihY7N3UwumPgxWhIPGPGRXZFQoSPYa7jL7i19YQmlgpoym1uscgkzMnR/tlLmGQi58TTySrN5qcBXxA2TFofB2e9AFhDCCMAYQxgDAGEMYAwhhAGAMIYwBhDCCMAYQxgDAGEMYAwhhAGAMIYwBhDCB+hYSGRGLELFixXJw+hEr2B2mq0aBm5J1BAAAAAElFTkSuQmCC';
  // size: the square's side in px. The mark sits at about 40% of it, like an app icon.
  function svg(size = 62) {
    const r = Math.round(size * .26), m = Math.round(size * .4);
    return `<div style="width:${size}px;height:${size}px;border-radius:${r}px;background:#000;border:1px solid rgba(255,255,255,.12);display:grid;place-items:center;box-sizing:border-box"><img src="${MARK}" style="width:${m}px;height:auto;display:block"></div>`;
  }

  // inApp: part of the app (it moves with the camera, for the film where it gets clicked); otherwise it is
  // pinned to the frame, so it sits in the same corner whatever the camera does
  function mount(inApp = false) {
    const app = document.getElementById('app');
    if (!app || document.getElementById('kbot')) return;
    const st = document.createElement('style');
    st.textContent = `#kbot { position:absolute; right:${inApp ? 30 : 24}px; bottom:${inApp ? 92 : 112}px; width:46px; height:46px; z-index:40; filter:drop-shadow(0 6px 12px rgba(0,0,0,.6)); }`;
    document.head.appendChild(st);
    const el = document.createElement('div');
    el.id = 'kbot';
    el.innerHTML = svg(46);
    if (!inApp) { el.style.transformOrigin = '100% 100%'; el.style.scale = '.86'; document.body.appendChild(el); return; }
    const before = document.getElementById('ink') || document.getElementById('cursor');
    app.insertBefore(el, before && before.parentElement === app ? before : null);
  }
  function idle() {}   // an app icon stays still
  window.KAELCAT = { svg, mount, idle };
})();
