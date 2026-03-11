import axios from 'axios';

const API_URL = 'http://localhost:8000/api';

export const transcribeAudio = async (audioBlob) => {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.wav');

    const response = await axios.post(`${API_URL}/transcribe`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data.text;
};

export const chatWithVision = async (messages) => {
    const response = await axios.post(`${API_URL}/chat`, { messages });
    return response.data.reply;
};

export const extractFileText = async (file) => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await axios.post(`${API_URL}/extract-file`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
};
