package io.finanzas.rapido;

import android.app.Notification;
import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Context;
import android.os.Bundle;
import android.os.SystemClock;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import java.util.regex.Pattern;

/**
 * Lee los avisos de las apps de pago elegidas. Del resto solo se mira si llevan una cantidad en euros, para poder ofrecer
 * esa app en la lista: su texto ni se guarda ni se usa.
 */
public class PaymentListener extends NotificationListenerService {
    private static final Pattern EUROS = Pattern.compile("(€|\\bEUR)\\s?\\d|\\d\\s?(€|EUR\\b)");

    private static final long OLD = 7L * 24 * 3600 * 1000;
    static final long WAIT = 5000; // lo que se espera a que Android conecte antes de decir que no lee
    private static volatile boolean connected;
    private static volatile long missing; // desde cuándo falta la conexión (reloj del sistema), 0 si no falta

    /** Algunos móviles (Xiaomi) cierran la app y no vuelven a conectar el lector: se pide al abrirla. */
    static void reconnect(Context c) {
        if (connected || !granted(c)) return;
        if (missing == 0) missing = SystemClock.elapsedRealtime();
        try {
            requestRebind(new ComponentName(c, PaymentListener.class));
        } catch (RuntimeException e) {
            // Android no deja pedirlo ahora: se volverá a intentar.
        }
    }

    static boolean granted(Context c) {
        return c.getSystemService(NotificationManager.class).isNotificationListenerAccessGranted(new ComponentName(c, PaymentListener.class));
    }

    static boolean connected() {
        return connected;
    }

    /** Tiene permiso, se ha pedido conectar y sigue sin leer. */
    static boolean broken(Context c) {
        return !connected && missing != 0 && SystemClock.elapsedRealtime() - missing >= WAIT && granted(c);
    }

    /** Al conectar se miran los avisos que siguen en la barra: los que llegaron con la app cerrada no se pierden. */
    @Override
    public void onListenerConnected() {
        connected = true;
        missing = 0;
        try {
            StatusBarNotification[] shown = getActiveNotifications();
            if (shown == null) return;
            long from = System.currentTimeMillis() - OLD;
            for (StatusBarNotification sbn : shown) if (sbn.getPostTime() >= from) onNotificationPosted(sbn);
        } catch (RuntimeException e) {
            // Sin esa lista se sigue con los avisos nuevos.
        }
    }

    @Override
    public void onListenerDisconnected() {
        connected = false;
        reconnect(this);
    }

    @Override
    public void onDestroy() {
        connected = false;
        super.onDestroy();
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        String pkg = sbn.getPackageName();
        Notification n = sbn.getNotification();
        if (pkg.equals(getPackageName()) || n == null || (n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
        Bundle x = n.extras;
        String title = text(x, Notification.EXTRA_TITLE), body = text(x, Notification.EXTRA_BIG_TEXT);
        if (body.isEmpty()) body = text(x, Notification.EXTRA_TEXT);
        Store store = new Store(this);
        if (!EUROS.matcher(title + " " + body).find()) return;
        store.addSeenApp(pkg);
        if (!store.enabled(pkg)) return;
        Payment p = Payment.parse(title, body, Store.WALLETS.contains(pkg));
        Store.Item it = p == null ? null : store.add(pkg, p, sbn.getPostTime());
        if (it == null) return;
        Notices.show(this, it);
        QuickWidget.refresh(this);
    }

    private static String text(Bundle x, String key) {
        CharSequence s = x == null ? null : x.getCharSequence(key);
        return s == null ? "" : s.toString();
    }
}
