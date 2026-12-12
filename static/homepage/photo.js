// LM

const PHOTO_MODEL = "Xenova/clip-vit-base-patch32";
const CHOICES = 5;

const photoButton = document.getElementById("photo-button");
const photoInput = document.getElementById("photo-input");
const photoBox = document.getElementById("photo-box");
const preview = document.getElementById("photo-preview");
const photoStatus = document.getElementById("photo-status");
const photoChoices = document.getElementById("photo-choices");

let loading = null;
function loadPhotoModel() {
    if (!loading) {
        loading = import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3")
        .then(({ AutoProcessor, CLIPVisionModelWithProjection, RawImage }) => Promise.all([
            AutoProcessor.from_pretrained(PHOTO_MODEL),
            CLIPVisionModelWithProjection.from_pretrained(PHOTO_MODEL),
            fetch("data/photo_labels.json").then(r => r.json()),
            fetch("data/photo_meta.json").then(r => r.json()),
            fetch("data/photo_text.bin").then(r => r.arrayBuffer()),
            RawImage,
        ]))
        .then(([processor, model, labels, meta, buf, RawImage]) =>
            ({processor, model, labels, meta, text: new Int8Array(buf), RawImage }));
        loading.catch(() => { loading = null; })
    }
    return loading;
}

function showChoices(words) {
    photoChoices.innerHTML = "";
    words.forEach(w => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "photo-choice";
        btn.textContent = w;
        btn.onclick = () => { location.href = "map.html?word=" + encodeURIComponent(w); };
        photoChoices.appendChild(btn);
    });
    const again = document.createElement("button");
    again.type = "button";
    again.className = "photo-again";
    again.textContent = "try another picture";
    again.onclick = () => { photoInput.click(); };
    photoChoices.appendChild(again);
}

async function guessWords(file) {
    const { processor, model, labels, meta, text, RawImage } = await loadPhotoModel();
    const image = await RawImage.fromBlob(file);
    const inputs = await processor(image);
    const {image_embeds} = await model (inputs);
    const v = image_embeds.data;
    let norm = 0;
    for (let k = 0; k < v.length; k++) norm += v[k] * v[k];
    norm = Math.sqrt(norm) || 1;

    const scores = labels.map((w, i) => {
        let s = 0;
        const off = i * meta.dim;
        for (let k = 0; k < meta.dim; k++) s += text[off + k] * v[k];
        return { w, s: s / (meta.scale * norm) };
    })
    scores.sort((a, b) => b.s - a.s);
    return scores.slice(0, CHOICES).map(x => x.w);
}

photoButton.onclick = () => photoInput.click();

photoInput.onchange = async () => {
    const file = photoInput.files[0];
    if (!file) return;
    photoBox.hidden = false;
    photoChoices.innerHTML = "";
    preview.src = URL.createObjectURL(file);
    preview.onerror = () => {
        photoStatus.textContent = "This photo can't be loaded. Please try a JPG or PNG.";
        showChoices([]);
    };
    photoStatus.textContent = loading
        ? "Looking at your picture..."
        : "Looking at your picture... (the first time may take a minute)";

    try {
        const words = await guessWords(file);
        photoStatus.textContent = "Is this a photo of:";
        showChoices(words);
    } catch (err) {
        console.error(err);
        photoStatus.textContent = "Sorry, I couldn't read that picture. Please try another one!";
        showChoices([]);
    }
};