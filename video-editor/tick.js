// A clock that a browser does not slow down when the page is behind another window.
setInterval(() => postMessage(0), 3000);
