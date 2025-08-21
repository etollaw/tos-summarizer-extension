document.getElementById("summarize").addEventListener("click", async () => {
  const summaryElem = document.getElementById("summary");
  const loadingElem = document.getElementById("loading");
  const summaryType = document.getElementById("summaryType").value;

  summaryElem.textContent = "";
  summaryElem.classList.add("hidden");
  loadingElem.classList.remove("hidden");

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => document.body.innerText
    }, async (results) => {
      const pageText = results[0]?.result?.slice(0, 8000) || "";

      const prompt = `Please summarize the following Terms of Service in a ${summaryType} way:

${pageText}`;

      const payload = {
        model: "llama3-70b-8192",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
        max_tokens: 512,
        top_p: 1,
        frequency_penalty: 0,
        presence_penalty: 0
      };

      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer YOUR_GROQ_API_KEY"
        },
        body: JSON.stringify(payload)
      });

      loadingElem.classList.add("hidden");

      if (!response.ok) {
        const errorData = await response.json();
        summaryElem.textContent = `Error ${response.status}: ${errorData.error?.message || "Unknown error"}`;
        summaryElem.classList.remove("hidden");
        return;
      }

      const data = await response.json();
      let summary = data.choices?.[0]?.message?.content || "No summary returned.";
      summary = summary.replace(/^["']+|["']+$/g, ""); // Remove surrounding quotes
      summary = summary.replace(/\\*\\*/g, "");  // remove **
      summaryElem.textContent = summary;
      summaryElem.classList.remove("hidden");
    });
  } catch (err) {
    summaryElem.textContent = "Unexpected error occurred.";
    summaryElem.classList.remove("hidden");
    loadingElem.classList.add("hidden");
    console.error("Error:", err);
  }
});
