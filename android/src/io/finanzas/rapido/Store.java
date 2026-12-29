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

/**
 * Pagos detectados, apps elegidas y para qué se usa cada una. Se guarda solo en el almacenamiento privado de la app. Los
 * cambios se hacen de uno en uno (synchronized en la clase): el lector de avisos y la página van en hilos distintos.
 */
final class Store {
    static final class Item {
        long t;          // cuándo se pagó (ms); también lo identifica
        long cents;      // negativo si es dinero recibido
        String place;
        String pkg;
        boolean sent;    // ya revisado en la app (apuntado o descartado)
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

    /** Para qué se usa la cuenta de esa app: 'normal', 'coche' o 'ahorros'. */
    String use(String pkg) {
        return prefs.getString("use:" + pkg, "normal");
    }

    void setUse(String pkg, String use) {
        prefs.edit().putString("use:" + pkg, use).apply();
    }

    /** Apps que han avisado alguna vez de una cantidad (solo se guarda su nombre de paquete, nunca el texto). */
    Set<String> seenApps() {
        return new HashSet<>(prefs.getStringSet("seen", Collections.<String>emptySet()));
    }

    void addSeenApp(String pkg) {
        Set<String> seen = seenApps();
        if (seen.add(pkg)) prefs.edit().putStringSet("seen", seen).apply();
    }

    List<Item> items() {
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
     * Guarda un pago. El banco y Google Wallet suelen avisar del mismo, y algunas apps repiten su aviso: entonces no se
     * duplica, y si el banco llega después de Wallet el pago pasa a ser del banco, que es el que dice de qué cuenta es.
     * Dos bancos distintos son dos cuentas y dos pagos.
     *
     * @return el pago nuevo, o el pendiente que ha cambiado (para rehacer su aviso); null si no hay nada que avisar
     */
    Item add(String pkg, Payment p, long time) {
        synchronized (Store.class) {
            List<Item> items = items();
            Item same = same(items, pkg, p, time);
            if (same != null) {
                boolean changed = false;
                if (WALLETS.contains(same.pkg) && !WALLETS.contains(pkg)) {
                    same.pkg = pkg;
                    changed = true;
                }
                if (same.place.isEmpty() && !p.place.isEmpty()) {
                    same.place = p.place;
                    changed = true;
                }
                if (changed) write(items);
                return changed && !same.sent ? same : null;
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
    }

    /** El pago que ya estaba guardado: antes el de la misma app; si no, el que forme pareja con Wallet. */
    private static Item same(List<Item> items, String pkg, Payment p, long time) {
        Item pair = null;
        for (Item it : items) {
            if (it.cents != p.cents || Math.abs(it.t - time) > SAME_PAYMENT) continue;
            // Dos amigos pueden mandar lo mismo a la vez: son dos Bizum.
            if (p.cents < 0 && !it.place.equals(p.place)) continue;
            if (it.pkg.equals(pkg)) return it;
            if (pair == null && (WALLETS.contains(pkg) || WALLETS.contains(it.pkg))) pair = it;
        }
        return pair;
    }

    List<Item> pending() {
        List<Item> out = new ArrayList<>();
        for (Item it : items()) if (!it.sent) out.add(it);
        return out;
    }

    void markSent(Set<Long> ids) {
        synchronized (Store.class) {
            List<Item> items = items();
            for (Item it : items) if (ids.contains(it.t)) it.sent = true;
            write(items);
        }
    }

    void remove(long t) {
        synchronized (Store.class) {
            List<Item> keep = new ArrayList<>();
            for (Item it : items()) if (it.t != t) keep.add(it);
            write(keep);
        }
    }
}
