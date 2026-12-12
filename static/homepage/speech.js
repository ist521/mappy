// LM

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const micBtn = document.getElementById("mic-btn");
const speechBox = document.getElementById("speech-box");
const speechStatus = document.getElementById("speech-status");
const speechChoices = document.getElementById("speech-choices");
const wordInput = document.getElementById("textentry");
const micTitle = micBtn.querySelector(".choice-title");

let recognition = null;
let listening = false;

function goToMap(word) {
    wordInput.value = word;
    location.href = "map.html?word=" + encodeURIComponent(word);
}

function showStatus(text) {
    speechBox.hidden = false;
    speechStatus.textContent = text;
}

function showChoices(words) {
    speechChoices.innerHTML = "";
    words.forEach(w => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "speech-choice";
        btn.textContent = w;
        btn.onclick = () => goToMap(w);
        speechChoices.appendChild(btn);
    });
    const again = document.createElement("button");
    again.type = "button";
    again.className = "speech-again";
    again.textContent = "try again!";
    again.onclick = startListening;
    speechChoices.appendChild(again);
}

function startListening() {
    if (listening) { recognition.stop(); return;}
    speechChoices.innerHTML = "";
    recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 5;

    recognition.onstart = () => {
        listening = true;
        micBtn.classList.add("listening");
        micTitle.textContent = "stop";
        showStatus("Listening... say a word");
    };

    recognition.onresult = (event) => {
        const guesses = [];
        for (const alt of event.results[0]) {
            const w = alt.transcript.trim().toLowerCase().replace(/[.,!?]/g, "");
            if (w && !guesses.includes(w)) guesses.push(w);
        }
        if (!guesses.length) { showStatus("I didn't catch that. Please try again!"); showChoices([]); return; }
        wordInput.value = guesses[0];
        showStatus("Did you say:");
        showChoices(guesses);
    };
    recognition.onerror = (event) => {
        const messages = {
            "not-allowed": "Please allow access to your microphone, then try again!",
            "service-not-allowed": "Please allow access to your microphone, then try again!",
            "no-speech": "I didn't catch that. Please try again!",
            "audio-capture": "I couldn't access your microphone. Please check your device and try again!",
            "network": "Speech needs internet connection. Please check your connection and try again!",
            "aborted": "",
        };
        const msg = event.error in messages ? messages[event.error] : "Something went wrong. Please try again!";
    };
    recognition.onend = () => {
        listening = false;
        micBtn.classList.remove("listening");
        micTitle.textContent = "say a word";
    };
    recognition.start();
    if (msg) { showStatus(msg); showChoices([]); }
}

if (SpeechRecognition) {
    micBtn.onclick = startListening;
} else {
    micBtn.hidden = true;
    document.getElementById("mic-note").hidden = true;
}
