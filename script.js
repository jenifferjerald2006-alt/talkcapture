let mediaRecorder;
let audioChunks = [];
let audioBlob = null;
let recognition = null;
let stream = null;
let isRecording = false;
let transcriptText = "";
let startTime = 0;

function addTranscript(speaker, text) {
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const minutes = String(Math.floor(elapsed / 60)).padStart(2, "0");
    const seconds = String(elapsed % 60).padStart(2, "0");

    const line = `[${minutes}:${seconds}] ${speaker}: ${text}`;

    transcriptText += line + "\n";

    document.getElementById("transcript").textContent =
        transcriptText;
}

async function startRecording() {

    if (!document.getElementById("consent").checked) {
        alert("Please obtain consent from all participants first.");
        return;
    }

    try {
        stream = await navigator.mediaDevices.getUserMedia({
            audio: true
        });

        audioChunks = [];
        audioBlob = null;
        transcriptText = "";
        startTime = Date.now();
        isRecording = true;

        document.getElementById("transcript").textContent = "";
        
        mediaRecorder = new MediaRecorder(stream);

        mediaRecorder.ondataavailable = function(event) {
            if (event.data.size > 0) {
                audioChunks.push(event.data);
            }
        };

        mediaRecorder.onstop = function() {
            audioBlob = new Blob(audioChunks, {
                type: mediaRecorder.mimeType
            });
        };

        mediaRecorder.start();

        document.getElementById("status").textContent =
            "🔴 Recording in progress...";

        document.getElementById("startBtn").disabled = true;
        document.getElementById("stopBtn").disabled = false;

        const SpeechRecognition =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition;

        if (SpeechRecognition) {
            recognition = new SpeechRecognition();

            recognition.continuous = true;
            recognition.interimResults = false;

            recognition.lang =
                document.getElementById("language").value;

            recognition.onresult = function(event) {
                for (
                    let i = event.resultIndex;
                    i < event.results.length;
                    i++
                ) {
                    if (event.results[i].isFinal) {
                        const text =
                            event.results[i][0].transcript;

                        const speaker =
                            document.getElementById("speaker").value;

                        addTranscript(speaker, text);
                    }
                }
            };

            recognition.onerror = function(event) {
                document.getElementById("status").textContent =
                    "Audio recording continues. Speech recognition: " +
                    event.error;
            };

            recognition.start();

        } else {
            alert(
                "Speech recognition is unavailable in this browser. " +
                "You can still record audio and add manual notes."
            );
        }

    } catch (error) {
        alert("Microphone access failed: " + error.message);
        isRecording = false;
        document.getElementById("status").textContent =
            "Unable to access microphone.";
    }
}

function stopRecording() {

    if (!isRecording) return;

    isRecording = false;

    if (recognition) {
        recognition.onend = null;
        recognition.stop();
        recognition = null;
    }

    if (mediaRecorder &&
        mediaRecorder.state !== "inactive") {
        mediaRecorder.stop();
    }

    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }

    document.getElementById("status").textContent =
        "Recording completed!";

    document.getElementById("startBtn").disabled = false;
    document.getElementById("stopBtn").disabled = true;
}

function addManualNote() {

    const text =
        document.getElementById("manualText").value.trim();

    if (!text) {
        alert("Please enter a note.");
        return;
    }

    const speaker =
        document.getElementById("speaker").value;

    if (startTime === 0) {
        startTime = Date.now();
    }

    addTranscript(speaker, text);

    document.getElementById("manualText").value = "";
}

function downloadTranscript() {

    if (!transcriptText.trim()) {
        alert("No transcript available yet.");
        return;
    }

    const blob = new Blob([transcriptText], {
        type: "text/plain;charset=utf-8"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "conversation-transcript.txt";
    link.click();

    URL.revokeObjectURL(url);
}

function downloadAudio() {

    if (isRecording) {
        alert("Stop recording before downloading.");
        return;
    }

    if (!audioBlob) {
        alert("No recorded audio available.");
        return;
    }

    const url = URL.createObjectURL(audioBlob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "conversation-recording.webm";
    link.click();

    URL.revokeObjectURL(url);
}
