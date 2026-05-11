import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

const ffmpeg = new FFmpeg();

// DOM Elements
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const statusSection = document.getElementById('status-section');
const resultSection = document.getElementById('result-section');
const fileNameEl = document.getElementById('file-name');
const fileSizeEl = document.getElementById('file-size');
const progressFill = document.getElementById('progress-fill');
const percentText = document.getElementById('percent-text');
const statusText = document.getElementById('status-text');
const convertBtn = document.getElementById('convert-btn');
const downloadLink = document.getElementById('download-link');
const resetBtn = document.getElementById('reset-btn');

let selectedFile = null;

// Initialize FFmpeg
const loadFFmpeg = async () => {
    const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
    statusText.innerText = '正在載入核心組件...';
    
    await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
    });
    
    statusText.innerText = '準備就緒';
};

// Event Listeners
dropZone.onclick = () => fileInput.click();

fileInput.onchange = (e) => {
    const file = e.target.files[0];
    if (file) handleFileSelection(file);
};

dropZone.ondragover = (e) => {
    e.preventDefault();
    dropZone.classList.add('active');
};

dropZone.ondragleave = () => {
    dropZone.classList.remove('active');
};

dropZone.ondrop = (e) => {
    e.preventDefault();
    dropZone.classList.remove('active');
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'video/mp4') {
        handleFileSelection(file);
    } else {
        alert('請上傳 MP4 影片檔案');
    }
};

const handleFileSelection = (file) => {
    selectedFile = file;
    dropZone.style.display = 'none';
    statusSection.style.display = 'block';
    
    fileNameEl.innerText = file.name;
    fileSizeEl.innerText = `${(file.size / (1024 * 1024)).toFixed(1)} MB`;
    
    progressFill.style.width = '0%';
    percentText.innerText = '0%';
    convertBtn.disabled = false;
};

convertBtn.onclick = async () => {
    if (!selectedFile) return;
    
    convertBtn.disabled = true;
    statusText.innerText = '正在轉檔中...';

    // Track progress
    ffmpeg.on('progress', ({ progress }) => {
        const percent = Math.round(progress * 100);
        progressFill.style.width = `${percent}%`;
        percentText.innerText = `${percent}%`;
    });

    try {
        // Write file to FFmpeg's virtual file system
        const fileData = await fetchFile(selectedFile);
        await ffmpeg.writeFile('input.mp4', fileData);

        // Run conversion: extract audio (-vn) to mp3
        // Command: ffmpeg -i input.mp4 -vn -ab 128k output.mp3
        await ffmpeg.exec(['-i', 'input.mp4', '-vn', '-ab', '128k', 'output.mp3']);

        // Read the result
        const data = await ffmpeg.readFile('output.mp3');
        const blob = new Blob([data.buffer], { type: 'audio/mp3' });
        const url = URL.createObjectURL(blob);

        // Show result
        statusSection.style.display = 'none';
        resultSection.style.display = 'block';
        downloadLink.href = url;
        downloadLink.download = selectedFile.name.replace('.mp4', '.mp3');
        
    } catch (error) {
        console.error(error);
        alert('轉檔失敗，請確認檔案格式正確。');
        resetUI();
    }
};

resetBtn.onclick = () => resetUI();

const resetUI = () => {
    selectedFile = null;
    dropZone.style.display = 'block';
    statusSection.style.display = 'none';
    resultSection.style.display = 'none';
    fileInput.value = '';
};

// Start loading FFmpeg on mount
loadFFmpeg();
