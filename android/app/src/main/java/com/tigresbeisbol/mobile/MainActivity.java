package com.tigresbeisbol.mobile;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.JavascriptInterface;
import android.provider.MediaStore;
import android.content.ContentValues;
import android.util.Base64;
import android.util.Log;
import java.io.OutputStream;
import java.io.File;
import java.io.FileOutputStream;
import android.widget.Toast;

public class MainActivity extends Activity {
    private WebView webView;
    private ValueCallback<Uri[]> fileCallback;
    private static final int FILE_CHOOSER_REQUEST = 4102;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(android.graphics.Color.rgb(10,10,10));
        getWindow().setNavigationBarColor(android.graphics.Color.BLACK);
        webView = new WebView(this);
        setContentView(webView);
        // Solo los APK debug de prueba exponen DevTools para la auditoría E2E del WebView.
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setSupportMultipleWindows(false);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, false);
        webView.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("https".equals(uri.getScheme()) && ("lachapabeisbol-lab.github.io".equals(uri.getHost()) || "cdn.jsdelivr.net".equals(uri.getHost()))) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (ActivityNotFoundException ignored) {}
                return true;
            }
        });

    webView.addJavascriptInterface(new DescargasTigres(), "TigresAndroid");
        webView.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                Log.i("TigresFileChooser", "onShowFileChooser invoked; acceptTypes=" + java.util.Arrays.toString(params.getAcceptTypes()));
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                // ACTION_OPEN_DOCUMENT es más consistente en Android 13/14/15 que el
                // intent genérico devuelto por WebChromeClient para inputs file ocultos.
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/json", "text/plain"});
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                try {
                    startActivityForResult(intent, FILE_CHOOSER_REQUEST);
                    Log.i("TigresFileChooser", "Document picker launched");
                } catch (ActivityNotFoundException e) {
                    fileCallback = null;
                    Log.e("TigresFileChooser", "No document picker activity", e);
                    Toast.makeText(MainActivity.this, "No se encontró un selector de archivos", Toast.LENGTH_LONG).show();
                    return false;
                }
                return true;
            }
        });
        webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) -> {
            try {
                DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
                request.setMimeType(mimeType);
                String cookies = CookieManager.getInstance().getCookie(url);
                if (cookies != null) request.addRequestHeader("cookie", cookies);
                request.addRequestHeader("User-Agent", userAgent);
                request.setTitle("Descarga Tigres");
                request.setDescription("Guardando archivo");
                request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, "Tigres-" + System.currentTimeMillis() + "-" + (mimeType == null ? "archivo" : mimeType.replace("/", "-")));
                ((DownloadManager)getSystemService(DOWNLOAD_SERVICE)).enqueue(request);
                Toast.makeText(this, "Descarga iniciada", Toast.LENGTH_SHORT).show();
            } catch (Exception e) { Toast.makeText(this, "No se pudo iniciar la descarga", Toast.LENGTH_LONG).show(); }
        });
        if (getIntent().getBooleanExtra("android_pitcher_test", false)) {
            webView.loadUrl("file:///android_asset/www/android-pitcher-test.html");
        } else if (state == null) webView.loadUrl(BuildConfig.START_URL);
        else webView.restoreState(state);
    }


    private class DescargasTigres {
        @JavascriptInterface public void guardarArchivo(String nombre, String mime, String base64) {
            runOnUiThread(() -> {
                try {
                    String seguro = (nombre == null ? "Tigres-archivo.json" : nombre).replaceAll("[^A-Za-z0-9._-]", "_");
                    String tipo = (mime == null || mime.isEmpty()) ? "application/octet-stream" : mime;
                    byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                    if (android.os.Build.VERSION.SDK_INT >= 29) {
                        ContentValues values = new ContentValues();
                        values.put(MediaStore.Downloads.DISPLAY_NAME, seguro);
                        values.put(MediaStore.Downloads.MIME_TYPE, tipo);
                        values.put(MediaStore.Downloads.IS_PENDING, 1);
                        values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                        Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                        if (uri == null) throw new IllegalStateException("No se pudo crear el archivo");
                        try (OutputStream out = getContentResolver().openOutputStream(uri)) { if (out == null) throw new IllegalStateException("No se pudo escribir el archivo"); out.write(bytes); }
                        values.clear(); values.put(MediaStore.Downloads.IS_PENDING, 0); getContentResolver().update(uri, values, null, null);
                    } else {
                        File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS); if (dir == null) throw new IllegalStateException("Carpeta de descargas no disponible");
                        try (FileOutputStream out = new FileOutputStream(new File(dir, seguro))) { out.write(bytes); }
                    }
                    Toast.makeText(MainActivity.this, "Archivo guardado en Descargas: " + seguro, Toast.LENGTH_LONG).show();
                } catch (Exception e) { Toast.makeText(MainActivity.this, "No se pudo guardar el archivo: " + e.getMessage(), Toast.LENGTH_LONG).show(); }
            });
        }
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST && fileCallback != null) {
            Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
            Log.i("TigresFileChooser", "Picker result=" + resultCode + ", selected=" + (results == null ? 0 : results.length));
            fileCallback.onReceiveValue(results);
            fileCallback = null;
        }
    }
    @Override protected void onSaveInstanceState(Bundle outState) { webView.saveState(outState); super.onSaveInstanceState(outState); }
    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }
    @Override protected void onDestroy() {
        if (fileCallback != null) fileCallback.onReceiveValue(null);
        if (webView != null) { webView.destroy(); webView = null; }
        super.onDestroy();
    }
}
