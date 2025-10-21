// FILE: server.js (Teguh Downloader - FINAL Aesthetic, Rapi, UX Terbaik + Modal Promosi)

const express = require('express');
const axios = require('axios');
const cors = require('cors'); 
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000; 
const COMMENTS_FILE = path.join(__dirname, 'comments.json'); 

// --- Middleware ---
app.use(cors()); 
app.use(express.json()); // Untuk memparsing body JSON (komentar)

// --- Konfigurasi API Eksternal (Sama) ---
const API_CONFIG = {
    TIKTOK: {
        regex: /(tiktok\.com)|(vt\.tiktok\.com)|(vm\.tiktok\.com)/i,
        base_url: "https://api.vreden.my.id/api/v1/download/tiktok?url="
    },
    INSTAGRAM: {
        regex: /(instagram\.com)|(instagr\.am)/i,
        base_url: "https://api.vreden.my.id/api/v1/download/instagram?url="
    }
};

// --- Fungsi Pembantu Komentar (Sama) ---
function loadComments() {
    try {
        if (fs.existsSync(COMMENTS_FILE)) {
            const data = fs.readFileSync(COMMENTS_FILE, 'utf8');
            return JSON.parse(data);
        }
    } catch (error) {
        console.error("Error loading comments:", error);
    }
    return [];
}
function saveComments(comments) {
    try {
        fs.writeFileSync(COMMENTS_FILE, JSON.stringify(comments, null, 2), 'utf8');
    } catch (error) {
        console.error("Error saving comments:", error);
    }
}
function identifyPlatform(url) {
    if (API_CONFIG.TIKTOK.regex.test(url)) return 'TIKTOK';
    if (API_CONFIG.INSTAGRAM.regex.test(url)) return 'INSTAGRAM';
    return null;
}


// --- Endpoint API Download (Sama) ---
app.get('/api/download', async (req, res) => {
    // Logika unduhan (sama seperti sebelumnya)
    const mediaUrl = req.query.url;
    if (!mediaUrl) return res.status(400).json({ status: false, message: 'Parameter "url" wajib diisi.' });
    const platform = identifyPlatform(mediaUrl);
    if (!platform) return res.status(400).json({ status: false, message: 'URL tidak valid atau platform tidak didukung.' });
    const config = API_CONFIG[platform];
    const startTime = Date.now(); 

    try {
        const finalApiUrl = `${config.base_url}${encodeURIComponent(mediaUrl)}`;
        const apiResponse = await axios.get(finalApiUrl, { timeout: 20000 }); 
        const endTime = Date.now();
        const latencyMs = endTime - startTime; 

        if (apiResponse.data && apiResponse.data.status === true) {
            return res.json({ platform: platform, latency_ms: latencyMs, ...apiResponse.data }); 
        } else {
            const externalMessage = apiResponse.data.message || `API eksternal gagal memproses (${platform}).`;
            return res.status(400).json({ status: false, message: externalMessage, latency_ms: latencyMs });
        }
    } catch (error) {
        const endTime = Date.now();
        const latencyMs = endTime - startTime; 
        let errorMessage = 'Terjadi kesalahan tidak terduga di server.';
        // ... (Error handling sama seperti sebelumnya) ...
        if (error.response) {
            errorMessage = `API Eksternal Gagal Merespons: Status HTTP ${error.response.status}.`;
        } else if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
            errorMessage = 'Permintaan ke API eksternal melebihi batas waktu (timeout).';
        } else {
            errorMessage = `Kesalahan Internal: ${error.message}`;
        }
        res.status(500).json({ status: false, message: errorMessage, latency_ms: latencyMs });
    }
});


// --- Endpoint API Komentar (Sama) ---
app.get('/api/comments', (req, res) => {
    res.json(loadComments());
});
app.post('/api/comments', (req, res) => {
    const { username, comment } = req.body;
    if (!username || !comment || username.trim().length === 0 || comment.trim().length === 0) {
        return res.status(400).json({ status: false, message: 'Nama dan komentar wajib diisi.' });
    }
    const newComment = {
        id: Date.now(),
        username: username.substring(0, 30),
        comment: comment.substring(0, 500),
        timestamp: new Date().toISOString()
    };
    const comments = loadComments();
    comments.unshift(newComment);
    const maxComments = 100;
    if (comments.length > maxComments) {
        comments.splice(maxComments); 
    }
    saveComments(comments);
    res.status(201).json({ status: true, message: 'Komentar berhasil ditambahkan!', comment: newComment });
});


// --- Rute Dasar (Menyajikan Frontend HTML) ---
app.get('/', (req, res) => {
    const htmlContent = `
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=0">
    <title>⚡ Teguh Downloader - TikTok & Instagram</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0-beta3/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">
    
    <style>
        /* BASE & THEME VARIABLES (Aesthetic Colors) */
        :root {
            --primary-color: #FF4081; /* Pink Cerah - Akses Utama */
            --secondary-color: #3F51B5; /* Indigo - Kontras */
            --accent-color: #00BCD4; /* Cyan - Detail/Kinerja */
            --danger-color: #F44336; /* Merah */

            /* Dark Mode */
            --bg-body: #121212; 
            --bg-card: #1E1E1E; 
            --text-main: #E0E0E0;
            --text-muted: #A0A0A0;
            --bg-input: #2C2C2C;
            --border-color: #3A3A3A;
            --shadow: 0 10px 30px rgba(0, 0, 0, 0.6); 
            --comment-bg: #282828; 
            --spinner-color: var(--primary-color);

            /* Modal Colors */
            --modal-bg: #1A1A2E; /* Warna latar belakang modal unik */
            --modal-text: #FFFFFF;
        }

        /* Light Mode */
        body.light-mode {
            --bg-body: #F9F9F9;
            --bg-card: #FFFFFF;
            --text-main: #212121;
            --text-muted: #757575;
            --bg-input: #EEEEEE;
            --border-color: #DDDDDD;
            --shadow: 0 6px 20px rgba(0, 0, 0, 0.1); 
            --comment-bg: #EAEAEA;
            --modal-bg: #FFFFFF;
            --modal-text: #333333;
        }

        /* Global Reset & Typography */
        * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
        body {
            font-family: 'Poppins', sans-serif;
            background-color: var(--bg-body);
            color: var(--text-main);
            margin: 0;
            padding-top: 30px; 
            transition: background-color 0.4s, color 0.4s;
            min-height: 100vh;
            line-height: 1.6;
            font-weight: 500; 
        }
        .container { 
            max-width: 1000px; 
            margin: 0 auto; 
            padding: 0 20px; 
        }

        /* HEADER & LOGO (Sama) */
        header {
            background-color: var(--bg-card);
            padding: 15px 0; 
            box-shadow: var(--shadow);
            margin-bottom: 40px;
            border-bottom: 3px solid var(--primary-color); 
            position: sticky; 
            top: 0;
            z-index: 50; 
        }
        .logo { font-weight: 700; font-size: 1.9em; color: var(--text-main); text-decoration: none; display: block; text-align: center; transition: color 0.3s; }
        .logo:hover { color: var(--secondary-color); }
        .logo span { color: var(--primary-color); }
        .logo i { color: var(--secondary-color); margin-right: 8px; }
        #modeToggle {
            position: absolute; right: 20px; top: 50%; transform: translateY(-50%);
            background: var(--bg-input); border: 1px solid var(--border-color); border-radius: 50%;
            padding: 10px; font-size: 1.2em; cursor: pointer; color: var(--text-muted);
            transition: all 0.3s, transform 0.2s; line-height: 0;
        }
        #modeToggle:hover { color: var(--primary-color); border-color: var(--primary-color); transform: translateY(-50%) rotate(10deg); }

        /* HERO SECTION (Sama) */
        .hero {
            background-color: var(--bg-card); padding: 40px; border-radius: 15px; box-shadow: var(--shadow);
            text-align: center; margin-bottom: 50px; border: 1px solid var(--border-color); transition: all 0.4s;
        }
        .hero h2 { color: var(--primary-color); font-size: 2.3em; margin-bottom: 5px; font-weight: 700; }
        .hero p { color: var(--text-muted); margin-bottom: 30px; font-size: 1.1em; font-weight: 500;}
        .hero p strong { color: var(--accent-color); font-weight: 700; } 

        .input-wrapper { display: flex; gap: 10px; max-width: 850px; margin: 0 auto 20px; position: relative; align-items: center; }
        #mediaUrl {
            flex-grow: 1; padding: 18px 20px; padding-right: 50px; border: 2px solid var(--border-color); 
            border-radius: 10px; font-size: 1.1em; background-color: var(--bg-input); color: var(--text-main);
            transition: all 0.3s;
        }
        #mediaUrl:focus { border-color: var(--primary-color); box-shadow: 0 0 0 3px rgba(255, 64, 129, 0.4); outline: none; }
        #clearButton {
            position: absolute; right: 175px; top: 50%; transform: translateY(-50%); background: none; 
            border: none; color: var(--text-muted); font-size: 1.1em; cursor: pointer; padding: 5px 10px; 
            opacity: 0.7; transition: color 0.2s, opacity 0.2s; display: none; z-index: 5;
        }
        #clearButton:hover { color: var(--danger-color); opacity: 1; }
        .action-buttons { display: flex; gap: 10px; }
        .action-buttons button {
            padding: 18px 25px; border: none; border-radius: 10px; cursor: pointer; font-size: 1em; 
            font-weight: 600; transition: background-color 0.3s, transform 0.2s, box-shadow 0.3s;
            box-shadow: 0 5px 15px rgba(0,0,0,0.1);
        }
        #pasteButton { background-color: var(--secondary-color); color: white; }
        #pasteButton:hover { background-color: #30419d; transform: translateY(-2px); box-shadow: 0 7px 18px rgba(63, 81, 181, 0.3); }
        #downloadButton { background-color: var(--primary-color); color: white; }
        #downloadButton:hover:not(:disabled) { background-color: #d8346e; transform: translateY(-2px); box-shadow: 0 7px 18px rgba(255, 64, 129, 0.3); }
        #downloadButton:disabled { opacity: 0.5; cursor: not-allowed; transform: none; box-shadow: none; }
        
        /* RESULT AREA (Sama) */
        .result-area {
            margin-top: 30px; padding: 30px; background-color: var(--bg-input); border-radius: 10px; 
            border: 2px solid var(--primary-color); text-align: left; min-height: 60px;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2); transition: all 0.4s;
        }
        .result-area h4 { 
            color: var(--text-main); font-weight: 700; font-size: 1.3em; margin-top: 0; 
            margin-bottom: 25px; padding-bottom: 15px; border-bottom: 2px solid var(--border-color); 
        }
        .link-group { 
            display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px; 
        }
        .result-area a {
            padding: 15px; color: white; text-decoration: none; border-radius: 8px; font-weight: 600; 
            text-align: center; transition: all 0.3s, transform 0.2s; display: flex; align-items: center; 
            justify-content: center; box-shadow: 0 3px 8px rgba(0,0,0,0.2);
        }
        .result-area a:hover { opacity: 0.95; transform: translateY(-2px); box-shadow: 0 5px 10px rgba(0,0,0,0.3); }
        .result-area a.video-link { background-color: var(--primary-color); }
        .result-area a.music-link { background-color: #1ABC9C; } 
        .result-area a.image-link { background-color: var(--secondary-color); }
        .result-area a i { margin-right: 10px; font-size: 1.1em; }
        
        /* LOADING SPINNER (Sama) */
        .spinner {
            border: 4px solid var(--border-color); border-top: 4px solid var(--spinner-color);
            border-radius: 50%; width: 25px; height: 25px; animation: spin 1s linear infinite;
            margin-right: 15px;
        }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }

        /* KONTEN INFORMASI (Sama) */
        .content-section { padding: 40px 0; margin-top: 40px; }
        .content-section h3 {
            font-size: 1.8em; color: var(--text-main); margin-bottom: 25px; border-left: 5px solid var(--primary-color);
            padding-left: 15px; font-weight: 700;
        }
        .step-list { 
            counter-reset: step; list-style: none; padding-left: 0; display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 25px;
        }
        .step-list li { 
            margin-bottom: 0; padding: 25px; position: relative; background-color: var(--bg-card); 
            border-radius: 10px; box-shadow: 0 4px 10px rgba(0,0,0,0.15); border: 1px solid var(--border-color);
            transition: transform 0.3s, box-shadow 0.3s;
        }
        .step-list li:hover { transform: translateY(-5px); box-shadow: 0 8px 20px rgba(0,0,0,0.25); }
        .step-list li strong { color: var(--primary-color); font-weight: 700; display: block; margin-bottom: 5px; font-size: 1.1em;}
        .step-list li::before {
            content: counter(step); counter-increment: step; background-color: var(--secondary-color);
            color: white; width: 35px; height: 35px; border-radius: 50%; display: flex;
            justify-content: center; align-items: center; position: absolute; right: 20px; top: -15px;
            font-size: 1em; font-weight: 700; box-shadow: 0 3px 5px rgba(0,0,0,0.3); border: 2px solid var(--bg-card);
        }
        .feature-list { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: 20px;}
        .feature-list li { 
            flex: 1 1 calc(50% - 10px); min-width: 250px; background-color: var(--bg-card); 
            padding: 15px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            border-left: 5px solid var(--primary-color); color: var(--text-main); font-size: 1em;
            transition: all 0.3s;
        }
        .feature-list li:hover { border-left-color: var(--secondary-color); background-color: var(--bg-input); }
        .feature-list li i { 
            color: var(--primary-color); margin-right: 10px; font-size: 1.2em;
        }
        .feature-list li strong { font-weight: 700; color: var(--text-main); }


        /* --- KOMENTAR SECTION (Sama) --- */
        .comment-section { margin-top: 50px; padding-top: 40px; border-top: 1px solid var(--border-color); }
        .comment-section h3 {
            color: var(--secondary-color); border-left: 5px solid var(--secondary-color); 
            padding-bottom: 0; margin-bottom: 25px; font-size: 1.8em; padding-left: 15px;
        }
        #commentForm {
            background-color: var(--bg-card); padding: 30px; border-radius: 12px; margin-bottom: 40px;
            border: 1px solid var(--border-color); box-shadow: var(--shadow);
        }
        #commentForm input[type="text"], #commentForm textarea {
            width: 100%; padding: 15px; margin-bottom: 15px; border: 1px solid var(--border-color);
            border-radius: 8px; background-color: var(--bg-input); color: var(--text-main);
            font-size: 1em; transition: all 0.3s; resize: vertical;
        }
        #commentForm input:focus, #commentForm textarea:focus {
            border-color: var(--secondary-color); box-shadow: 0 0 0 3px rgba(63, 81, 181, 0.4); outline: none;
        }
        #commentForm button {
            background-color: var(--secondary-color); color: white; padding: 12px 25px;
            border-radius: 8px; font-weight: 600; box-shadow: 0 3px 8px rgba(0,0,0,0.2);
            transition: background-color 0.3s, transform 0.2s;
        }
        #commentForm button:hover { background-color: #30419d; transform: translateY(-1px); }
        .comment-item {
            background-color: var(--comment-bg); padding: 20px; border-radius: 8px; margin-bottom: 15px;
            border-left: 5px solid var(--accent-color); box-shadow: 0 2px 5px rgba(0,0,0,0.1);
        }
        .comment-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
        .comment-header strong { color: var(--accent-color); font-weight: 700; font-size: 1.1em; }
        .comment-header span { font-size: 0.8em; color: var(--text-muted); font-weight: 400; }
        .comment-body { margin-top: 0; color: var(--text-main); font-size: 1em; font-weight: 500;}
        
        /* FOOTER & KINERJA (Sama) */
        footer {
            margin-top: 50px; padding: 20px 0; background-color: var(--bg-card); border-top: 1px solid var(--primary-color);
            font-size: 0.9em; color: var(--text-muted); box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.1);
        }
        .footer-links a { color: var(--primary-color); text-decoration: none; margin: 0 10px; transition: color 0.3s; }
        .footer-links a:hover { color: var(--accent-color); text-decoration: underline; }
        #performancePanel {
            position: fixed; bottom: 20px; right: 20px; background-color: var(--bg-card); border: 1px solid var(--border-color);
            padding: 15px 20px; border-radius: 10px; box-shadow: var(--shadow); z-index: 100; font-size: 0.9em; transition: all 0.4s;
        }
        #performancePanel h5 { margin-top: 0; margin-bottom: 10px; color: var(--secondary-color); font-weight: 700; }
        #performancePanel p { margin: 5px 0; color: var(--text-muted); display: flex; justify-content: space-between; }
        #performancePanel .value { font-weight: 700; color: var(--text-main); margin-left: 10px; }


        /* --- NEW: PROMO MODAL POP-UP (Aesthetic & Unik) --- */
        .promo-modal {
            display: none; /* Default tersembunyi */
            position: fixed;
            z-index: 1000;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            overflow: auto;
            background-color: rgba(0, 0, 0, 0.9); /* Latar belakang gelap */
            backdrop-filter: blur(5px); /* Efek blur */
            transition: opacity 0.3s ease;
        }

        .modal-content {
            background-color: var(--modal-bg);
            color: var(--modal-text);
            margin: 10% auto; /* Jarak dari atas */
            padding: 30px;
            border: 5px solid var(--primary-color); /* Border menonjol */
            width: 90%; 
            max-width: 500px;
            border-radius: 20px; /* Sudut sangat melengkung */
            position: relative;
            box-shadow: 0 15px 35px rgba(255, 64, 129, 0.4); /* Shadow unik */
            text-align: center;
            animation: fadeInScale 0.4s ease-out;
        }
        
        .modal-content h2 {
            color: var(--primary-color);
            font-size: 2em;
            font-weight: 700;
            margin-bottom: 10px;
            text-transform: uppercase;
        }
        .modal-content p {
            font-size: 1.1em;
            margin-bottom: 25px;
            font-weight: 500;
            color: #C0C0C0;
        }

        .modal-content a.promo-button {
            background-color: var(--accent-color);
            color: white;
            padding: 15px 30px;
            text-decoration: none;
            border-radius: 10px;
            font-weight: 700;
            display: inline-block;
            transition: all 0.3s;
            box-shadow: 0 5px 15px rgba(0, 188, 212, 0.4);
        }
        .modal-content a.promo-button:hover {
            background-color: #00A9BE;
            transform: translateY(-2px);
            box-shadow: 0 7px 20px rgba(0, 188, 212, 0.6);
        }

        .close-button {
            color: #FFFFFF;
            font-size: 28px;
            font-weight: bold;
            position: absolute;
            top: 15px;
            right: 25px;
            cursor: pointer;
            transition: color 0.3s, transform 0.2s;
        }
        .close-button:hover,
        .close-button:focus {
            color: var(--danger-color);
            transform: rotate(90deg);
        }
        
        @keyframes fadeInScale {
            0% { transform: scale(0.8); opacity: 0; }
            100% { transform: scale(1); opacity: 1; }
        }
        /* --- END PROMO MODAL --- */


        /* Responsive Adjustments (Sama) */
        @media (max-width: 768px) {
            /* ... (CSS mobile sama) ... */
            .promo-modal { padding: 10px; }
            .modal-content { margin: 20% auto; padding: 20px; max-width: 95%; }
            .modal-content h2 { font-size: 1.6em; }
            .modal-content p { font-size: 1em; }
            .modal-content a.promo-button { padding: 12px 20px; font-size: 0.9em; }

            body { padding-top: 15px; }
            .hero { padding: 25px; margin-bottom: 30px; }
            .hero h2 { font-size: 1.8em; }
            .input-wrapper { flex-direction: column; align-items: stretch; }
            .action-buttons { flex-direction: row; justify-content: stretch; gap: 10px; width: 100%;}
            .action-buttons button { flex-grow: 1; padding: 15px 15px; }
            #clearButton { right: 10px; top: 15px; transform: none; padding: 10px; } 
            #mediaUrl { padding-right: 45px; }
            #performancePanel {
                width: calc(100% - 40px); left: 20px; right: 20px; bottom: 15px;
                border-radius: 10px;
            }
            .logo { font-size: 1.6em; }
            #modeToggle { right: 10px; padding: 8px; font-size: 1em; }
            .step-list { grid-template-columns: 1fr; }
            .step-list li { margin-left: 0; }
            .step-list li::before { right: 15px; top: -15px; }
            .feature-list li { flex: 1 1 100%; }
        }
    </style>
</head>
<body>
    <header>
        <div class="container">
            <a href="/" class="logo"><i class="fas fa-magic"></i> Teguh <span>Downloader</span></a>
            <button id="modeToggle" title="Toggle Mode Gelap/Terang">
                <i class="fas fa-sun"></i> 
            </button>
        </div>
    </header>

    <div class="container">
        
        <div class="hero">
            <h2>Download Media TikTok & Instagram</h2>
            <p>Alat paling <strong>cepat dan elegan</strong> untuk menyimpan Video, Reels, dan Foto **tanpa Watermark**. Sepenuhnya Responsif di Android, iPhone, dan Desktop.</p>

            <div class="input-wrapper">
                <input type="text" id="mediaUrl" placeholder="Tempel tautan TikTok atau Instagram di sini..." required>
                <button id="clearButton" title="Hapus Teks"><i class="fas fa-times"></i></button>
                <div class="action-buttons">
                    <button id="pasteButton" title="Tempel dari Clipboard">
                        <i class="fas fa-paste"></i> Tempel
                    </button>
                    <button id="downloadButton">
                        <i class="fas fa-arrow-down"></i> Unduh
                    </button>
                </div>
            </div>

            <div id="resultArea" class="result-area">
                <p style="color:var(--text-muted);"><i class="fas fa-info-circle"></i> Tempel tautan di atas dan tekan <strong>Unduh</strong> untuk mendapatkan tautan media Anda.</p>
            </div>
        </div>

        <div class="content-section">
            <div class="main-content">
                <h3>Panduan Penggunaan</h3>
                
                <p style="color:var(--text-muted); margin-bottom: 30px;">Ikuti langkah-langkah sederhana berikut untuk mulai mengunduh media Anda:</p>
                
                <ol class="step-list">
                    <li>
                        <strong>Salin Tautan</strong>
                        Dari aplikasi <strong>TikTok</strong> atau <strong>Instagram</strong>, temukan Video/Foto, ketuk ikon <strong>Bagikan</strong>, lalu pilih <strong>Salin Tautan</strong>.
                    </li>
                    <li>
                        <strong>Tempel di Input</strong>
                        Kembali ke halaman ini. Klik tombol <span style="background-color: var(--secondary-color); color: white; padding: 2px 5px; border-radius: 4px; font-weight: 600;"><i class="fas fa-paste"></i> Tempel</span>, atau masukkan tautan secara manual.
                    </li>
                    <li>
                        <strong>Dapatkan Tautan Unduh</strong>
                        Tekan tombol <span style="background-color: var(--primary-color); color: white; padding: 2px 5px; border-radius: 4px; font-weight: 600;"><i class="fas fa-arrow-down"></i> Unduh</span>. Tautan unduhan berkualitas akan tersedia dalam hitungan detik.
                    </li>
                </ol>

                <h3 style="margin-top: 50px;">Mengapa Teguh Downloader?</h3>
                <ul class="feature-list">
                    <li><i class="fas fa-check-circle"></i> <strong>Tanpa Watermark</strong>: Video bersih dari logo platform.</li>
                    <li><i class="fas fa-palette"></i> <strong>Desain Aesthetic</strong>: Tampilan rapi, elegan, dan didukung Mode Gelap/Terang sempurna.</li>
                    <li><i class="fas fa-share-alt"></i> <strong>Multi-Platform</strong>: Mendukung TikTok dan Instagram secara cerdas.</li>
                    <li><i class="fas fa-rocket"></i> <strong>Kinerja Cepat</strong>: Diukur dengan metrik Latensi API yang ditampilkan.</li>
                </ul>

            </div>
        </div>
        
        <div class="comment-section">
            <h3><i class="far fa-comments"></i> Kritik & Saran (Komentar)</h3>
            
            <form id="commentForm">
                <input type="text" id="usernameInput" placeholder="Nama atau Username Anda (Wajib)" required maxlength="30">
                <textarea id="commentInput" placeholder="Komentar Anda tentang layanan ini... (Maks 500 karakter)" rows="3" required maxlength="500"></textarea>
                <button type="submit"><i class="fas fa-paper-plane"></i> Kirim Komentar</button>
            </form>
            
            <ul id="commentList" class="comment-list">
                <p style="text-align: center; color: var(--text-muted); margin-top: 30px;">Memuat komentar...</p>
            </ul>
        </div>
    </div>

    <footer>
        <div class="container" style="text-align:center;">
            <p style="margin-bottom: 5px;">&copy; 2025 Teguh Downloader - Multi-Platform | Dibuat oleh Teguh</p>
            <div class="footer-links">
                <a href="#">FAQ</a> |
                <a href="#">Kontak</a> |
                <a href="#">Kebijakan Pribadi</a>
            </div>
        </div>
    </footer>

    <div id="performancePanel">
        <h5><i class="fas fa-tachometer-alt"></i> Kinerja API</h5>
        <p>Latensi Proses: <span id="latencyValue" class="value">N/A</span></p>
        <p>Status Server: <span id="serverStatus" class="value" style="color: #1ABC9C; font-weight: 700;">Aktif</span></p>
    </div>

    <div id="promoModal" class="promo-modal">
        <div class="modal-content">
            <span class="close-button" id="closeModal">&times;</span>
            <i class="fas fa-code fa-3x" style="color: var(--primary-color); margin-bottom: 15px;"></i>
            <h2>👋 Perhatian Pengembang!</h2>
            <p>Anda menyukai fungsionalitas dan desain ini? Lihatlah portofolio saya untuk lebih banyak proyek dan keahlian koding!</p>
            <a href="https://teguh.ct.ws" target="_blank" class="promo-button">
                <i class="fas fa-external-link-alt"></i> Kunjungi Portofolio Teguh
            </a>
            <p style="font-size: 0.8em; color: var(--text-muted); margin-top: 15px;">(Iklan ini hanya muncul sekali per sesi peramban.)</p>
        </div>
    </div>
    <script>
        // --- Elemen Baru ---
        const promoModal = document.getElementById('promoModal');
        const closeModal = document.getElementById('closeModal');
        
        // --- Elemen Lama (Disingkat) ---
        const urlInput = document.getElementById('mediaUrl');
        const downloadButton = document.getElementById('downloadButton');
        const pasteButton = document.getElementById('pasteButton'); 
        const clearButton = document.getElementById('clearButton');
        const resultArea = document.getElementById('resultArea');
        const modeToggle = document.getElementById('modeToggle'); 
        const latencyValue = document.getElementById('latencyValue'); 
        const commentForm = document.getElementById('commentForm');
        const commentList = document.getElementById('commentList'); 
        const localApiBaseUrl = '/api/download?url='; 

        // --- Mode Gelap/Terang Logic (Sama) ---
        function setMode(mode) {
            const isDarkMode = mode === 'dark';
            document.body.classList.toggle('light-mode', !isDarkMode);
            modeToggle.innerHTML = isDarkMode ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
            localStorage.setItem('theme', mode);
        }

        const savedTheme = localStorage.getItem('theme');
        if (savedTheme) {
            setMode(savedTheme);
        } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
            setMode('light');
        } else {
            setMode('dark');
        }
        modeToggle.addEventListener('click', () => {
            const currentMode = document.body.classList.contains('light-mode') ? 'light' : 'dark';
            setMode(currentMode === 'dark' ? 'light' : 'dark');
        });

        // --- Input, Clear, Paste Logic (Sama) ---
        urlInput.addEventListener('input', () => {
            clearButton.style.display = urlInput.value.length > 0 ? 'block' : 'none';
        });

        clearButton.addEventListener('click', () => {
            urlInput.value = '';
            clearButton.style.display = 'none';
            resultArea.innerHTML = '<p style="color:var(--text-muted);"><i class="fas fa-info-circle"></i> Tempel tautan di atas dan tekan <strong>Unduh</strong> untuk mendapatkan tautan media Anda.</p>';
            latencyValue.textContent = 'N/A';
        });
        
        pasteButton.addEventListener('click', async () => {
            try {
                const text = await navigator.clipboard.readText();
                if (text) {
                    urlInput.value = text.trim();
                    clearButton.style.display = 'block';
                }
            } catch (err) {
                resultArea.innerHTML = '<p class="error" style="color: var(--danger-color);"><i class="fas fa-times-circle"></i> <strong>Gagal membaca clipboard</strong>. Tempel tautan secara manual (pastikan menggunakan HTTPS jika diakses dari luar). </p>';
            }
        });


        // --- Download Logic (Sama) ---
        async function fetchAndDisplayDownloadLink() {
            const mediaUrl = urlInput.value.trim();
            
            if (!mediaUrl) {
                resultArea.innerHTML = '<p class="error" style="color: var(--danger-color);"><i class="fas fa-exclamation-circle"></i> Masukkan URL media!</p>';
                return;
            }

            resultArea.innerHTML = '<div class="loading" style="display: flex; justify-content: center; align-items: center; color: var(--text-main); font-weight: 600;"><div class="spinner"></div> Sedang memproses, mohon tunggu...</div>';
            downloadButton.disabled = true;
            latencyValue.textContent = 'Memproses...';

            const finalApiUrl = \`\${localApiBaseUrl}\${encodeURIComponent(mediaUrl)}\`;

            try {
                const response = await fetch(finalApiUrl);
                const responseText = await response.text();
                let data;
                
                try {
                    data = JSON.parse(responseText);
                } catch (jsonError) {
                    throw new Error(\`Gagal memparsing respons JSON. Status: \${response.status}.\`);
                }

                latencyValue.textContent = data.latency_ms ? \`\${data.latency_ms} ms\` : 'OK';

                if (!data.status || !data.result) {
                    const message = data.message || 'Tautan tidak valid atau API eksternal gagal memproses.';
                    resultArea.innerHTML = \`<p class="error" style="color: var(--danger-color);"><i class="fas fa-times-circle"></i> <strong>Gagal:</strong> \${message}</p>\`;
                    return;
                }

                const platform = data.platform || 'TIKTOK'; 
                const result = data.result;
                const title = (result.caption && result.caption.text ? result.caption.text.substring(0, 60) : (result.title || "Media Download")).trim();

                let htmlContent = \`<h4><i class="fas fa-download"></i> \${platform === 'INSTAGRAM' ? 'Instagram' : 'TikTok'} Hasil: "\${title}\${title.length >= 60 ? '...' : ''}"</h4>\`;
                htmlContent += \`<div class="link-group">\`;
                let foundLink = false;
                
                
                if (platform === 'TIKTOK') {
                    if (Array.isArray(result.data)) {
                        result.data.forEach((item) => {
                            if (item.url) {
                                let isVideo = item.url.includes('.mp4') || item.url.includes('.mov') || item.url.includes('play');
                                let type = isVideo ? 'Video' : 'Foto/Slide';
                                let quality = item.description || (item.url.includes('hdplay') ? "HD" : "SD");
                                
                                htmlContent += \`<a href="\${item.url}" download="\${title}_\${quality}_NoWM.\${isVideo ? 'mp4' : 'zip'}" target="_blank" class="\${isVideo ? 'video-link' : 'image-link'}">
                                    <i class="fas \${isVideo ? 'fa-video' : 'fa-images'}"></i> Unduh \${type} (\${quality})
                                </a>\`;
                                foundLink = true;
                            }
                        });
                    }
                    if (result.music_info && result.music_info.url) {
                         htmlContent += \`<a href="\${result.music_info.url}" download="\${title}_Music.mp3" target="_blank" class="music-link">
                            <i class="fas fa-music"></i> Unduh Musik (MP3)
                        </a>\`;
                        foundLink = true;
                    }

                } else if (platform === 'INSTAGRAM') {
                    const mediaLinks = Array.isArray(result.data) ? result.data : [];

                    mediaLinks.forEach((item, index) => {
                        if (item.url) {
                             let isVideo = item.type === 'video';
                             let typeLabel = isVideo ? 'Video/Reel' : 'Foto/Carousel';
                             let ext = isVideo ? 'mp4' : 'jpg';

                             htmlContent += \`<a href="\${item.url}" download="\${title}_\${index + 1}.\${ext}" target="_blank" class="\${isVideo ? 'video-link' : 'image-link'}">
                                <i class="fas \${isVideo ? 'fa-video' : 'fa-image'}"></i> Unduh \${typeLabel} \${mediaLinks.length > 1 ? index + 1 : ''}
                            </a>\`;
                            foundLink = true;
                        }
                    });
                    
                }

                
                htmlContent += '</div>'; 

                if (!foundLink) {
                     htmlContent = '<p class="error" style="color: var(--danger-color);"><i class="fas fa-exclamation-triangle"></i> <strong>Tidak Ditemukan:</strong> Tidak ada tautan unduhan yang valid ditemukan dari API. Coba tautan lain.</p>';
                }

                resultArea.innerHTML = htmlContent;

            } catch (error) {
                console.error('Terjadi kesalahan:', error);
                
                const errorData = error.response ? error.response.data : {};
                latencyValue.textContent = errorData.latency_ms ? \`\${errorData.latency_ms} ms (Gagal)\` : 'Error';

                resultArea.innerHTML = \`<p class="error" style="color: var(--danger-color);"><i class="fas fa-exclamation-triangle"></i> <strong>Gagal Memproses:</strong> \${error.message || 'Kesalahan jaringan atau server.'}</p>\`;
            } finally {
                downloadButton.disabled = false;
            }
        }

        downloadButton.addEventListener('click', fetchAndDisplayDownloadLink);
        urlInput.addEventListener('keypress', function(event) {
            if (event.key === 'Enter') {
                event.preventDefault(); 
                fetchAndDisplayDownloadLink();
            }
        });

        // --- Komentar Logic (Sama) ---
        
        function formatTimestamp(timestamp) {
            const date = new Date(timestamp);
            return date.toLocaleDateString('id-ID', {
                year: 'numeric', month: 'short', day: 'numeric',
                hour: '2-digit', minute: '2-digit'
            });
        }
        
        function renderComment(comment) {
            const li = document.createElement('li');
            li.className = 'comment-item';
            li.innerHTML = \`
                <div class="comment-header">
                    <strong><i class="fas fa-user-circle"></i> \${comment.username}</strong>
                    <span><i class="far fa-clock"></i> \${formatTimestamp(comment.timestamp)}</span>
                </div>
                <p class="comment-body">\${comment.comment}</p>
            \`;
            return li;
        }

        async function loadComments() {
            commentList.innerHTML = '<p style="text-align: center; color: var(--text-muted); margin-top: 30px;"><i class="fas fa-spinner fa-spin"></i> Memuat...</p>';
            try {
                const response = await fetch('/api/comments');
                const comments = await response.json();
                
                commentList.innerHTML = '';
                if (comments.length === 0) {
                    commentList.innerHTML = '<p style="text-align: center; color: var(--text-muted); margin-top: 30px;"><i class="fas fa-comment-dots"></i> Belum ada komentar. Jadilah yang pertama!</p>';
                } else {
                    comments.forEach(comment => {
                        commentList.appendChild(renderComment(comment));
                    });
                }
            } catch (error) {
                console.error("Gagal memuat komentar:", error);
                commentList.innerHTML = '<p class="error" style="text-align: center; margin-top: 30px; color: var(--danger-color);"><i class="fas fa-exclamation-triangle"></i> Gagal memuat komentar dari server.</p>';
            }
        }

        commentForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const usernameInput = document.getElementById('usernameInput');
            const commentInput = document.getElementById('commentInput');
            
            const username = usernameInput.value.trim();
            const comment = commentInput.value.trim();
            
            if (!username || !comment) {
                alert('Nama dan komentar tidak boleh kosong.');
                return;
            }
            
            const submitButton = commentForm.querySelector('button');
            submitButton.disabled = true;
            submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Mengirim...';
            
            try {
                const response = await fetch('/api/comments', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ username, comment }),
                });

                const data = await response.json();

                if (data.status) {
                    const newCommentElement = renderComment(data.comment);
                    if (commentList.querySelector('p')) {
                        commentList.innerHTML = '';
                    }
                    commentList.prepend(newCommentElement);
                    
                    usernameInput.value = '';
                    commentInput.value = '';
                    
                } else {
                    alert('Gagal mengirim komentar: ' + data.message);
                }

            } catch (error) {
                console.error('Error saat mengirim komentar:', error);
                alert('Terjadi kesalahan jaringan saat mengirim komentar.');
            } finally {
                submitButton.disabled = false;
                submitButton.innerHTML = '<i class="fas fa-paper-plane"></i> Kirim Komentar';
            }
        });
        
        // --- NEW: Promo Modal Logic ---
        function showPromoModal() {
            // Cek apakah user sudah melihatnya di sesi ini
            if (!sessionStorage.getItem('promoModalSeen')) {
                promoModal.style.display = 'block';
                // Tandai bahwa modal sudah dilihat
                sessionStorage.setItem('promoModalSeen', 'true'); 
            }
        }
        
        function hidePromoModal() {
            promoModal.style.display = 'none';
        }

        // Event listener untuk menutup modal
        closeModal.addEventListener('click', hidePromoModal);
        
        // Tutup modal jika user mengklik area di luar modal
        window.addEventListener('click', (event) => {
            if (event.target == promoModal) {
                hidePromoModal();
            }
        });

        // Jalankan saat DOM dimuat
        document.addEventListener('DOMContentLoaded', () => {
             loadComments();
             // Tampilkan modal setelah penundaan singkat untuk UX yang lebih baik
             setTimeout(showPromoModal, 2000); // Tampilkan setelah 2 detik
        });
        // --- END Promo Modal Logic ---

    </script>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html'); 
    res.send(htmlContent);
});


// --- Handler Error 404 (Sama) ---
app.use((req, res, next) => {
    res.status(404).json({
        status: false,
        message: `Endpoint tidak ditemukan: ${req.originalUrl}`
    });
});


// --- Jalankan Server (Sama) ---
app.listen(PORT, () => {
    console.log(`🚀 Teguh Downloader Server berjalan di http://localhost:${PORT}`);
});
