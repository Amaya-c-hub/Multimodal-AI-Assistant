import { useState, useEffect, useRef } from 'react';
import { Mic, Square } from 'lucide-react';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';
import { transcribeAudio, chatWithVision, extractFileText } from '../services/api';
import ChatHistory from './ChatHistory';
import AudioRecorder from './AudioRecorder';
import FileUploadPanel from './FileUploadPanel';
import InputBox from './InputBox';
import AudioToggle from './AudioToggle';

export default function VoiceAssistant() {
    const { isRecording, recordedAudio, startRecording, stopRecording, cancelRecording, clearRecording } = useVoiceRecorder();
    const [messages, setMessages] = useState([{ role: 'assistant', content: "Hello! I'm Hope. How can I help you today?" }]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [copiedIdx, setCopiedIdx] = useState(null);

    // Multimodal State
    const [capturedImages, setCapturedImages] = useState([]); // Array of base64 strings
    const [imagePreviews, setImagePreviews] = useState([]); // Array of preview URLs
    const [uploadedFiles, setUploadedFiles] = useState([]); // Array of { name, text }

    const [audioReplyEnabled, setAudioReplyEnabled] = useState(false);
    const [recordingDuration, setRecordingDuration] = useState(0);

    const lastMessageRef = useRef(null);
    const recordingTimerRef = useRef(null);
    const chatContainerRef = useRef(null);

    const toggleAudio = () => {
        const newState = !audioReplyEnabled;
        setAudioReplyEnabled(newState);
        if (!newState) {
            window.speechSynthesis.cancel();
        }
    };

    const speak = (text) => {
        window.speechSynthesis.cancel();
        if (!audioReplyEnabled) return;

        const cleanText = text.replace(/[*#_`~]/g, '').trim();
        const utterance = new SpeechSynthesisUtterance(cleanText);

        const voices = window.speechSynthesis.getVoices();
        const preferredVoice = voices.find(v => v.name.includes('Google US English') || v.name.includes('Zira') || v.name.includes('Female'));
        if (preferredVoice) utterance.voice = preferredVoice;

        utterance.rate = 1.0;
        utterance.pitch = 1.05;
        window.speechSynthesis.speak(utterance);
    };

    // Initialize voices
    useEffect(() => {
        const loadVoices = () => {
            window.speechSynthesis.getVoices();
        };
        loadVoices();
        window.speechSynthesis.onvoiceschanged = loadVoices;
    }, []);

    // Wake Word Detection
    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) return;

        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onresult = (event) => {
            const last = event.results.length - 1;
            const text = event.results[last][0].transcript.toLowerCase();

            if (text.includes('hope') || text.includes('hey hope')) {
                if (audioReplyEnabled) {
                    speak("Hello! How can I help you?");
                }
                // Optional: Automatically start recording after greeting
                // setTimeout(() => startRecording(), 2000); 
            }
        };

        recognition.start();

        return () => recognition.stop();
    }, [audioReplyEnabled]); // Added dependency to respect current state

    const processInteraction = async (audioBlob = null, textInput = null) => {
        setIsProcessing(true);
        try {
            let userText = textInput;

            // 1. Transcribe Audio if provided
            if (audioBlob) {
                userText = await transcribeAudio(audioBlob);
            }

            if (!userText || !userText.trim()) {
                setIsProcessing(false);
                return;
            }


            // Prepare User Message UI
            // Create a visual representation only for the chat UI
            let uiContent = userText;
            // (We display attachments separately in the message bubble code below if we want, or simple text indicator)

            const userMsgForUI = {
                role: 'user',
                content: userText,
                images: imagePreviews, // Store array of previews
                files: uploadedFiles   // Store array of files
            };
            setMessages(prev => [...prev, userMsgForUI]);

            // Construct API Payload
            let userContentForApi;

            // 1. Prepare Text Part (including file contents)
            let finalUserText = userText;
            if (uploadedFiles.length > 0) {
                const fileContext = uploadedFiles.map(f => `\n--- File: ${f.filename} ---\n${f.text}`).join('\n');
                finalUserText = `${userText}\n\n[Context from uploaded files]:${fileContext}`;
            }

            // 2. Prepare Message Content
            if (capturedImages.length > 0) {
                // Multimodal request (Text + Images)
                userContentForApi = [
                    { type: "text", text: finalUserText }
                ];

                capturedImages.forEach(img => {
                    userContentForApi.push({
                        type: "image_url",
                        image_url: { url: `data:image/jpeg;base64,${img}` }
                    });
                });
            } else {
                // Text-only request
                userContentForApi = finalUserText;
            }

            const currentMsgForApi = { role: 'user', content: userContentForApi };

            // Simplify History for API (strip large base64 images from history to save tokens/bandwidth if needed, or keep them)
            // For now, we'll keep the structure standard.
            const prevMsgsForApi = messages.map(m => {
                let content = m.content;
                // If the previous message in UI state had structured images/files, we might need to convert it for the API history
                // But simplified: the messages in state have 'content' as string mostly for assistant.
                // For user messages in history, we should reconstruct properly if we want multi-turn vision.
                // For simplicity in this step, we'll just send the text content of previous messages to avoid sending huge image payloads repeatedly if not needed.
                // OR: properly format previous user messages.

                if (m.role === 'user') {
                    // Logic to format previous user messages if they had images
                    // This can be complex. Let's send text-only history for stability, and full multimodal for CURRENT request.
                    // Improving this: Send text content only for history to avoid context limit quickly.
                    return { role: m.role, content: typeof m.content === 'string' ? m.content : (Array.isArray(m.content) ? m.content[0].text : "") };
                }
                return { role: m.role, content: content };
            });

            // Clear inputs *before* waiting for response
            setCapturedImages([]);
            setImagePreviews([]);
            setUploadedFiles([]);

            // 2. Chat API
            const reply = await chatWithVision([...prevMsgsForApi, currentMsgForApi]);

            setMessages(prev => [...prev, { role: 'assistant', content: reply }]);

            // Speak only if enabled (clean text is handled inside speak)
            if (audioReplyEnabled) {
                speak(reply);
            }

        } catch (error) {
            console.error(error);
            let errorMessage = "Sorry, something went wrong.";

            if (error.response) {
                // Server responded with a status code that falls out of the range of 2xx
                errorMessage = `Server Error (${error.response.status}): ${JSON.stringify(error.response.data)}`;
            } else if (error.request) {
                // The request was made but no response was received
                errorMessage = "Network Error: No response from server. Is it running?";
            } else {
                // Something happened in setting up the request that triggered an Error
                errorMessage = error.message;
            }

            setMessages(prev => [...prev, { role: 'assistant', content: `DEBUG: ${errorMessage}` }]);
            if (audioReplyEnabled) {
                speak("I encountered an error. Please check the text output.");
            }
        } finally {
            setIsProcessing(false);
        }
    };

    const handleCaptureScreen = async () => {
        try {
            const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
            const video = document.createElement('video');
            video.srcObject = stream;
            await video.play();
            await new Promise(r => setTimeout(r, 500));
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0);

            const base64 = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];

            setCapturedImages(prev => [...prev, base64]);
            setImagePreviews(prev => [...prev, canvas.toDataURL('image/jpeg', 0.8)]);

            stream.getTracks().forEach(track => track.stop());
        } catch (err) {
            console.error("Screen capture failed:", err);
        }
    };

    const handleImageUpload = (e) => {
        const files = Array.from(e.target.files);
        if (files.length > 0) {
            files.forEach(file => {
                const reader = new FileReader();
                reader.onloadend = () => {
                    const base64 = reader.result.split(',')[1];
                    setCapturedImages(prev => [...prev, base64]);
                    setImagePreviews(prev => [...prev, reader.result]);
                };
                reader.readAsDataURL(file);
            });
        }
        e.target.value = '';
    };

    const handleFileUpload = async (e) => {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;

        setIsProcessing(true);
        try {
            for (const file of files) {
                const data = await extractFileText(file);
                setUploadedFiles(prev => [...prev, {
                    filename: data.filename,
                    text: data.text,
                    type: file.name.split('.').pop().toUpperCase()
                }]);
            }
        } catch (error) {
            console.error("File upload error:", error);
            setMessages(prev => [...prev, { role: 'assistant', content: "Error reading file: " + error.message }]);
        } finally {
            setIsProcessing(false);
            e.target.value = '';
        }
    };

    const removeImage = (index) => {
        setCapturedImages(prev => prev.filter((_, i) => i !== index));
        setImagePreviews(prev => prev.filter((_, i) => i !== index));
    };

    const removeFile = (index) => {
        setUploadedFiles(prev => prev.filter((_, i) => i !== index));
    };

    const handleMicClick = async () => {
        if (isRecording) {
            await stopRecording();
        } else if (recordedAudio) {
            clearRecording();
            startRecording();
        } else {
            startRecording();
        }
    };

    const handleSendRecording = async () => {
        if (recordedAudio) {
            await processInteraction(recordedAudio);
            clearRecording();
        }
    };

    const handleDeleteRecording = () => {
        cancelRecording();
        setRecordingDuration(0);
    };

    // Recording timer effect
    useEffect(() => {
        if (isRecording) {
            setRecordingDuration(0);
            recordingTimerRef.current = setInterval(() => {
                setRecordingDuration(prev => prev + 1);
            }, 1000);
        } else {
            if (recordingTimerRef.current) {
                clearInterval(recordingTimerRef.current);
            }
        }
        return () => {
            if (recordingTimerRef.current) {
                clearInterval(recordingTimerRef.current);
            }
        };
    }, [isRecording]);

    const [textInput, setTextInput] = useState("");

    const handleTextSubmit = () => {
        if (textInput.trim()) {
            processInteraction(null, textInput);
            setTextInput("");
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') handleTextSubmit();
    };

    return (
        <div className="flex flex-col h-screen font-sans" style={{ background: '#fffde7', color: '#1e1b3a' }}>
            {/* Header */}
            <header className="absolute top-0 w-full p-6 flex justify-between items-center z-50 pointer-events-none">
                <div className="flex items-center gap-3 px-4 py-2 rounded-full pointer-events-auto backdrop-blur-md" style={{ background: 'rgba(255,255,255,0.6)', border: '1px solid rgba(139,92,246,0.25)' }}>
                    <div className="w-3 h-3 rounded-full animate-pulse" style={{ background: 'rgb(109,40,217)' }}></div>
                    <span className="font-bold tracking-widest text-sm uppercase" style={{ color: 'rgb(88,28,135)' }}>HOPE AI</span>
                </div>

                {/* Audio Reply Toggle */}
                <AudioToggle audioReplyEnabled={audioReplyEnabled} onToggle={toggleAudio} />
            </header>

            {/* Main Content */}
            <div className="flex-1 flex flex-col relative max-w-5xl mx-auto w-full">

                {/* Visualizer / Avatar */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -z-10 opacity-70">
                    <div
                        className={`w-[600px] h-[600px] rounded-full blur-[130px] transition-all duration-1000 ${isRecording ? 'scale-125' : isProcessing ? 'animate-pulse' : ''
                            }`}
                        style={{
                            background: isRecording
                                ? 'rgba(239,68,68,0.22)'
                                : isProcessing
                                    ? 'rgba(139,92,246,0.28)'
                                    : 'rgba(109,40,217,0.12)'
                        }}
                    ></div>
                </div>

                {/* Chat History */}
                <ChatHistory
                    messages={messages}
                    isProcessing={isProcessing}
                    lastMessageRef={lastMessageRef}
                    chatContainerRef={chatContainerRef}
                />
            </div>

            {/* Bottom Controls */}
            <div className="fixed bottom-0 w-full pt-10 pb-8 z-40" style={{ background: 'linear-gradient(to top, #fffde7 60%, transparent)' }}>
                <div className="max-w-4xl mx-auto px-6 flex flex-col items-center gap-4">

                    {/* Audio Preview */}
                    <AudioRecorder
                        recordedAudio={recordedAudio}
                        recordingDuration={recordingDuration}
                        onSend={handleSendRecording}
                        onDelete={handleDeleteRecording}
                    />

                    {/* File Upload & Attachments */}
                    <FileUploadPanel
                        imagePreviews={imagePreviews}
                        uploadedFiles={uploadedFiles}
                        onImageUpload={handleImageUpload}
                        onFileUpload={handleFileUpload}
                        onScreenCapture={handleCaptureScreen}
                        onRemoveImage={removeImage}
                        onRemoveFile={removeFile}
                    />

                    {/* Input Area */}
                    <div className="w-full flex items-center gap-4">
                        {/* Text Input */}
                        <InputBox
                            value={textInput}
                            onChange={(e) => setTextInput(e.target.value)}
                            onSubmit={handleTextSubmit}
                            onKeyDown={handleKeyDown}
                            disabled={isRecording || recordedAudio}
                        />

                        {/* Mic Button */}
                        <button
                            onClick={handleMicClick}
                            disabled={isProcessing}
                            className={`relative w-12 h-12 shrink-0 rounded-full flex items-center justify-center transition-all duration-300 border-2 shadow-lg ${isRecording ? 'border-red-400 scale-110 animate-pulse' :
                                recordedAudio ? 'border-emerald-400 hover:scale-105' :
                                    'border-violet-500/40 hover:scale-105'
                                }`}
                            style={{
                                background: isRecording
                                    ? 'rgb(239,68,68)'
                                    : recordedAudio
                                        ? 'rgb(16,185,129)'
                                        : 'linear-gradient(135deg, rgb(139,92,246) 0%, rgb(79,70,229) 100%)'
                            }}
                            title={isRecording ? 'Stop Recording' : recordedAudio ? 'Record New' : 'Start Recording'}
                        >
                            {isRecording ? (
                                <>
                                    <Square size={16} fill="white" className="text-white relative z-10" />
                                    <div className="absolute -bottom-8 text-xs whitespace-nowrap" style={{ color: '#6b7280' }}>
                                        {(() => {
                                            const mins = Math.floor(recordingDuration / 60);
                                            const secs = recordingDuration % 60;
                                            return `${mins}:${secs.toString().padStart(2, '0')}`;
                                        })()}
                                    </div>
                                </>
                            ) : (
                                <Mic size={20} className="text-white relative z-10" />
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
