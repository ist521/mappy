// LM

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const micButton = document.getElementById("mic-button");
const speechBox = document.getElementById("speech-box");
const speechStatus = document.getElementById("speech-status");
const speechChoices = document.getElementById("speech-choices");
const wordInput = document.getElementById("textentry");
const micTitle = micButton.querySelector(".choice-title");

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
        const Button = document.createElement("button");
        Button.type = "button";
        Button.className = "speech-choice";
        Button.textContent = w;
        Button.onclick = () => goToMap(w);
        speechChoices.appendChild(Button);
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
        micButton.classList.add("listening");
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
        if (msg) { showStatus(msg); showChoices([]); }
    };
    recognition.onend = () => {
        listening = false;
        micButton.classList.remove("listening");
        micTitle.textContent = "say a word";
    };
    recognition.start();
}

// which company's servers turn the voice into text
const ua = navigator.userAgent;
const speechCompany = /Edg\//.test(ua) ? "Microsoft"
    : (/Safari/.test(ua) && !/Chrome|Chromium/.test(ua)) ? "Apple"
    : "Google";

const VOICE_OK_KEY = "mappy-voice-ok";
function voiceAllowed() {
    try { return localStorage.getItem(VOICE_OK_KEY) === "yes"; } catch { return false; }
}

// asks once before the microphone is used
function askAboutVoice() {
    showStatus(`To understand your voice, your browser sends the sound to ${speechCompany}. Is that OK?`);
    speechChoices.innerHTML = "";

    const yes = document.createElement("button");
    yes.type = "button";
    yes.className = "speech-choice";
    yes.textContent = "OK, start listening";
    yes.onclick = () => {
        try { localStorage.setItem(VOICE_OK_KEY, "yes"); } catch {}
        startListening();
    };

    const no = document.createElement("button");
    no.type = "button";
    no.className = "speech-again";
    no.textContent = "type instead";
    no.onclick = () => {
        speechBox.hidden = true;
        document.getElementById("text-button").click();
    };

    speechChoices.append(yes, no);
}

if (SpeechRecognition) {
    micButton.onclick = () => voiceAllowed() ? startListening() : askAboutVoice();
} else {
    // keep the card visible so all three choices stay equal; explain instead of hiding it
    micButton.onclick = () => {
        showStatus("Voice doesn't work in this browser. Please type or use a photo, or open Mappy in Chrome, Edge, or Safari.");
        speechChoices.innerHTML = "";
    };
}
