package io.finanzas.rapido;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.NotificationManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.JsResult;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONException;
import org.json.JSONObject;
import org.json.JSONTokener;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * La app: la web (assets/index.html) dentro de un WebView, con los datos en el almacenamiento privado (ver DataFile).
 * Android conserva esa carpeta al actualizar con el mismo paquete y la misma clave.
 */
public class MainActivity extends Activity {
    static final String EXTRA_HASH = "hash";
    private static final String PAGE = "file:///android_asset/index.html";
    private static final int REQ_EXPORT = 1, REQ_IMPORT = 2, REQ_FILE = 3;
    private static final int MAX_IMPORT = 20_000_000;

    WebView web;
    private DataFile data;
    private boolean loaded;
    private final List<String> queued = new ArrayList<>(); // JS a la espera de que cargue la página
    private ValueCallback<Uri[]> fileCallback;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        data = new DataFile(getFilesDir(), MainActivity::isObject);

        web = new WebView(this);
        web.setBackgroundColor(popup() ? Color.TRANSPARENT : getColor(R.color.bg));
        if (popup()) web.setAlpha(0); // hasta ready()
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true); // solo para las páginas de file:///android_asset/
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setAllowContentAccess(true); // el selector de archivos devuelve content://; la CSP impide cargarlos en la página

        web.addJavascriptInterface(new Bridge(this), "Android");
        web.setWebChromeClient(new Chrome(this));
        web.setWebViewClient(new Client(this));
        setContentView(web);
        // Al recrearse no se repite el enlace.
        String hash = state == null ? takeHash(getIntent()) : null;
        web.loadUrl(hash == null ? PAGE : PAGE + hash);
    }

    /** El enlace que trae el intent, solo una vez. La actividad es exportada: solo vale para rellenar el formulario. */
    static String takeHash(Intent i) {
        if (i == null || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return null;
        String h = i.getStringExtra(EXTRA_HASH);
        i.removeExtra(EXTRA_HASH);
        return h != null && (h.startsWith("#nuevo") || h.startsWith("#pagos=")) ? h : null;
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        String hash = takeHash(intent);
        if (hash != null) js("location.hash = " + quote(hash));
    }

    /** La ventanita del widget es esta misma pantalla en pequeño (ver QuickActivity). */
    boolean popup() {
        return false;
    }

    /** Sale de la pantalla cuando la página no tiene nada más que cerrar. */
    void leave() {
        moveTaskToBack(true);
    }

    void showKeyboard() {
    }

    /** Ejecuta en la página, o cuando termine de cargar. */
    void js(String code) {
        if (loaded) web.evaluateJavascript(code, null);
        else queued.add(code);
    }

    private void pageReady() {
        loaded = true;
        web.setAlpha(1);
        for (String code : queued) web.evaluateJavascript(code, null);
        queued.clear();
    }

    private static String quote(String s) {
        // U+2028 y U+2029 cortan la línea en JavaScript antiguo.
        return JSONObject.quote(s).replace(String.valueOf((char) 0x2028), "\\u2028")
            .replace(String.valueOf((char) 0x2029), "\\u2029");
    }

    static boolean isObject(String s) {
        try {
            JSONTokener t = new JSONTokener(s);
            return t.nextValue() instanceof JSONObject && t.nextClean() == 0;
        } catch (JSONException e) {
            return false;
        }
    }

    private static final class Client extends WebViewClient {
        private final MainActivity app;

        Client(MainActivity app) {
            this.app = app;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return !request.getUrl().toString().startsWith("file:///android_asset/");
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            if (view == app.web) app.pageReady();
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (view == app.web) {
                app.closeWeb();
                app.recreate();
            }
            return true;
        }
    }

    private static final class Chrome extends WebChromeClient {
        private final MainActivity app;

        Chrome(MainActivity app) {
            this.app = app;
        }

        @Override
        public boolean onJsConfirm(WebView view, String url, String message, JsResult result) {
            return app.dialog(message, result, true);
        }

        @Override
        public boolean onJsAlert(WebView view, String url, String message, JsResult result) {
            return app.dialog(message, result, false);
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            app.chooseFile(callback, params.getAcceptTypes());
            return true;
        }
    }

    /** confirm() y alert() sin el título «file://». El resultado se resuelve siempre. */
    private boolean dialog(String message, JsResult result, boolean ask) {
        if (isFinishing()) {
            result.cancel();
            return true;
        }
        AlertDialog.Builder b = new AlertDialog.Builder(this).setMessage(message)
            .setPositiveButton(android.R.string.ok, (d, w) -> result.confirm())
            .setOnCancelListener(d -> result.cancel());
        if (ask) b.setNegativeButton(android.R.string.cancel, (d, w) -> result.cancel());
        b.show();
        return true;
    }

    private void chooseFile(ValueCallback<Uri[]> callback, String[] accept) {
        endFileChoice(null);
        fileCallback = callback;
        String type = "*/*";
        if (accept != null) for (String a : accept) if (a.startsWith("image/")) type = "image/*";
        Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type);
        try {
            startActivityForResult(i, REQ_FILE);
        } catch (ActivityNotFoundException e) {
            endFileChoice(null);
        }
    }

    private void endFileChoice(Uri[] picked) {
        if (fileCallback == null) return;
        ValueCallback<Uri[]> c = fileCallback;
        fileCallback = null;
        c.onReceiveValue(picked);
    }

    /** Lo que la página llama como «Android». Llega en otro hilo. */
    private static final class Bridge {
        private final MainActivity app;

        Bridge(MainActivity app) {
            this.app = app;
        }

        @JavascriptInterface
        public String load() {
            return app.data.load();
        }

        @JavascriptInterface
        public boolean save(String json) {
            return app.data.save(json);
        }

        @JavascriptInterface
        public void exportBackup(String json, String fileName) {
            app.runOnUiThread(() -> app.export(json, fileName));
        }

        @JavascriptInterface
        public void importBackup() {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
            app.runOnUiThread(() -> app.pick(i, REQ_IMPORT));
        }

        @JavascriptInterface
        public void toast(String msg) {
            app.runOnUiThread(() -> Toast.makeText(app, msg, Toast.LENGTH_SHORT).show());
        }

        @JavascriptInterface
        public void exit() {
            app.runOnUiThread(app::leave);
        }

        /** Si otra pantalla ha guardado datos que esta no ha leído. */
        @JavascriptInterface
        public boolean dataChanged() {
            return app.data.changed();
        }

        @JavascriptInterface
        public boolean popup() {
            return app.popup();
        }

        /** La ventanita ya está pintada: se puede enseñar. */
        @JavascriptInterface
        public void ready() {
            app.runOnUiThread(() -> {
                if (app.web != null) app.web.setAlpha(1);
            });
        }

        @JavascriptInterface
        public void showKeyboard() {
            app.runOnUiThread(app::showKeyboard);
        }

        @JavascriptInterface
        public void openApp() {
            app.runOnUiThread(() -> {
                Links.open(app, MainActivity.class, null);
                if (app.popup()) app.leave();
            });
        }

        /** [[hora en ms, céntimos, "comercio", "normal"|"coche"|"ahorros"], …] de los pagos por apuntar. */
        @JavascriptInterface
        public String pendingPayments() {
            Store store = new Store(app);
            return Links.json(store, store.pending()).toString();
        }

        /** false si tiene permiso para leer los avisos pero Android no la ha conectado. */
        @JavascriptInterface
        public boolean listening() {
            return !PaymentListener.broken(app);
        }

        /** "ms,ms": ya apuntados o descartados en la página. */
        @JavascriptInterface
        public void paymentsDone(String list) {
            Set<Long> ids = new HashSet<>();
            for (String part : String.valueOf(list).split(",")) {
                try {
                    ids.add(Long.parseLong(part.trim()));
                } catch (NumberFormatException e) {
                    // Lo que no sea una hora se ignora.
                }
            }
            new Store(app).markSent(ids);
            NotificationManager nm = app.getSystemService(NotificationManager.class);
            for (long t : ids) nm.cancel(Notices.id(t));
            QuickWidget.refresh(app);
        }

        @JavascriptInterface
        public void openAlerts() {
            app.runOnUiThread(() -> app.startActivity(new Intent(app, AlertsActivity.class)));
        }

        @JavascriptInterface
        public void setBars(String color) {
            if (app.popup() || color == null || !color.matches("#[0-9a-fA-F]{6}")) return;
            app.runOnUiThread(() -> app.bars(Color.parseColor(color)));
        }
    }

    @SuppressWarnings("deprecation")
    private void bars(int color) {
        getWindow().setStatusBarColor(color);
        getWindow().setNavigationBarColor(color);
        // Iconos oscuros sobre fondos claros y al revés.
        int light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        View decor = getWindow().getDecorView();
        int flags = decor.getSystemUiVisibility();
        boolean pale = 299 * Color.red(color) + 587 * Color.green(color) + 114 * Color.blue(color) > 150_000;
        decor.setSystemUiVisibility(pale ? flags | light : flags & ~light);
    }

    /** La copia se deja en la caché: así se escribe aunque Android cierre la app mientras se elige el destino. */
    private File exportFile() {
        return new File(getCacheDir(), "export.json");
    }

    private void export(String json, String fileName) {
        try (OutputStream out = new FileOutputStream(exportFile())) {
            out.write(json.getBytes(StandardCharsets.UTF_8));
        } catch (IOException e) {
            js("window.onExportDone && window.onExportDone(false)");
            return;
        }
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/json").putExtra(Intent.EXTRA_TITLE, fileName);
        pick(i, REQ_EXPORT);
    }

    private void pick(Intent i, int request) {
        try {
            startActivityForResult(i, request);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "No hay ninguna app para elegir archivos", Toast.LENGTH_LONG).show();
        }
    }

    private static byte[] readAll(InputStream in) throws IOException {
        try (InputStream is = in) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = is.read(buf)) > 0) {
                out.write(buf, 0, n);
                if (out.size() > MAX_IMPORT) throw new IOException("demasiado grande");
            }
            return out.toByteArray();
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent intent) {
        Uri uri = result == RESULT_OK && intent != null ? intent.getData() : null;
        if (request == REQ_FILE) {
            endFileChoice(uri == null ? null : new Uri[] { uri });
            return;
        }
        if (uri == null) return;
        if (request == REQ_EXPORT) {
            boolean ok = false;
            try {
                byte[] copy = readAll(new FileInputStream(exportFile()));
                try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                    out.write(copy);
                    ok = true;
                }
            } catch (IOException | RuntimeException e) {
                ok = false;
            }
            exportFile().delete();
            js("window.onExportDone && window.onExportDone(" + ok + ")");
        } else if (request == REQ_IMPORT) {
            String text = "";
            try {
                text = new String(readAll(getContentResolver().openInputStream(uri)), StandardCharsets.UTF_8);
            } catch (IOException | RuntimeException e) {
                // La página avisa de que no es una copia.
            }
            js("window.onImportData && window.onImportData(" + quote(text) + ")");
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        // La página cierra primero lo que tenga abierto y llama a Android.exit() cuando no queda nada.
        if (!loaded) {
            leave();
            return;
        }
        web.evaluateJavascript("window.handleBack ? (window.handleBack(), true) : false", v -> {
            if (!"true".equals(v)) leave();
        });
    }

    @Override
    protected void onPause() {
        if (web != null) web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        PaymentListener.reconnect(this);
        if (web == null) return;
        // Pasada la espera, la página mira si hay que avisar de que no se leen los avisos.
        if (!PaymentListener.connected()) web.postDelayed(() -> {
            if (loaded) js("window.onPaymentsChanged && window.onPaymentsChanged()");
        }, PaymentListener.WAIT + 200);
        web.onResume();
        if (!loaded) return;
        // Primero los datos: puede que la ventanita del widget haya guardado algo.
        js("window.onDataChanged && window.onDataChanged()");
        js("window.onPaymentsChanged && window.onPaymentsChanged()");
    }

    private void closeWeb() {
        if (web == null) return;
        loaded = false;
        if (web.getParent() != null) ((ViewGroup) web.getParent()).removeView(web);
        web.destroy();
        web = null;
    }

    @Override
    protected void onDestroy() {
        endFileChoice(null);
        closeWeb();
        super.onDestroy();
    }
}
