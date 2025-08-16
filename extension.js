const vscode = require("vscode");

function activate(context) {
  let disposable = vscode.commands.registerCommand(
    "curlCompare.curlCompare",
    function () {
      const panel = vscode.window.createWebviewPanel(
        "curlCompare",
        "cURL Compare",
        vscode.ViewColumn.One,
        { enableScripts: true }
      );

      panel.webview.html = getWebviewContent();
    }
  );

  context.subscriptions.push(disposable);
}

function deactivate() {}

function getWebviewContent() {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  body {
    margin: 0;
    padding: 0;
    height: 100vh;
    display: flex;
    flex-direction: column;
    font-family: monospace;
    background-color: #1e1e1e;
    color: #d4d4d4;
  }
  .inputs {
    display: flex;
    flex: 1;
    transition: height 0.3s;
  }
  .editor {
    flex: 1;
    height: 100%;
    border: 1px solid #333;
    background-color: #1e1e1e;
    color: #d4d4d4;
    padding: 10px;
    overflow: auto;
    white-space: pre;
    font-size: 13px;
  }
  .line-num {
    display: inline-block;
    width: 40px;
    text-align: right;
    margin-right: 8px;
    color: #888;
  }
  .buttons {
    display: flex;
    justify-content: center;
    padding: 6px;
    border-top: 1px solid #333;
  }
  button {
    margin: 0 6px;
    padding: 6px 12px;
    border: none;
    border-radius: 6px;
    background: #007acc;
    color: white;
    cursor: pointer;
  }
  button:hover {
    background: #005f99;
  }
  .diff-container {
    display: none;
    flex: 1;
    width: 100%;
    border-top: 1px solid #333;
    overflow: auto;
    display: flex;
  }
  .diff {
    flex: 1;
    padding: 10px;
    white-space: pre;
    font-size: 13px;
    overflow: auto;
  }
  .line-added { background-color: #2a4332; }
  .line-removed { background-color: #432a2a; }
  .added { color: #b5f4b5; font-weight: bold; }
  .removed { color: #f4b5b5; font-weight: bold; }
</style>
</head>
<body>
  <div class="inputs" id="inputs">
    <div class="editor" id="left" contenteditable="true"></div>
    <div class="editor" id="right" contenteditable="true"></div>
  </div>
  <div class="buttons">
    <button onclick="compare()">Compare</button>
    <button onclick="resetInputs()">Reset</button>
  </div>
  <div class="diff-container" id="diff">
    <div class="diff" id="leftDiff"></div>
    <div class="diff" id="rightDiff"></div>
  </div>

  <script src="https://cdn.jsdelivr.net/npm/diff@5.2.0/dist/diff.min.js"></script>
  <script>
    const leftBox = document.getElementById("left");
    const rightBox = document.getElementById("right");
    const inputsContainer = document.getElementById("inputs");

    function formatCurlInput(input) {
      const jsonMatch = input.match(/-d\\s+'([\\s\\S]*?)'|--data-binary\\s+'([\\s\\S]*?)'/);
      if (jsonMatch) {
        try {
          const jsonStr = jsonMatch[1] || jsonMatch[2];
          const parsed = JSON.parse(jsonStr);
          const formattedJson = JSON.stringify(parsed, null, 2);
          return input.replace(jsonStr, formattedJson);
        } catch (e) { return input; }
      }
      return input;
    }

    function autoFormatBox(box) {
      let text = box.innerText;
      text = formatCurlInput(text);
      box.innerText = text;
    }

    // Shrink input height to 20% on paste and auto-format
    [leftBox, rightBox].forEach(box => {
      box.addEventListener("paste", () => {
        inputsContainer.style.height = "20%"; // shrink on paste
        setTimeout(() => autoFormatBox(box), 50);
      });
    });

    function compare() {
      let leftText = formatCurlInput(leftBox.innerText);
      let rightText = formatCurlInput(rightBox.innerText);

      const lineDiff = Diff.diffLines(leftText, rightText);
      let leftHtml = "";
      let rightHtml = "";
      let leftLineNum = 1;
      let rightLineNum = 1;

      lineDiff.forEach(part => {
        const lines = part.value.split("\\n");
        lines.forEach(line => {
          if (!line) return;
          if (part.added) {
            rightHtml += '<div class="line-added"><span class="line-num">'+(rightLineNum++)+'</span>'+highlightWords("", line)+'</div>';
          } else if (part.removed) {
            leftHtml += '<div class="line-removed"><span class="line-num">'+(leftLineNum++)+'</span>'+highlightWords(line, "")+'</div>';
          } else {
            leftHtml += '<div><span class="line-num">'+(leftLineNum++)+'</span>'+line+'</div>';
            rightHtml += '<div><span class="line-num">'+(rightLineNum++)+'</span>'+line+'</div>';
          }
        });
      });

      inputsContainer.style.display = "none"; // hide inputs completely
      document.getElementById("diff").style.display = "flex";
      document.getElementById("leftDiff").innerHTML = leftHtml;
      document.getElementById("rightDiff").innerHTML = rightHtml;
    }

    function highlightWords(left, right) {
      const wordDiff = Diff.diffWords(left, right);
      let leftHtml = "";
      let rightHtml = "";
      wordDiff.forEach(part => {
        if (part.added) rightHtml += '<span class="added">'+part.value+'</span>';
        else if (part.removed) leftHtml += '<span class="removed">'+part.value+'</span>';
        else { leftHtml += part.value; rightHtml += part.value; }
      });
      return left ? leftHtml : rightHtml;
    }

    function resetInputs() {
      leftBox.innerText = "";
      rightBox.innerText = "";
      inputsContainer.style.display = "flex"; // show inputs again
      inputsContainer.style.height = "50%";
      document.getElementById("diff").style.display = "none";
      document.getElementById("leftDiff").innerHTML = "";
      document.getElementById("rightDiff").innerHTML = "";
    }
  </script>
</body>
</html>
  `;
}

module.exports = { activate, deactivate };
