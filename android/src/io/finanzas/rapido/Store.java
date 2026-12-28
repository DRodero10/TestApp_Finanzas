package io.finanzas.rapido;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** Pagos detectados y apps elegidas. Se guarda solo en el almacenamiento privado de esta app. */
final class Store {
    static final class Item {
        long t;          // cuándo se pagó (ms); también lo identifica
        long cents;
        String place;
        String pkg;
        boolean sent;    // ya se ha pasado a Finanzas
    }

    private static final int MAX = 200;
    private static final long KEEP_SENT = 30L * 24 * 3600 * 1000;
    private static final long SAME_PAYMENT = 3 * 60 * 1000;

    /** Apps que solo avisan de pagos: no hace falta que el texto lo diga. */
    static final Set<String> WALLETS = new HashSet<>(Arrays.asList(
        "com.google.android.apps.walletnfcrel", "com.samsung.android.spay"));
    /** Bancos conocidos, activados de fábrica. Los demás se activan en la app en cuanto avisan de una cantidad. */
    private static final Set<String> BANKS = new HashSet<>(Arrays.asList(
        "com.bbva.bbvacontigo", "es.bancosantander.apps", "es.lacaixa.mobile.android.newwapicon", "com.imaginbank.app",
        "www.ingdirect.nativeframe", "de.number26.android", "com.revolut.revolut", "es.openbank.mobile",
        "net.inverline.bancosabadell.officelocator.android", "com.bankinter.launcher", "es.unicajabanco.app",
        "com.kutxabank.android", "es.evobanco.bancamovil", "com.rsi", "com.transferwise.android"));

    private final SharedPreferences prefs;

    Store(Context c) {
        prefs = c.getApplicationContext().getSharedPreferences("pagos", Context.MODE_PRIVATE);
    }

    static boolean known(String pkg) {
        return WALLETS.contains(pkg) || BANKS.contains(pkg);
    }

    boolean enabled(String pkg) {
        return prefs.getBoolean("app:" + pkg, known(pkg));
    }

    void setEnabled(String pkg, boolean on) {
        prefs.edit().putBoolean("app:" + pkg, on).apply();
    }

    /** Apps que han avisado alguna vez de una cantidad (solo se guarda su nombre de paquete, nunca el texto). */
    Set<String> seenApps() {
        return new HashSet<>(prefs.getStringSet("seen", Collections.<String>emptySet()));
    }

    void addSeenApp(String pkg) {
        Set<String> seen = seenApps();
        if (seen.add(pkg)) prefs.edit().putStringSet("seen", seen).apply();
    }

    synchronized List<Item> items() {
        List<Item> out = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(prefs.getString("items", "[]"));
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                Item it = new Item();
                it.t = o.getLong("t");
                it.cents = o.getLong("c");
                it.place = o.getString("p");
                it.pkg = o.optString("a");
                it.sent = o.optBoolean("s");
                out.add(it);
            }
        } catch (JSONException e) {
            // Datos ilegibles: se empieza de cero.
        }
        return out;
    }

    private void write(List<Item> items) {
        long old = System.currentTimeMillis() - KEEP_SENT;
        JSONArray a = new JSONArray();
        int skip = Math.max(0, items.size() - MAX);
        try {
            for (Item it : items.subList(skip, items.size())) {
                if (it.sent && it.t < old) continue;
                a.put(new JSONObject().put("t", it.t).put("c", it.cents).put("p", it.place).put("a", it.pkg).put("s", it.sent));
            }
        } catch (JSONException e) {
            return;
        }
        prefs.edit().putString("items", a.toString()).apply();
    }

    /**
     * Guarda un pago. Devuelve null si ya estaba: el banco y Google Wallet suelen avisar del mismo pago, y algunas apps
     * repiten o actualizan su aviso.
     */
    synchronized Item add(String pkg, Payment p, long time) {
        List<Item> items = items();
        for (Item it : items) {
            if (it.cents != p.cents || Math.abs(it.t - time) > SAME_PAYMENT) continue;
            if (it.place.isEmpty() && !p.place.isEmpty()) {
                it.place = p.place;
                write(items);
            }
            return null;
        }
        Item it = new Item();
        it.t = time;
        for (int i = 0; i < items.size(); i++) if (items.get(i).t == it.t) { it.t++; i = -1; }
        it.cents = p.cents;
        it.place = p.place;
        it.pkg = pkg;
        items.add(it);
        write(items);
        return it;
    }

    List<Item> pending() {
        List<Item> out = new ArrayList<>();
        for (Item it : items()) if (!it.sent) out.add(it);
        return out;
    }

    synchronized void markSent(List<Item> which) {
        Set<Long> ids = new HashSet<>();
        for (Item it : which) ids.add(it.t);
        List<Item> items = items();
        for (Item it : items) if (ids.contains(it.t)) it.sent = true;
        write(items);
    }

    synchronized void remove(long t) {
        List<Item> keep = new ArrayList<>();
        for (Item it : items()) if (it.t != t) keep.add(it);
        write(keep);
    }
}
