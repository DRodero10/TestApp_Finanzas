package io.finanzas.rapido;

import android.content.Intent;
import android.view.inputmethod.InputMethodManager;

/**
 * La ventanita que abre el widget: la misma página que la app, con fondo transparente y solo la tarjeta de apuntar. Usa los
 * mismos datos; DataFile.changed() avisa a la otra pantalla de que los vuelva a leer.
 */
public class QuickActivity extends MainActivity {
    private boolean wantsKeyboard;

    @Override
    boolean popup() {
        return true;
    }

    @Override
    void leave() {
        finish();
    }

    /** Escribir sin tocar el campo: el teclado solo sale si la ventana ya tiene el foco. */
    @Override
    void showKeyboard() {
        if (web == null) return;
        wantsKeyboard = !hasWindowFocus();
        if (wantsKeyboard) return;
        web.requestFocus();
        getSystemService(InputMethodManager.class).showSoftInput(web, InputMethodManager.SHOW_IMPLICIT);
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused && wantsKeyboard) showKeyboard();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        boolean pays = intent.getStringExtra(EXTRA_HASH) != null;
        super.onNewIntent(intent);
        if (!pays) js("window.onPopOpen && window.onPopOpen()");
    }
}
