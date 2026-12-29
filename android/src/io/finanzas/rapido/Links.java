package io.finanzas.rapido;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;

import org.json.JSONArray;

import java.util.List;
import java.util.Locale;

/** Abre la app o la ventanita, si acaso con un enlace (#pagos=…), que la página lee y con el que solo rellena el formulario. */
final class Links {
    static final int MAX = 60; // pagos por enlace

    /** [[hora, céntimos, "comercio", "uso"], …], con céntimos negativos si es dinero recibido. El uso se mira ahora, por si se ha cambiado después del pago. */
    static JSONArray json(Store store, List<Store.Item> items) {
        JSONArray all = new JSONArray();
        for (Store.Item it : items) all.put(new JSONArray().put(it.t).put(it.cents).put(it.place).put(store.use(it.pkg)));
        return all;
    }

    static String payments(Store store, List<Store.Item> items) {
        return "#pagos=" + Uri.encode(json(store, items).toString());
    }

    static void open(Context c, Class<? extends MainActivity> where, String hash) {
        c.startActivity(new Intent(c, where).putExtra(MainActivity.EXTRA_HASH, hash)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    static String euros(long cents) {
        return String.format(new Locale("es", "ES"), "%,.2f €", Math.abs(cents) / 100.0);
    }
}
