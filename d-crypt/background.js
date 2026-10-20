var BACKEND_URL = "http://localhost:8000/api/v1/prompts";

chrome.runtime.onInstalled.addListener(function () {
  chrome.contextMenus.create({
    id: "dcrypt-redact",
    title: "✱ D-Crypt: Redact Selection",
    contexts: ["selection"],
  });
});

chrome.contextMenus.onClicked.addListener(async function (info, tab) {
  if (info.menuItemId !== "dcrypt-redact") {
    return;
  }

  var selectedText = info.selectionText;
  if (!selectedText) {
    return;
  }

  try {
    var analyzeResponse = await fetch(BACKEND_URL + "/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: selectedText }),
    });

    var analyzeData = await analyzeResponse.json();

    if (analyzeData.findings.length === 0) {
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: function () {
          alert("✱ D-Crypt: No sensitive information found in your selection.");
        },
      });
      return;
    }

    var secureResponse = await fetch(BACKEND_URL + "/secure", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt_id: analyzeData.prompt_id,
        decisions: null,
      }),
    });

    var secureData = await secureResponse.json();

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"],
    });

    await new Promise(function (resolve) {
      setTimeout(resolve, 150);
    });

    chrome.tabs.sendMessage(tab.id, {
      action: "replaceText",
      newText: secureData.secured_prompt,
      masked: secureData.summary.masked,
      dropped: secureData.summary.dropped,
    });

  } catch (error) {
    console.error("D-Crypt error:", error);
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: function (errorMsg) {
        alert("✱ D-Crypt Error!\n\n" + errorMsg + "\n\nMake sure the backend is running.");
      },
      args: [error.message],
    });
  }
});
