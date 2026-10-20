chrome.runtime.onMessage.addListener(function (message) {
  if (message.action !== "replaceText") {
    return;
  }

  var selection = window.getSelection();

  if (!selection || selection.rangeCount === 0) {
    showNotification("⚠️ Text selection was lost. Please select again and retry.", "orange");
    return;
  }

  var range = selection.getRangeAt(0);
  var activeElement = document.activeElement;
  var isTextbox = activeElement && (activeElement.tagName === "INPUT" || activeElement.tagName === "TEXTAREA");

  if (isTextbox) {
    var start = activeElement.selectionStart;
    var end = activeElement.selectionEnd;
    var currentText = activeElement.value;
    activeElement.value = currentText.substring(0, start) + message.newText + currentText.substring(end);
    activeElement.dispatchEvent(new Event("input", { bubbles: true }));
  } else {
    range.deleteContents();
    var newTextNode = document.createTextNode(message.newText);
    range.insertNode(newTextNode);
  }

  selection.removeAllRanges();

  var count = (message.masked || 0) + (message.dropped || 0);
  showNotification("✱ D-Crypt: " + count + " sensitive item(s) redacted!", "#10b981");
});

function showNotification(text, color) {
  var old = document.getElementById("dcrypt-notification");
  if (old) {
    old.remove();
  }

  var box = document.createElement("div");
  box.id = "dcrypt-notification";
  box.textContent = text;
  box.style.position = "fixed";
  box.style.bottom = "20px";
  box.style.right = "20px";
  box.style.zIndex = "999999";
  box.style.padding = "12px 20px";
  box.style.backgroundColor = color;
  box.style.color = "white";
  box.style.fontFamily = "Arial, sans-serif";
  box.style.fontSize = "14px";
  box.style.fontWeight = "bold";
  box.style.borderRadius = "8px";
  box.style.boxShadow = "0 4px 12px rgba(0,0,0,0.3)";
  document.body.appendChild(box);

  setTimeout(function () {
    box.remove();
  }, 4000);
}
