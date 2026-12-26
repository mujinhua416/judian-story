package com.judian.story;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Log;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.ValueCallback;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * 句点物语 Android 壳：本地 HTTP 服务托管打包好的 PWA 资源 + WebView + 原生 TTS/语音识别桥。
 * 纯 android.jar 实现，不依赖 AndroidX / Gradle，方便在只有命令行工具的环境里构建。
 */
public class MainActivity extends Activity {
    private static final String TAG = "JudianApp";
    private static final int MIN_PORT = 41731;
    private static final int MAX_PORT = 41745;
    private static final int REQ_RECORD_AUDIO = 4101;
    private static final int REQ_PICK_IMAGE = 4202;

    private WebView webView;
    private ServerSocket serverSocket;
    private ExecutorService serverPool;
    private final AtomicBoolean serverClosed = new AtomicBoolean(false);
    private int serverPort = MIN_PORT;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    // ---- native TTS ----
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private int ttsSeq = 0;
    private String pendingTtsId;
    private String pendingTtsText;
    private String pendingTtsLang = "en-US";
    private float pendingTtsRate = 0.95f;
    private float pendingTtsPitch = 1f;

    // ---- native speech recognition ----
    private ValueCallback<Uri[]> filePathCallback;
    private SpeechRecognizer recognizer;
    private int speechSessionCounter = 0;
    private int activeSpeechSession = -1;
    private int pendingSpeechSession = -1;
    private String pendingSpeechLanguage = "en-US";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.parseColor("#1e2d26"));
        getWindow().setNavigationBarColor(Color.parseColor("#f5f1e7"));
        try {
            startServer();
        } catch (IOException error) {
            Log.e(TAG, "local server failed", error);
            Toast.makeText(this, "本地资源服务启动失败，请重新打开应用", Toast.LENGTH_LONG).show();
            finish();
            return;
        }
        setupWebView();
        initTts();
        // 更新 APK 后，不再让旧版 WebView 缓存/旧 Service Worker 复用旧的 index 与已换名的 JS/CSS 资源。
        String startUrl = "http://127.0.0.1:" + serverPort + "/index.html?appv=" + System.currentTimeMillis();
        webView.loadUrl(startUrl);
    }

    @SuppressWarnings("SetJavaScriptEnabled")
    private void setupWebView() {
        WebView.setWebContentsDebuggingEnabled(true);
        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#f5f1e7"));
        webView.setLayoutParams(new android.widget.FrameLayout.LayoutParams(
                android.view.ViewGroup.LayoutParams.MATCH_PARENT, android.view.ViewGroup.LayoutParams.MATCH_PARENT));
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setUserAgentString(settings.getUserAgentString() + " JudianAndroid/1.0.1");
        webView.addJavascriptInterface(new Bridge(), "JudianNative");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith("http://127.0.0.1:" + serverPort + "/")) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Exception ignored) {}
                return true;
            }
        });
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                try {
                    for (String resource : request.getResources()) {
                        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)) {
                            if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                                request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                                return;
                            }
                        }
                    }
                } catch (Exception ignored) {}
                request.deny();
            }
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) {
                    try { filePathCallback.onReceiveValue(null); } catch (Exception ignored) {}
                }
                filePathCallback = callback;
                try {
                    Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("image/*");
                    intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, false);
                    startActivityForResult(Intent.createChooser(intent, "选择立绘图片"), REQ_PICK_IMAGE);
                    return true;
                } catch (Exception error) {
                    Log.w(TAG, "image chooser failed", error);
                    filePathCallback = null;
                    return false;
                }
            }
            @Override
            public boolean onConsoleMessage(android.webkit.ConsoleMessage message) {
                Log.d("JudianWeb", message.message() + " (" + message.sourceId() + ":" + message.lineNumber() + ")");
                return true;
            }
        });
        setContentView(webView);
    }

    // ============================ local HTTP server ============================

    private void startServer() throws IOException {
        IOException last = null;
        for (int port = MIN_PORT; port <= MAX_PORT; port++) {
            try {
                ServerSocket candidate = new ServerSocket();
                candidate.setReuseAddress(true);
                candidate.bind(new InetSocketAddress(InetAddress.getByName("127.0.0.1"), port), 64);
                serverSocket = candidate;
                serverPort = port;
                break;
            } catch (IOException error) {
                last = error;
            }
        }
        if (serverSocket == null) throw last != null ? last : new IOException("no local port available");
        serverPool = Executors.newCachedThreadPool();
        Thread acceptThread = new Thread(() -> {
            while (!serverClosed.get()) {
                try {
                    Socket client = serverSocket.accept();
                    serverPool.execute(() -> serveClient(client));
                } catch (IOException error) {
                    if (!serverClosed.get()) Log.w(TAG, "accept failed", error);
                    break;
                }
            }
        }, "judian-http");
        acceptThread.setDaemon(true);
        acceptThread.start();
    }

    private void serveClient(Socket socket) {
        try (Socket client = socket) {
            client.setSoTimeout(8000);
            InputStream in = new BufferedInputStream(client.getInputStream());
            OutputStream out = client.getOutputStream();
            String requestLine = readLine(in);
            if (requestLine == null) return;
            // drain request headers
            for (int i = 0; i < 80; i++) {
                String header = readLine(in);
                if (header == null || header.isEmpty()) break;
            }
            String[] parts = requestLine.split(" ");
            if (parts.length < 2) return;
            String method = parts[0];
            if (!"GET".equals(method) && !"HEAD".equals(method)) {
                writeStatus(out, 405, "Method Not Allowed");
                return;
            }
            String target = parts[1];
            int query = target.indexOf('?');
            if (query >= 0) target = target.substring(0, query);
            int hash = target.indexOf('#');
            if (hash >= 0) target = target.substring(0, hash);
            try { target = URLDecoder.decode(target, "UTF-8"); } catch (Exception ignored) {}
            if (!target.startsWith("/")) target = "/" + target;
            String path = target.substring(1);
            if (path.isEmpty() || path.endsWith("/")) path += "index.html";
            if (path.contains("..")) { writeStatus(out, 400, "Bad Request"); return; }
            InputStream asset = null;
            try {
                asset = getAssets().open("www/" + path);
            } catch (IOException missing) {
                // 只给缺少的 favicon.ico 静默 404；其它情况也返回 404，避免把路径错误伪装成首页
                writeStatus(out, 404, "Not Found");
                return;
            }
            byte[] data = readAll(asset);
            asset.close();
            String mime = mimeType(path);
            String head = "HTTP/1.1 200 OK\r\n" +
                    "Content-Type: " + mime + (mime.startsWith("text/") || mime.equals("application/manifest+json") ? "; charset=utf-8" : "") + "\r\n" +
                    "Content-Length: " + data.length + "\r\n" +
                    "Cache-Control: " + (path.endsWith(".html") || path.endsWith("sw.js") || path.endsWith(".webmanifest") ? "no-store, max-age=0" : "no-cache") + "\r\n" +
                    "X-Content-Type-Options: nosniff\r\n" +
                    "Connection: close\r\n\r\n";
            out.write(head.getBytes(StandardCharsets.US_ASCII));
            if (!"HEAD".equals(method)) out.write(data);
            out.flush();
        } catch (Exception error) {
            Log.d(TAG, "http client error: " + error.getMessage());
        }
    }

    private static String readLine(InputStream in) throws IOException {
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        int b;
        while ((b = in.read()) != -1) {
            if (b == '\n') break;
            if (b != '\r') buf.write(b);
            if (buf.size() > 8192) break;
        }
        if (b == -1 && buf.size() == 0) return null;
        return new String(buf.toByteArray(), StandardCharsets.UTF_8);
    }

    private static byte[] readAll(InputStream in) throws IOException {
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        byte[] chunk = new byte[16384];
        int n;
        while ((n = in.read(chunk)) != -1) buf.write(chunk, 0, n);
        return buf.toByteArray();
    }

    private static void writeStatus(OutputStream out, int code, String reason) throws IOException {
        String body = code + " " + reason;
        String head = "HTTP/1.1 " + code + " " + reason + "\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Length: " + body.getBytes(StandardCharsets.UTF_8).length + "\r\nConnection: close\r\n\r\n";
        out.write(head.getBytes(StandardCharsets.US_ASCII));
        out.write(body.getBytes(StandardCharsets.UTF_8));
        out.flush();
    }

    private static String mimeType(String path) {
        String lower = path.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "text/javascript";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".webmanifest") || lower.endsWith(".manifest")) return "application/manifest+json";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".ico")) return "image/x-icon";
        if (lower.endsWith(".woff2")) return "font/woff2";
        if (lower.endsWith(".woff")) return "font/woff";
        if (lower.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    // ============================ native TTS ============================

    private void initTts() {
        tts = new TextToSpeech(getApplicationContext(), status -> mainHandler.post(() -> {
            if (status == TextToSpeech.SUCCESS) {
                ttsReady = true;
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String utteranceId) { dispatchTts(utteranceId, "start", null); }
                    @Override public void onDone(String utteranceId) { dispatchTts(utteranceId, "end", null); }
                    @Override public void onStop(String utteranceId, boolean interrupted) { dispatchTts(utteranceId, "end", null); }
                    @Override @SuppressWarnings("deprecation") public void onError(String utteranceId) { dispatchTts(utteranceId, "error", "tts-error"); }
                    @Override public void onError(String utteranceId, int errorCode) { dispatchTts(utteranceId, "error", "tts-error"); }
                });
                if (pendingTtsId != null) {
                    String id = pendingTtsId;
                    String text = pendingTtsText;
                    String lang = pendingTtsLang;
                    float rate = pendingTtsRate;
                    float pitch = pendingTtsPitch;
                    pendingTtsId = null;
                    speakNow(id, text, lang, rate, pitch);
                }
            } else {
                ttsReady = false;
                if (pendingTtsId != null) dispatchTts(pendingTtsId, "error", "init-failed");
            }
        }));
    }

    private void speakNow(String id, String text, String lang, float rate, float pitch) {
        if (tts == null) { dispatchTts(id, "error", "init-failed"); return; }
        if (text == null) text = "";
        text = text.trim();
        if (text.isEmpty()) { dispatchTts(id, "end", null); return; }
        Locale locale = (lang != null && lang.toLowerCase(Locale.ROOT).startsWith("en-gb")) ? Locale.UK : Locale.US;
        int languageResult = tts.setLanguage(locale);
        if (languageResult == TextToSpeech.LANG_MISSING_DATA || languageResult == TextToSpeech.LANG_NOT_SUPPORTED) {
            // 系统没有对应英语语音包时，退回默认语言，至少把发音读出来
            int fallback = tts.setLanguage(Locale.ENGLISH);
            if (fallback == TextToSpeech.LANG_MISSING_DATA || fallback == TextToSpeech.LANG_NOT_SUPPORTED) {
                dispatchTts(id, "error", "language-not-supported");
                return;
            }
        }
        tts.setSpeechRate(Math.max(0.5f, Math.min(1.6f, rate)));
        tts.setPitch(Math.max(0.6f, Math.min(1.6f, pitch)));
        int result = tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, id);
        if (result != TextToSpeech.SUCCESS) dispatchTts(id, "error", "speak-failed");
    }

    private void dispatchTts(final String id, final String type, final String code) {
        runOnUiThread(() -> {
            if (webView == null) return;
            try {
                JSONObject payload = new JSONObject();
                payload.put("id", id);
                payload.put("type", type);
                if (code != null) payload.put("error", code);
                webView.evaluateJavascript("window.__judianNativeTtsEvent && window.__judianNativeTtsEvent(" + payload.toString() + ")", null);
            } catch (Exception error) { Log.w(TAG, "tts dispatch failed", error); }
        });
    }

    // ============================ native speech recognition ============================

    private int startSpeechSession(String language) {
        final int session = ++speechSessionCounter;
        final String lang = (language != null && language.toLowerCase(Locale.ROOT).startsWith("en-gb")) ? "en-GB" : "en-US";
        runOnUiThread(() -> {
            pendingSpeechSession = session;
            pendingSpeechLanguage = lang;
            if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_RECORD_AUDIO);
            } else {
                startRecognitionInternal(session, lang);
            }
        });
        return session;
    }

    private void startRecognitionInternal(final int session, String language) {
        releaseRecognizer();
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            dispatchSpeech(session, "error", null, "service-not-allowed");
            postSpeechEnd(session);
            return;
        }
        activeSpeechSession = session;
        try {
            recognizer = SpeechRecognizer.createSpeechRecognizer(this);
            recognizer.setRecognitionListener(new JudianRecognitionListener(session));
            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, language);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, language);
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
            intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
            recognizer.startListening(intent);
        } catch (Exception error) {
            Log.w(TAG, "speech start failed", error);
            dispatchSpeech(session, "error", null, "start-failed");
            postSpeechEnd(session);
            releaseRecognizer();
        }
    }

    private void stopSpeechSession() {
        runOnUiThread(() -> {
            if (recognizer != null) {
                try { recognizer.stopListening(); } catch (Exception ignored) {}
            }
        });
    }

    private void postSpeechEnd(final int session) {
        mainHandler.postDelayed(() -> dispatchSpeech(session, "end", null, null), 70);
    }

    private void dispatchSpeech(final int session, final String type, final String text, final String code) {
        runOnUiThread(() -> {
            if (webView == null) return;
            try {
                JSONObject payload = new JSONObject();
                payload.put("session", session);
                payload.put("type", type);
                if (text != null) payload.put("text", text);
                if (code != null) payload.put("error", code);
                webView.evaluateJavascript("window.__judianNativeSpeechEvent && window.__judianNativeSpeechEvent(" + payload.toString() + ")", null);
            } catch (Exception error) { Log.w(TAG, "speech dispatch failed", error); }
        });
    }

    private void finishSpeechSession(int session) {
        if (activeSpeechSession == session) activeSpeechSession = -1;
        releaseRecognizer();
    }

    private void releaseRecognizer() {
        if (recognizer != null) {
            try { recognizer.cancel(); } catch (Exception ignored) {}
            try { recognizer.destroy(); } catch (Exception ignored) {}
            recognizer = null;
        }
        activeSpeechSession = -1;
    }

    private String speechErrorCode(int error) {
        switch (error) {
            case SpeechRecognizer.ERROR_AUDIO: return "audio-capture";
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS: return "not-allowed";
            case SpeechRecognizer.ERROR_NETWORK:
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
            case SpeechRecognizer.ERROR_SERVER:
            case SpeechRecognizer.ERROR_SERVER_DISCONNECTED:
            case SpeechRecognizer.ERROR_TOO_MANY_REQUESTS: return "network";
            case SpeechRecognizer.ERROR_NO_MATCH:
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT: return "no-speech";
            case SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED:
            case SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE: return "language-not-supported";
            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY: return "service-not-allowed";
            default: return "unknown";
        }
    }

    private class JudianRecognitionListener implements RecognitionListener {
        private final int session;
        private String latestText = "";
        private boolean finished = false;

        JudianRecognitionListener(int session) { this.session = session; }

        @Override public void onReadyForSpeech(Bundle params) { dispatchSpeech(session, "start", null, null); }
        @Override public void onBeginningOfSpeech() {}
        @Override public void onRmsChanged(float rmsdB) {}
        @Override public void onBufferReceived(byte[] buffer) {}
        @Override public void onEndOfSpeech() {}
        @Override public void onEvent(int eventType, Bundle params) {}

        @Override public void onPartialResults(Bundle partialResults) {
            if (session != activeSpeechSession || finished) return;
            String text = firstResult(partialResults);
            if (text != null && !text.isEmpty()) {
                latestText = text;
                dispatchSpeech(session, "partial", text, null);
            }
        }

        @Override public void onResults(Bundle results) {
            if (session != activeSpeechSession || finished) return;
            finished = true;
            String text = firstResult(results);
            if ((text == null || text.isEmpty()) && !latestText.isEmpty()) text = latestText;
            dispatchSpeech(session, "final", text == null ? "" : text, null);
            finishSpeechSession(session);
            postSpeechEnd(session);
        }

        @Override public void onError(int error) {
            if (session != activeSpeechSession || finished) return;
            finished = true;
            dispatchSpeech(session, "error", null, speechErrorCode(error));
            finishSpeechSession(session);
            postSpeechEnd(session);
        }

        private String firstResult(Bundle bundle) {
            if (bundle == null) return null;
            ArrayList<String> matches = bundle.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            if (matches == null || matches.isEmpty()) return null;
            return matches.get(0);
        }
    }

    // ============================ JS bridge ============================

    private class Bridge {
        @JavascriptInterface
        public String speak(final String text, final String lang, final double rate, final double pitch) {
            final String id = "t" + (++ttsSeq);
            runOnUiThread(() -> {
                pendingTtsId = id;
                pendingTtsText = text;
                pendingTtsLang = lang == null ? "en-US" : lang;
                pendingTtsRate = (float) rate;
                pendingTtsPitch = (float) pitch;
                if (ttsReady) {
                    pendingTtsId = null;
                    speakNow(id, text, pendingTtsLang, pendingTtsRate, pendingTtsPitch);
                }
            });
            return id;
        }

        @JavascriptInterface
        public void stopTts() {
            runOnUiThread(() -> {
                pendingTtsId = null;
                if (tts != null) tts.stop();
            });
        }

        @JavascriptInterface
        public int startSpeech(final String language) {
            return startSpeechSession(language);
        }

        @JavascriptInterface
        public void stopSpeech() {
            stopSpeechSession();
        }

        @JavascriptInterface
        public boolean hasNativeShell() { return true; }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != REQ_RECORD_AUDIO) return;
        int session = pendingSpeechSession;
        pendingSpeechSession = -1;
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            if (session >= 0) startRecognitionInternal(session, pendingSpeechLanguage);
        } else {
            if (session >= 0) {
                dispatchSpeech(session, "error", null, "not-allowed");
                postSpeechEnd(session);
            }
        }
    }

    // ============================ lifecycle ============================

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQ_PICK_IMAGE) return;
        if (filePathCallback == null) return;
        Uri[] results = null;
        if (resultCode == RESULT_OK && data != null && data.getData() != null) {
            results = new Uri[]{data.getData()};
        }
        filePathCallback.onReceiveValue(results);
        filePathCallback = null;
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (tts != null) { try { tts.stop(); } catch (Exception ignored) {} }
        releaseRecognizer();
        if (webView != null) webView.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (filePathCallback != null) {
            try { filePathCallback.onReceiveValue(null); } catch (Exception ignored) {}
            filePathCallback = null;
        }
        serverClosed.set(true);
        try { if (serverSocket != null) serverSocket.close(); } catch (IOException ignored) {}
        if (serverPool != null) serverPool.shutdownNow();
        releaseRecognizer();
        if (tts != null) { try { tts.stop(); tts.shutdown(); } catch (Exception ignored) {} }
        if (webView != null) {
            try { webView.stopLoading(); webView.destroy(); } catch (Exception ignored) {}
            webView = null;
        }
        super.onDestroy();
    }
}